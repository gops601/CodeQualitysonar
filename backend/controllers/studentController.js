const path = require('path');
const fs   = require('fs');
const Report = require('../models/Report');

// GET /api/student/dashboard
exports.getDashboard = async (req, res, next) => {
  try {
    const reports = await Report.find({ student: req.user._id }).sort({ createdAt: 1 });

    res.json({
      reports: reports.map(r => ({
        _id: r._id, projectName: r.projectName, status: r.status,
        qualityGate: r.sonarMetrics?.qualityGate,
        bugs: r.sonarMetrics?.bugs ?? 0, 
        vulnerabilities: r.sonarMetrics?.vulnerabilities ?? 0,
        codeSmells: r.sonarMetrics?.codeSmells ?? 0, 
        coverage: r.sonarMetrics?.coverage ?? 0,
        complexity: r.sonarMetrics?.complexity ?? 0,
        issuesCount: r.issues?.length || 0,
        createdAt: r.createdAt,
      })),
    });
  } catch (err) { next(err); }
};

// GET /api/student/reports
exports.getReports = async (req, res, next) => {
  try {
    const reports = await Report.find({ student: req.user._id })
      .select('-issues -rawReportPath')
      .sort({ createdAt: -1 });
    res.json(reports);
  } catch (err) { next(err); }
};

// GET /api/student/active-report
exports.getActiveReport = async (req, res, next) => {
  try {
    const report = await Report.findOne({ 
      student: req.user._id,
      status: { $in: ['cloning', 'scanning', 'pending'] }
    }).select('status projectName progress').sort({ createdAt: -1 });
    res.json(report || null);
  } catch (err) { next(err); }
};

// GET /api/student/reports/:id
exports.getReport = async (req, res, next) => {
  try {
    const report = await Report.findOne({ _id: req.params.id, student: req.user._id });
    if (!report) return res.status(404).json({ message: 'Report not found' });
    res.json(report);
  } catch (err) { next(err); }
};

const { generatePdf } = require('../services/pdfService');

// GET /api/student/reports/:id/pdf
exports.downloadPdf = async (req, res, next) => {
  try {
    const report = await Report.findOne({ _id: req.params.id, student: req.user._id });
    if (!report) return res.status(404).json({ message: 'Report not found' });
    
    // Industrial Standard: Generate on the fly if missing but data is ready
    let pdfPath = report.sonarPdfPath || report.pdfPath;
    let fullPath = pdfPath ? path.join(process.env.REPORT_DIR || './sonarReport', path.basename(pdfPath)) : null;

    if (!fullPath || !fs.existsSync(fullPath)) {
      if (report.status === 'done' || report.status === 'scanned' || report.status === 'pdf_ready') {
        console.log(`📑 PDF missing for ${report._id}. Generating on the fly...`);
        const newFile = await generatePdf(report.toObject(), 'sonar');
        report.sonarPdfPath = newFile;
        await report.save();
        
        fullPath = path.join(process.env.REPORT_DIR || './sonarReport', newFile);
      } else {
        return res.status(400).json({ message: 'Analysis is not complete. PDF cannot be generated yet.' });
      }
    }
    
    res.download(fullPath, `Industrial_Analysis_${report.projectName}.pdf`);
  } catch (err) { 
    console.error('PDF Download Error:', err);
    next(err); 
  }
};


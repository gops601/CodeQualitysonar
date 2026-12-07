const path = require('path');
const fs   = require('fs');
const Report = require('../models/Report');
const User   = require('../models/User');
const { fetchLiveGitData } = require('../services/gitAuditService');

// Middleware check helper to enforce admin
const enforceAdmin = (user) => {
  if (user.username !== 'superadmin') {
    const error = new Error('Access denied: Administrator privileges required');
    error.statusCode = 403;
    throw error;
  }
};

// GET /api/faculty/dashboard
exports.getDashboard = async (req, res, next) => {
  try {
    const isMainAdmin = req.user.username === 'superadmin';
    const filter = { status: 'done' };
    const studentFilter = { role: 'student' };

    if (!isMainAdmin) {
      filter.batchNo = { $in: req.user.assignedBatches || [] };
      studentFilter.batchNo = { $in: req.user.assignedBatches || [] };
    }

    const allReports = await Report.find(filter);
    const total       = await Report.countDocuments(filter);
    const passCount   = allReports.filter(r => r.sonarMetrics.qualityGate === 'OK').length;
    const failCount   = allReports.length - passCount;
    const avgCoverage = allReports.length
      ? parseFloat((allReports.reduce((s, r) => s + r.sonarMetrics.coverage, 0) / allReports.length).toFixed(1))
      : 0;
    const avgBugs = allReports.length
      ? parseFloat((allReports.reduce((s, r) => s + r.sonarMetrics.bugs, 0) / allReports.length).toFixed(1))
      : 0;

    // Per-student bug distribution for bar chart
    const students = await User.find(studentFilter).select('name studentId');
    const studentBugData = await Promise.all(students.map(async (s) => {
      const latest = await Report.findOne({ student: s._id, status: 'done' }).sort({ createdAt: -1 });
      return { name: s.studentId, fullName: s.name, bugs: latest ? latest.sonarMetrics.bugs : 0, qualityGate: latest ? latest.sonarMetrics.qualityGate : 'N/A' };
    }));

    // Top 5 (lowest bugs) / Bottom 5 (highest bugs) — only students with done reports
    const withData = studentBugData.filter(s => s.bugs !== undefined);
    const sorted   = [...withData].sort((a, b) => a.bugs - b.bugs);
    const top5     = sorted.slice(0, 5);
    const bottom5  = sorted.slice(-5).reverse();

    // Class-avg radar
    const classRadar = allReports.length ? {
      bugs:            avgBugs,
      vulnerabilities: parseFloat((allReports.reduce((s, r) => s + r.sonarMetrics.vulnerabilities, 0) / allReports.length).toFixed(1)),
      codeSmells:      parseFloat((allReports.reduce((s, r) => s + r.sonarMetrics.codeSmells, 0) / allReports.length).toFixed(1)),
      coverage:        avgCoverage,
      complexity:      parseFloat((allReports.reduce((s, r) => s + r.sonarMetrics.complexity, 0) / allReports.length).toFixed(1)),
    } : {};

    res.json({
      kpis: { totalSubmissions: total, passCount, failCount, avgCoverage, avgBugs },
      studentBugData,
      qualityGatePie: [{ name: 'Passed', value: passCount }, { name: 'Failed', value: failCount }],
      top5, bottom5, classRadar,
    });
  } catch (err) { next(err); }
};

// GET /api/faculty/students — List students matching faculty batch
exports.getStudents = async (req, res, next) => {
  try {
    const isMainAdmin = req.user.username === 'superadmin';
    const studentFilter = { role: 'student' };
    if (!isMainAdmin) {
      studentFilter.batchNo = { $in: req.user.assignedBatches || [] };
    }
    const students = await User.find(studentFilter).sort({ createdAt: -1 });
    
    // Fetch all reports for these students in a single query to prevent N+1 queries
    const studentIds = students.map(s => s._id);
    const reports = await Report.find({ student: { $in: studentIds } })
      .select('student status sonarMetrics projectName createdAt')
      .lean();

    const data = students.map((s) => {
      const studentReports = reports.filter(r => r.student.toString() === s._id.toString());
      const totalScans = studentReports.length;
      const passedScans = studentReports.filter(r => r.status === 'done' && r.sonarMetrics?.qualityGate === 'OK').length;
      const failedScans = studentReports.filter(r => r.status === 'failed' || (r.status === 'done' && r.sonarMetrics?.qualityGate === 'ERROR')).length;
      const uniqueProjects = [...new Set(studentReports.filter(r => r.status === 'done').map(r => r.projectName))];
      const totalScannedProjects = uniqueProjects.length;

      const sorted = [...studentReports].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      const latest = sorted.length ? {
        status: sorted[0].status,
        sonarMetrics: sorted[0].sonarMetrics,
        projectName: sorted[0].projectName,
        createdAt: sorted[0].createdAt
      } : null;

      return {
        _id: s._id,
        studentId: s.studentId,
        name: s.name,
        email: s.email,
        batchNo: s.batchNo,
        domain: s.domain,
        isBlocked: s.isBlocked,
        reportCount: totalScans,
        totalScans,
        passedScans,
        failedScans,
        totalScannedProjects,
        latest
      };
    });

    res.json(data);
  } catch (err) { next(err); }
};

// GET /api/faculty/students/:studentId/reports
exports.getStudentReports = async (req, res, next) => {
  try {
    const user = await User.findOne({ studentId: req.params.studentId });
    if (!user) return res.status(404).json({ message: 'Student not found' });
    
    // Authorization Check
    if (req.user.username !== 'superadmin' && !(req.user.assignedBatches || []).includes(user.batchNo)) {
      return res.status(403).json({ message: 'Access denied: student is not in your assigned batches' });
    }

    const reports = await Report.find({ student: user._id }).sort({ createdAt: -1 }).select('-issues -rawReportPath');
    res.json({ student: user, reports });
  } catch (err) { next(err); }
};

// GET /api/faculty/reports/:id
exports.getReport = async (req, res, next) => {
  try {
    const report = await Report.findById(req.params.id).populate('student', 'name email studentId batchNo');
    if (!report) return res.status(404).json({ message: 'Report not found' });

    // Authorization Check
    if (req.user.username !== 'superadmin' && !(req.user.assignedBatches || []).includes(report.batchNo)) {
      return res.status(403).json({ message: 'Access denied: report is not in your assigned batches' });
    }

    res.json(report);
  } catch (err) { next(err); }
};

// GET /api/faculty/reports/:id/git-live
exports.getLiveGitInfo = async (req, res, next) => {
  try {
    const report = await Report.findById(req.params.id);
    if (!report) return res.status(404).json({ message: 'Report not found' });

    // Authorization Check
    if (req.user.username !== 'superadmin' && !(req.user.assignedBatches || []).includes(report.batchNo)) {
      return res.status(403).json({ message: 'Access denied: report is not in your assigned batches' });
    }

    const liveData = await fetchLiveGitData({
      gitAccount: report.gitAccount,
      projectName: report.projectName,
      repoType: report.repoType,
      gitUsername: report.gitUsername,
      gitPassword: report.gitPassword
    });

    res.json(liveData);
  } catch (err) { next(err); }
};

// GET /api/faculty/reports/:id/pdf
exports.downloadPdf = async (req, res, next) => {
  try {
    const report = await Report.findById(req.params.id);
    if (!report) return res.status(404).json({ message: 'Report not found' });
    
    // Authorization Check
    if (req.user.username !== 'superadmin' && !(req.user.assignedBatches || []).includes(report.batchNo)) {
      return res.status(403).json({ message: 'Access denied: report is not in your assigned batches' });
    }

    const type = req.query.type === 'ai' ? 'aiPdfPath' : 'sonarPdfPath';
    let pdfPath = report[type] || report.pdfPath;
    let fullPath = pdfPath ? path.join(process.env.REPORT_DIR || './sonarReport', path.basename(pdfPath)) : null;

    if (req.query.type !== 'ai' && (!fullPath || !fs.existsSync(fullPath))) {
      if (report.status === 'done' || report.status === 'scanned' || report.status === 'pdf_ready') {
        console.log(`📑 PDF missing for ${report._id} (faculty req). Generating on the fly...`);
        const { generatePdf } = require('../services/pdfService');
        const newFile = await generatePdf(report.toObject(), 'sonar');
        report.sonarPdfPath = newFile;
        await report.save();
        
        pdfPath = newFile;
        fullPath = path.join(process.env.REPORT_DIR || './sonarReport', newFile);
      } else {
        return res.status(400).json({ message: 'Analysis is not complete. PDF cannot be generated yet.' });
      }
    }

    if (!fullPath || !fs.existsSync(fullPath)) {
      return res.status(404).json({ message: 'PDF file not found' });
    }
    
    const prefix = req.query.type === 'ai' ? 'AI' : 'Sonar';
    res.download(fullPath, `${prefix}_${report.studentId}_${report.projectName}_report.pdf`);
  } catch (err) { next(err); }
};

// GET /api/faculty/public-dashboard — For the public dashboard view with filtering
exports.getPublicDashboard = async (req, res, next) => {
  try {
    const { batchNo, domain, studentId } = req.query;
    
    // Build filter
    const filter = { status: 'done' };
    
    if (req.user.username !== 'superadmin') {
      const allowed = req.user.assignedBatches || [];
      if (batchNo) {
        if (!allowed.includes(batchNo)) {
          return res.status(403).json({ message: 'Access denied to this batch' });
        }
        filter.batchNo = batchNo;
      } else {
        filter.batchNo = { $in: allowed };
      }
    } else {
      if (batchNo) filter.batchNo = batchNo;
    }

    if (domain)  filter.domain  = domain;
    if (studentId) filter.studentId = studentId;

    const allReports = await Report.find(filter).sort({ createdAt: 1 });
    
    // KPI Data
    const total = allReports.length;
    const passCount = allReports.filter(r => r.sonarMetrics.qualityGate === 'OK').length;
    const failCount = total - passCount;
    const avgCoverage = total ? (allReports.reduce((s, r) => s + r.sonarMetrics.coverage, 0) / total).toFixed(1) : 0;
    const totalBugs = allReports.reduce((s, r) => s + r.sonarMetrics.bugs, 0);

    // Trend Data (Improvement Graph) - Group by date
    const trends = {};
    allReports.forEach(r => {
      const date = r.createdAt.toISOString().split('T')[0];
      if (!trends[date]) trends[date] = { date, bugs: 0, count: 0 };
      trends[date].bugs += r.sonarMetrics.bugs;
      trends[date].count += 1;
    });
    const trendData = Object.values(trends).map(t => ({
      date: t.date,
      avgBugs: parseFloat((t.bugs / t.count).toFixed(2))
    }));

    // Student Rankings
    const studentData = {};
    allReports.forEach(r => {
      if (!studentData[r.studentId]) studentData[r.studentId] = { studentId: r.studentId, name: r.name, reports: [], passed: 0 };
      studentData[r.studentId].reports.push(r);
      if (r.sonarMetrics.qualityGate === 'OK') studentData[r.studentId].passed += 1;
    });

    const studentRankings = Object.values(studentData).map(s => {
      const latest = s.reports[s.reports.length - 1];
      return {
        studentId: s.studentId,
        name: s.name,
        passRate: ((s.passed / s.reports.length) * 100).toFixed(0),
        latestBugs: latest.sonarMetrics.bugs,
        qualityGate: latest.sonarMetrics.qualityGate
      };
    }).sort((a, b) => b.passRate - a.passRate || a.latestBugs - b.latestBugs);

    // Get filter options for the UI
    const batchesFilter = req.user.username !== 'superadmin' ? { status: 'done', batchNo: { $in: req.user.assignedBatches || [] } } : { status: 'done' };
    const batches = await Report.distinct('batchNo', batchesFilter);
    const domains = await Report.distinct('domain', batchesFilter);
    const studentIds = await Report.distinct('studentId', batchesFilter);

    res.json({
      kpis: { totalSubmissions: total, passCount, failCount, avgCoverage, totalBugs },
      trendData,
      studentRankings,
      qualityGatePie: [{ name: 'Passed', value: passCount }, { name: 'Failed', value: failCount }],
      filterOptions: { batches: batches.filter(Boolean), domains: domains.filter(Boolean), studentIds: studentIds.filter(Boolean) }
    });
  } catch (err) { next(err); }
};

// PATCH /api/faculty/students/:id/block
exports.toggleBlock = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    
    if (req.user.username !== 'superadmin' && !(req.user.assignedBatches || []).includes(user.batchNo)) {
      return res.status(403).json({ message: 'Access denied: student is not in your assigned batches' });
    }

    user.isBlocked = !user.isBlocked;
    await user.save();
    res.json({ message: `Student ${user.isBlocked ? 'blocked' : 'unblocked'} successfully`, isBlocked: user.isBlocked });
  } catch (err) { next(err); }
};

// DELETE /api/faculty/students/:id
exports.deleteStudent = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    
    if (req.user.username !== 'superadmin' && !(req.user.assignedBatches || []).includes(user.batchNo)) {
      return res.status(403).json({ message: 'Access denied: student is not in your assigned batches' });
    }

    // Cascading delete reports
    await Report.deleteMany({ student: user._id });
    await User.findByIdAndDelete(user._id);
    
    res.json({ message: 'Student and all related reports deleted successfully' });
  } catch (err) { next(err); }
};

// POST /api/faculty/students/register
exports.registerStudent = async (req, res, next) => {
  try {
    const { studentId, name, email, password, batchNo, domain } = req.body;
    
    if (req.user.username !== 'superadmin' && !(req.user.assignedBatches || []).includes(batchNo)) {
      return res.status(403).json({ message: 'Access denied: you cannot register a student to an unassigned batch' });
    }

    const existing = await User.findOne({ $or: [{ email }, { studentId }] });
    if (existing) return res.status(409).json({ message: 'Student ID or Email already exists' });

    await User.create({
      role: 'student',
      studentId, name, email, password,
      batchNo, domain
    });

    res.status(201).json({ message: 'Student registered successfully' });
  } catch (err) { next(err); }
};

// GET /api/faculty/all-reports
exports.getAllReports = async (req, res, next) => {
  try {
    const { batchNo, domain, studentId } = req.query;
    const filter = { status: 'done' };

    if (req.user.username !== 'superadmin') {
      const allowed = req.user.assignedBatches || [];
      if (batchNo) {
        if (!allowed.includes(batchNo)) {
          return res.status(403).json({ message: 'Access denied to this batch' });
        }
        filter.batchNo = batchNo;
      } else {
        filter.batchNo = { $in: allowed };
      }
    } else {
      if (batchNo) filter.batchNo = batchNo;
    }

    if (domain)  filter.domain  = domain;
    if (studentId) filter.studentId = studentId;

    const reports = await Report.find(filter)
      .sort({ createdAt: -1 })
      .select('projectName studentId name sonarMetrics createdAt sonarPdfPath batchNo domain');
    res.json(reports);
  } catch (err) { next(err); }
};

// GET /api/faculty/export — CSV
exports.exportCsv = async (req, res, next) => {
  try {
    const filter = { status: 'done' };
    if (req.user.username !== 'superadmin') {
      filter.batchNo = { $in: req.user.assignedBatches || [] };
    }
    const reports = await Report.find(filter).sort({ createdAt: -1 });
    const header  = 'StudentID,Name,Email,Project,Bugs,Vulnerabilities,CodeSmells,Coverage,QualityGate,Date\n';
    const rows    = reports.map(r =>
      `${r.studentId},"${r.name}",${r.email},"${r.projectName}",${r.sonarMetrics.bugs},${r.sonarMetrics.vulnerabilities},${r.sonarMetrics.codeSmells},${r.sonarMetrics.coverage},${r.sonarMetrics.qualityGate},${r.createdAt.toISOString().slice(0,10)}`
    ).join('\n');
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="student_reports.csv"');
    res.send(header + rows);
  } catch (err) { next(err); }
};

// ── Admin Faculty Management Controllers ──────────────────────────────────────

// POST /api/faculty/manage
exports.createFaculty = async (req, res, next) => {
  try {
    enforceAdmin(req.user);
    const { name, email, password, assignedBatches } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email, and password are required' });
    }

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) return res.status(409).json({ message: 'Email already registered' });

    await User.create({
      role: 'faculty',
      name,
      email,
      password,
      assignedBatches: assignedBatches || []
    });

    res.status(201).json({ message: 'Faculty account created successfully' });
  } catch (err) { next(err); }
};

// GET /api/faculty/manage
exports.listFaculty = async (req, res, next) => {
  try {
    enforceAdmin(req.user);
    const faculty = await User.find({ role: 'faculty', username: { $ne: 'superadmin' } }).sort({ createdAt: -1 });
    res.json(faculty);
  } catch (err) { next(err); }
};

// PUT /api/faculty/manage/:id
exports.updateFaculty = async (req, res, next) => {
  try {
    enforceAdmin(req.user);
    const { name, email, password, assignedBatches } = req.body;
    const faculty = await User.findById(req.params.id);
    if (!faculty || faculty.role !== 'faculty') {
      return res.status(404).json({ message: 'Faculty member not found' });
    }

    if (email && email.toLowerCase() !== faculty.email) {
      const existing = await User.findOne({ email: email.toLowerCase() });
      if (existing) return res.status(409).json({ message: 'Email already registered' });
      faculty.email = email.toLowerCase();
    }

    if (name) faculty.name = name;
    if (assignedBatches) faculty.assignedBatches = assignedBatches;
    if (password) faculty.password = password; // Hashed by hook

    await faculty.save();
    res.json({ message: 'Faculty account updated successfully' });
  } catch (err) { next(err); }
};

// DELETE /api/faculty/manage/:id
exports.deleteFaculty = async (req, res, next) => {
  try {
    enforceAdmin(req.user);
    const faculty = await User.findById(req.params.id);
    if (!faculty || faculty.role !== 'faculty') {
      return res.status(404).json({ message: 'Faculty member not found' });
    }

    await User.findByIdAndDelete(req.params.id);
    res.json({ message: 'Faculty account deleted successfully' });
  } catch (err) { next(err); }
};

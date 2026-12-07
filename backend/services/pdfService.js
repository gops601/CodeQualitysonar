const PDFDocument = require('pdfkit');
const fs   = require('fs');
const path = require('path');
const axios = require('axios');

// ── Colour palette (Industrial ICTAK Theme) ──────────────────────────────────
const C = {
  white:   '#ffffff',
  ghost:   '#f8fafc',
  navy:    '#0f172a',
  blue:    '#0056b3',
  lightBlue: '#e0f2fe',
  green:   '#10b981',
  red:     '#ef4444',
  amber:   '#f59e0b',
  muted:   '#64748b',
  border:  '#e2e8f0',
  dark:    '#1e293b',
};

const severityColor = (s) =>
  ({ BLOCKER: C.red, CRITICAL: C.red, MAJOR: C.amber, MINOR: C.blue, INFO: C.muted }[s] || C.muted);

/** Draw a coloured horizontal rule */
const hr = (doc, color = C.border) => {
  doc.moveDown(0.3);
  doc.moveTo(50, doc.y).lineTo(doc.page.width - 50, doc.y).strokeColor(color).lineWidth(1).stroke();
  doc.moveDown(0.5);
};

/** Draw a filled rectangle banner */
const banner = (doc, text, color) => {
  const y = doc.y;
  doc.rect(50, y, doc.page.width - 100, 24).fill(color);
  doc.fillColor(C.white).fontSize(9).font('Helvetica-Bold')
    .text(text, 58, y + 7, { width: doc.page.width - 116 });
  doc.moveDown(1.2);
};

/** KPI row inside a metrics table */
const kpiRow = (doc, label, value, unit = '', standard = '') => {
  const y = doc.y;
  doc.fillColor(C.muted).fontSize(10).font('Helvetica').text(label, 60, y, { width: 180 });
  doc.fillColor(C.navy).font('Helvetica-Bold').text(`${value}${unit}`, 250, y, { width: 80, align: 'right' });
  doc.fillColor(C.muted).font('Helvetica-Oblique').fontSize(8).text(standard, 350, y, { width: 150, align: 'right' });
  doc.moveDown(0.6);
  hr(doc, '#f1f5f9');
};

/**
 * Generate a professional industrial-grade PDF report.
 */
const generatePdf = async (reportData, prefix = 'sonar') => {
  const reportDir = process.env.REPORT_DIR || path.join(__dirname, '../sonarReport');
  fs.mkdirSync(reportDir, { recursive: true });

  const filename = `${prefix}_${reportData.studentId}_${reportData.projectName}_${Date.now()}.pdf`;
  const filePath = path.join(reportDir, filename);
  const stream   = fs.createWriteStream(filePath);

  const doc = new PDFDocument({ size: 'A4', margin: 50, bufferPages: true });
  doc.pipe(stream);

  // Fetch Logo
  let logoBuffer = null;
  try {
    const logoUrl = process.env.ICTAK_LOGO_URL || 'https://ictkerala.org/uploads/2024/05/LOGO_ICTAK-ENG-Black-Text.png';
    const response = await axios.get(logoUrl, { responseType: 'arraybuffer' });
    logoBuffer = Buffer.from(response.data, 'utf-8');
  } catch (e) { console.warn('Logo fetch failed'); }

  // ── COVER PAGE ─────────────────────────────────────────────────────────
  doc.rect(0, 0, doc.page.width, doc.page.height).fill(C.white);
  
  // Background Pattern
  doc.rect(0, 0, doc.page.width, 10).fill(C.blue);
  doc.rect(0, doc.page.height - 40, doc.page.width, 40).fill(C.dark);

  if (logoBuffer) doc.image(logoBuffer, 50, 50, { width: 140 });

  doc.fillColor(C.dark).fontSize(10).font('Helvetica-Bold').text('INDUSTRIAL CODE QUALITY ASSESSMENT', 50, 180);
  doc.fillColor(C.blue).fontSize(36).font('Helvetica-Bold').text('Software Audit Report', 50, 200);

  doc.moveDown(0.5);
  doc.fillColor(C.navy).fontSize(20).font('Helvetica').text(`Project: ${reportData.projectName}`);

  doc.y = 400;
  const gateColor = reportData.sonarMetrics.qualityGate === 'OK' ? C.green : C.red;
  const gateLabel = reportData.sonarMetrics.qualityGate === 'OK' ? 'STATUS: COMPLIANT' : 'STATUS: NON-COMPLIANT';
  
  doc.rect(50, doc.y, 280, 45).fill(gateColor);
  doc.fillColor(C.white).fontSize(16).font('Helvetica-Bold').text(gateLabel, 70, doc.y + 14);

  const dateIssued = reportData.createdAt ? new Date(reportData.createdAt) : new Date();
  const dateStr = dateIssued.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  const timeStr = dateIssued.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: true });

  doc.y = 650;
  doc.fillColor(C.muted).fontSize(10).font('Helvetica')
    .text(`Student ID:    ${reportData.studentId}`)
    .text(`Student Name:  ${reportData.name}`)
    .text(`Assessment:    Automated Static Analysis (SAST)`)
    .text(`Date Issued:   ${dateStr} at ${timeStr}`);

  // ── PAGE 2: STUDENT AUDIT GUIDE (INSTRUCTIONS) ──────────────────────────
  doc.addPage();
  doc.fillColor(C.blue).fontSize(18).font('Helvetica-Bold').text('User Guide: Understanding Your Audit', 50, 50);
  hr(doc, C.blue);

  const guide = [
    { t: '1. Executive Summary', d: 'Start here for a high-level view of your project\'s health. Pay close attention to the "Compliance Status".' },
    { t: '2. Technical Breakdown', d: 'This section lists specific issues found in your code. Each finding includes the file name, line number, and a snippet of the problematic code.' },
    { t: '3. Severity Levels', d: 'Focus on BLOCKER and CRITICAL issues first. These are high-priority defects that must be resolved before deployment.' },
    { t: '4. How to Fix', d: 'Use the "Source Context" provided for each finding to locate the issue in your IDE. Follow the "Remediation Roadmap" for a structured approach to improving your score.' }
  ];

  guide.forEach(item => {
    doc.fillColor(C.dark).fontSize(11).font('Helvetica-Bold').text(item.t);
    doc.fillColor(C.navy).fontSize(10).font('Helvetica').text(item.d, { align: 'justify' }).moveDown(1);
  });

  doc.rect(50, doc.y, doc.page.width - 100, 80).fill('#eff6ff');
  doc.fillColor(C.blue).fontSize(10).font('Helvetica-Bold').text('🎓 PRO TIP:', 65, doc.y + 10);
  doc.fillColor(C.navy).fontSize(9).font('Helvetica').text(
    'Consistent code quality is a vital skill. Use these reports to learn best practices and avoid recurring mistakes. ' +
    'Re-run the scan after fixing issues to track your progress.', 65, doc.y + 25, { width: 450 }
  );

  // ── PAGE 3: EXECUTIVE SUMMARY ──────────────────────────────────────────
  doc.addPage();
  doc.fillColor(C.blue).fontSize(18).font('Helvetica-Bold').text('1. Executive Technical Summary', 50, 50);
  hr(doc, C.blue);

  const m = reportData.sonarMetrics;
  doc.fillColor(C.navy).fontSize(10).font('Helvetica').text(
    `This industrial-grade audit provides a comprehensive evaluation of the source code for "${reportData.projectName}". ` +
    `Utilizing industry-standard SonarQube quality profiles, we assessed the codebase for security vulnerabilities, ` +
    `reliability issues, and maintainability concerns.`, { align: 'justify', lineGap: 3 }
  );

  doc.moveDown(1.5);
  doc.fillColor(C.dark).fontSize(12).font('Helvetica-Bold').text('1.1 Key Performance Indicators (KPIs)');
  doc.moveDown(0.5);

  doc.rect(50, doc.y, doc.page.width - 100, 160).fill(C.ghost);
  doc.y += 10;
  
  kpiRow(doc, 'Critical Defects (Bugs)',    m.bugs,            '',     'Industry Std: 0');
  kpiRow(doc, 'Security Vulnerabilities',   m.vulnerabilities, '',     'Industry Std: 0');
  kpiRow(doc, 'Maintainability (Smells)',   m.codeSmells,      '',     'Target: < 20');
  kpiRow(doc, 'Code Coverage (Unit)',       m.coverage,        '%',    'Benchmark: > 80%');
  kpiRow(doc, 'Duplication Density',        m.duplications,    '%',    'Benchmark: < 3%');
  kpiRow(doc, 'Functional Complexity',      m.complexity,      '',     'Avg/File: < 15');

  doc.moveDown(2);
  doc.fillColor(C.dark).fontSize(12).font('Helvetica-Bold').text('1.2 Compliance Status');
  doc.moveDown(0.5);
  const statusMsg = m.qualityGate === 'OK' 
    ? 'The project meets the minimum industrial quality gate requirements. The code demonstrates professional structure and acceptable reliability.'
    : 'The project fails the industrial quality gate. Critical issues were identified that pose a risk to production stability and security.';
  doc.fillColor(C.navy).fontSize(10).font('Helvetica').text(statusMsg, { align: 'justify' });

  // ── PAGE 3: DETAILED VULNERABILITIES ────────────────────────────────────
    // ── ISSUE PAGES (TECHNICAL FINDINGS) ──────────────────────────────────
    if (reportData.issues && reportData.issues.length > 0) {
      doc.addPage();
      doc.fillColor(C.blue).fontSize(20).font('Helvetica-Bold').text('2. Technical Finding Breakdown', 50, 50);
      hr(doc, C.blue);

      const stripHtml = (html) => html ? html.replace(/<[^>]*>?/gm, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&') : '';

      const severityRank = { BLOCKER: 1, CRITICAL: 2, MAJOR: 3, MINOR: 4, INFO: 5 };
      const sortedIssues = [...(reportData.issues || [])].sort((a, b) => 
        (severityRank[a.severity] || 99) - (severityRank[b.severity] || 99)
      );

      sortedIssues.forEach((issue, idx) => {
        let snippet = stripHtml(issue.codeSnippet || '').trim();
        const snippetLines = snippet.split('\n');
        if (snippetLines.length > 10) {
          snippet = snippetLines.slice(0, 10).join('\n') + '\n... [truncated for readability]';
        }

        // Calculate estimated height
        const msgHeight = doc.heightOfString(issue.message, { width: 350, font: 'Helvetica-Bold', size: 11 });
        const snippetHeight = snippet ? doc.heightOfString(snippet, { width: doc.page.width - 130, font: 'Courier', size: 8 }) + 20 : 0;
        const totalHeight = msgHeight + snippetHeight + 100;

        // Add a new page only if we're not already at the top of a page and the content would overflow
        if (doc.y > 120 && doc.y + totalHeight > doc.page.height - 50) {
          doc.addPage();
          doc.y = 50;
        }

        const color = severityColor(issue.severity);
        const currentY = doc.y;

        // Finding Header
        doc.rect(50, currentY, doc.page.width - 100, 20).fill('#f8fafc');
        const seqId = (idx + 1).toString().padStart(4, '0');
        doc.fillColor(C.dark).fontSize(9).font('Helvetica-Bold').text(`AUDIT FINDING SQ-${seqId}`, 60, currentY + 6);
        doc.fillColor(color).fontSize(9).text(issue.severity, 450, currentY + 6, { align: 'right', width: 80 });
        doc.moveDown(1.5);

        // Content Layout (Split Column or Stacked)
        const contentY = doc.y;
        
        // Left side: Description & Location
        doc.fillColor(C.dark).fontSize(11).font('Helvetica-Bold').text(issue.message, 60, contentY, { width: 450 });
        doc.moveDown(0.3);
        doc.fillColor(C.muted).fontSize(9).font('Helvetica-Oblique').text(`Location: ${issue.component} | Line: ${issue.line}`, 60);
        
        // If there's a rule name, show it as a category
        if (issue.ruleName) {
          doc.moveDown(0.2);
          doc.fillColor(C.blue).fontSize(8).font('Helvetica-Bold').text(`CATEGORY: ${issue.ruleName.toUpperCase()}`);
        }

        doc.moveDown(1);

        // Code Snippet Section (Professional Box)
        if (snippet) {
          doc.fillColor('#475569').fontSize(8).font('Helvetica-Bold').text('SOURCE CONTEXT:', 60);
          doc.moveDown(0.3);
          
          const boxY = doc.y;
          doc.rect(60, boxY, doc.page.width - 120, snippetHeight).fill('#f1f5f9');
          doc.rect(60, boxY, 3, snippetHeight).fill(color); // Severity indicator line
          
          doc.fillColor('#1e293b').fontSize(8).font('Courier').text(snippet, 70, boxY + 10, { 
            width: doc.page.width - 140,
            lineGap: 2
          });
          doc.y = boxY + snippetHeight + 15;
        } else {
          doc.moveDown(1);
        }

        hr(doc, '#e2e8f0');
        doc.moveDown(1);
      });

    }


  // ── FINAL PAGE: AUDITOR RECOMMENDATIONS ──────────────────────────────────
  doc.addPage();
  doc.fillColor(C.blue).fontSize(18).font('Helvetica-Bold').text('3. Remediation Roadmap', 50, 50);
  hr(doc, C.blue);

  doc.fillColor(C.navy).fontSize(10).font('Helvetica').text(
    'Based on the automated assessment, the following actions are recommended to bring the codebase up to Enterprise Standards:', { lineGap: 3 }
  );
  doc.moveDown(1);

  const recommendations = [
    { t: 'Short-term', d: 'Eliminate all BLOCKER and CRITICAL severity issues. These represent immediate risks to system stability.' },
    { t: 'Security',   d: 'Review all vulnerabilities and ensure sensitive data is not logged, exposed, or transmitted insecurely.' },
    { t: 'Quality',    d: 'Increase unit test coverage to at least 80%. Automated tests prevent regression and improve reliability.' },
    { t: 'Technical',  d: 'Refactor high-complexity functions. Smaller, focused modules are easier to maintain and audit.' }
  ];

  recommendations.forEach(r => {
    doc.fillColor(C.blue).fontSize(11).font('Helvetica-Bold').text(`● ${r.t}: `);
    doc.fillColor(C.navy).fontSize(10).font('Helvetica').text(r.d, { align: 'justify' }).moveDown(0.8);
  });

  doc.y = 700;
  doc.fillColor(C.muted).fontSize(8).text('Disclaimer: This report is generated based on automated static analysis and should be reviewed by a lead developer.', { align: 'center' });

  // ── FOOTER ─────────────────────────────────────────────────────────────
  const totalPages = doc.bufferedPageRange().count;
  for (let i = 0; i < totalPages; i++) {
    doc.switchToPage(i);
    doc.fillColor(C.muted).fontSize(8)
      .text(`ICTAK-CQ-REPORT-${reportData.studentId} | CONFIDENTIAL | Page ${i + 1} of ${totalPages}`, 50, doc.page.height - 25, { align: 'center', lineBreak: false });
  }

  doc.end();
  return new Promise((resolve, reject) => {
    stream.on('finish', () => resolve(filename));
    stream.on('error', reject);
  });
};

module.exports = { generatePdf };



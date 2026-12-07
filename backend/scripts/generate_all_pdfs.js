require('dotenv').config();
const mongoose = require('mongoose');
const path = require('path');
const connectDB = require('../config/db');
const Report = require('../models/Report');
const { generatePdf } = require('../services/pdfService');

async function run() {
  await connectDB();
  
  console.log('🔍 Fetching all completed reports for Guide & SeqID refresh...');
  const reports = await Report.find({ status: { $in: ['done', 'scanned', 'pdf_ready'] } });
  
  console.log(`📊 Found ${reports.length} reports to process.`);
  
  for (const report of reports) {
    try {
      console.log(`📄 Generating Refined PDF for ${report.projectName} (${report.studentId})...`);
      const pdfFile = await generatePdf(report.toObject(), 'sonar');
      
      report.sonarPdfPath = pdfFile;
      report.status = 'done';
      await report.save();
      
      console.log(`✅ Success: ${pdfFile}`);
    } catch (err) {
      console.error(`❌ Failed for ${report.projectName}:`, err.message);
    }
  }
  
  console.log('✨ All Refined PDFs generated.');
  process.exit(0);
}

run();

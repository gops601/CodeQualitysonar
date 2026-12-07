const mongoose = require('mongoose');
const axios = require('axios');
const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');

// Load environment variables from the parent backend folder
dotenv.config({ path: path.join(__dirname, '../.env') });

const SONAR_HOST = process.env.SONAR_HOST || 'http://sonarqube:9000';
const SONAR_TOKEN = process.env.SONAR_TOKEN || '';
const MONGO_URI = process.env.MONGO_URI;

const authHeaders = () => ({
  Authorization: 'Basic ' + Buffer.from(`${SONAR_TOKEN}:`).toString('base64'),
});

const clearSonarQube = async () => {
  console.log('--- Clearing SonarQube Projects ---');
  try {
    const searchUrl = `${SONAR_HOST}/api/projects/search`;
    const searchRes = await axios.get(searchUrl, { headers: authHeaders() });
    const projects = searchRes.data?.components || [];
    
    if (projects.length === 0) {
      console.log('No projects found in SonarQube.');
      return;
    }

    const projectKeys = projects.map(p => p.key);
    console.log(`Found ${projectKeys.length} projects to delete:`, projectKeys);

    // SonarQube api/projects/bulk_delete expects 'projects' parameter
    const deleteUrl = `${SONAR_HOST}/api/projects/bulk_delete`;
    await axios.post(deleteUrl, null, {
      headers: authHeaders(),
      params: { projects: projectKeys.join(',') }
    });
    console.log('✅ SonarQube projects deleted successfully.');
  } catch (err) {
    console.error('❌ Error clearing SonarQube:', err.response?.data || err.message);
  }
};

const clearMongoDB = async () => {
  console.log('--- Clearing MongoDB Reports ---');
  try {
    if (!MONGO_URI) {
      throw new Error('MONGO_URI is not set in environment.');
    }
    await mongoose.connect(MONGO_URI);
    console.log('Connected to MongoDB.');

    // Load Model directly to handle mongoose buffer and delete operation
    const Report = require('../models/Report');
    const res = await Report.deleteMany({});
    console.log(`✅ Deleted ${res.deletedCount} reports from database.`);
  } catch (err) {
    console.error('❌ Error clearing MongoDB:', err.message);
  } finally {
    await mongoose.disconnect();
  }
};

const clearLocalFiles = () => {
  console.log('--- Clearing Local PDF & JSON Reports ---');
  const reportDir = process.env.REPORT_DIR || '/app/sonarReport';
  try {
    if (fs.existsSync(reportDir)) {
      const files = fs.readdirSync(reportDir);
      let count = 0;
      for (const file of files) {
        if (file.endsWith('.json') || file.endsWith('.pdf')) {
          fs.unlinkSync(path.join(reportDir, file));
          count++;
        }
      }
      console.log(`✅ Deleted ${count} report files from ${reportDir}.`);
    } else {
      console.log(`Report directory ${reportDir} does not exist.`);
    }
  } catch (err) {
    console.error('❌ Error clearing local files:', err.message);
  }
};

const run = async () => {
  await clearSonarQube();
  await clearMongoDB();
  clearLocalFiles();
  console.log('🎉 Reset complete.');
  process.exit(0);
};

run();

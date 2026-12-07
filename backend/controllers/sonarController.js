const SonarConfig = require('../models/SonarConfig');
const axios = require('axios');

const defaultExclusions = [
  '**/node_modules/**',
  '**/bower_components/**',
  '**/dist/**',
  '**/build/**',
  '**/coverage/**',
  '**/.git/**',
  '**/.github/**',
  '**/.vscode/**',
  '**/.idea/**',
  '**/venv/**',
  '**/__pycache__/**',
  '**/target/**',
  '**/bin/**',
  '**/obj/**'
];

const defaultTestInclusions = [
  '**/*.test.js',
  '**/*.spec.js',
  '**/*.test.jsx',
  '**/*.spec.jsx',
  '**/*.test.ts',
  '**/*.spec.ts',
  '**/*.test.tsx',
  '**/*.spec.tsx'
];

const getSonarConfig = async (req, res, next) => {
  try {
    let config = await SonarConfig.findOne();
    if (!config) {
      return res.json({
        sonarHost: process.env.SONAR_HOST || 'http://sonarqube:9000',
        sonarToken: process.env.SONAR_TOKEN || '',
        globalExclusions: defaultExclusions,
        testInclusions: defaultTestInclusions,
        qualityGateEnabled: false,
        minCoverage: 0,
        maxBugs: 10,
        maxVulnerabilities: 0,
        maxCodeSmells: 30,
        maxDuplicationDensity: 5.0
      });
    }
    res.json(config);
  } catch (err) {
    next(err);
  }
};

const saveSonarConfig = async (req, res, next) => {
  try {
    let config = await SonarConfig.findOne();
    const data = {
      sonarHost: req.body.sonarHost,
      sonarToken: req.body.sonarToken,
      globalExclusions: Array.isArray(req.body.globalExclusions)
        ? req.body.globalExclusions
        : (req.body.globalExclusions || '').split(',').map(s => s.trim()).filter(Boolean),
      testInclusions: Array.isArray(req.body.testInclusions)
        ? req.body.testInclusions
        : (req.body.testInclusions || '').split(',').map(s => s.trim()).filter(Boolean),
      qualityGateEnabled: !!req.body.qualityGateEnabled,
      minCoverage: Number(req.body.minCoverage || 0),
      maxBugs: Number(req.body.maxBugs || 0),
      maxVulnerabilities: Number(req.body.maxVulnerabilities || 0),
      maxCodeSmells: Number(req.body.maxCodeSmells || 0),
      maxDuplicationDensity: Number(req.body.maxDuplicationDensity || 0),
    };

    if (!config) {
      config = new SonarConfig(data);
    } else {
      Object.assign(config, data);
    }
    await config.save();
    res.json({ message: 'SonarQube configurations saved successfully', config });
  } catch (err) {
    next(err);
  }
};

const testSonarConnection = async (req, res, next) => {
  try {
    const { sonarHost, sonarToken } = req.body;
    if (!sonarHost) {
      return res.status(400).json({ success: false, message: 'SonarQube Host URL is required' });
    }

    const authHeader = 'Basic ' + Buffer.from(`${sonarToken || ''}:`).toString('base64');
    
    const response = await axios.get(`${sonarHost}/api/users/current`, {
      headers: { Authorization: authHeader },
      timeout: 15000
    });

    if (response.status === 200) {
      return res.json({
        success: true,
        message: `Connection successful! Authenticated as ${response.data.name || response.data.login || 'User'}`
      });
    } else {
      return res.status(response.status).json({
        success: false,
        message: `Unexpected response code from SonarQube: ${response.status}`
      });
    }
  } catch (err) {
    let errMsg = err.message;
    if (err.response?.data?.errors) {
      errMsg = err.response.data.errors.map(e => e.msg).join(', ');
    } else if (err.response?.status === 401) {
      errMsg = 'Unauthorized: Invalid token';
    }
    res.json({
      success: false,
      message: `Failed to connect: ${errMsg}`
    });
  }
};

module.exports = { getSonarConfig, saveSonarConfig, testSonarConnection };

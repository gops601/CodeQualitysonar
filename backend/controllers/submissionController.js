const path = require('path');
const { v4: uuidv4 } = require('uuid');
const Report = require('../models/Report');
const { runScanPipeline } = require('../services/pipeline');

// Build the clone URL based on repo type
const buildRepoUrl = ({ repoType, gitAccount, projectName, gitUsername, gitPassword }) => {
  if (repoType === 'local') {
    const base = process.env.GIT_LOCAL_HOST || 'http://localhost:3000';
    const user = process.env.GIT_LOCAL_USER;
    const token = process.env.GIT_LOCAL_TOKEN;
    return `http://${user}:${token}@${base.replace(/https?:\/\//, '')}/${gitAccount}/${projectName}.git`;
  }
  if (repoType === 'private') {
    return `https://${gitUsername}:${gitPassword}@github.com/${gitAccount}/${projectName}.git`;
  }
  if (repoType === 'public') {
    return `https://github.com/${gitAccount}/${projectName}.git`;
  }
  if (repoType === 'bitbucket_public') {
    return `https://bitbucket.org/${gitAccount}/${projectName}.git`;
  }
  if (repoType === 'bitbucket_private') {
    return `https://${gitUsername}:${gitPassword}@bitbucket.org/${gitAccount}/${projectName}.git`;
  }
};

/**
 * POST /api/submit
 * Triggers the main SonarQube analysis pipeline.
 */
exports.submitProject = async (req, res, next) => {
  try {
    const { 
      studentId, name, email, gitAccount, projectName, 
      repoType, gitUsername, gitPassword, batchNo, domain 
    } = req.body;

    if (!studentId || !name || !email || !gitAccount || !projectName || !repoType)
      return res.status(400).json({ message: 'Missing required fields' });

    if ((repoType === 'private' || repoType === 'bitbucket_private') && (!gitUsername || !gitPassword))
      return res.status(400).json({ message: 'Username and password/token required for private repositories' });

    const repoUrl = buildRepoUrl({ repoType, gitAccount, projectName, gitUsername, gitPassword });
    const sonarProjectKey = `${studentId}_${projectName}_${uuidv4().slice(0, 8)}`.toLowerCase().replace(/[^a-z0-9_\-:.]/g, '_');

    const getPublicRepoUrl = (type, acc, proj) => {
      if (type === 'public') return `https://github.com/${acc}/${proj}.git`;
      if (type === 'bitbucket_public') return `https://bitbucket.org/${acc}/${proj}.git`;
      return '[protected]';
    };

    const report = await Report.create({
      student:    req.user._id,
      studentId, name, email,
      batchNo: batchNo || req.user.batchNo,
      domain:  domain  || req.user.domain,
      gitAccount, projectName, repoType,
      gitUsername,
      gitPassword,
      repoUrl:    getPublicRepoUrl(repoType, gitAccount, projectName),
      sonarProjectKey,
      status: 'pending',
    });


    // Fire-and-forget the scan pipeline
    runScanPipeline(report._id, repoUrl, sonarProjectKey, gitPassword).catch(console.error);

    res.status(202).json({ reportId: report._id, message: 'Analysis started' });
  } catch (err) { next(err); }
};

/**
 * GET /api/status/:reportId
 * Polls the current status of the analysis.
 */
exports.getStatus = async (req, res, next) => {
  try {
    const report = await Report.findById(req.params.reportId)
      .select('status errorMessage sonarMetrics pdfPath completedAt progress');
    if (!report) return res.status(404).json({ message: 'Report not found' });
    res.json(report);
  } catch (err) { next(err); }
};

/**
 * Legacy stub (AI is now on-demand)
 */
exports.generateAi = async (req, res) => {
  res.status(200).json({ message: 'AI generation is now on-demand within the report view.' });
};

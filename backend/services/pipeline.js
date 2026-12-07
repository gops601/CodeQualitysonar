/**
 * Analysis Pipeline — Simplified for speed and precision.
 * Stage 1: git clone → sonar scan → fetch details → Save (status: done)
 */
const fs     = require('fs');
const path   = require('path');
const Report = require('../models/Report');
const SonarConfig = require('../models/SonarConfig');
const { cloneRepo, cleanup } = require('./gitService');
const sonar                  = require('./sonarService');
const gitAuditService        = require('./gitAuditService');

// ── Helpers ───────────────────────────────────────────────────────────────────
const setStatus = async (reportId, status, progress = null) => {
  const update = { status };
  if (progress) update.progress = progress;
  await Report.findByIdAndUpdate(reportId, update);
};

const setProgress = async (reportId, stage, current, total, message) => {
  await Report.findByIdAndUpdate(reportId, {
    progress: { stage, current, total, message },
  });
};

/**
 * Main Analysis Pipeline
 * Pre-Clone Audit -> Git Clone -> Post-Clone Audit -> SonarQube Scan -> Fetch Metrics -> Save -> DONE
 */
const runScanPipeline = async (reportId, repoUrl, sonarProjectKey, gitPassword = '') => {
  let cloneDir = null;
  try {
    const report = await Report.findById(reportId);
    let gitMetadata = null;

    // ════════════════════════════════════════════════════════════════
    // STEP 1: PRE-CLONE REMOTE GIT AUDIT
    // ════════════════════════════════════════════════════════════════
    await setStatus(reportId, 'cloning', {
      stage: 'cloning', current: 1, total: 7,
      message: 'Checking remote Git repository credentials & metadata...',
    });
    if (process.env.ENABLE_MALPRACTICE_AUDIT !== 'false') {
      try {
        gitMetadata = await gitAuditService.performAudit({
          gitAccount: report.gitAccount,
          projectName: report.projectName,
          repoType: report.repoType,
          gitPassword,
          studentEmail: report.email,
          studentName: report.name
        });
      } catch (auditErr) {
        console.error('Remote Git pre-audit failed:', auditErr.message);
      }
    }

    // ════════════════════════════════════════════════════════════════
    // STEP 2: CLONE REPOSITORY
    // ════════════════════════════════════════════════════════════════
    await setProgress(reportId, 'cloning', 2, 7, 'Cloning repository from Git server...');
    cloneDir = await cloneRepo(repoUrl);
    console.log(`✅ Cloned to ${cloneDir}`);

    // ════════════════════════════════════════════════════════════════
    // STEP 3: POST-CLONE LOCAL GIT AUDIT
    // ════════════════════════════════════════════════════════════════
    if (cloneDir && process.env.ENABLE_MALPRACTICE_AUDIT !== 'false') {
      await setProgress(reportId, 'cloning', 3, 7, 'Analyzing local Git commit logs...');
      try {
        const fullAudit = await gitAuditService.performAudit({
          gitAccount: report.gitAccount,
          projectName: report.projectName,
          repoType: report.repoType,
          gitPassword,
          studentEmail: report.email,
          studentName: report.name,
          cloneDir
        });
        gitMetadata = fullAudit;
      } catch (localAuditErr) {
        console.error('Local Git post-audit failed:', localAuditErr.message);
      }
    }

    // ════════════════════════════════════════════════════════════════
    // STEP 4: SONARQUBE INIT
    // ════════════════════════════════════════════════════════════════
    await setProgress(reportId, 'scanning', 4, 7, 'Initialising SonarQube quality profile...');
    await sonar.createProject(sonarProjectKey, report.projectName);
    await sonar.writeProperties(cloneDir, sonarProjectKey, report.projectName);

    // ════════════════════════════════════════════════════════════════
    // STEP 5: RUN SCANNER
    // ════════════════════════════════════════════════════════════════
    await setProgress(reportId, 'scanning', 5, 7, 'Running sonar-scanner — performing static analysis...');
    await sonar.runScanner(cloneDir);

    // ════════════════════════════════════════════════════════════════
    // STEP 6: WAIT FOR CE TASK
    // ════════════════════════════════════════════════════════════════
    await setProgress(reportId, 'scanning', 6, 7, 'Processing results on SonarQube server...');
    const qualityGate = await sonar.waitForAnalysis(sonarProjectKey, cloneDir);

    // ════════════════════════════════════════════════════════════════
    // STEP 7: FETCH METRICS & DETAILS
    // ════════════════════════════════════════════════════════════════
    await setProgress(reportId, 'scanning', 7, 7, 'Fetching final metrics and code findings...');
    const metrics   = await sonar.fetchMetrics(sonarProjectKey);
    const rawIssues = await sonar.fetchIssues(sonarProjectKey); 
    let finalQualityGate = qualityGate;
    try {
      const config = await SonarConfig.findOne();
      if (config && config.qualityGateEnabled) {
        const isFailed = 
          metrics.bugs > config.maxBugs ||
          metrics.vulnerabilities > config.maxVulnerabilities ||
          metrics.codeSmells > config.maxCodeSmells ||
          metrics.coverage < config.minCoverage ||
          metrics.duplications > config.maxDuplicationDensity;
        
        finalQualityGate = isFailed ? 'ERROR' : 'OK';
        console.log(`⚖️ Dynamic Quality Gate evaluated: ${finalQualityGate} (Bugs: ${metrics.bugs}/${config.maxBugs}, Vulnerabilities: ${metrics.vulnerabilities}/${config.maxVulnerabilities}, CodeSmells: ${metrics.codeSmells}/${config.maxCodeSmells}, Coverage: ${metrics.coverage}%/${config.minCoverage}%, Duplications: ${metrics.duplications}%/${config.maxDuplicationDensity}%)`);
      }
    } catch (configErr) {
      console.error('Failed to apply dynamic quality gate thresholds, falling back to SonarQube default:', configErr.message);
    }

    console.log(`📊 Found ${rawIssues.length} issues | Quality Gate: ${finalQualityGate}`);

    // Save raw JSON report to sonarReport/ folder
    const reportDir = process.env.REPORT_DIR || path.join(__dirname, '../sonarReport');
    const rawFile   = `${reportId}_raw.json`;
    fs.mkdirSync(reportDir, { recursive: true });
    fs.writeFileSync(
      path.join(reportDir, rawFile),
      JSON.stringify({ metrics, issues: rawIssues, qualityGate: finalQualityGate, gitMetadata }, null, 2)
    );

    // Final Persistance to Database
    await Report.findByIdAndUpdate(reportId, {
      status: 'done',
      'sonarMetrics.bugs':            metrics.bugs,
      'sonarMetrics.vulnerabilities': metrics.vulnerabilities,
      'sonarMetrics.codeSmells':      metrics.codeSmells,
      'sonarMetrics.coverage':        metrics.coverage,
      'sonarMetrics.duplications':    metrics.duplications,
      'sonarMetrics.ncloc':           metrics.ncloc,
      'sonarMetrics.complexity':      metrics.complexity,
      'sonarMetrics.qualityGate':     finalQualityGate,
      rawReportPath: rawFile,
      issues: rawIssues,
      gitMetadata,
      completedAt: new Date(),
      progress: {
        stage: 'done', current: 7, total: 7,
        message: '✅ Analysis successfully completed.',
      }
    });

    console.log(`✅ Pipeline complete for report ${reportId}`);

  } catch (err) {
    console.error(`❌ Pipeline failed for report ${reportId}:`, err.message);
    await Report.findByIdAndUpdate(reportId, {
      status: 'failed',
      errorMessage: err.message,
      progress: {
        stage: 'failed', current: 0, total: 0,
        message: `❌ Analysis failed: ${err.message}`,
      },
    });
  } finally {
    if (cloneDir) cleanup(cloneDir);
  }
};

module.exports = { runScanPipeline };


const mongoose = require('mongoose');

// ── Rich Issue Schema ─────────────────────────────────────────────────────────
const issueSchema = new mongoose.Schema({
  rule:        String,
  ruleName:    String,   // Human-readable rule name from SonarQube rules API
  ruleDesc:    String,   // Full HTML rule description
  severity:    { type: String, enum: ['BLOCKER','CRITICAL','MAJOR','MINOR','INFO'] },
  type:        { type: String, enum: ['BUG','VULNERABILITY','CODE_SMELL'] },
  component:   String,   // Relative file path
  fullKey:     String,   // Full SonarQube component key
  line:        Number,
  endLine:     Number,
  startOffset: Number,
  endOffset:   Number,
  message:     String,
  effort:      String,   // e.g. "30min"
  tags:        [String], // e.g. ["security", "brain-overload"]
  status:      String,   // OPEN | CONFIRMED | REOPENED
  codeSnippet: String,   // Actual source code lines around the issue
}, { _id: false });

// ── Progress Sub-document ─────────────────────────────────────────────────────
const progressSchema = new mongoose.Schema({
  stage:   String,  // 'cloning' | 'scanning' | 'pdf_ready'
  current: Number,  // e.g. 3
  total:   Number,  // e.g. 15
  message: String,  // e.g. "Processing results..."
}, { _id: false });

// ── Report Schema ─────────────────────────────────────────────────────────────
const reportSchema = new mongoose.Schema(
  {
    student:         { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    studentId:       { type: String, required: true },
    name:            { type: String, required: true },
    email:           { type: String, required: true },
    batchNo:         { type: String },
    domain:          { type: String },
    gitAccount:      { type: String, required: true },

    projectName:     { type: String, required: true },
    repoType:        { type: String, enum: ['public','private','local','bitbucket_public','bitbucket_private'], required: true },
    repoUrl:         String,
    gitUsername:     String,
    gitPassword:     String,
    sonarProjectKey: String,

    status: {
      type: String,
      enum: ['pending','cloning','scanning','scanned','pdf_ready','done','failed'],
      default: 'pending',
    },
    progress:    progressSchema,  // Real-time progress detail
    errorMessage: String,

    sonarMetrics: {
      bugs:            { type: Number, default: 0 },
      vulnerabilities: { type: Number, default: 0 },
      codeSmells:      { type: Number, default: 0 },
      coverage:        { type: Number, default: 0 },
      duplications:    { type: Number, default: 0 },
      ncloc:           { type: Number, default: 0 },
      complexity:      { type: Number, default: 0 },
      qualityGate:     { type: String, default: 'NONE' }, // OK | ERROR | NONE
    },

    issues:         [issueSchema],
    rawReportPath:  String,
    pdfPath:        String, // Legacy PDF path
    sonarPdfPath:   String, // Path to SonarQube PDF
    completedAt:    Date,
    gitMetadata: {
      ownerName: String,
      projectName: String,
      repoName: String,
      createdAt: Date,
      updatedAt: Date,
      isFork: Boolean,
      parentRepoUrl: String,
      collaborators: [
        {
          username: String,
          permissions: mongoose.Schema.Types.Mixed
        }
      ],
      commitsCount: Number,
      commits: [
        {
          sha: String,
          authorName: String,
          authorEmail: String,
          date: Date,
          message: String
        }
      ],
      auditSummary: {
        studentEmailMatched: Boolean,
        studentNameMatched: Boolean,
        externalContributorsCount: Number,
        isForkWarning: Boolean,
        commitFrequencyFlag: Boolean,
        repoAgeDays: Number,
        studentCommitRatio: Number,
        status: { type: String, enum: ['PASS', 'WARNING', 'FAIL'] }
      }
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Report', reportSchema);


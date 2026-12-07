const mongoose = require('mongoose');

const sonarConfigSchema = new mongoose.Schema(
  {
    sonarHost: { type: String, trim: true },
    sonarToken: { type: String, trim: true },
    globalExclusions: [{ type: String, trim: true }],
    testInclusions: [{ type: String, trim: true }],
    qualityGateEnabled: { type: Boolean, default: false },
    minCoverage: { type: Number, default: 0 },
    maxBugs: { type: Number, default: 10 },
    maxVulnerabilities: { type: Number, default: 0 },
    maxCodeSmells: { type: Number, default: 30 },
    maxDuplicationDensity: { type: Number, default: 5.0 },
  },
  { timestamps: true }
);

module.exports = mongoose.model('SonarConfig', sonarConfigSchema);

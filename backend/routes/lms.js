const express = require('express');
const router = express.Router();
const {
  getLmsConfig,
  updateLmsConfig,
  generateTrustToken,
  testLmsConnection,
  getLmsStats,
  ssoLogin,
  ssoCallback,
  ssoToken,
  getLmsPortalData
} = require('../controllers/lmsController');
const { protect, requireRole } = require('../middleware/authMiddleware');

const adminGuard = [protect, requireRole('admin')];

// Admin LMS Configuration & Stats
router.get('/config', ...adminGuard, getLmsConfig);
router.post('/config', ...adminGuard, updateLmsConfig);
router.post('/generate-trust-token', ...adminGuard, generateTrustToken);
router.post('/test-connection', ...adminGuard, testLmsConnection);
router.get('/stats', ...adminGuard, getLmsStats);

// SSO Authentication Flow
router.get('/sso-login', ssoLogin);
router.get('/sso-callback', ssoCallback);
router.get('/sso-token', ssoToken);

// Bidirectional Data Exchange Endpoint
router.get('/portal-data', getLmsPortalData);

module.exports = router;

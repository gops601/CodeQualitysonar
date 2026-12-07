const express = require('express');
const router = express.Router();
const { submitProject, getStatus, generateAi } = require('../controllers/submissionController');
const { protect, requireRole } = require('../middleware/authMiddleware');

router.post('/submit',         protect, requireRole('student'), submitProject);
router.post('/generate-ai/:reportId', protect, requireRole('student'), generateAi);
router.get('/status/:reportId', protect, getStatus);

module.exports = router;

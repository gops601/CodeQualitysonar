const express = require('express');
const router = express.Router();
const { getDashboard, getReports, getReport, downloadPdf, getActiveReport } = require('../controllers/studentController');
const { protect, requireRole } = require('../middleware/authMiddleware');

const guard = [protect, requireRole('student')];

router.get('/dashboard',      ...guard, getDashboard);
router.get('/reports',        ...guard, getReports);
router.get('/active-report',  ...guard, getActiveReport);
router.get('/reports/:id',    ...guard, getReport);
router.get('/reports/:id/pdf',...guard, downloadPdf);

module.exports = router;


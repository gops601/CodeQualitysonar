const express = require('express');
const router = express.Router();
const {
  getDashboard, getStudents, getStudentReports,
  getReport, downloadPdf, exportCsv,
  getPublicDashboard, getAllReports,
  toggleBlock, deleteStudent, registerStudent,
  createFaculty, listFaculty, updateFaculty, deleteFaculty,
  getLiveGitInfo
} = require('../controllers/facultyController');
const { protect, requireRole } = require('../middleware/authMiddleware');

const guard = [protect, requireRole('faculty')];

// Protected Faculty Routes
router.get('/dashboard',                        ...guard, getDashboard);
router.get('/public-dashboard',                 ...guard, getPublicDashboard); // Re-protected
router.get('/all-reports',                      ...guard, getAllReports);      // Re-protected
router.get('/students',                         ...guard, getStudents);
router.post('/students/register',               ...guard, registerStudent);
router.patch('/students/:id/block',             ...guard, toggleBlock);
router.delete('/students/:id',                  ...guard, deleteStudent);
router.get('/students/:studentId/reports',      ...guard, getStudentReports);
router.get('/reports/:id',                      ...guard, getReport);
router.get('/reports/:id/git-live',             ...guard, getLiveGitInfo);
router.get('/reports/:id/pdf',                  ...guard, downloadPdf);
router.get('/export',                           ...guard, exportCsv);

// Admin Faculty Management Routes
router.post('/manage',                          ...guard, createFaculty);
router.get('/manage',                           ...guard, listFaculty);
router.put('/manage/:id',                       ...guard, updateFaculty);
router.delete('/manage/:id',                    ...guard, deleteFaculty);

// Admin SonarQube Settings Routes
const { getSonarConfig, saveSonarConfig, testSonarConnection } = require('../controllers/sonarController');
router.get('/sonar-config',                     protect, requireRole('admin'), getSonarConfig);
router.post('/sonar-config',                    protect, requireRole('admin'), saveSonarConfig);
router.post('/sonar-config/test-connection',    protect, requireRole('admin'), testSonarConnection);

module.exports = router;

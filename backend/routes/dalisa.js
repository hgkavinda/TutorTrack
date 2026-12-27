const express = require('express');
const {
    getStudentOverview,
    submitAttempt,
    getTeacherTracker,
    updateSettings,
} = require('../controllers/dalisa');
const { protect, protectStudent } = require('../middleware/auth');

const router = express.Router();

// Student routes
router.get('/student/overview', protectStudent, getStudentOverview);
router.post('/student/attempts', protectStudent, submitAttempt);

// Teacher routes
router.get('/teacher/tracker', protect, getTeacherTracker);
router.put('/teacher/settings', protect, updateSettings);

module.exports = router;

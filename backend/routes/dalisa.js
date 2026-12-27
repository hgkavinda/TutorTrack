const express = require('express');
const { rateLimit, ipKeyGenerator } = require('express-rate-limit');
const {
    getStudentOverview,
    submitAttempt,
    getTeacherTracker,
    updateSettings,
} = require('../controllers/dalisa');
const { protect, protectStudent } = require('../middleware/auth');

const router = express.Router();

const dalisaAttemptLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 30,
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req) => (req.student?._id ? String(req.student._id) : ipKeyGenerator(req.ip)),
    message: { success: false, error: 'Too many practice submissions. Please slow down and try again shortly.' },
});

// Student routes
router.get('/student/overview', protectStudent, getStudentOverview);
router.post('/student/attempts', protectStudent, dalisaAttemptLimiter, submitAttempt);

// Teacher routes
router.get('/teacher/tracker', protect, getTeacherTracker);
router.put('/teacher/settings', protect, updateSettings);

module.exports = router;

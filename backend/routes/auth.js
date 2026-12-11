const express = require('express');
const { rateLimit } = require('express-rate-limit');
const {
    login,
    getMe,
    updateDetails,
    studentLogin,
    getStudentMe,
    changeStudentPassword,
    getPublicContact,
} = require('../controllers/auth');
const { protect, protectStudent } = require('../middleware/auth');

const router = express.Router();

// Protect login endpoints against brute-force password guessing
const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 15,
    skipSuccessfulRequests: true,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        success: false,
        error: 'බොහෝ වැරදි පිවිසුම් උත්සාහයන් සිදු වී ඇත. කරුණාකර මිනිත්තු 15කින් නැවත උත්සාහ කරන්න.',
    },
});

router.get('/public-contact', getPublicContact);
router.post('/login', loginLimiter, login);
router.get('/me', protect, getMe);
router.put('/change-password', protect, updateDetails);
router.post('/student/login', loginLimiter, studentLogin);
router.get('/student/me', protectStudent, getStudentMe);
router.put('/student/change-password', protectStudent, changeStudentPassword);

module.exports = router;

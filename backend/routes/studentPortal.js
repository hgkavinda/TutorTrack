const express = require('express');
const {
    getDashboard,
    getResults,
    getAttendance,
    getFees,
    getNotifications,
    getMaterials,
    getProfile,
    updateProfilePhoto,
} = require('../controllers/studentPortal');
const { protectStudent } = require('../middleware/auth');

const router = express.Router();
router.use(protectStudent);

router.get('/dashboard', getDashboard);
router.get('/results', getResults);
router.get('/attendance', getAttendance);
router.get('/fees', getFees);
router.get('/notifications', getNotifications);
router.get('/materials', getMaterials);
router.get('/profile', getProfile);
router.put('/profile/photo', updateProfilePhoto);

module.exports = router;

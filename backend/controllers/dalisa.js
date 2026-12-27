const mongoose = require('mongoose');
const asyncHandler = require('../middleware/asyncHandler');
const DalisaAttempt = require('../models/DalisaAttempt');
const DalisaSetting = require('../models/DalisaSetting');
const Student = require('../models/Student');
const Enrollment = require('../models/Enrollment');

const ALLOWED_MODE_IDS = new Set([
    'add-basic', 'sub-basic', 'mul-basic', 'mul-12', 'dir-add', 'dir-sub', 'dir-mul', 'junior-boss',
    'add-mid', 'mul-mid', 'dir-add-mid', 'dir-sub-mid', 'dir-mul-mid', 'squares-add', 'dir-div-mid', 'mid-boss',
    'ol-dir-add', 'ol-dir-sub', 'ol-dir-mul', 'ol-dir-div', 'ol-algebra', 'ol-squares', 'ol-percent', 'ol-boss',
]);
const ALLOWED_GRADES = new Set(['6', '7', '8', '9', '10', '11']);
const WEEK_KEY_REGEX = /^\d{4}-W\d{2}$/;

// Compute ISO Week key (e.g. "2026-W50") in Sri Lanka time (+05:30)
const getSriLankaWeekKey = (dateInput = new Date()) => {
    const slTime = new Date(dateInput.getTime() + 5.5 * 60 * 60 * 1000);
    const d = new Date(Date.UTC(slTime.getUTCFullYear(), slTime.getUTCMonth(), slTime.getUTCDate()));
    const dayNum = d.getUTCDay() || 7; // Monday = 1 ... Sunday = 7
    d.setUTCDate(d.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    const weekNo = Math.ceil(((d - yearStart) / 86400000 + 1) / 7);
    return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
};

const getWeeklyTarget = async () => {
    const setting = await DalisaSetting.findOne({ key: 'global' }).lean();
    return setting?.weeklyTarget || 3;
};

const getRankInfo = (xp) => {
    if (xp >= 2500) return { title: 'HGK Legend', sinhala: 'ගණිත විශිෂ්ටයා', tier: 5, nextXp: null };
    if (xp >= 1200) return { title: 'Maths Pro', sinhala: 'ගණිත ප්‍රවීණයා', tier: 4, nextXp: 2500 };
    if (xp >= 550) return { title: 'Speed Solver', sinhala: 'වේගවත් විසඳන්නා', tier: 3, nextXp: 1200 };
    if (xp >= 200) return { title: 'Quick Thinker', sinhala: 'වේගවත් චින්තකයා', tier: 2, nextXp: 550 };
    return { title: 'Starter', sinhala: 'ආරම්භකයා', tier: 1, nextXp: 200 };
};

const buildGradeLeaderboard = async (grade, weekKey, limit = 5) => {
    const attempts = await DalisaAttempt.find({ grade: String(grade), weekKey })
        .populate('student', 'fullName grade profilePhoto')
        .lean();

    const byStudent = new Map();
    attempts.forEach((a) => {
        if (!a.student) return;
        const id = String(a.student._id);
        if (!byStudent.has(id)) {
            byStudent.set(id, {
                studentId: id,
                fullName: a.student.fullName,
                profilePhoto: a.student.profilePhoto || '',
                weeklyXp: 0,
                attempts: 0,
                qualifiedCount: 0,
                totalPct: 0,
                bestTime: Infinity,
                stars: 0,
            });
        }
        const entry = byStudent.get(id);
        entry.weeklyXp += a.xpEarned || 0;
        entry.attempts += 1;
        if (a.qualified) entry.qualifiedCount += 1;
        entry.totalPct += a.percentage || 0;
        entry.stars += a.stars || 0;
        if (a.percentage >= 80 && a.timeSeconds < entry.bestTime) {
            entry.bestTime = a.timeSeconds;
        }
    });

    const ranked = Array.from(byStudent.values())
        .map((item) => ({
            ...item,
            avgPercentage: item.attempts > 0 ? Math.round(item.totalPct / item.attempts) : 0,
            bestTime: item.bestTime === Infinity ? null : item.bestTime,
        }))
        .sort((a, b) => {
            if (b.weeklyXp !== a.weeklyXp) return b.weeklyXp - a.weeklyXp;
            if (b.avgPercentage !== a.avgPercentage) return b.avgPercentage - a.avgPercentage;
            return (a.bestTime ?? 9999) - (b.bestTime ?? 9999);
        });

    return {
        top: ranked.slice(0, limit),
        allRanked: ranked,
    };
};

// @desc    Get student's Dalisa 2.0 overview (levels, weekly progress, XP, grade leaderboard)
// @route   GET /api/dalisa/student/overview
// @access  Private (Student)
exports.getStudentOverview = asyncHandler(async (req, res) => {
    const student = req.student;
    const weekKey = getSriLankaWeekKey();
    const [weeklyTarget, allAttempts, leaderboardData] = await Promise.all([
        getWeeklyTarget(),
        DalisaAttempt.find({ student: student._id }).sort('-createdAt').lean(),
        buildGradeLeaderboard(student.grade, weekKey, 5),
    ]);

    const weeklyAttempts = allAttempts.filter((a) => a.weekKey === weekKey);
    const weeklyQualified = weeklyAttempts.filter((a) => a.qualified).length;

    let totalXp = 0;
    let totalStars = 0;
    let highestPassedLevel = 0;
    const levelBests = {};

    allAttempts.forEach((a) => {
        totalXp += a.xpEarned || 0;
        if (a.passed && a.level > highestPassedLevel) {
            highestPassedLevel = a.level;
        }
        const prev = levelBests[a.level];
        if (
            !prev ||
            a.stars > prev.stars ||
            (a.stars === prev.stars && a.percentage > prev.bestPercentage) ||
            (a.stars === prev.stars &&
                a.percentage === prev.bestPercentage &&
                a.timeSeconds < prev.bestTime)
        ) {
            levelBests[a.level] = {
                bestPercentage: a.percentage,
                bestTime: a.timeSeconds,
                stars: a.stars,
                passed: a.passed || prev?.passed || false,
                attempts: (prev?.attempts || 0) + 1,
            };
        } else {
            levelBests[a.level].attempts += 1;
            if (a.passed) levelBests[a.level].passed = true;
        }
    });

    Object.values(levelBests).forEach((b) => {
        totalStars += b.stars || 0;
    });

    const myRankIndex = leaderboardData.allRanked.findIndex(
        (item) => item.studentId === String(student._id)
    );

    const leaderboard = leaderboardData.top.map((item, idx) => ({
        rankKey: `rank-${idx + 1}`,
        isMe: item.studentId === String(student._id),
        fullName: item.fullName,
        profilePhoto: item.profilePhoto,
        weeklyXp: item.weeklyXp,
        avgPercentage: item.avgPercentage,
        bestTime: item.bestTime,
    }));

    res.status(200).json({
        success: true,
        data: {
            grade: String(student.grade),
            weekKey,
            weeklyTarget,
            weeklyCompleted: weeklyQualified,
            weeklyTotalAttempts: weeklyAttempts.length,
            totalXp,
            totalStars,
            rank: getRankInfo(totalXp),
            unlockedLevel: Math.min(8, highestPassedLevel + 1),
            levelBests,
            recentAttempts: allAttempts.slice(0, 10),
            leaderboard,
            myWeeklyRank: myRankIndex >= 0 ? myRankIndex + 1 : null,
            gradeParticipants: leaderboardData.allRanked.length,
        },
    });
});

// @desc    Save a completed Dalisa attempt (server computes stars, XP, passed, qualified)
// @route   POST /api/dalisa/student/attempts
// @access  Private (Student)
exports.submitAttempt = asyncHandler(async (req, res) => {
    const student = req.student;
    const level = Number(req.body.level);
    const size = Number(req.body.size);
    const correct = Number(req.body.correct);
    const total = Number(req.body.total);
    const rawTime = Number(req.body.timeSeconds ?? 1);
    const timeSeconds = Number.isFinite(rawTime) ? Math.min(3600, Math.max(1, Math.round(rawTime))) : NaN;
    const modeId = String(req.body.modeId || '').trim();
    const modeLabel = String(req.body.modeLabel || modeId).trim().slice(0, 80);

    if (
        !Number.isInteger(level) || level < 1 || level > 12 ||
        !Number.isInteger(size) || size < 3 || size > 8 ||
        !Number.isInteger(total) || total < 1 || total > 64 ||
        !Number.isInteger(correct) || correct < 0 || correct > total ||
        !Number.isFinite(timeSeconds) ||
        !ALLOWED_MODE_IDS.has(modeId)
    ) {
        return res.status(400).json({ success: false, error: 'Invalid Dalisa attempt payload' });
    }

    const percentage = Math.round((correct / total) * 100);
    const passed = percentage >= 80;
    const qualified = percentage >= 60;

    // Server-side stars calculation
    const targetFastSeconds = total * 4.5; // ~4.5s per cell for 3-star speed
    let stars = 0;
    if (percentage >= 95 && timeSeconds <= targetFastSeconds) {
        stars = 3;
    } else if (percentage >= 80) {
        stars = 2;
    } else if (percentage >= 60) {
        stars = 1;
    }

    // Server-side XP calculation (scales with level, accuracy, and speed)
    const speedBonus = passed && timeSeconds <= targetFastSeconds ? 25 : 0;
    const xpEarned = Math.round(correct * (3 + level * 0.6) + (passed ? 20 : 0) + speedBonus);
    const weekKey = getSriLankaWeekKey();

    const attempt = await DalisaAttempt.create({
        student: student._id,
        grade: String(student.grade),
        level,
        modeId,
        modeLabel,
        size,
        correct,
        total,
        percentage,
        timeSeconds,
        stars,
        xpEarned,
        passed,
        qualified,
        weekKey,
    });

    res.status(201).json({
        success: true,
        data: attempt,
    });
});

// @desc    Teacher Dalisa Tracker (weekly completion status by student, grade/class filters)
// @route   GET /api/dalisa/teacher/tracker
// @access  Private (Teacher)
exports.getTeacherTracker = asyncHandler(async (req, res) => {
    const weekKey = String(req.query.weekKey || getSriLankaWeekKey()).trim();
    const gradeFilter = req.query.grade ? String(req.query.grade).trim() : '';
    const classId = req.query.classId ? String(req.query.classId).trim() : '';

    if (!WEEK_KEY_REGEX.test(weekKey)) {
        return res.status(400).json({ success: false, error: 'Invalid weekKey format' });
    }
    if (gradeFilter && !ALLOWED_GRADES.has(gradeFilter)) {
        return res.status(400).json({ success: false, error: 'Invalid grade filter' });
    }
    if (classId && !mongoose.isValidObjectId(classId)) {
        return res.status(400).json({ success: false, error: 'Invalid classId' });
    }

    const studentQuery = { status: 'active' };
    if (gradeFilter) studentQuery.grade = gradeFilter;

    if (classId) {
        const enrollments = await Enrollment.find({
            assignedClass: classId,
            status: 'active',
        }).select('student');
        studentQuery._id = { $in: enrollments.map((e) => e.student) };
    }

    const [weeklyTarget, students] = await Promise.all([
        getWeeklyTarget(),
        Student.find(studentQuery)
            .select('fullName studentId grade profilePhoto')
            .sort('grade fullName')
            .lean(),
    ]);

    const studentIds = students.map((s) => s._id);
    const [weekAttempts, allAttempts] = await Promise.all([
        DalisaAttempt.find({ student: { $in: studentIds }, weekKey }).lean(),
        DalisaAttempt.find({ student: { $in: studentIds } })
            .select('student level percentage xpEarned passed createdAt')
            .lean(),
    ]);

    const weekMap = new Map();
    weekAttempts.forEach((a) => {
        const key = String(a.student);
        if (!weekMap.has(key)) weekMap.set(key, []);
        weekMap.get(key).push(a);
    });

    const allMap = new Map();
    allAttempts.forEach((a) => {
        const key = String(a.student);
        if (!allMap.has(key)) allMap.set(key, { totalXp: 0, highestLevel: 0, lastPlayedAt: null });
        const entry = allMap.get(key);
        entry.totalXp += a.xpEarned || 0;
        if (a.passed && a.level > entry.highestLevel) entry.highestLevel = a.level;
        if (!entry.lastPlayedAt || new Date(a.createdAt) > new Date(entry.lastPlayedAt)) {
            entry.lastPlayedAt = a.createdAt;
        }
    });

    let completedCount = 0;
    let inProgressCount = 0;
    let notStartedCount = 0;
    let totalPctSum = 0;
    let totalPctCount = 0;

    const studentRows = students.map((s) => {
        const id = String(s._id);
        const wList = weekMap.get(id) || [];
        const allInfo = allMap.get(id) || { totalXp: 0, highestLevel: 0, lastPlayedAt: null };
        const weeklyQualified = wList.filter((a) => a.qualified).length;
        const weeklyXp = wList.reduce((sum, a) => sum + (a.xpEarned || 0), 0);
        const avgPercentage =
            wList.length > 0
                ? Math.round(wList.reduce((sum, a) => sum + a.percentage, 0) / wList.length)
                : null;

        if (avgPercentage != null) {
            totalPctSum += avgPercentage;
            totalPctCount += 1;
        }

        let status = 'Not Started';
        if (weeklyQualified >= weeklyTarget) {
            status = 'Completed';
            completedCount += 1;
        } else if (wList.length > 0) {
            status = 'In Progress';
            inProgressCount += 1;
        } else {
            notStartedCount += 1;
        }

        return {
            _id: id,
            studentId: s.studentId,
            fullName: s.fullName,
            grade: s.grade,
            profilePhoto: s.profilePhoto || '',
            weeklyAttempts: wList.length,
            weeklyQualified,
            weeklyXp,
            avgPercentage,
            highestLevel: allInfo.highestLevel,
            totalXp: allInfo.totalXp,
            rank: getRankInfo(allInfo.totalXp),
            lastPlayedAt: allInfo.lastPlayedAt,
            status,
        };
    });

    // Leaderboard for the filtered set
    const topWeekly = [...studentRows]
        .filter((r) => r.weeklyXp > 0)
        .sort((a, b) => b.weeklyXp - a.weeklyXp || (b.avgPercentage || 0) - (a.avgPercentage || 0))
        .slice(0, 5);

    res.status(200).json({
        success: true,
        data: {
            weekKey,
            weeklyTarget,
            summary: {
                totalStudents: students.length,
                completedCount,
                inProgressCount,
                notStartedCount,
                avgAccuracy: totalPctCount > 0 ? Math.round(totalPctSum / totalPctCount) : 0,
            },
            students: studentRows,
            leaderboard: topWeekly,
        },
    });
});

// @desc    Update global weekly Dalisa target
// @route   PUT /api/dalisa/teacher/settings
// @access  Private (Teacher)
exports.updateSettings = asyncHandler(async (req, res) => {
    const weeklyTarget = Number(req.body.weeklyTarget);
    if (!Number.isInteger(weeklyTarget) || weeklyTarget < 1 || weeklyTarget > 20) {
        return res.status(400).json({ success: false, error: 'Weekly target must be between 1 and 20' });
    }

    const setting = await DalisaSetting.findOneAndUpdate(
        { key: 'global' },
        { weeklyTarget, updatedBy: req.user.id },
        { upsert: true, new: true, runValidators: true }
    );

    res.status(200).json({ success: true, data: setting });
});

exports.getSriLankaWeekKey = getSriLankaWeekKey;
exports.getWeeklyTarget = getWeeklyTarget;

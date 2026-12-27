const asyncHandler = require('../middleware/asyncHandler');
const Student = require('../models/Student');
const Enrollment = require('../models/Enrollment');
const StudentRating = require('../models/StudentRating');
const Mark = require('../models/Mark');
const Exam = require('../models/Exam');
const Attendance = require('../models/Attendance');
const Announcement = require('../models/Announcement');
const Fee = require('../models/Fee');
const Material = require('../models/Material');
const ClassSession = require('../models/ClassSession');
const Teacher = require('../models/Teacher');
const DalisaAttempt = require('../models/DalisaAttempt');
const { getSriLankaWeekKey, getWeeklyTarget } = require('./dalisa');

const getActiveEnrollments = (studentId) => Enrollment.find({
    student: studentId,
    status: 'active',
}).populate('assignedClass', 'classId className grade subject location day startTime endTime feeDueRule feeDueAfterSessions feeDueDay');

const weekdayIndex = {
    Sunday: 0, Monday: 1, Tuesday: 2, Wednesday: 3,
    Thursday: 4, Friday: 5, Saturday: 6,
};

const nextScheduledDate = (day, billingMonth) => {
    if (weekdayIndex[day] === undefined) return null;
    const [year, month] = billingMonth.split('-').map(Number);
    const monthStart = new Date(year, month - 1, 1);
    const next = monthStart > new Date() ? monthStart : new Date();
    next.setHours(0, 0, 0, 0);
    const difference = (weekdayIndex[day] - next.getDay() + 7) % 7;
    next.setDate(next.getDate() + difference);
    if (next.getMonth() !== month - 1 || next.getFullYear() !== year) return null;
    return next;
};

const getPeriod = (query, defaultYear) => {
    const year = Number(query.year || defaultYear || new Date().getFullYear());
    const month = query.month ? Number(query.month) : null;
    if (month && (month < 1 || month > 12)) return null;

    const startDate = month
        ? new Date(Date.UTC(year, month - 1, 1))
        : new Date(Date.UTC(year, 0, 1));
    const endDate = month
        ? new Date(Date.UTC(year, month, 0, 23, 59, 59, 999))
        : new Date(Date.UTC(year, 11, 31, 23, 59, 59, 999));
    return { year, month, startDate, endDate };
};

const buildAttendanceSummary = async (student, period) => {
    const records = await Attendance.find({
        student: student._id,
        date: { $gte: period.startDate, $lte: period.endDate },
    })
        .populate({
            path: 'session',
            match: { status: 'Completed' },
            select: 'sessionId date status',
        })
        .populate('assignedClass', 'classId className location')
        .sort('-date')
        .lean();

    const completedRecords = records.filter((record) => record.session);
    const counts = { Present: 0, Absent: 0 };
    completedRecords.forEach((record) => {
        const simpleStatus = record.status === 'Present' || record.status === 'Late' ? 'Present' : 'Absent';
        counts[simpleStatus] += 1;
        record.status = simpleStatus;
    });
    const countedSessions = completedRecords.length;
    const attendanceRate = countedSessions > 0
        ? Number(((counts.Present / countedSessions) * 100).toFixed(1))
        : 0;

    return {
        period,
        totalEligibleSessions: completedRecords.length,
        countedSessions,
        counts,
        attendanceRate,
        history: completedRecords,
    };
};

const buildFeeSummary = (invoices) => invoices.reduce((summary, invoice) => {
    summary.total += invoice.amount;
    summary.paid += invoice.paidAmount;
    summary.outstanding += invoice.balance;
    summary.counts[invoice.status] += 1;
    return summary;
}, {
    total: 0,
    paid: 0,
    outstanding: 0,
    counts: { Paid: 0, Unpaid: 0, Waived: 0 },
});

exports.getDashboard = asyncHandler(async (req, res) => {
    const student = req.student;
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth() + 1;
    const currentBillingMonth = `${currentYear}-${String(currentMonth).padStart(2, '0')}`;
    const period = getPeriod({ year: currentYear, month: currentMonth }, currentYear);
    const enrollments = await getActiveEnrollments(student._id);
    const classIds = enrollments.map((item) => item.assignedClass?._id).filter(Boolean);
    const publishedExams = await Exam.find({
        status: 'Published',
        grade: student.grade,
        academicYear: student.academicYear,
    }).select('_id');

    const weekKey = getSriLankaWeekKey();
    const [ratings, latestResults, attendance, announcements, feeInvoices, materials, totalMaterialsCount, dalisaWeeklyCompleted, dalisaWeeklyTarget] = await Promise.all([
        StudentRating.find({
            student: student._id,
            academicYear: student.academicYear,
        })
            .populate('latestExam', 'examId name type examDate')
            .sort('subject'),
        Mark.find({
            student: student._id,
            exam: { $in: publishedExams.map((exam) => exam._id) },
        })
            .populate('exam', 'examId name type subject grade examDate totalMarks academicYear')
            .lean(),
        buildAttendanceSummary(student, period),
        Announcement.find({
            $or: [
                { targetClass: null },
                { targetClass: { $in: classIds } },
            ],
        })
            .populate('targetClass', 'className')
            .sort('-createdAt')
            .limit(5),
        Fee.find({
            student: student._id,
            billingMonth: { $regex: `^${student.academicYear}-` },
        }).sort('-billingMonth'),
        Material.find({
            assignedClass: { $in: classIds },
        })
            .populate('assignedClass', 'className')
            .sort('-createdAt')
            .limit(6),
        Material.countDocuments({
            assignedClass: { $in: classIds },
        }),
        DalisaAttempt.countDocuments({
            student: student._id,
            weekKey,
            qualified: true,
        }),
        getWeeklyTarget(),
    ]);

    const sortedYearMarks = latestResults
        .filter((m) => m.exam)
        .sort((a, b) => new Date(b.exam.examDate) - new Date(a.exam.examDate));
    const completedYearMarks = sortedYearMarks.filter((m) => m.resultStatus === 'Completed');
    const examAverage = completedYearMarks.length > 0
        ? Math.round(
            completedYearMarks.reduce((sum, m) => sum + Number(m.percentage || 0), 0) / completedYearMarks.length
        )
        : null;
    const latestCompleted = completedYearMarks[0] || null;
    const previousCompleted = completedYearMarks[1] || null;
    const vsLastExam = latestCompleted && previousCompleted
        ? Math.round(Number(latestCompleted.percentage || 0) - Number(previousCompleted.percentage || 0))
        : null;

    const feeSummary = buildFeeSummary(feeInvoices);
    const currentMonthInvoices = feeInvoices.filter((inv) => inv.billingMonth === currentBillingMonth);
    const currentMonthUnpaid = currentMonthInvoices.find((inv) => inv.status === 'Unpaid');
    const currentMonthFee = currentMonthUnpaid || currentMonthInvoices[0] || null;

    res.status(200).json({
        success: true,
        data: {
            student,
            classes: enrollments.map((item) => item.assignedClass),
            ratings,
            latestResults: sortedYearMarks.slice(0, 5),
            examSummary: {
                count: completedYearMarks.length,
                averagePercentage: examAverage,
                latestPercentage: latestCompleted ? Math.round(Number(latestCompleted.percentage || 0)) : null,
                vsLastExam,
            },
            attendance,
            announcements,
            materials,
            totalMaterialsCount,
            dalisaWeekly: {
                weekKey,
                completed: dalisaWeeklyCompleted,
                target: dalisaWeeklyTarget,
            },
            fees: {
                ...feeSummary,
                currentBillingMonth,
                currentMonthStatus: currentMonthFee ? currentMonthFee.status : 'None',
                currentMonthAmount: currentMonthFee ? (currentMonthFee.balance || currentMonthFee.amount) : 0,
            },
        },
    });
});

exports.getNotifications = asyncHandler(async (req, res) => {
    const enrollments = await getActiveEnrollments(req.student._id);
    const classIds = enrollments.map((item) => item.assignedClass?._id).filter(Boolean);

    const announcements = await Announcement.find({
        $or: [
            { targetClass: null },
            { targetClass: { $in: classIds } },
        ],
    })
        .populate('targetClass', 'className')
        .sort('-createdAt')
        .limit(10);

    res.status(200).json({
        success: true,
        data: announcements,
    });
});

exports.getMaterials = asyncHandler(async (req, res) => {
    const enrollments = await getActiveEnrollments(req.student._id);
    const classIds = enrollments.map((item) => item.assignedClass?._id).filter(Boolean);

    const materials = await Material.find({
        assignedClass: { $in: classIds },
    })
        .populate('assignedClass', 'className')
        .sort('-createdAt');

    res.status(200).json({
        success: true,
        count: materials.length,
        data: materials,
    });
});

exports.getProfile = asyncHandler(async (req, res) => {
    const [student, enrollments, teacher] = await Promise.all([
        Student.findById(req.student._id).select('-password'),
        getActiveEnrollments(req.student._id),
        Teacher.findOne().select('name phoneNumber'),
    ]);

    res.status(200).json({
        success: true,
        data: {
            student,
            classes: enrollments.map((item) => item.assignedClass),
            teacherContact: {
                name: teacher?.name || 'Sir HG Kavinda',
                phoneNumber: teacher?.phoneNumber || '',
            },
        },
    });
});

exports.updateProfilePhoto = asyncHandler(async (req, res) => {
    const rawPhoto = typeof req.body.profilePhoto === 'string' ? req.body.profilePhoto.trim() : '';

    if (rawPhoto) {
        const isValidDataUrl = /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(rawPhoto);
        if (!isValidDataUrl) {
            return res.status(400).json({
                success: false,
                error: 'Invalid image format. Please upload a JPG, PNG, or WebP photo.',
            });
        }
        if (rawPhoto.length > 250000) {
            return res.status(400).json({
                success: false,
                error: 'Image is too large after compression. Please try a smaller photo.',
            });
        }
    }

    const updated = await Student.findByIdAndUpdate(
        req.student._id,
        { profilePhoto: rawPhoto },
        { new: true }
    ).select('profilePhoto');

    res.status(200).json({
        success: true,
        data: { profilePhoto: updated?.profilePhoto || '' },
        message: rawPhoto ? 'Profile photo updated' : 'Profile photo removed',
    });
});

exports.getResults = asyncHandler(async (req, res) => {
    const year = Number(req.query.year || req.student.academicYear);
    const publishedExams = await Exam.find({
        status: 'Published',
        grade: req.student.grade,
        academicYear: year,
    }).select('_id');

    const results = await Mark.find({
        student: req.student._id,
        exam: { $in: publishedExams.map((exam) => exam._id) },
    })
        .populate('exam', 'examId name type subject grade examDate totalMarks academicYear weight')
        .sort('-createdAt');
    const ratings = await StudentRating.find({
        student: req.student._id,
        academicYear: year,
    })
        .populate('latestExam', 'examId name type examDate')
        .sort('subject');

    res.status(200).json({ success: true, data: { year, ratings, results } });
});

exports.getAttendance = asyncHandler(async (req, res) => {
    const period = getPeriod(req.query, req.student.academicYear);
    if (!period) {
        return res.status(400).json({ success: false, error: 'Please provide a valid report period' });
    }

    const [summary, enrollments] = await Promise.all([
        buildAttendanceSummary(req.student, period),
        getActiveEnrollments(req.student._id),
    ]);
    res.status(200).json({
        success: true,
        data: {
            ...summary,
            enrolledClasses: enrollments.map((item) => item.assignedClass).filter(Boolean),
        },
    });
});

exports.getFees = asyncHandler(async (req, res) => {
    const query = { student: req.student._id };
    if (req.query.year) query.billingMonth = { $regex: `^${Number(req.query.year)}-` };
    if (req.query.billingMonth) query.billingMonth = req.query.billingMonth;

    const invoices = await Fee.find(query)
        .populate('assignedClass', 'classId className location grade day startTime feeDueRule feeDueAfterSessions feeDueDay')
        .sort('-billingMonth')
        .lean();
    const invoicesWithProgress = await Promise.all(invoices.map(async (invoice) => {
        const [year, month] = invoice.billingMonth.split('-').map(Number);
        const start = new Date(Date.UTC(year, month - 1, 1));
        const end = new Date(Date.UTC(year, month, 1));
        const completedSessions = await ClassSession.countDocuments({
            assignedClass: invoice.assignedClass?._id,
            status: 'Completed',
            date: { $gte: start, $lt: end },
        });
        const target = invoice.assignedClass?.feeDueAfterSessions || 4;
        return {
            ...invoice,
            paymentProgress: {
                rule: invoice.assignedClass?.feeDueRule || 'AfterSessions',
                completedSessions,
                targetSessions: target,
                sessionsRemaining: Math.max(0, target - completedSessions),
                nextClassDate: nextScheduledDate(invoice.assignedClass?.day, invoice.billingMonth),
            },
        };
    }));

    res.status(200).json({
        success: true,
        data: {
            invoices: invoicesWithProgress,
            summary: buildFeeSummary(invoicesWithProgress),
        },
    });
});

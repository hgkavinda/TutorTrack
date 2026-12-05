import { useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import api from '../api/client';

const GRADES = ['6', '7', '8', '9', '10', '11'];
const EXAM_TYPES = [
    'Weekly Test',
    'Monthly Exam',
    'Term Exam',
    'Model Paper',
    'Revision Test',
    'Assignment',
];

const currentYear = new Date().getFullYear();

const getLocalToday = () => {
    const now = new Date();
    const offset = now.getTimezoneOffset();
    return new Date(now.getTime() - offset * 60000).toISOString().slice(0, 10);
};

const getOLGrade = (marks, totalMarks) => {
    if (marks === '' || marks == null || !totalMarks) return null;
    const pct = (Number(marks) / Number(totalMarks)) * 100;
    if (!Number.isFinite(pct)) return null;
    if (pct >= 75) return { grade: 'A', cls: 'border-emerald-200 bg-emerald-50 text-emerald-700', pct: Math.round(pct) };
    if (pct >= 65) return { grade: 'B', cls: 'border-blue-200 bg-blue-50 text-blue-700', pct: Math.round(pct) };
    if (pct >= 50) return { grade: 'C', cls: 'border-amber-200 bg-amber-50 text-amber-800', pct: Math.round(pct) };
    if (pct >= 35) return { grade: 'S', cls: 'border-orange-200 bg-orange-50 text-orange-800', pct: Math.round(pct) };
    return { grade: 'F', cls: 'border-rose-200 bg-rose-50 text-rose-700', pct: Math.round(pct) };
};

const focusNextMark = (event) => {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    const inputs = Array.from(
        document.querySelectorAll('[data-mark-input="true"]:not(:disabled)')
    );
    const index = inputs.indexOf(event.currentTarget);
    if (index >= 0 && inputs[index + 1]) inputs[index + 1].focus();
};

const initialExam = () => ({
    name: '',
    type: 'Monthly Exam',
    grade: '10',
    subject: 'Mathematics',
    examDate: getLocalToday(),
    totalMarks: 100,
    academicYear: currentYear,
});

const Marks = () => {
    const [exams, setExams] = useState([]);
    const [selectedExamId, setSelectedExamId] = useState('');
    const [selectedExam, setSelectedExam] = useState(null);
    const [roster, setRoster] = useState([]);
    const [showCreate, setShowCreate] = useState(false);
    const [examForm, setExamForm] = useState(initialExam);
    const [classFilter, setClassFilter] = useState('');
    const [search, setSearch] = useState('');
    const [openRemarkId, setOpenRemarkId] = useState(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [message, setMessage] = useState('');

    const yearOptions = useMemo(() => [currentYear - 1, currentYear, currentYear + 1], []);

    const openExam = useCallback(async (examId, keepMessage = false) => {
        setSelectedExamId(examId);
        setClassFilter('');
        setSearch('');
        setOpenRemarkId(null);
        setError('');
        if (!keepMessage) setMessage('');
        if (!examId) {
            setSelectedExam(null);
            setRoster([]);
            return;
        }

        setLoading(true);
        try {
            const response = await api.get(`/marks/exams/${examId}`);
            setSelectedExam(response.data.data.exam);
            setRoster(
                (response.data.data.roster || []).map((item) => ({
                    ...item,
                    result: {
                        resultStatus: item.result.resultStatus || 'Pending',
                        marksObtained: item.result.marksObtained ?? '',
                        remarks: item.result.remarks || '',
                        percentage: item.result.percentage,
                        performanceGrade: item.result.performanceGrade,
                        gradeRank: item.result.gradeRank,
                        cohortSize: item.result.cohortSize,
                        percentile: item.result.percentile,
                        overallRating: item.result.overallRating,
                        ratingGrade: item.result.ratingGrade,
                        ratingChange: item.result.ratingChange,
                        ratingStatus: item.result.ratingStatus,
                    },
                }))
            );
        } catch (requestError) {
            setError(requestError.response?.data?.error || 'Failed to load exam roster');
        } finally {
            setLoading(false);
        }
    }, []);

    const loadExams = useCallback(
        async (autoOpenFirst = false) => {
            try {
                const response = await api.get('/marks/exams');
                const loaded = response.data.data || [];
                setExams(loaded);
                if (autoOpenFirst && loaded.length > 0) {
                    await openExam(loaded[0]._id);
                }
            } catch {
                setError('Failed to load exams');
            } finally {
                setLoading(false);
            }
        },
        [openExam]
    );

    useEffect(() => {
        loadExams(true);
    }, [loadExams]);

    const createExam = async (event) => {
        event.preventDefault();
        if (saving) return;
        setSaving(true);
        setError('');
        try {
            const response = await api.post('/marks/exams', examForm);
            setShowCreate(false);
            setExamForm(initialExam());
            await loadExams(false);
            await openExam(response.data.data._id, true);
            setMessage('විභාගය සාදන ලදී! දැන් ලකුණු ඇතුළත් කර Draft ලෙස සුරකින්න හෝ Publish කරන්න.');
        } catch (requestError) {
            setError(requestError.response?.data?.error || 'Failed to create exam');
        } finally {
            setSaving(false);
        }
    };

    const updateResult = (studentId, updates) => {
        setRoster((current) =>
            current.map((item) =>
                item.student._id === studentId
                    ? { ...item, result: { ...item.result, ...updates } }
                    : item
            )
        );
        setMessage('');
    };

    const handleMarkChange = (studentId, rawVal) => {
        if (rawVal === '') {
            updateResult(studentId, { marksObtained: '', resultStatus: 'Pending' });
            return;
        }
        const num = Number(rawVal);
        const max = Number(selectedExam?.totalMarks || 100);
        if (Number.isNaN(num) || num < 0) return;
        const clamped = num > max ? String(max) : rawVal;
        updateResult(studentId, { marksObtained: clamped, resultStatus: 'Completed' });
    };

    const toggleAbsent = (studentId, currentStatus) => {
        if (currentStatus === 'Absent') {
            updateResult(studentId, { resultStatus: 'Pending', marksObtained: '' });
        } else {
            updateResult(studentId, { resultStatus: 'Absent', marksObtained: '' });
        }
    };

    const buildResults = () =>
        roster.map((item) => ({
            student: item.student._id,
            resultStatus: item.result.resultStatus,
            marksObtained:
                item.result.resultStatus === 'Completed' ? Number(item.result.marksObtained) : null,
            remarks: item.result.remarks,
        }));

    const saveDraft = async (showSuccess = true) => {
        if (!selectedExam) return false;
        setSaving(true);
        setError('');
        setMessage('');
        try {
            await api.put(`/marks/exams/${selectedExam._id}/results`, {
                results: buildResults(),
            });
            await openExam(selectedExam._id, true);
            if (showSuccess) setMessage('Draft ලකුණු සාර්ථකව සුරකින ලදී! (Draft results saved)');
            return true;
        } catch (requestError) {
            setError(requestError.response?.data?.error || 'Failed to save draft results');
            return false;
        } finally {
            setSaving(false);
        }
    };

    const publishExam = async () => {
        if (
            !window.confirm(
                'මෙම විභාගයේ ප්‍රතිඵල Publish කරන්නද? Publish කළ පසු සිසුන්ට ඔවුන්ගේ ලකුණු සහ ස්ථාන දිස්වේ.'
            )
        )
            return;
        const saved = await saveDraft(false);
        if (!saved) return;

        setSaving(true);
        setError('');
        try {
            const response = await api.post(`/marks/exams/${selectedExam._id}/publish`);
            await loadExams(false);
            await openExam(selectedExam._id, true);
            setMessage(
                `ප්‍රතිඵල සාර්ථකව Publish කරන ලදී! (සිසුන් ${response.data.data.ratedStudents} දෙනෙකුගේ ස්ථාන ගණනය කෙරිණි)`
            );
        } catch (requestError) {
            setError(requestError.response?.data?.error || 'Failed to publish exam');
        } finally {
            setSaving(false);
        }
    };

    const availableClasses = useMemo(() => {
        const byId = new Map();
        roster.forEach((item) =>
            item.assignedClasses.forEach((classItem) => {
                if (classItem) byId.set(classItem._id, classItem);
            })
        );
        return [...byId.values()];
    }, [roster]);

    const visibleRoster = useMemo(() => {
        const q = search.trim().toLowerCase();
        return roster.filter((item) => {
            const matchesClass =
                !classFilter ||
                item.assignedClasses.some((classItem) => classItem?._id === classFilter);
            const matchesQuery =
                !q ||
                String(item.student?.fullName || '').toLowerCase().includes(q) ||
                String(item.student?.studentId || '').toLowerCase().includes(q);
            return matchesClass && matchesQuery;
        });
    }, [roster, classFilter, search]);

    const completedCount = roster.filter((item) => item.result.resultStatus === 'Completed').length;
    const absentCount = roster.filter(
        (item) => item.result.resultStatus === 'Absent' || item.result.resultStatus === 'Excused'
    ).length;
    const pendingCount = roster.filter((item) => item.result.resultStatus === 'Pending').length;
    const isPublished = selectedExam?.status === 'Published';

    const completedMarks = roster
        .filter((item) => item.result.resultStatus === 'Completed' && item.result.marksObtained !== '')
        .map((item) => Number(item.result.marksObtained));
    const classAveragePct =
        completedMarks.length > 0 && selectedExam?.totalMarks
            ? Math.round(
                  (completedMarks.reduce((sum, m) => sum + m, 0) /
                      completedMarks.length /
                      Number(selectedExam.totalMarks)) *
                      100
              )
            : 0;
    const highestMark = completedMarks.length > 0 ? Math.max(...completedMarks) : 0;

    return (
        <div className="animate-fade-in space-y-5">
            {/* Clean Borderless Header */}
            <div className="flex flex-wrap items-end justify-between gap-3 px-0.5">
                <div>
                    <p className="page-eyebrow">ප්‍රගති ඇගයීම · Exam Marks</p>
                    <h1 className="page-title mt-0.5">විභාග ලකුණු</h1>
                    <p className="page-copy mt-1">
                        විභාග සාදන්න, ලකුණු ඇතුළත් කර සිසුන්ට publish කරන්න.
                    </p>
                </div>
                <button
                    type="button"
                    onClick={() => setShowCreate(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2.5 text-xs sm:text-sm font-bold text-white shadow-sm transition hover:bg-blue-700 active:scale-95 whitespace-nowrap"
                >
                    <span>+ Create Exam</span>
                </button>
            </div>

            {error && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs sm:text-sm font-semibold text-rose-700">
                    {error}
                </div>
            )}
            {message && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs sm:text-sm font-semibold text-emerald-700">
                    ✓ {message}
                </div>
            )}

            {/* Exam Selector */}
            <div className="app-card p-3.5 sm:p-4">
                <label className="mb-1 block text-xs font-bold text-slate-600">
                    විභාගය තෝරන්න · Select Exam ({exams.length})
                </label>
                <select
                    value={selectedExamId}
                    onChange={(event) => openExam(event.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-semibold text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                >
                    <option value="">විභාගයක් තෝරන්න (Select an exam)</option>
                    {exams.map((exam) => (
                        <option key={exam._id} value={exam._id}>
                            {exam.name} · Gr {exam.grade} ({exam.status})
                        </option>
                    ))}
                </select>
            </div>

            {loading && (
                <div className="app-card p-10 text-center text-xs font-semibold text-slate-500">
                    විභාග විස්තර ලබාගනිමින් පවතී...
                </div>
            )}

            {selectedExam && !loading && (
                <>
                    {/* Unified Exam Info & Progress Card */}
                    <section className="app-card overflow-hidden">
                        <div className="flex flex-col justify-between gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:p-5">
                            <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                    <h2 className="text-base sm:text-lg font-bold text-slate-900">
                                        {selectedExam.name}
                                    </h2>
                                    <span
                                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                                            isPublished
                                                ? 'border-blue-200 bg-blue-50 text-blue-700'
                                                : 'border-amber-200 bg-amber-50 text-amber-800'
                                        }`}
                                    >
                                        {selectedExam.status}
                                    </span>
                                </div>
                                <p className="mt-0.5 text-xs font-medium text-slate-500">
                                    Grade {selectedExam.grade} · {selectedExam.subject} · {selectedExam.type} ·
                                    Total {selectedExam.totalMarks} marks
                                </p>
                            </div>
                        </div>

                        {isPublished ? (
                            <div className="grid grid-cols-3 divide-x divide-slate-100 text-center">
                                <div className="bg-blue-50/40 p-3 sm:p-3.5">
                                    <p className="text-xl font-black text-blue-700 leading-none">
                                        {classAveragePct}%
                                    </p>
                                    <p className="mt-1 text-[11px] font-bold text-blue-800">Class Average</p>
                                </div>
                                <div className="bg-emerald-50/40 p-3 sm:p-3.5">
                                    <p className="text-xl font-black text-emerald-700 leading-none">
                                        {completedMarks.length > 0
                                            ? `${highestMark}/${selectedExam.totalMarks}`
                                            : '—'}
                                    </p>
                                    <p className="mt-1 text-[11px] font-bold text-emerald-800">Highest</p>
                                </div>
                                <div className="bg-slate-50/60 p-3 sm:p-3.5">
                                    <p className="text-xl font-black text-slate-800 leading-none">
                                        {completedCount}
                                    </p>
                                    <p className="mt-1 text-[11px] font-bold text-slate-500">Students</p>
                                </div>
                            </div>
                        ) : (
                            <div className="grid grid-cols-3 divide-x divide-slate-100 text-center">
                                <div className="bg-emerald-50/40 p-3 sm:p-3.5">
                                    <p className="text-xl font-black text-emerald-700 leading-none">
                                        {completedCount}
                                    </p>
                                    <p className="mt-1 text-[11px] font-bold text-emerald-800">Completed</p>
                                </div>
                                <div className="bg-amber-50/40 p-3 sm:p-3.5">
                                    <p className="text-xl font-black text-amber-700 leading-none">
                                        {pendingCount}
                                    </p>
                                    <p className="mt-1 text-[11px] font-bold text-amber-800">Pending</p>
                                </div>
                                <div className="bg-slate-50/60 p-3 sm:p-3.5">
                                    <p className="text-xl font-black text-slate-700 leading-none">
                                        {absentCount}
                                    </p>
                                    <p className="mt-1 text-[11px] font-bold text-slate-500">Absent / Exc.</p>
                                </div>
                            </div>
                        )}

                        <div
                            className={`border-t px-4 py-2.5 text-xs font-medium sm:px-5 ${
                                isPublished
                                    ? 'border-slate-100 bg-slate-50/70 text-slate-600'
                                    : 'border-blue-100 bg-blue-50/50 text-blue-800'
                            }`}
                        >
                            {isPublished
                                ? '🔒 මෙම විභාගය Publish කර අවසන් (ලකුණු වෙනස් කළ නොහැක). අලුත් විභාගයක් සාදා ලකුණු දැමීමට "+ Create Exam" ඔබන්න.'
                                : '✏️ ලකුණු type කරන්න (auto Completed වේ) → අවසානයේ Save Draft හෝ Publish Results ඔබන්න.'}
                        </div>
                    </section>

                    {/* Marks Roster Card */}
                    <div className="app-card overflow-hidden">
                        {/* Quick Search & Class Filter */}
                        {roster.length > 0 && (
                            <div className="flex flex-col gap-2.5 border-b border-slate-100 bg-slate-50/70 p-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                                <input
                                    type="search"
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    placeholder="නම හෝ ID සොයන්න... (Search)"
                                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 sm:max-w-xs"
                                />
                                {availableClasses.length > 1 && (
                                    <select
                                        value={classFilter}
                                        onChange={(event) => setClassFilter(event.target.value)}
                                        className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs sm:text-sm font-semibold text-slate-800"
                                    >
                                        <option value="">All Grade {selectedExam.grade} classes</option>
                                        {availableClasses.map((classItem) => (
                                            <option key={classItem._id} value={classItem._id}>
                                                {classItem.className}
                                            </option>
                                        ))}
                                    </select>
                                )}
                            </div>
                        )}

                        {visibleRoster.length === 0 ? (
                            <div className="p-10 text-center text-sm font-medium text-slate-500">
                                මෙම ශ්‍රේණිය සඳහා සුදුසු සිසුන් හමු නොවීය (No eligible students found).
                            </div>
                        ) : (
                            <>
                                {/* Mobile Compact Marks Entry List (Zero Horizontal Scroll!) */}
                                <div className="divide-y divide-slate-100 md:hidden">
                                    {visibleRoster.map((item) => {
                                        const isAbsent = item.result.resultStatus === 'Absent';
                                        const gradeInfo =
                                            item.result.resultStatus === 'Completed'
                                                ? getOLGrade(item.result.marksObtained, selectedExam.totalMarks)
                                                : null;
                                        const isRemarkOpen = openRemarkId === item.student._id;
                                        const hasRemark = Boolean(String(item.result.remarks || '').trim());

                                        return (
                                            <div key={item.student._id} className="px-3.5 py-3">
                                                <div className="flex items-center justify-between gap-2">
                                                    <div className="min-w-0 flex-1">
                                                        <p className="truncate text-sm font-bold text-slate-900 leading-snug">
                                                            {item.student.fullName}
                                                        </p>
                                                        <p className="truncate text-[11px] font-medium text-slate-500">
                                                            {item.student.studentId}
                                                            {isPublished &&
                                                                item.result.gradeRank &&
                                                                ` · Rank ${item.result.gradeRank}/${item.result.cohortSize}`}
                                                        </p>
                                                    </div>

                                                    {isPublished ? (
                                                        <div className="flex items-center gap-1.5 shrink-0">
                                                            {item.result.resultStatus === 'Completed' && gradeInfo ? (
                                                                <span
                                                                    className={`rounded-xl border px-2.5 py-1 text-xs font-black ${gradeInfo.cls}`}
                                                                >
                                                                    {item.result.marksObtained}/{selectedExam.totalMarks} ·{' '}
                                                                    {gradeInfo.grade}
                                                                </span>
                                                            ) : (
                                                                <span className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-bold text-slate-500">
                                                                    {item.result.resultStatus}
                                                                </span>
                                                            )}
                                                        </div>
                                                    ) : (
                                                        <div className="flex items-center gap-1.5 shrink-0">
                                                            <div className="relative">
                                                                <input
                                                                    data-mark-input="true"
                                                                    type="number"
                                                                    inputMode="numeric"
                                                                    min="0"
                                                                    max={selectedExam.totalMarks}
                                                                    disabled={isAbsent}
                                                                    value={item.result.marksObtained}
                                                                    onChange={(e) =>
                                                                        handleMarkChange(
                                                                            item.student._id,
                                                                            e.target.value
                                                                        )
                                                                    }
                                                                    onKeyDown={focusNextMark}
                                                                    placeholder="0–100"
                                                                    className="w-20 rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-center text-sm font-extrabold text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 disabled:bg-slate-100 disabled:text-slate-400"
                                                                />
                                                            </div>
                                                            {gradeInfo && (
                                                                <span
                                                                    className={`flex h-9 w-8 items-center justify-center rounded-xl border text-xs font-black ${gradeInfo.cls}`}
                                                                >
                                                                    {gradeInfo.grade}
                                                                </span>
                                                            )}
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    toggleAbsent(
                                                                        item.student._id,
                                                                        item.result.resultStatus
                                                                    )
                                                                }
                                                                className={`h-9 rounded-xl border px-2.5 text-[11px] font-extrabold transition ${
                                                                    isAbsent
                                                                        ? 'border-rose-600 bg-rose-600 text-white'
                                                                        : 'border-slate-200 bg-white text-slate-500'
                                                                }`}
                                                            >
                                                                AB
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    setOpenRemarkId(
                                                                        isRemarkOpen ? null : item.student._id
                                                                    )
                                                                }
                                                                title="Teacher's Note"
                                                                className={`flex h-9 w-9 items-center justify-center rounded-xl border text-xs transition ${
                                                                    isRemarkOpen || hasRemark
                                                                        ? 'border-blue-200 bg-blue-50 text-blue-700'
                                                                        : 'border-slate-200 bg-slate-50 text-slate-400'
                                                                }`}
                                                            >
                                                                📝
                                                            </button>
                                                        </div>
                                                    )}
                                                </div>

                                                {isPublished && hasRemark && (
                                                    <p className="mt-1.5 rounded-lg bg-slate-50 px-2.5 py-1.5 text-[11px] font-medium text-slate-600">
                                                        💬 {item.result.remarks}
                                                    </p>
                                                )}

                                                {isRemarkOpen && !isPublished && (
                                                    <input
                                                        autoFocus
                                                        value={item.result.remarks}
                                                        onChange={(e) =>
                                                            updateResult(item.student._id, {
                                                                remarks: e.target.value,
                                                            })
                                                        }
                                                        placeholder="ගුරුතුමාගේ සටහන... (Teacher's note)"
                                                        className="mt-2 w-full rounded-xl border border-blue-200 bg-blue-50/30 px-3 py-1.5 text-xs font-medium text-slate-800 focus:border-blue-500 focus:bg-white focus:outline-none"
                                                    />
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>

                                {/* Desktop Clean Table */}
                                <div className="hidden overflow-x-auto md:block">
                                    <table className="w-full min-w-[820px] border-collapse text-left">
                                        <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold text-slate-600">
                                            <tr>
                                                <th className="px-5 py-3">Student</th>
                                                <th className="px-4 py-3">Marks / {selectedExam.totalMarks}</th>
                                                <th className="px-4 py-3">Grade</th>
                                                <th className="px-4 py-3">Status</th>
                                                <th className="px-4 py-3">Teacher&apos;s Note</th>
                                                {isPublished && <th className="px-4 py-3 text-right">Rank</th>}
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100">
                                            {visibleRoster.map((item) => {
                                                const isAbsent =
                                                    item.result.resultStatus === 'Absent' ||
                                                    item.result.resultStatus === 'Excused';
                                                const gradeInfo =
                                                    item.result.resultStatus === 'Completed'
                                                        ? getOLGrade(
                                                              item.result.marksObtained,
                                                              selectedExam.totalMarks
                                                          )
                                                        : null;
                                                return (
                                                    <tr key={item.student._id} className="hover:bg-slate-50/60">
                                                        <td className="px-5 py-3">
                                                            <p className="text-sm font-bold text-slate-900">
                                                                {item.student.fullName}
                                                            </p>
                                                            <p className="font-mono text-xs text-slate-500">
                                                                {item.student.studentId}
                                                            </p>
                                                        </td>
                                                        <td className="px-4 py-3">
                                                            {isPublished ? (
                                                                <span className="text-sm font-black text-slate-900">
                                                                    {item.result.resultStatus === 'Completed'
                                                                        ? `${item.result.marksObtained}/${selectedExam.totalMarks}`
                                                                        : '—'}
                                                                </span>
                                                            ) : (
                                                                <input
                                                                    data-mark-input="true"
                                                                    type="number"
                                                                    min="0"
                                                                    max={selectedExam.totalMarks}
                                                                    disabled={isAbsent}
                                                                    value={item.result.marksObtained}
                                                                    onChange={(e) =>
                                                                        handleMarkChange(
                                                                            item.student._id,
                                                                            e.target.value
                                                                        )
                                                                    }
                                                                    onKeyDown={focusNextMark}
                                                                    placeholder="Enter marks"
                                                                    className="w-28 rounded-xl border border-slate-300 px-3 py-1.5 text-sm font-bold text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 disabled:bg-slate-100 disabled:text-slate-400"
                                                                />
                                                            )}
                                                        </td>
                                                        <td className="px-4 py-3">
                                                            {gradeInfo ? (
                                                                <span
                                                                    className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-0.5 text-xs font-extrabold ${gradeInfo.cls}`}
                                                                >
                                                                    {gradeInfo.grade} · {gradeInfo.pct}%
                                                                </span>
                                                            ) : (
                                                                <span className="text-xs text-slate-400">—</span>
                                                            )}
                                                        </td>
                                                        <td className="px-4 py-3">
                                                            {isPublished ? (
                                                                <span
                                                                    className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-bold ${
                                                                        item.result.resultStatus === 'Completed'
                                                                            ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                                                            : item.result.resultStatus === 'Absent'
                                                                            ? 'border-rose-200 bg-rose-50 text-rose-700'
                                                                            : 'border-amber-200 bg-amber-50 text-amber-800'
                                                                    }`}
                                                                >
                                                                    {item.result.resultStatus === 'Completed'
                                                                        ? '✓ Completed'
                                                                        : item.result.resultStatus}
                                                                </span>
                                                            ) : (
                                                                <select
                                                                    value={item.result.resultStatus}
                                                                    onChange={(event) =>
                                                                        updateResult(item.student._id, {
                                                                            resultStatus: event.target.value,
                                                                            marksObtained:
                                                                                event.target.value === 'Completed'
                                                                                    ? item.result.marksObtained
                                                                                    : '',
                                                                        })
                                                                    }
                                                                    className="rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-800"
                                                                >
                                                                    <option value="Pending">Pending</option>
                                                                    <option value="Completed">Completed</option>
                                                                    <option value="Absent">Absent</option>
                                                                    <option value="Excused">Excused</option>
                                                                </select>
                                                            )}
                                                        </td>
                                                        <td className="px-4 py-3">
                                                            {isPublished ? (
                                                                <p className="text-xs font-medium text-slate-600">
                                                                    {item.result.remarks || '—'}
                                                                </p>
                                                            ) : (
                                                                <input
                                                                    value={item.result.remarks}
                                                                    onChange={(event) =>
                                                                        updateResult(item.student._id, {
                                                                            remarks: event.target.value,
                                                                        })
                                                                    }
                                                                    placeholder="Optional note"
                                                                    className="w-full rounded-xl border border-slate-200 px-3 py-1.5 text-xs text-slate-800"
                                                                />
                                                            )}
                                                        </td>
                                                        {isPublished && (
                                                            <td className="px-4 py-3 text-right whitespace-nowrap">
                                                                {item.result.resultStatus === 'Completed' &&
                                                                item.result.gradeRank ? (
                                                                    <span className="text-sm font-black text-slate-900">
                                                                        #{item.result.gradeRank}
                                                                        <span className="text-xs font-medium text-slate-400">
                                                                            /{item.result.cohortSize}
                                                                        </span>
                                                                    </span>
                                                                ) : (
                                                                    <span className="text-xs text-slate-400">—</span>
                                                                )}
                                                            </td>
                                                        )}
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            </>
                        )}

                        {!isPublished && (
                            <div className="flex flex-col justify-end gap-2.5 border-t border-slate-200 bg-slate-50 p-3.5 sm:flex-row sm:px-5">
                                <button
                                    type="button"
                                    onClick={() => saveDraft(true)}
                                    disabled={saving || roster.length === 0}
                                    className="rounded-xl border border-blue-300 bg-white px-5 py-2.5 text-xs sm:text-sm font-bold text-blue-700 transition hover:bg-blue-50 disabled:text-slate-400"
                                >
                                    {saving ? 'Saving...' : 'Save Draft'}
                                </button>
                                <button
                                    type="button"
                                    onClick={publishExam}
                                    disabled={saving || roster.length === 0 || pendingCount > 0}
                                    className="rounded-xl bg-blue-600 px-5 py-2.5 text-xs sm:text-sm font-bold text-white shadow-sm transition hover:bg-blue-700 disabled:bg-slate-300"
                                >
                                    Publish Results
                                </button>
                            </div>
                        )}
                    </div>
                </>
            )}

            {/* Create New Exam Modal (Portaled above bottom nav) */}
            {showCreate &&
                createPortal(
                    <div
                        className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-slate-900/60 p-0 sm:p-4 backdrop-blur-xs"
                        onClick={() => setShowCreate(false)}
                    >
                        <div
                            className="flex max-h-[90vh] w-full sm:max-w-xl flex-col overflow-hidden rounded-t-3xl sm:rounded-2xl border border-slate-200 bg-white shadow-2xl"
                            onClick={(e) => e.stopPropagation()}
                        >
                            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 sm:px-6">
                                <div>
                                    <h2 className="text-base font-bold text-slate-900">
                                        නව විභාගයක් සාදන්න
                                    </h2>
                                    <p className="mt-0.5 text-xs font-medium text-slate-500">
                                        Create New Exam & enter student marks.
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setShowCreate(false)}
                                    className="flex h-8 w-8 items-center justify-center rounded-xl text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 font-bold"
                                >
                                    ✕
                                </button>
                            </div>

                            <div className="flex-1 overflow-y-auto p-5 sm:p-6">
                                <form id="createExamForm" onSubmit={createExam} className="space-y-4">
                                    <div>
                                        <label className="mb-1.5 block text-xs font-bold text-slate-700">
                                            විභාගයේ නම · Exam Name
                                        </label>
                                        <input
                                            required
                                            value={examForm.name}
                                            onChange={(event) =>
                                                setExamForm({ ...examForm, name: event.target.value })
                                            }
                                            placeholder="e.g. December Monthly Test"
                                            className="w-full rounded-xl border border-slate-300 p-2.5 text-sm font-medium text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                                        />
                                    </div>
                                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                        <div>
                                            <label className="mb-1.5 block text-xs font-bold text-slate-700">
                                                විභාග වර්ගය · Exam Type
                                            </label>
                                            <select
                                                value={examForm.type}
                                                onChange={(event) =>
                                                    setExamForm({ ...examForm, type: event.target.value })
                                                }
                                                className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-sm font-medium text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                                            >
                                                {EXAM_TYPES.map((type) => (
                                                    <option key={type} value={type}>
                                                        {type}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>
                                        <div>
                                            <label className="mb-1.5 block text-xs font-bold text-slate-700">
                                                ශ්‍රේණිය · Grade
                                            </label>
                                            <select
                                                value={examForm.grade}
                                                onChange={(event) =>
                                                    setExamForm({ ...examForm, grade: event.target.value })
                                                }
                                                className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-sm font-medium text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                                            >
                                                {GRADES.map((grade) => (
                                                    <option key={grade} value={grade}>
                                                        Grade {grade}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>
                                        <div>
                                            <label className="mb-1.5 block text-xs font-bold text-slate-700">
                                                විෂය · Subject
                                            </label>
                                            <input
                                                required
                                                value={examForm.subject}
                                                onChange={(event) =>
                                                    setExamForm({ ...examForm, subject: event.target.value })
                                                }
                                                className="w-full rounded-xl border border-slate-300 p-2.5 text-sm font-medium text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                                            />
                                        </div>
                                        <div>
                                            <label className="mb-1.5 block text-xs font-bold text-slate-700">
                                                විභාග දිනය · Exam Date
                                            </label>
                                            <input
                                                type="date"
                                                required
                                                value={examForm.examDate}
                                                onChange={(event) =>
                                                    setExamForm({ ...examForm, examDate: event.target.value })
                                                }
                                                className="w-full rounded-xl border border-slate-300 p-2.5 text-sm font-medium text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                                            />
                                        </div>
                                        <div>
                                            <label className="mb-1.5 block text-xs font-bold text-slate-700">
                                                මුළු ලකුණු · Total Marks
                                            </label>
                                            <input
                                                type="number"
                                                min="1"
                                                required
                                                value={examForm.totalMarks}
                                                onChange={(event) =>
                                                    setExamForm({ ...examForm, totalMarks: event.target.value })
                                                }
                                                className="w-full rounded-xl border border-slate-300 p-2.5 text-sm font-bold text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                                            />
                                        </div>
                                        <div>
                                            <label className="mb-1.5 block text-xs font-bold text-slate-700">
                                                වර්ෂය · Academic Year
                                            </label>
                                            <select
                                                required
                                                value={examForm.academicYear}
                                                onChange={(event) =>
                                                    setExamForm({
                                                        ...examForm,
                                                        academicYear: Number(event.target.value),
                                                    })
                                                }
                                                className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-sm font-bold text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                                            >
                                                {yearOptions.map((y) => (
                                                    <option key={y} value={y}>
                                                        {y}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>
                                    </div>
                                </form>
                            </div>

                            <div className="flex items-center justify-end gap-3 border-t border-slate-100 bg-slate-50 px-5 py-4 sm:px-6">
                                <button
                                    type="button"
                                    onClick={() => setShowCreate(false)}
                                    className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-50"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    form="createExamForm"
                                    disabled={saving}
                                    className="rounded-xl bg-blue-600 px-5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-blue-700 active:scale-95 disabled:bg-slate-300"
                                >
                                    {saving ? 'Creating...' : 'Create Exam'}
                                </button>
                            </div>
                        </div>
                    </div>,
                    document.body
                )}
        </div>
    );
};

export default Marks;

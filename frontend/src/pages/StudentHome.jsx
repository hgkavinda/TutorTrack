import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/client';
import TeacherHeroBanner from '../components/TeacherHeroBanner';
import Icon from '../components/Icon';
import AllMaterialsModal from '../components/StudentHome/AllMaterialsModal';
import GradeSummaryPanel from '../components/student/GradeSummaryPanel';
import { getGradeMeta, getOLGrade } from '../utils/studentGrades';

const money = (value) => `Rs. ${Number(value || 0).toLocaleString()}`;

const toSafeHref = (raw) => {
    if (!raw) return '#';
    const trimmed = String(raw).trim();
    return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
};

const extractGoogleDriveId = (url) => {
    const fileMatch = url.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/i);
    if (fileMatch) return fileMatch[1];
    const queryMatch = url.match(/drive\.google\.com\/(?:open|uc)\?[^#]*id=([a-zA-Z0-9_-]+)/i);
    if (queryMatch) return queryMatch[1];
    return null;
};

const toDownloadHref = (raw) => {
    const safe = toSafeHref(raw);
    const driveId = extractGoogleDriveId(safe);
    return driveId ? `https://drive.google.com/uc?export=download&id=${driveId}` : safe;
};

const toPreviewHref = (raw) => {
    const safe = toSafeHref(raw);
    const driveId = extractGoogleDriveId(safe);
    return driveId ? `https://drive.google.com/file/d/${driveId}/preview` : safe;
};

const StudentHome = () => {
    const [data, setData] = useState(null);
    const [error, setError] = useState('');
    const [showAllMaterials, setShowAllMaterials] = useState(false);
    const [allMaterials, setAllMaterials] = useState([]);
    const [materialsLoading, setMaterialsLoading] = useState(false);
    const [materialSearch, setMaterialSearch] = useState('');

    useEffect(() => {
        api.get('/student-portal/dashboard')
            .then((response) => setData(response.data.data))
            .catch((requestError) =>
                setError(requestError.response?.data?.error || 'Failed to load dashboard')
            );
    }, []);

    const openAllMaterialsModal = async () => {
        setShowAllMaterials(true);
        setMaterialSearch('');
        setMaterialsLoading(true);
        try {
            const res = await api.get('/student-portal/materials');
            setAllMaterials(res.data?.data || []);
        } catch {
            setAllMaterials(data?.materials || []);
        } finally {
            setMaterialsLoading(false);
        }
    };

    const filteredAllMaterials = allMaterials.filter((mat) => {
        const q = materialSearch.trim().toLowerCase();
        if (!q) return true;
        return (
            String(mat.title || '').toLowerCase().includes(q) ||
            String(mat.description || '').toLowerCase().includes(q) ||
            String(mat.subject || '').toLowerCase().includes(q)
        );
    });

    if (error) {
        return (
            <div className="app-card border-rose-200 bg-rose-50 p-5 text-rose-700 text-sm font-semibold rounded-2xl">
                {error}
            </div>
        );
    }

    if (!data) {
        return (
            <div className="animate-pulse space-y-4 sm:space-y-5">
                <div className="space-y-2 px-0.5">
                    <div className="h-7 w-48 rounded-xl bg-slate-200/80" />
                    <div className="h-4 w-56 rounded-lg bg-slate-200/60" />
                </div>
                <div className="h-[136px] sm:h-[178px] w-full rounded-[22px] bg-slate-200/80" />
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                    <div className="h-[240px] rounded-[20px] bg-white border border-slate-200/60 p-5 lg:col-span-7" />
                    <div className="grid grid-cols-2 gap-3 lg:col-span-5">
                        <div className="h-[170px] rounded-[20px] bg-white border border-slate-200/60 p-4" />
                        <div className="h-[170px] rounded-[20px] bg-white border border-slate-200/60 p-4" />
                    </div>
                </div>
            </div>
        );
    }

    const primaryRating = data.ratings?.[0];
    const latestResult = data.latestResults?.[0];
    const examSummary = data.examSummary || {};
    const hasProgress = (examSummary.count || 0) > 0 || Boolean(primaryRating);
    const materials = data.materials || [];
    const avgScore =
        examSummary.averagePercentage ??
        Math.round(primaryRating?.components?.recentPerformance ?? primaryRating?.overallRating ?? 0);
    const displayGrade = getOLGrade(avgScore);
    const gradeMeta = hasProgress ? getGradeMeta(displayGrade) : null;
    const latestPct =
        examSummary.latestPercentage ??
        (latestResult?.percentage != null ? Math.round(Number(latestResult.percentage)) : null);
    const scoreDiff = examSummary.vsLastExam ?? null;
    const examCount = examSummary.count || 0;
    const subjectLabel = primaryRating?.subject || latestResult?.exam?.subject || 'Mathematics';
    const hasDueFees = Number(data.fees?.outstanding || 0) > 0;
    const currentMonthLabel = new Date().toLocaleString('en-US', { month: 'long', year: 'numeric' });
    const monthFeeStatus = data.fees?.currentMonthStatus || (hasDueFees ? 'Unpaid' : 'Paid');
    const firstName = String(data.student.fullName || '').trim().split(' ')[0] || 'Student';

    return (
        <div className="animate-fade-in space-y-4 sm:space-y-5">
            {/* Personal Greeting */}
            <div className="px-0.5">
                <h1 className="text-[21px] sm:text-3xl font-extrabold tracking-[-0.02em] text-slate-900 leading-tight break-words">
                    ආයුබෝවන්, {firstName}
                </h1>
                <p className="mt-1 flex flex-wrap items-center gap-1.5 text-xs font-semibold text-slate-500">
                    <span className="inline-flex items-center rounded-md bg-blue-50 border border-blue-200/60 px-2 py-0.5 text-[11px] font-bold text-blue-700">
                        Grade {data.student.grade}
                    </span>
                    <span className="font-mono text-slate-600">{data.student.studentId}</span>
                    <span className="text-slate-300">·</span>
                    <span>{data.student.academicYear}</span>
                </p>
            </div>

            <TeacherHeroBanner />

            {/* ROW 1: Performance + Side-by-Side Attendance & Fees */}
            <div className="grid grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-12">
                {/* 1. Performance & Progress Card */}
                <section className="app-card min-w-0 p-4 sm:p-6 lg:col-span-7 flex flex-col justify-between">
                    <div>
                        <div className="flex flex-wrap items-center justify-between gap-2 pb-2">
                            <div className="min-w-0">
                                <h2 className="text-base sm:text-lg font-bold leading-snug text-slate-900">
                                    ඔබේ ප්‍රගතිය
                                </h2>
                                <p className="text-[11px] sm:text-xs font-semibold text-blue-600">
                                    Performance & Progress
                                </p>
                            </div>
                            {hasProgress && gradeMeta && (
                                <span
                                    className={`shrink-0 rounded-full border px-2.5 sm:px-3 py-1 text-[11px] sm:text-xs font-semibold ${gradeMeta.pillClass}`}
                                >
                                    {gradeMeta.label}
                                </span>
                            )}
                        </div>

                        {hasProgress && gradeMeta ? (
                            <GradeSummaryPanel
                                avgScore={avgScore}
                                displayGrade={displayGrade}
                                gradeMeta={gradeMeta}
                                examCount={examCount}
                                subjectLabel={subjectLabel}
                                latestPct={latestPct}
                                latestRank={latestResult?.gradeRank}
                                cohortSize={latestResult?.cohortSize}
                                scoreDiff={scoreDiff}
                            />
                        ) : (
                            <div className="py-5 px-2 text-center flex flex-col items-center justify-center">
                                <div className="mb-2.5 flex h-11 w-11 items-center justify-center rounded-2xl border border-blue-200/70 bg-blue-50 text-xl">
                                    📊
                                </div>
                                <p className="text-sm sm:text-base font-bold text-slate-900">
                                    විභාග ප්‍රතිඵල මෙහි සටහන් වේ
                                </p>
                                <p className="mt-1 max-w-sm text-xs font-medium text-slate-500 leading-relaxed">
                                    පළමු විභාගයේ ලකුණු නිකුත් වූ පසු ඔබගේ ප්‍රගතිය සහ පන්තියේ ස්ථානය මෙතැනින් බලාගත හැක.
                                </p>
                            </div>
                        )}
                    </div>

                    <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100/90 pt-3">
                        <p className="min-w-0 truncate text-xs font-medium text-slate-500">
                            {latestResult?.exam?.name ? (
                                <>
                                    අවසන් විභාගය:{' '}
                                    <span className="font-bold text-slate-700">{latestResult.exam.name}</span>
                                </>
                            ) : (
                                'විභාග ප්‍රතිඵල සහ ලකුණු'
                            )}
                        </p>
                        <Link
                            to="/student/results"
                            className="shrink-0 text-xs sm:text-sm font-bold text-blue-600 hover:text-blue-800 active:opacity-75"
                        >
                            All Results →
                        </Link>
                    </div>
                </section>

                {/* 2 & 3. Compact Side-by-Side Monthly Attendance & Monthly Fees Cards */}
                <div className="grid min-w-0 grid-cols-2 gap-2.5 sm:gap-4 lg:col-span-5">
                    {/* Monthly Attendance Quick Card */}
                    <Link
                        to="/student/attendance"
                        className="app-card group min-w-0 p-3 sm:p-5 flex flex-col justify-between transition hover:border-blue-300/80 active:scale-[0.98]"
                    >
                        <div className="min-w-0">
                            <div className="flex items-start justify-between gap-1 pb-2">
                                <div className="min-w-0">
                                    <h2 className="text-sm sm:text-base font-bold leading-snug text-slate-900 truncate">
                                        පැමිණීම
                                    </h2>
                                    <p className="text-[11px] font-semibold text-blue-600 truncate">
                                        {currentMonthLabel}
                                    </p>
                                </div>
                                <span className="shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-blue-600 text-sm font-bold">
                                    →
                                </span>
                            </div>

                            {data.attendance.totalEligibleSessions > 0 ? (
                                <>
                                    <p className="mt-2 text-2xl min-[380px]:text-3xl sm:text-4xl font-black tracking-tight text-slate-900 leading-none">
                                        {data.attendance.attendanceRate}%
                                    </p>
                                    <p className="mt-1 text-[11px] font-semibold text-slate-500">
                                        පන්ති දින {data.attendance.totalEligibleSessions}
                                    </p>
                                </>
                            ) : (
                                <div className="mt-2">
                                    <span className="inline-flex max-w-full items-center rounded-xl border border-blue-200/70 bg-blue-50 px-2 py-1 text-[11px] sm:text-xs font-bold text-blue-700">
                                        සූදානම් · Ready
                                    </span>
                                    <p className="mt-1.5 text-[11px] font-medium text-slate-500 leading-snug">
                                        පන්ති දින පසු සටහන් වේ
                                    </p>
                                </div>
                            )}
                        </div>

                        {data.attendance.totalEligibleSessions > 0 ? (
                            <div className="mt-4 grid grid-cols-2 gap-1.5 text-center">
                                <div className="rounded-xl bg-emerald-50/80 border border-emerald-200/60 py-2 px-1">
                                    <p className="text-sm sm:text-base font-black text-emerald-700 leading-none">
                                        {data.attendance.counts.Present}
                                    </p>
                                    <p className="mt-1 text-[10px] font-bold text-emerald-800 leading-tight">Present</p>
                                </div>
                                <div className="rounded-xl bg-rose-50/80 border border-rose-200/60 py-2 px-1">
                                    <p className="text-sm sm:text-base font-black text-rose-700 leading-none">
                                        {data.attendance.counts.Absent}
                                    </p>
                                    <p className="mt-1 text-[10px] font-bold text-rose-800 leading-tight">Absent</p>
                                </div>
                            </div>
                        ) : (
                            <div className="mt-4 flex items-center justify-between gap-1 border-t border-slate-100/90 pt-2.5 text-[11px] sm:text-xs font-bold text-blue-600">
                                <span className="truncate">පැමිණීම බලන්න</span>
                                <span className="shrink-0">→</span>
                            </div>
                        )}
                    </Link>

                    {/* Monthly Fees Quick Card */}
                    <Link
                        to="/student/fees"
                        className="app-card group min-w-0 p-3 sm:p-5 flex flex-col justify-between transition hover:border-blue-300/80 active:scale-[0.98]"
                    >
                        <div className="min-w-0">
                            <div className="flex items-start justify-between gap-1 pb-2">
                                <div className="min-w-0">
                                    <h2 className="text-sm sm:text-base font-bold leading-snug text-slate-900 truncate">
                                        පන්ති ගාස්තු
                                    </h2>
                                    <p className="text-[11px] font-semibold text-blue-600 truncate">
                                        {currentMonthLabel}
                                    </p>
                                </div>
                                <span className="shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-blue-600 text-sm font-bold">
                                    →
                                </span>
                            </div>

                            {monthFeeStatus === 'Paid' ? (
                                <div className="mt-2">
                                    <span className="inline-flex max-w-full items-center gap-1 rounded-xl border border-emerald-200/70 bg-emerald-50 px-2 py-1 text-[11px] sm:text-sm font-extrabold text-emerald-700">
                                        ✓ ගෙවා ඇත
                                    </span>
                                    <p className="mt-1.5 text-[11px] font-semibold text-slate-500">
                                        Settled for month
                                    </p>
                                </div>
                            ) : monthFeeStatus === 'Waived' ? (
                                <div className="mt-2">
                                    <span className="inline-flex max-w-full items-center gap-1 rounded-xl border border-blue-200/70 bg-blue-50 px-2 py-1 text-[11px] sm:text-sm font-extrabold text-blue-700">
                                        Free Card
                                    </span>
                                    <p className="mt-1.5 text-[11px] font-semibold text-slate-500">
                                        නිදහස් කාඩ්පත
                                    </p>
                                </div>
                            ) : monthFeeStatus === 'Unpaid' ? (
                                <div className="mt-2">
                                    <p className="text-lg min-[380px]:text-xl sm:text-2xl font-black text-rose-600 break-words leading-tight">
                                        {money(data.fees.currentMonthAmount || data.fees.outstanding)}
                                    </p>
                                    <p className="mt-1 text-[11px] font-bold text-rose-700">
                                        මේ මස ගෙවීමට ඇත
                                    </p>
                                </div>
                            ) : (
                                <div className="mt-2">
                                    <span className="inline-flex max-w-full items-center rounded-xl border border-slate-200/70 bg-slate-50 px-2 py-1 text-[11px] sm:text-xs font-bold text-slate-700">
                                        සටහන් කර නැත
                                    </span>
                                    <p className="mt-1.5 text-[11px] font-medium text-slate-500 leading-snug">
                                        පන්තියේදී යාවත්කාලීන වේ
                                    </p>
                                </div>
                            )}
                        </div>

                        <div className="mt-4 border-t border-slate-100/90 pt-2.5 flex items-center justify-between gap-1 text-[11px] font-semibold text-blue-600">
                            <span className="truncate">ගෙවීම් ඉතිහාසය</span>
                            <span className="shrink-0">→</span>
                        </div>
                    </Link>
                </div>
            </div>

            {/* Dalisa 2.0 Speed Maths Quick-Launch Strip */}
            <Link
                to="/student/dalisa"
                className="group flex w-full min-w-0 items-center justify-between gap-3 rounded-[20px] border border-indigo-200/60 bg-gradient-to-r from-indigo-50/90 via-blue-50/80 to-sky-50/80 px-3.5 py-3.5 sm:px-5 sm:py-4 shadow-[0_4px_16px_-6px_rgba(37,99,235,0.12)] transition hover:border-indigo-300/80 active:scale-[0.985]"
            >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                    <span className="flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-sm shadow-blue-600/25">
                        <Icon name="dalisa" size={20} />
                    </span>
                    <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                            <p className="text-sm sm:text-base font-extrabold text-slate-900 leading-tight truncate">
                                දැලිස වගු · Speed Maths
                            </p>
                            {data.dalisaWeekly && (
                                <span
                                    className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-extrabold ${
                                        data.dalisaWeekly.completed >= data.dalisaWeekly.target
                                            ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                            : 'border-blue-200 bg-white/80 text-blue-700'
                                    }`}
                                >
                                    {data.dalisaWeekly.completed >= data.dalisaWeekly.target
                                        ? `✓ ${data.dalisaWeekly.completed}/${data.dalisaWeekly.target}`
                                        : `සතියේ ඉලක්කය: ${data.dalisaWeekly.completed}/${data.dalisaWeekly.target}`}
                                </span>
                            )}
                        </div>
                        <p className="mt-0.5 text-[11px] sm:text-xs font-semibold text-slate-600 truncate">
                            {data.dalisaWeekly && data.dalisaWeekly.completed >= data.dalisaWeekly.target
                                ? 'මේ සතියේ ඉලක්කය සම්පූර්ණයි! තවත් XP දිනාගන්න'
                                : 'Level unlock කරලා XP සහ Grade Leaderboard දිනාගන්න'}
                        </p>
                    </div>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-blue-600 px-3 py-2 text-xs font-extrabold text-white shadow-xs transition group-hover:bg-blue-700">
                    <span>Play</span>
                    <span className="transition-transform group-hover:translate-x-0.5">→</span>
                </span>
            </Link>

            {/* ROW 2: Class Schedule (+ Study Materials ONLY when materials exist) */}
            <div className={`grid grid-cols-1 gap-4 sm:gap-5 ${materials.length > 0 ? 'lg:grid-cols-2' : ''}`}>
                <section className="app-card min-w-0 p-4 sm:p-6">
                    <div className="pb-2">
                        <h2 className="text-base sm:text-lg font-bold leading-snug text-slate-900">
                            මගේ පන්ති සහ කාලසටහන
                        </h2>
                        <p className="text-[11px] sm:text-xs font-semibold text-blue-600">Class Schedule</p>
                    </div>
                    <div className="mt-2.5 space-y-2.5">
                        {data.classes.length ? (
                            data.classes.map((classItem) => (
                                <div
                                    key={classItem._id}
                                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-2xl border border-slate-200/70 bg-slate-50/75 p-3.5 transition hover:border-blue-200 hover:bg-blue-50/35"
                                >
                                    <div className="min-w-0">
                                        <p className="font-bold text-sm sm:text-base text-slate-900 leading-snug">
                                            {classItem.className}
                                        </p>
                                        <p className="text-xs font-medium text-slate-500 mt-0.5">
                                            {classItem.subject} · {classItem.location || 'Main Hall'}
                                        </p>
                                    </div>
                                    <span className="self-start sm:self-center inline-flex max-w-full flex-wrap items-center gap-1.5 rounded-xl border border-blue-200/75 bg-blue-50/90 px-2.5 py-1 text-xs font-bold text-blue-700 shrink-0">
                                        <span>📅</span>
                                        <span>
                                            {classItem.day}s · {classItem.startTime} - {classItem.endTime}
                                        </span>
                                    </span>
                                </div>
                            ))
                        ) : (
                            <p className="py-3 text-sm font-medium text-slate-500">No active classes enrolled.</p>
                        )}
                    </div>
                </section>

                {materials.length > 0 && (
                    <section className="app-card min-w-0 p-4 sm:p-6">
                        <div className="flex items-center justify-between gap-2 pb-2">
                            <div className="min-w-0">
                                <h2 className="text-base sm:text-lg font-bold leading-snug text-slate-900">
                                    පාඩම් නිබන්ධන
                                </h2>
                                <p className="text-[11px] sm:text-xs font-semibold text-blue-600">
                                    Study Materials & Tutes
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={openAllMaterialsModal}
                                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700 transition hover:bg-blue-100"
                            >
                                <span>සියල්ල ({data.totalMaterialsCount ?? materials.length})</span>
                                <span>→</span>
                            </button>
                        </div>

                        <div className="mt-2.5 overflow-hidden rounded-2xl border border-slate-200/70 bg-white divide-y divide-slate-100">
                            {materials.map((mat) => (
                                <div
                                    key={mat._id}
                                    className="flex items-center justify-between gap-3 p-3 sm:p-3.5 transition hover:bg-slate-50/80"
                                >
                                    <div className="flex items-center gap-3 min-w-0 flex-1">
                                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-blue-100 bg-blue-50 text-blue-600">
                                            <Icon name="materials" size={18} />
                                        </span>
                                        <div className="min-w-0 flex-1">
                                            <p className="text-sm font-bold text-slate-900 leading-snug line-clamp-2">
                                                {mat.title}
                                            </p>
                                            {mat.description && (
                                                <p className="mt-0.5 text-xs font-medium text-slate-500 line-clamp-1">
                                                    {mat.description}
                                                </p>
                                            )}
                                            <p className="mt-0.5 text-[11px] font-medium text-slate-400">
                                                {new Date(mat.createdAt || mat.uploadDate).toLocaleDateString('en-US', {
                                                    month: 'short',
                                                    day: 'numeric',
                                                    year: 'numeric',
                                                })}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-1.5 shrink-0">
                                        <a
                                            href={toPreviewHref(mat.fileUrl)}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            title="බලන්න · View"
                                            aria-label={`View ${mat.title}`}
                                            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
                                        >
                                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
                                                <path strokeLinecap="round" strokeLinejoin="round" d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                                                <circle cx="12" cy="12" r="3" />
                                            </svg>
                                        </a>
                                        <a
                                            href={toDownloadHref(mat.fileUrl)}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            download
                                            title="Download PDF"
                                            aria-label={`Download ${mat.title}`}
                                            className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white shadow-2xs transition hover:bg-blue-700 active:scale-95"
                                        >
                                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className="h-4 w-4">
                                                <path strokeLinecap="round" strokeLinejoin="round" d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                                                <polyline points="7 10 12 15 17 10" />
                                                <line x1="12" y1="15" x2="12" y2="3" />
                                            </svg>
                                        </a>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </section>
                )}
            </div>

            {materials.length > 0 && (
                <AllMaterialsModal
                    isOpen={showAllMaterials}
                    onClose={() => setShowAllMaterials(false)}
                    allMaterials={allMaterials}
                    filteredAllMaterials={filteredAllMaterials}
                    materialsLoading={materialsLoading}
                    materialSearch={materialSearch}
                    onSearchChange={setMaterialSearch}
                    toPreviewHref={toPreviewHref}
                    toDownloadHref={toDownloadHref}
                />
            )}
        </div>
    );
};

export default StudentHome;

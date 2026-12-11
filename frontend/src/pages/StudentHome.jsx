import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import api from '../api/client';
import TeacherHeroBanner from '../components/TeacherHeroBanner';
import Icon from '../components/Icon';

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
    if (driveId) return `https://drive.google.com/uc?export=download&id=${driveId}`;
    return safe;
};

const toPreviewHref = (raw) => {
    const safe = toSafeHref(raw);
    const driveId = extractGoogleDriveId(safe);
    if (driveId) return `https://drive.google.com/file/d/${driveId}/preview`;
    return safe;
};

const getOLGrade = (score) => {
    const n = Number(score || 0);
    if (n >= 75) return 'A';
    if (n >= 65) return 'B';
    if (n >= 50) return 'C';
    if (n >= 35) return 'S';
    return 'F';
};

const getGradeMeta = (grade) => {
    if (grade === 'A') {
        return {
            label: 'විශිෂ්ට මට්ටම 🌟',
            pillClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
            badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-300',
        };
    }
    if (grade === 'B') {
        return {
            label: 'ඉතා හොඳ මට්ටම',
            pillClass: 'bg-blue-50 text-blue-700 border-blue-200',
            badgeClass: 'bg-blue-50 text-blue-700 border-blue-300',
        };
    }
    if (grade === 'C') {
        return {
            label: 'හොඳ මට්ටම',
            pillClass: 'bg-amber-50 text-amber-800 border-amber-200',
            badgeClass: 'bg-amber-50 text-amber-800 border-amber-300',
        };
    }
    if (grade === 'S' || grade === 'D') {
        return {
            label: 'සාමාන්‍ය මට්ටම',
            pillClass: 'bg-orange-50 text-orange-800 border-orange-200',
            badgeClass: 'bg-orange-50 text-orange-800 border-orange-300',
        };
    }
    return {
        label: 'අවධානය යොමු කරන්න',
        pillClass: 'bg-rose-50 text-rose-700 border-rose-200',
        badgeClass: 'bg-rose-50 text-rose-700 border-rose-300',
    };
};

const StudentHome = () => {
    const [data, setData] = useState(null);
    const [error, setError] = useState('');
    const [showAllMaterials, setShowAllMaterials] = useState(false);
    const [allMaterials, setAllMaterials] = useState([]);
    const [materialsLoading, setMaterialsLoading] = useState(false);
    const [materialSearch, setMaterialSearch] = useState('');

    useEffect(() => {
        const loadDashboard = async () => {
            try {
                const response = await api.get('/student-portal/dashboard');
                setData(response.data.data);
            } catch (requestError) {
                setError(requestError.response?.data?.error || 'Failed to load dashboard');
            }
        };
        loadDashboard();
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
                <div className="h-[104px] sm:h-[124px] w-full rounded-[22px] bg-slate-200/80" />
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                    <div className="h-[260px] rounded-[20px] bg-white border border-slate-200/60 p-5 lg:col-span-7 space-y-4">
                        <div className="h-5 w-32 rounded-lg bg-slate-200/80" />
                        <div className="h-12 w-44 rounded-xl bg-slate-200/70" />
                        <div className="h-3 w-full rounded-full bg-slate-200/60" />
                        <div className="grid grid-cols-3 gap-2.5 pt-2">
                            <div className="h-20 rounded-2xl bg-slate-100" />
                            <div className="h-20 rounded-2xl bg-slate-100" />
                            <div className="h-20 rounded-2xl bg-slate-100" />
                        </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3 lg:col-span-5">
                        <div className="h-[180px] rounded-[20px] bg-white border border-slate-200/60 p-4" />
                        <div className="h-[180px] rounded-[20px] bg-white border border-slate-200/60 p-4" />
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
            {/* Mobile-First Personal Greeting */}
            <div className="flex flex-wrap items-end justify-between gap-2 px-0.5">
                <div className="min-w-0">
                    <h1 className="text-[22px] sm:text-3xl font-extrabold tracking-[-0.02em] text-slate-900 leading-tight">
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
            </div>

            <TeacherHeroBanner />

            {/* ROW 1: Performance + Side-by-Side Attendance & Fees */}
            <div className="grid grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-12">
                {/* 1. Performance & Progress Card */}
                <section className="app-card p-4 sm:p-6 lg:col-span-7 flex flex-col justify-between">
                    <div>
                        <div className="flex items-center justify-between gap-2 pb-3">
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
                            <>
                                <div className="mt-2 flex items-start justify-between gap-2">
                                    <div>
                                        <div className="flex items-center gap-2.5 sm:gap-3">
                                            <div className="flex items-baseline gap-0.5 leading-none">
                                                <p className="text-4xl sm:text-5xl font-black tracking-tight text-blue-600">
                                                    {avgScore}%
                                                </p>
                                            </div>
                                            <span
                                                className={`inline-flex items-center justify-center rounded-xl border px-3 py-1 text-sm sm:text-base font-black ${gradeMeta.badgeClass}`}
                                            >
                                                Grade {displayGrade}
                                            </span>
                                        </div>
                                        <p className="mt-1.5 text-[11px] font-semibold text-slate-500">
                                            සාමාන්‍ය ලකුණු · Average Marks
                                            {examCount > 0 ? ` (විභාග ${examCount})` : ''}
                                        </p>
                                    </div>
                                    <span className="mt-1.5 rounded-lg bg-slate-100/80 px-2.5 py-1 text-[11px] sm:text-xs font-bold text-slate-600 shrink-0">
                                        {subjectLabel}
                                    </span>
                                </div>

                                {/* Grade Scale Bar — Sri Lankan O/L boundaries */}
                                <div className="mt-4 px-0.5">
                                    <div className="relative">
                                        <div className="flex h-2 w-full overflow-hidden rounded-full bg-slate-100">
                                            <div className="w-[35%] bg-rose-400" />
                                            <div className="w-[15%] bg-orange-400" />
                                            <div className="w-[15%] bg-amber-400" />
                                            <div className="w-[10%] bg-sky-400" />
                                            <div className="w-[25%] bg-emerald-500" />
                                        </div>
                                        <div
                                            className="absolute top-1/2 -mt-2 h-4 w-4 rounded-full bg-slate-900 border-[2.5px] border-white shadow-md"
                                            style={{
                                                left: `${Math.max(
                                                    3,
                                                    Math.min(97, Number(avgScore) || 0)
                                                )}%`,
                                                transform: 'translateX(-50%)',
                                            }}
                                        />
                                    </div>
                                    <div className="mt-1.5 flex text-[10px] sm:text-[11px] font-extrabold text-slate-400">
                                        <span className="w-[35%] text-center">F</span>
                                        <span className="w-[15%] text-center">S</span>
                                        <span className="w-[15%] text-center">C</span>
                                        <span className="w-[10%] text-center">B</span>
                                        <span className="w-[25%] text-center">A</span>
                                    </div>
                                </div>

                                {/* 3 Mobile-Friendly Tiles */}
                                <div className="mt-4 grid grid-cols-3 gap-2 sm:gap-2.5">
                                    <div className="rounded-2xl bg-slate-50/90 border border-slate-200/60 px-2 py-2.5 sm:py-3 text-center">
                                        <p className="text-base sm:text-xl font-black text-slate-900 leading-none">
                                            {latestPct != null ? `${latestPct}%` : '—'}
                                        </p>
                                        <p className="mt-1.5 text-[10px] sm:text-[11px] font-bold text-slate-700 leading-tight">
                                            අවසන් විභාගය
                                        </p>
                                        <p className="mt-0.5 text-[9.5px] sm:text-[10px] font-medium text-slate-400 leading-tight">
                                            Latest
                                        </p>
                                    </div>

                                    <div className="rounded-2xl bg-slate-50/90 border border-slate-200/60 px-2 py-2.5 sm:py-3 text-center">
                                        <p className="text-base sm:text-xl font-black text-slate-900 leading-none">
                                            {latestResult?.gradeRank && latestResult?.cohortSize
                                                ? `${latestResult.gradeRank}/${latestResult.cohortSize}`
                                                : '—'}
                                        </p>
                                        <p className="mt-1.5 text-[10px] sm:text-[11px] font-bold text-slate-700 leading-tight">
                                            ස්ථානය
                                        </p>
                                        <p className="mt-0.5 text-[9.5px] sm:text-[10px] font-medium text-slate-400 leading-tight truncate">
                                            {latestResult?.gradeRank && latestResult?.cohortSize
                                                ? `ළමුන් ${latestResult.cohortSize}න්`
                                                : 'Rank'}
                                        </p>
                                    </div>

                                    <div
                                        className={`rounded-2xl border px-2 py-2.5 sm:py-3 text-center ${
                                            scoreDiff > 0
                                                ? 'bg-emerald-50/75 border-emerald-200/70'
                                                : scoreDiff < 0
                                                ? 'bg-rose-50/75 border-rose-200/70'
                                                : 'bg-slate-50/90 border-slate-200/60'
                                        }`}
                                    >
                                        <p
                                            className={`text-base sm:text-xl font-black leading-none ${
                                                scoreDiff > 0
                                                    ? 'text-emerald-700'
                                                    : scoreDiff < 0
                                                    ? 'text-rose-700'
                                                    : 'text-slate-800'
                                            }`}
                                        >
                                            {scoreDiff == null
                                                ? '—'
                                                : scoreDiff > 0
                                                ? `+${scoreDiff}%`
                                                : scoreDiff < 0
                                                ? `${scoreDiff}%`
                                                : '0%'}
                                        </p>
                                        <p
                                            className={`mt-1.5 text-[10px] sm:text-[11px] font-bold leading-tight ${
                                                scoreDiff > 0
                                                    ? 'text-emerald-800'
                                                    : scoreDiff < 0
                                                    ? 'text-rose-800'
                                                    : 'text-slate-700'
                                            }`}
                                        >
                                            {scoreDiff == null
                                                ? 'පළමු විභාගය'
                                                : scoreDiff > 0
                                                ? 'වැඩිවී ඇත ▲'
                                                : scoreDiff < 0
                                                ? 'අඩුවී ඇත ▼'
                                                : 'ස්ථාවරයි'}
                                        </p>
                                        <p
                                            className={`mt-0.5 text-[9.5px] sm:text-[10px] font-medium leading-tight ${
                                                scoreDiff > 0
                                                    ? 'text-emerald-700/75'
                                                    : scoreDiff < 0
                                                    ? 'text-rose-700/75'
                                                    : 'text-slate-400'
                                            }`}
                                        >
                                            vs Last
                                        </p>
                                    </div>
                                </div>
                            </>
                        ) : (
                            <div className="py-6 px-2 text-center flex flex-col items-center justify-center">
                                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-amber-200/80 bg-amber-50 text-2xl shadow-2xs">
                                    ✨
                                </div>
                                <p className="text-base sm:text-lg font-bold text-slate-900 leading-snug">
                                    පන්තියට සාදරයෙන් පිළිගනිමු, {firstName}!
                                </p>
                                <p className="mt-1.5 max-w-sm text-xs sm:text-sm font-medium text-slate-500 leading-relaxed">
                                    ඔබේ ගණිත ගමන සාර්ථකව ආරම්භ කරන්න. පළමු විභාගයේ ප්‍රතිඵල නිකුත් වූ පසු ඔබගේ ලකුණු සහ ප්‍රගතිය මෙහි සටහන් වේ.
                                </p>
                            </div>
                        )}
                    </div>

                    {/* Clean single-line footer with Latest Exam Name + All Results link */}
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
                <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:col-span-5">
                    {/* Monthly Attendance Quick Card */}
                    <Link
                        to="/student/attendance"
                        className="app-card group p-4 sm:p-5 flex flex-col justify-between transition hover:border-blue-300/80 active:scale-[0.98]"
                    >
                        <div>
                            <div className="flex items-start justify-between gap-1 pb-2">
                                <div className="min-w-0">
                                    <h2 className="text-sm sm:text-base font-bold leading-snug text-slate-900 whitespace-nowrap">
                                        පැමිණීම
                                    </h2>
                                    <p className="text-[11px] font-semibold text-blue-600 truncate">
                                        {currentMonthLabel}
                                    </p>
                                </div>
                                <span className="text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-blue-600 text-sm font-bold">
                                    →
                                </span>
                            </div>

                            {data.attendance.totalEligibleSessions > 0 ? (
                                <>
                                    <p className="mt-2.5 text-3xl sm:text-4xl font-black tracking-tight text-slate-900 leading-none">
                                        {data.attendance.attendanceRate}%
                                    </p>
                                    <p className="mt-1 text-[11px] font-semibold text-slate-500">
                                        මේ මස පන්ති දින {data.attendance.totalEligibleSessions}
                                    </p>
                                </>
                            ) : (
                                <div className="mt-2.5">
                                    <span className="inline-flex items-center rounded-xl border border-blue-200/70 bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-700">
                                        සූදානම් · Ready
                                    </span>
                                    <p className="mt-1.5 text-[11px] font-medium text-slate-500 leading-snug">
                                        පළමු පන්ති දිනයෙන් පසු සටහන් වේ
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
                            <div className="mt-4 flex items-center justify-between border-t border-slate-100/90 pt-2.5 text-xs font-bold text-blue-600">
                                <span>පැමිණීම බලන්න</span>
                                <span>→</span>
                            </div>
                        )}
                    </Link>

                    {/* Monthly Fees Quick Card */}
                    <Link
                        to="/student/fees"
                        className="app-card group p-4 sm:p-5 flex flex-col justify-between transition hover:border-blue-300/80 active:scale-[0.98]"
                    >
                        <div>
                            <div className="flex items-start justify-between gap-1 pb-2">
                                <div className="min-w-0">
                                    <h2 className="text-sm sm:text-base font-bold leading-snug text-slate-900">
                                        පන්ති ගාස්තු
                                    </h2>
                                    <p className="text-[11px] font-semibold text-blue-600 truncate">
                                        {currentMonthLabel}
                                    </p>
                                </div>
                                <span className="text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-blue-600 text-sm font-bold">
                                    →
                                </span>
                            </div>

                            {monthFeeStatus === 'Paid' ? (
                                <div className="mt-2.5">
                                    <span className="inline-flex items-center gap-1 rounded-xl border border-emerald-200/70 bg-emerald-50 px-2.5 py-1 text-xs sm:text-sm font-extrabold text-emerald-700">
                                        ✓ ගෙවා ඇත
                                    </span>
                                    <p className="mt-1.5 text-[11px] font-semibold text-slate-500">
                                        Paid for this month
                                    </p>
                                </div>
                            ) : monthFeeStatus === 'Waived' ? (
                                <div className="mt-2.5">
                                    <span className="inline-flex items-center gap-1 rounded-xl border border-blue-200/70 bg-blue-50 px-2.5 py-1 text-xs sm:text-sm font-extrabold text-blue-700">
                                        Free Card
                                    </span>
                                    <p className="mt-1.5 text-[11px] font-semibold text-slate-500">
                                        නිදහස් කාඩ්පත
                                    </p>
                                </div>
                            ) : monthFeeStatus === 'Unpaid' ? (
                                <div className="mt-2.5">
                                    <p className="text-xl sm:text-2xl font-black text-rose-600 whitespace-nowrap leading-none">
                                        {money(data.fees.currentMonthAmount || data.fees.outstanding)}
                                    </p>
                                    <p className="mt-1 text-[11px] font-bold text-rose-700">
                                        මේ මස ගෙවීමට ඇත
                                    </p>
                                </div>
                            ) : (
                                <div className="mt-2.5">
                                    <span className="inline-flex items-center rounded-xl border border-slate-200/70 bg-slate-50 px-2.5 py-1 text-xs font-bold text-slate-700">
                                        සටහන් කර නැත
                                    </span>
                                    <p className="mt-1.5 text-[11px] font-medium text-slate-500 leading-snug">
                                        පන්තියේදී යාවත්කාලීන වේ
                                    </p>
                                </div>
                            )}
                        </div>

                        <div className="mt-4 border-t border-slate-100/90 pt-2.5 flex items-center justify-between text-[11px] font-semibold text-blue-600">
                            <span>ගෙවීම් ඉතිහාසය</span>
                            <span>→</span>
                        </div>
                    </Link>
                </div>
            </div>

            {/* Dalisa Speed Maths Quick-Launch Strip */}
            <Link
                to="/student/dalisa"
                className="group flex items-center justify-between gap-3 rounded-[20px] border border-indigo-200/60 bg-gradient-to-r from-indigo-50/90 via-blue-50/80 to-sky-50/80 px-4 py-3.5 sm:px-5 sm:py-4 shadow-[0_4px_16px_-6px_rgba(37,99,235,0.12)] transition hover:border-indigo-300/80 active:scale-[0.985]"
            >
                <div className="flex items-center gap-3 min-w-0">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-sm shadow-blue-600/25">
                        <Icon name="dalisa" size={20} />
                    </span>
                    <div className="min-w-0">
                        <p className="text-sm sm:text-base font-extrabold text-slate-900 leading-tight truncate">
                            දැලිස වගු · Speed Maths
                        </p>
                        <p className="mt-0.5 text-[11px] sm:text-xs font-semibold text-slate-600 truncate">
                            මනෝමය ගණිත වේගය පුහුණු වන්න · Practice Now
                        </p>
                    </div>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-blue-600 px-3 py-2 text-xs font-extrabold text-white shadow-xs transition group-hover:bg-blue-700">
                    <span>Start</span>
                    <span className="transition-transform group-hover:translate-x-0.5">→</span>
                </span>
            </Link>

            {/* ROW 2: My Classes Schedule & Study Materials / Tutes */}
            <div className="grid grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-2">
                {/* 4. My Classes & Schedule */}
                <section className="app-card p-4 sm:p-6">
                    <div className="border-b border-slate-100 pb-3">
                        <h2 className="text-base sm:text-lg font-bold leading-snug text-slate-900">
                            මගේ පන්ති සහ කාලසටහන
                        </h2>
                        <p className="text-xs font-semibold text-blue-700">Class Schedule</p>
                    </div>
                    <div className="mt-3.5 space-y-2.5">
                        {data.classes.length ? (
                            data.classes.map((classItem) => (
                                <div
                                    key={classItem._id}
                                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 hover:bg-blue-50/40 hover:border-blue-200 transition"
                                >
                                    <div className="min-w-0">
                                        <p className="font-bold text-sm sm:text-base text-slate-900 leading-snug">
                                            {classItem.className}
                                        </p>
                                        <p className="text-xs font-medium text-slate-600 mt-0.5">
                                            {classItem.subject} · {classItem.location || 'Main Hall'}
                                        </p>
                                    </div>
                                    <span className="self-start sm:self-center inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-800 shrink-0">
                                        <span>📅</span>
                                        <span>
                                            {classItem.day}s · {classItem.startTime} - {classItem.endTime}
                                        </span>
                                    </span>
                                </div>
                            ))
                        ) : (
                            <p className="py-4 text-sm font-medium text-slate-500">No active classes enrolled.</p>
                        )}
                    </div>
                </section>

                {/* 5. Study Materials / Tutes */}
                <section className="app-card p-4 sm:p-6">
                    <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
                        <div>
                            <h2 className="text-base sm:text-lg font-bold leading-snug text-slate-900">
                                පාඩම් නිබන්ධන
                            </h2>
                            <p className="text-xs font-semibold text-blue-700">Study Materials & Tutes</p>
                        </div>
                        {materials.length > 0 && (
                            <button
                                type="button"
                                onClick={openAllMaterialsModal}
                                className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700 transition hover:bg-blue-100"
                            >
                                <span>සියල්ල ({data.totalMaterialsCount ?? materials.length})</span>
                                <span>→</span>
                            </button>
                        )}
                    </div>

                    {materials.length > 0 ? (
                        <div className="mt-3.5 overflow-hidden rounded-xl border border-slate-200 bg-white divide-y divide-slate-100 shadow-xs">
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
                                            aria-label="View material"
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
                                            aria-label="Download material"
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
                    ) : (
                        <div className="py-6 text-center flex flex-col items-center justify-center">
                            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-slate-100 text-slate-500 mb-2">
                                <Icon name="materials" size={19} />
                            </span>
                            <p className="text-sm font-bold text-slate-800">තවම නිබන්ධන එක් කර නැත</p>
                            <p className="mt-1 text-xs font-medium text-slate-500 max-w-xs">
                                ගුරුතුමා Tutes සහ ප්‍රශ්න පත්‍ර එක් කළ විට මෙහි දිස්වේ.
                            </p>
                        </div>
                    )}
                </section>
            </div>

            {/* All Study Materials Searchable Modal (portaled above bottom nav) */}
            {showAllMaterials &&
                createPortal(
                    <div
                        className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-slate-900/50 p-0 sm:p-4 backdrop-blur-2xs animate-fade-in"
                        onClick={() => setShowAllMaterials(false)}
                    >
                        <div
                            className="flex max-h-[85vh] w-full sm:max-w-xl flex-col overflow-hidden rounded-t-3xl sm:rounded-2xl border border-slate-200 bg-white shadow-2xl"
                            onClick={(e) => e.stopPropagation()}
                        >
                            <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-5 py-4">
                                <div>
                                    <h3 className="text-base font-bold text-slate-900 leading-snug">
                                        සියලුම පාඩම් නිබන්ධන
                                    </h3>
                                    <p className="text-xs font-semibold text-blue-700">
                                        All Study Materials & Tutes ({allMaterials.length})
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setShowAllMaterials(false)}
                                    aria-label="Close materials modal"
                                    className="flex h-8 w-8 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition font-bold text-sm"
                                >
                                    ✕
                                </button>
                            </div>

                            <div className="border-b border-slate-100 bg-slate-50/70 px-5 py-3">
                                <input
                                    type="search"
                                    value={materialSearch}
                                    onChange={(e) => setMaterialSearch(e.target.value)}
                                    placeholder="නිබන්ධනය සොයන්න... (Search)"
                                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                                />
                            </div>

                            <div className="flex-1 overflow-y-auto p-4 pb-6 sm:p-5">
                                {materialsLoading ? (
                                    <p className="py-10 text-center text-xs font-semibold text-slate-400">
                                        නිබන්ධන ලබාගනිමින් පවතී...
                                    </p>
                                ) : filteredAllMaterials.length > 0 ? (
                                    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white divide-y divide-slate-100">
                                        {filteredAllMaterials.map((mat) => (
                                            <div
                                                key={mat._id}
                                                className="flex items-center justify-between gap-3 p-3.5 transition hover:bg-slate-50/80"
                                            >
                                                <div className="flex items-center gap-3 min-w-0 flex-1">
                                                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-blue-100 bg-blue-50 text-blue-600">
                                                        <Icon name="materials" size={18} />
                                                    </span>
                                                    <div className="min-w-0 flex-1">
                                                        <p className="text-sm font-bold text-slate-900 leading-snug">
                                                            {mat.title}
                                                        </p>
                                                        {mat.description && (
                                                            <p className="mt-0.5 text-xs font-medium text-slate-500 line-clamp-2">
                                                                {mat.description}
                                                            </p>
                                                        )}
                                                        <p className="mt-0.5 text-[11px] font-medium text-slate-400">
                                                            {mat.assignedClass?.className} ·{' '}
                                                            {new Date(mat.createdAt || mat.uploadDate).toLocaleDateString(
                                                                'en-US',
                                                                { month: 'short', day: 'numeric', year: 'numeric' }
                                                            )}
                                                        </p>
                                                    </div>
                                                </div>
                                                <div className="flex items-center gap-1.5 shrink-0">
                                                    <a
                                                        href={toPreviewHref(mat.fileUrl)}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        title="බලන්න · View"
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
                                ) : (
                                    <p className="py-10 text-center text-xs font-semibold text-slate-500">
                                        ගැළපෙන නිබන්ධන කිසිවක් හමු නොවීය (No matching materials).
                                    </p>
                                )}
                            </div>
                        </div>
                    </div>,
                    document.body
                )}
        </div>
    );
};

export default StudentHome;

import { useEffect, useState } from 'react';
import api from '../api/client';
import StudentPageHeader from '../components/StudentPageHeader';

const PAGE_SIZE = 5;

const MONTH_OPTIONS = [
    { value: 'all', label: 'All Months · සියලුම මාස' },
    { value: '01', label: 'January · ජනවාරි' },
    { value: '02', label: 'February · පෙබරවාරි' },
    { value: '03', label: 'March · මාර්තු' },
    { value: '04', label: 'April · අප්‍රේල්' },
    { value: '05', label: 'May · මැයි' },
    { value: '06', label: 'June · ජූනි' },
    { value: '07', label: 'July · ජූලි' },
    { value: '08', label: 'August · අගෝස්තු' },
    { value: '09', label: 'September · සැප්තැම්බර්' },
    { value: '10', label: 'October · ඔක්තෝබර්' },
    { value: '11', label: 'November · නොවැම්බර්' },
    { value: '12', label: 'December · දෙසැම්බර්' },
];

const getMonthPart = (value) => {
    if (!value) return '';
    const d = new Date(value);
    return String(d.getMonth() + 1).padStart(2, '0');
};

const CATEGORIES = [
    { id: 'all', label: 'සියල්ල · All', types: null },
    { id: 'weekly', label: 'සතිපතා · Weekly', types: ['Weekly Test'] },
    { id: 'monthly', label: 'මාසික · Monthly', types: ['Monthly Exam'] },
    { id: 'term', label: 'වාර විභාග · Term', types: ['Term Exam'] },
    { id: 'other', label: 'වෙනත් · Others', types: ['Model Paper', 'Revision Test', 'Assignment'] },
];

const EXAM_TYPE_LABELS = {
    'Weekly Test': 'සතිපතා පරීක්ෂණය · Weekly Test',
    'Monthly Exam': 'මාසික විභාගය · Monthly Exam',
    'Term Exam': 'වාර විභාගය · Term Exam',
    'Model Paper': 'ආදර්ශ ප්‍රශ්න පත්‍රය · Model Paper',
    'Revision Test': 'පුනරීක්ෂණ පරීක්ෂණය · Revision Test',
    Assignment: 'පැවරුම · Assignment',
};

const STATUS_LABELS = {
    Absent: { text: 'පැමිණ නැත (Absent)', tone: 'bg-rose-50 text-rose-700 border-rose-200' },
    Excused: { text: 'නිදහස් කර ඇත (Excused)', tone: 'bg-amber-50 text-amber-800 border-amber-200' },
    Pending: { text: 'සකසමින් පවතී (Pending)', tone: 'bg-slate-100 text-slate-600 border-slate-200' },
};

const dateText = (value) =>
    value
        ? new Date(value).toLocaleDateString('en-US', {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
          })
        : '';

const scoreTone = (percentage) => {
    if (percentage >= 75) return 'text-emerald-700 bg-emerald-50 border-emerald-300';
    if (percentage >= 50) return 'text-blue-700 bg-blue-50 border-blue-300';
    if (percentage >= 35) return 'text-amber-800 bg-amber-50 border-amber-300';
    return 'text-rose-700 bg-rose-50 border-rose-300';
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

const RatingCard = ({ rating, subjectResults = [] }) => {
    const latestSubjectResult = subjectResults[0] || null;
    const previousSubjectResult = subjectResults[1] || null;
    const avgScore =
        subjectResults.length > 0
            ? Math.round(
                  subjectResults.reduce((sum, r) => sum + Number(r.percentage || 0), 0) /
                      subjectResults.length
              )
            : Math.round(rating.components?.recentPerformance ?? rating.overallRating ?? 0);
    const displayGrade = getOLGrade(avgScore);
    const gradeMeta = getGradeMeta(displayGrade);
    const latestPct =
        latestSubjectResult?.percentage != null
            ? Math.round(Number(latestSubjectResult.percentage))
            : null;
    const scoreDiff =
        latestSubjectResult && previousSubjectResult
            ? Math.round(
                  Number(latestSubjectResult.percentage || 0) -
                      Number(previousSubjectResult.percentage || 0)
              )
            : null;

    return (
        <article className="app-card p-4 sm:p-6 text-slate-900">
            <div className="flex items-center justify-between gap-2 pb-3">
                <div className="min-w-0">
                    <h2 className="text-base sm:text-lg font-bold leading-snug text-slate-900 truncate">
                        සමස්ත ප්‍රගතිය
                    </h2>
                    <p className="text-[11px] sm:text-xs font-semibold text-blue-600 truncate">
                        {rating.subject} · Grade {rating.grade}
                    </p>
                </div>
                <span className={`shrink-0 rounded-full border px-2.5 sm:px-3 py-1 text-[11px] sm:text-xs font-semibold ${gradeMeta.pillClass}`}>
                    {gradeMeta.label}
                </span>
            </div>

            <div className="mt-2 flex items-start justify-between gap-2">
                <div>
                    <div className="flex items-center gap-2.5 sm:gap-3">
                        <div className="flex items-baseline gap-0.5 leading-none">
                            <span className="text-4xl sm:text-5xl font-black tracking-tight text-blue-600">
                                {avgScore}%
                            </span>
                        </div>
                        <span
                            className={`inline-flex items-center justify-center rounded-xl border px-3 py-1 text-sm sm:text-base font-black ${gradeMeta.badgeClass}`}
                        >
                            Grade {displayGrade}
                        </span>
                    </div>
                    <p className="mt-1.5 text-[11px] font-semibold text-slate-500">
                        සාමාන්‍ය ලකුණු · Average Marks
                        {subjectResults.length > 0 ? ` (විභාග ${subjectResults.length})` : ''}
                    </p>
                </div>
            </div>

            {/* Visual Grade Scale Bar — Sri Lankan O/L boundaries (F:0-34, S:35-49, C:50-64, B:65-74, A:75-100) */}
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
                            left: `${Math.max(3, Math.min(97, Number(avgScore) || 0))}%`,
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

            {/* 3 Perfectly Aligned Side-by-Side Tiles (Mobile & Desktop) */}
            <div className="mt-4 grid grid-cols-3 gap-2 sm:gap-3">
                <div className="rounded-2xl bg-slate-50/90 border border-slate-200/60 px-2 py-2.5 sm:p-3.5 text-center">
                    <p className="text-base sm:text-2xl font-black text-slate-900 leading-none">
                        {latestPct != null ? `${latestPct}%` : '—'}
                    </p>
                    <p className="mt-1.5 text-[10px] sm:text-xs font-bold text-slate-700 leading-tight">
                        අවසන් විභාගය
                    </p>
                    <p className="mt-0.5 text-[9.5px] sm:text-[11px] font-medium text-slate-400 leading-tight">
                        Latest
                    </p>
                </div>

                <div className="rounded-2xl bg-slate-50/90 border border-slate-200/60 px-2 py-2.5 sm:p-3.5 text-center">
                    <p className="text-base sm:text-2xl font-black text-slate-900 leading-none">
                        {latestSubjectResult?.gradeRank && latestSubjectResult?.cohortSize
                            ? `${latestSubjectResult.gradeRank}/${latestSubjectResult.cohortSize}`
                            : '—'}
                    </p>
                    <p className="mt-1.5 text-[10px] sm:text-xs font-bold text-slate-700 leading-tight">ස්ථානය</p>
                    <p className="mt-0.5 text-[9.5px] sm:text-[11px] font-medium text-slate-400 leading-tight truncate">
                        {latestSubjectResult?.gradeRank && latestSubjectResult?.cohortSize
                            ? `ළමුන් ${latestSubjectResult.cohortSize}න්`
                            : 'Rank'}
                    </p>
                </div>

                <div
                    className={`rounded-2xl border px-2 py-2.5 sm:p-3.5 text-center ${
                        scoreDiff > 0
                            ? 'bg-emerald-50/75 border-emerald-200/70'
                            : scoreDiff < 0
                            ? 'bg-rose-50/75 border-rose-200/70'
                            : 'bg-slate-50/90 border-slate-200/60'
                    }`}
                >
                    <p
                        className={`text-base sm:text-2xl font-black leading-none ${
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
                        className={`mt-1.5 text-[10px] sm:text-xs font-bold leading-tight ${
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
                        className={`mt-0.5 text-[9.5px] sm:text-[11px] font-medium leading-tight ${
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
        </article>
    );
};

const ResultRow = ({ result, isOpen, onToggle }) => {
    const typeText = EXAM_TYPE_LABELS[result.exam?.type] || result.exam?.type || 'Exam';
    const statusInfo = STATUS_LABELS[result.resultStatus] || {
        text: result.resultStatus,
        tone: 'bg-slate-100 text-slate-600 border-slate-200',
    };
    const isCompleted = result.resultStatus === 'Completed';
    const gradeLetter = result.performanceGrade || result.ratingGrade || '';

    return (
        <article
            className={`overflow-hidden rounded-2xl border bg-white transition-all ${
                isOpen
                    ? 'border-blue-200/90 shadow-[0_6px_20px_-8px_rgba(37,99,235,0.14)]'
                    : 'border-slate-200/70 hover:border-blue-200/80'
            }`}
        >
            <button
                type="button"
                onClick={onToggle}
                aria-expanded={isOpen}
                className="flex w-full items-center justify-between gap-2.5 p-3.5 sm:p-4 text-left transition hover:bg-slate-50/70 active:bg-slate-50"
            >
                <div className="min-w-0 flex-1">
                    <p className="truncate text-sm sm:text-base font-bold text-slate-900 leading-snug">
                        {result.exam?.name}
                    </p>
                    <p className="mt-0.5 truncate text-[11px] sm:text-xs font-medium text-slate-500">
                        {typeText.split(' · ')[0]} · {dateText(result.exam?.examDate)}
                    </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                    {isCompleted ? (
                        <span
                            className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1 text-xs font-black ${scoreTone(
                                result.percentage
                            )}`}
                        >
                            <span>{result.percentage}%</span>
                            {gradeLetter && <span className="opacity-80">· {gradeLetter}</span>}
                        </span>
                    ) : (
                        <span className={`rounded-xl border px-2.5 py-1 text-[11px] font-bold ${statusInfo.tone}`}>
                            {result.resultStatus}
                        </span>
                    )}
                    <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.4"
                        className={`h-4 w-4 text-slate-400 transition-transform duration-200 ${
                            isOpen ? 'rotate-180 text-blue-600' : ''
                        }`}
                    >
                        <path strokeLinecap="round" strokeLinejoin="round" d="M6 9l6 6 6-6" />
                    </svg>
                </div>
            </button>

            {isOpen && (
                <div className="border-t border-slate-100 bg-slate-50/60 px-3.5 pb-4 pt-3 sm:px-4 space-y-3 animate-fade-in">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold text-slate-500">
                        <span className="inline-flex rounded-full bg-blue-50 border border-blue-200 px-2.5 py-0.5 text-blue-700">
                            {typeText}
                        </span>
                        <span>{result.exam?.subject}</span>
                    </div>

                    {isCompleted ? (
                        <div className="grid grid-cols-3 gap-2 sm:gap-2.5">
                            <div className="rounded-xl border border-blue-100 bg-blue-50/70 px-2 py-2.5 sm:p-3 text-center">
                                <p className="text-sm sm:text-base font-black text-blue-950 leading-none">
                                    {result.marksObtained}/{result.exam?.totalMarks}
                                </p>
                                <p className="mt-1.5 text-[11px] font-bold text-blue-700 leading-tight">ලකුණු</p>
                                <p className="text-[10px] font-medium text-blue-600/80 leading-tight">Marks</p>
                            </div>
                            <div className="rounded-xl bg-white border border-slate-200 px-2 py-2.5 sm:p-3 text-center">
                                <p className="text-sm sm:text-base font-black text-slate-900 leading-none">
                                    {gradeLetter || '—'}
                                </p>
                                <p className="mt-1.5 text-[11px] font-bold text-slate-700 leading-tight">සාමාර්ථය</p>
                                <p className="text-[10px] font-medium text-slate-400 leading-tight">Grade</p>
                            </div>
                            <div className="rounded-xl bg-white border border-slate-200 px-2 py-2.5 sm:p-3 text-center">
                                <p className="text-sm sm:text-base font-black text-slate-900 leading-none">
                                    {result.gradeRank && result.cohortSize
                                        ? `${result.gradeRank}/${result.cohortSize}`
                                        : '—'}
                                </p>
                                <p className="mt-1.5 text-[11px] font-bold text-slate-700 leading-tight">ස්ථානය</p>
                                <p className="text-[10px] font-medium text-slate-400 leading-tight">Rank</p>
                            </div>
                        </div>
                    ) : (
                        <div className={`rounded-xl border p-3 text-xs font-semibold ${statusInfo.tone}`}>
                            {statusInfo.text}
                        </div>
                    )}

                    {result.remarks && (
                        <div className="rounded-xl border border-blue-100 bg-blue-50/60 p-3">
                            <p className="text-xs font-bold text-blue-800">
                                👨‍🏫 ගුරුතුමාගේ සටහන (Teacher&apos;s Note):
                            </p>
                            <p className="mt-0.5 text-xs sm:text-sm font-medium text-slate-800 leading-relaxed">
                                {result.remarks}
                            </p>
                        </div>
                    )}
                </div>
            )}
        </article>
    );
};

const barFillTone = (percentage) => {
    if (percentage >= 75) return 'bg-emerald-500';
    if (percentage >= 50) return 'bg-blue-500';
    if (percentage >= 35) return 'bg-amber-400';
    return 'bg-rose-500';
};

const ProgressTrendChart = ({ completedResults }) => {
    // Show chronological trend (oldest -> newest) for up to 8 most recent completed exams
    const points = completedResults
        .slice(0, 8)
        .reverse();

    if (points.length < 2) return null;

    return (
        <section className="app-card p-4 sm:p-6">
            <div className="pb-3 mb-3">
                <h2 className="text-base sm:text-lg font-bold leading-snug text-slate-900">
                    ලකුණු ප්‍රගති ප්‍රස්ථාරය
                </h2>
                <p className="text-[11px] sm:text-xs font-semibold text-blue-600">
                    Exam Score Progress Trend
                </p>
            </div>

            <div className="flex items-end justify-between gap-2 sm:gap-3 pt-2 h-40">
                {points.map((item) => {
                    const pct = Math.max(6, Math.min(100, Number(item.percentage || 0)));
                    const shortDate = item.exam?.examDate
                        ? new Date(item.exam.examDate).toLocaleDateString('en-US', {
                              month: 'short',
                              day: 'numeric',
                          })
                        : '';
                    return (
                        <div
                            key={item._id}
                            className="flex flex-1 min-w-0 flex-col items-center justify-end h-full"
                            title={`${item.exam?.name}: ${item.percentage}%`}
                        >
                            <span className="mb-1 text-[10px] sm:text-[11px] font-black text-slate-700">
                                {item.percentage}%
                            </span>
                            <div className="flex w-full max-w-[40px] flex-1 items-end rounded-xl bg-slate-100/80 p-1">
                                <div
                                    className={`w-full rounded-lg transition-all duration-300 ${barFillTone(item.percentage)}`}
                                    style={{ height: `${pct}%` }}
                                />
                            </div>
                            <span className="mt-1.5 w-full truncate text-center text-[10px] font-semibold text-slate-400">
                                {shortDate || item.exam?.name}
                            </span>
                        </div>
                    );
                })}
            </div>
        </section>
    );
};

const StudentResults = () => {
    const currentYear = new Date().getFullYear();
    const yearOptions = [currentYear, currentYear - 1, currentYear - 2];

    const [year, setYear] = useState(currentYear);
    const [selectedMonth, setSelectedMonth] = useState('all');
    const [data, setData] = useState(null);
    const [activeCategoryId, setActiveCategoryId] = useState('all');
    const [expandedId, setExpandedId] = useState(null);
    const [page, setPage] = useState(1);
    const [error, setError] = useState('');

    useEffect(() => {
        api.get(`/student-portal/results?year=${year}`)
            .then((response) => {
                const payload = response.data.data;
                setError('');
                setData(payload);
                setSelectedMonth('all');
                setActiveCategoryId('all');
                setPage(1);

                // Auto-expand only the single newest exam so parents immediately see latest marks without clutter
                const newest = [...(payload?.results || [])].sort(
                    (a, b) => new Date(b.exam?.examDate) - new Date(a.exam?.examDate)
                )[0];
                setExpandedId(newest?._id || null);
            })
            .catch((requestError) =>
                setError(requestError.response?.data?.error || 'Failed to load results')
            );
    }, [year]);

    const sortedResults = [...(data?.results || [])].sort(
        (a, b) => new Date(b.exam?.examDate) - new Date(a.exam?.examDate)
    );

    const monthFilteredResults =
        selectedMonth === 'all'
            ? sortedResults
            : sortedResults.filter((r) => getMonthPart(r.exam?.examDate) === selectedMonth);

    const completedResults = monthFilteredResults.filter((r) => r.resultStatus === 'Completed');

    const categoryCount = (category) =>
        category.types
            ? monthFilteredResults.filter((r) => category.types.includes(r.exam?.type)).length
            : monthFilteredResults.length;

    // Show only categories that actually have results
    const nonEmptySubCategories = CATEGORIES.filter(
        (cat) => cat.id !== 'all' && categoryCount(cat) > 0
    );
    const showCategoryTabs = nonEmptySubCategories.length > 1;
    const visibleCategories = showCategoryTabs ? [CATEGORIES[0], ...nonEmptySubCategories] : [];

    const selectedCategory =
        CATEGORIES.find((cat) => cat.id === activeCategoryId) || CATEGORIES[0];

    const filteredResults = selectedCategory.types
        ? monthFilteredResults.filter((r) => selectedCategory.types.includes(r.exam?.type))
        : monthFilteredResults;

    const totalPages = Math.max(1, Math.ceil(filteredResults.length / PAGE_SIZE));
    const safePage = Math.min(page, totalPages);
    const visibleResults = filteredResults.slice(
        (safePage - 1) * PAGE_SIZE,
        safePage * PAGE_SIZE
    );

    return (
        <div className="animate-fade-in space-y-5 sm:space-y-6">
            <StudentPageHeader
                eyebrow="Examination Results"
                title="මගේ ප්‍රතිඵල"
                description="ඔබගේ සියලුම විභාග ලකුණු, පන්තියේ ස්ථානය සහ ප්‍රගති වාර්තාව."
            >
                <div className="grid w-full grid-cols-[106px_1fr] gap-2 sm:flex sm:w-auto sm:items-center">
                    <div className="flex items-center justify-between gap-1 rounded-xl border border-slate-200/90 bg-white px-2.5 py-2 sm:px-3 sm:py-1.5 shadow-2xs">
                        <span className="text-[11px] sm:text-xs font-semibold text-slate-400">Year:</span>
                        <select
                            aria-label="Select academic year"
                            value={year}
                            onChange={(e) => setYear(Number(e.target.value))}
                            className="border-none bg-transparent py-0 pr-0.5 text-xs sm:text-sm font-extrabold text-slate-900 outline-none focus:ring-0 cursor-pointer"
                        >
                            {yearOptions.map((y) => (
                                <option key={y} value={y}>
                                    {y}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="flex min-w-0 items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white px-2.5 py-2 sm:px-3 sm:py-1.5 shadow-2xs">
                        <span className="shrink-0 text-[11px] sm:text-xs font-semibold text-slate-400">Month:</span>
                        <select
                            aria-label="Select month"
                            value={selectedMonth}
                            onChange={(e) => {
                                setSelectedMonth(e.target.value);
                                setActiveCategoryId('all');
                                setPage(1);
                            }}
                            className="w-full min-w-0 truncate border-none bg-transparent py-0 pr-1 text-xs sm:text-sm font-bold text-slate-900 outline-none focus:ring-0 cursor-pointer"
                        >
                            {MONTH_OPTIONS.map((m) => (
                                <option key={m.value} value={m.value}>
                                    {m.label}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>
            </StudentPageHeader>

            {error && (
                <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs font-semibold text-rose-700">
                    {error}
                </div>
            )}
            {!data && !error && (
                <div className="animate-pulse space-y-4">
                    <div className="h-[250px] rounded-[20px] border border-slate-200/60 bg-white p-5 space-y-4">
                        <div className="h-5 w-36 rounded-lg bg-slate-200/80" />
                        <div className="h-12 w-44 rounded-xl bg-slate-200/70" />
                        <div className="h-2.5 w-full rounded-full bg-slate-200/60" />
                        <div className="grid grid-cols-3 gap-2.5 pt-2">
                            <div className="h-20 rounded-2xl bg-slate-100" />
                            <div className="h-20 rounded-2xl bg-slate-100" />
                            <div className="h-20 rounded-2xl bg-slate-100" />
                        </div>
                    </div>
                    <div className="h-[220px] rounded-[20px] border border-slate-200/60 bg-white p-5 space-y-3">
                        <div className="h-5 w-44 rounded-lg bg-slate-200/80" />
                        <div className="h-14 rounded-2xl bg-slate-100" />
                        <div className="h-14 rounded-2xl bg-slate-100" />
                    </div>
                </div>
            )}

            {data && (
                <>
                    {/* Overall Subject Progress Cards */}
                    {data.ratings.length > 0 && (
                        <section
                            className={`grid grid-cols-1 gap-5 ${
                                data.ratings.length > 1 ? 'lg:grid-cols-2' : ''
                            }`}
                        >
                            {data.ratings.map((rating) => {
                                const subjectResults = sortedResults.filter(
                                    (r) =>
                                        r.resultStatus === 'Completed' &&
                                        r.exam?.subject === rating.subject
                                );
                                return (
                                    <RatingCard
                                        key={rating._id}
                                        rating={rating}
                                        subjectResults={subjectResults}
                                    />
                                );
                            })}
                        </section>
                    )}

                    {/* Visual Score Progress Chart (appears automatically when 2+ exams are published) */}
                    <ProgressTrendChart completedResults={completedResults} />

                    {/* Unified All Exam Results Section */}
                    <section className="app-card p-4 sm:p-6 space-y-4">
                        <div className="flex items-center justify-between pb-1">
                            <div>
                                <h2 className="text-base sm:text-lg font-bold leading-snug text-slate-900">
                                    විභාග ලකුණු වාර්තාව
                                </h2>
                                <p className="text-[11px] sm:text-xs font-semibold text-blue-600">
                                    Examination Marks & Class Rankings
                                </p>
                            </div>
                            {totalPages > 1 && (
                                <span className="text-xs font-semibold text-slate-400">
                                    Page {safePage} of {totalPages}
                                </span>
                            )}
                        </div>

                        {/* Smart Category Filter Tabs — horizontally scrollable on mobile */}
                        {showCategoryTabs && (
                            <div className="flex flex-nowrap sm:flex-wrap gap-2 overflow-x-auto pb-1 -mx-1 px-1 print-hidden">
                                {visibleCategories.map((category) => {
                                    const active = category.id === activeCategoryId;
                                    const count = categoryCount(category);
                                    return (
                                        <button
                                            key={category.id}
                                            type="button"
                                            onClick={() => {
                                                setActiveCategoryId(category.id);
                                                setPage(1);
                                            }}
                                            className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border px-3 py-1.5 text-xs font-bold transition active:scale-[0.97] ${
                                                active
                                                    ? 'border-blue-600 bg-blue-50 text-blue-700 shadow-2xs'
                                                    : 'border-slate-200/80 bg-slate-50/70 text-slate-600 hover:bg-slate-100'
                                            }`}
                                        >
                                            <span>{category.label}</span>
                                            <span
                                                className={`inline-flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 text-[11px] font-bold ${
                                                    active
                                                        ? 'bg-blue-600 text-white'
                                                        : 'bg-slate-200 text-slate-700'
                                                }`}
                                            >
                                                {count}
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>
                        )}

                        {visibleResults.length > 0 ? (
                            <>
                                <div className="space-y-2.5">
                                    {visibleResults.map((result) => (
                                        <ResultRow
                                            key={result._id}
                                            result={result}
                                            isOpen={expandedId === result._id}
                                            onToggle={() =>
                                                setExpandedId((prev) =>
                                                    prev === result._id ? null : result._id
                                                )
                                            }
                                        />
                                    ))}
                                </div>

                                {totalPages > 1 && (
                                    <div className="flex items-center justify-between pt-2 print-hidden">
                                        <button
                                            type="button"
                                            disabled={safePage <= 1}
                                            onClick={() => setPage((p) => Math.max(1, p - 1))}
                                            className="rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-bold text-slate-700 shadow-2xs transition hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
                                        >
                                            ← Previous
                                        </button>
                                        <span className="text-xs font-semibold text-slate-500">
                                            {(safePage - 1) * PAGE_SIZE + 1}–
                                            {Math.min(safePage * PAGE_SIZE, filteredResults.length)} /{' '}
                                            {filteredResults.length}
                                        </span>
                                        <button
                                            type="button"
                                            disabled={safePage >= totalPages}
                                            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                                            className="rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-bold text-slate-700 shadow-2xs transition hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
                                        >
                                            Next →
                                        </button>
                                    </div>
                                )}
                            </>
                        ) : (
                            <div className="py-9 text-center flex flex-col items-center justify-center">
                                <div className="h-12 w-12 rounded-2xl bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600 text-xl font-bold mb-2.5">
                                    📝
                                </div>
                                <p className="text-sm sm:text-base font-bold text-slate-900">
                                    {`${year} වර්ෂය සඳහා තවම විභාග ප්‍රතිඵල නිකුත් කර නැත`}
                                </p>
                                <p className="mt-1 text-xs sm:text-sm font-medium text-slate-500 max-w-sm">
                                    ගුරුතුමා විසින් විභාග ලකුණු ප්‍රසිද්ධ කළ පසු ඔබගේ ප්‍රතිඵල සහ පන්තියේ ස්ථානය මෙහි දිස්වේ.
                                </p>
                            </div>
                        )}
                    </section>
                </>
            )}
        </div>
    );
};

export default StudentResults;

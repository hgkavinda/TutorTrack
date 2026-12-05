import { useEffect, useMemo, useState } from 'react';
import api from '../api/client';

const currentYear = new Date().getFullYear();
const money = (value) => `Rs. ${Number(value || 0).toLocaleString()}`;
const displayDate = (value) =>
    value
        ? new Date(value).toLocaleDateString('en-US', {
              month: 'short',
              day: 'numeric',
              year: 'numeric',
          })
        : '—';

const getOLGrade = (pct) => {
    const n = Number(pct || 0);
    if (n >= 75) return 'A';
    if (n >= 65) return 'B';
    if (n >= 50) return 'C';
    if (n >= 35) return 'S';
    return 'F';
};

const Reports = () => {
    const [students, setStudents] = useState([]);
    const [studentId, setStudentId] = useState('');
    const [year, setYear] = useState(currentYear);
    const [report, setReport] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const yearOptions = useMemo(() => [currentYear - 1, currentYear, currentYear + 1], []);

    useEffect(() => {
        api.get('/students?status=active')
            .then((response) => {
                const loaded = response.data.data || [];
                setStudents(loaded);
                if (loaded.length > 0) {
                    setStudentId(loaded[0]._id);
                }
            })
            .catch((requestError) =>
                setError(requestError.response?.data?.error || 'Failed to load students')
            );
    }, []);

    // Auto-load report whenever student or year changes
    useEffect(() => {
        if (!studentId) return;
        let cancelled = false;
        const loadReport = async () => {
            setLoading(true);
            setError('');
            try {
                const response = await api.get(`/students/${studentId}/report?year=${year}`);
                if (!cancelled) setReport(response.data.data);
            } catch (requestError) {
                if (!cancelled) {
                    setError(requestError.response?.data?.error || 'Failed to load student report');
                }
            } finally {
                if (!cancelled) setLoading(false);
            }
        };
        loadReport();
        return () => {
            cancelled = true;
        };
    }, [studentId, year]);

    const presentTotal =
        Number(report?.attendance?.summary?.Present || 0) +
        Number(report?.attendance?.summary?.Late || 0);
    const absentTotal = Number(report?.attendance?.summary?.Absent || 0);
    const avgPct = Math.round(Number(report?.performance?.summary?.average || 0));
    const bestPct = Math.round(Number(report?.performance?.summary?.best || 0));
    const completedExams = Number(report?.performance?.summary?.completedExams || 0);

    return (
        <div className="animate-fade-in space-y-5">
            {/* Clean Borderless Header */}
            <div className="flex flex-wrap items-end justify-between gap-3 px-0.5 print:hidden">
                <div>
                    <p className="page-eyebrow">වාර්තා · Student Reports</p>
                    <h1 className="page-title mt-0.5">ශිෂ්‍ය ප්‍රගති වාර්තා</h1>
                    <p className="page-copy mt-1">
                        පැමිණීම, විභාග ලකුණු සහ පන්ති ගාස්තු එකම වාර්තාවකින් බලන්න.
                    </p>
                </div>
                {report && (
                    <button
                        type="button"
                        onClick={() => window.print()}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2.5 text-xs sm:text-sm font-bold text-white shadow-sm transition hover:bg-slate-800 active:scale-95 whitespace-nowrap"
                    >
                        <span>🖨</span>
                        <span>Print / PDF</span>
                    </button>
                )}
            </div>

            {/* Auto-Loading Filter Bar */}
            <div className="app-card grid grid-cols-1 gap-3 p-3.5 sm:grid-cols-[1fr_140px] sm:p-4 print:hidden">
                <div>
                    <label className="mb-1 block text-xs font-bold text-slate-600">
                        සිසුවා · Student
                    </label>
                    <select
                        value={studentId}
                        onChange={(event) => setStudentId(event.target.value)}
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-900"
                    >
                        <option value="">Select a student</option>
                        {students.map((student) => (
                            <option key={student._id} value={student._id}>
                                {student.studentId} — {student.fullName} (Gr {student.grade})
                            </option>
                        ))}
                    </select>
                </div>
                <div>
                    <label className="mb-1 block text-xs font-bold text-slate-600">
                        වර්ෂය · Year
                    </label>
                    <select
                        value={year}
                        onChange={(event) => setYear(Number(event.target.value))}
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-bold text-slate-900"
                    >
                        {yearOptions.map((y) => (
                            <option key={y} value={y}>
                                {y}
                            </option>
                        ))}
                    </select>
                </div>
            </div>

            {error && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs sm:text-sm font-semibold text-rose-700 print:hidden">
                    {error}
                </div>
            )}

            {loading && (
                <div className="app-card p-10 text-center text-xs font-semibold text-slate-500">
                    වාර්තාව සකසමින් පවතී...
                </div>
            )}

            {!loading && !report && !error && (
                <div className="app-card p-10 text-center text-sm font-medium text-slate-500">
                    වාර්තාව බැලීමට සිසුවෙක් තෝරන්න (Select a student to view report).
                </div>
            )}

            {!loading && report && (
                <article className="space-y-4">
                    {/* Report Header Card */}
                    <section className="app-card flex flex-col justify-between gap-3 p-5 sm:flex-row sm:items-center sm:p-6">
                        <div>
                            <p className="text-[11px] font-extrabold text-blue-700">
                                Maths By HG Kavinda — Student Progress Report
                            </p>
                            <h2 className="mt-1 text-xl sm:text-2xl font-black text-slate-900">
                                {report.student.fullName}
                            </h2>
                            <p className="mt-0.5 text-xs sm:text-sm font-medium text-slate-500">
                                {report.student.studentId} · Grade {report.student.grade} · Year {report.year}
                            </p>
                        </div>
                        <div className="text-xs sm:text-right sm:text-sm text-slate-600">
                            <p className="font-bold text-slate-800">
                                {report.student.parentName || 'Guardian not provided'}
                            </p>
                            <p className="text-slate-500">
                                {report.student.parentPhone || 'Contact not provided'}
                            </p>
                            <p className="mt-1 text-[11px] text-slate-400">
                                Generated {displayDate(report.generatedAt)}
                            </p>
                        </div>
                    </section>

                    {/* Attendance Summary (Clean 3-Col: Rate | Present | Absent) */}
                    <section className="app-card overflow-hidden">
                        <div className="border-b border-slate-100 px-4 py-3 sm:px-5">
                            <h3 className="text-sm font-bold text-slate-900">පැමිණීම · Attendance</h3>
                        </div>
                        <div className="grid grid-cols-3 divide-x divide-slate-100 text-center">
                            <div className="bg-blue-50/40 p-3.5 sm:p-4">
                                <p className="text-xl sm:text-2xl font-black text-blue-700 leading-none">
                                    {report.attendance.summary.rate}%
                                </p>
                                <p className="mt-1 text-[11px] font-bold text-blue-800">Attendance Rate</p>
                            </div>
                            <div className="bg-emerald-50/40 p-3.5 sm:p-4">
                                <p className="text-xl sm:text-2xl font-black text-emerald-700 leading-none">
                                    {presentTotal}
                                </p>
                                <p className="mt-1 text-[11px] font-bold text-emerald-800">Present</p>
                            </div>
                            <div className="bg-rose-50/40 p-3.5 sm:p-4">
                                <p className="text-xl sm:text-2xl font-black text-rose-700 leading-none">
                                    {absentTotal}
                                </p>
                                <p className="mt-1 text-[11px] font-bold text-rose-800">Absent</p>
                            </div>
                        </div>
                    </section>

                    {/* Exam Performance Summary + Clean Results Table */}
                    <section className="app-card overflow-hidden">
                        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 sm:px-5">
                            <h3 className="text-sm font-bold text-slate-900">
                                විභාග ප්‍රතිඵල · Examination Results
                            </h3>
                            {completedExams > 0 && (
                                <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-extrabold text-emerald-700">
                                    Grade {getOLGrade(avgPct)}
                                </span>
                            )}
                        </div>
                        <div className="grid grid-cols-3 divide-x divide-slate-100 border-b border-slate-100 text-center">
                            <div className="p-3.5 sm:p-4">
                                <p className="text-xl sm:text-2xl font-black text-slate-900 leading-none">
                                    {completedExams}
                                </p>
                                <p className="mt-1 text-[11px] font-bold text-slate-500">Exams</p>
                            </div>
                            <div className="bg-blue-50/40 p-3.5 sm:p-4">
                                <p className="text-xl sm:text-2xl font-black text-blue-700 leading-none">
                                    {completedExams > 0 ? `${avgPct}%` : '—'}
                                </p>
                                <p className="mt-1 text-[11px] font-bold text-blue-800">Average</p>
                            </div>
                            <div className="bg-emerald-50/40 p-3.5 sm:p-4">
                                <p className="text-xl sm:text-2xl font-black text-emerald-700 leading-none">
                                    {completedExams > 0 ? `${bestPct}%` : '—'}
                                </p>
                                <p className="mt-1 text-[11px] font-bold text-emerald-800">Highest</p>
                            </div>
                        </div>

                        {report.performance.results.length > 0 ? (
                            <div className="divide-y divide-slate-100">
                                {report.performance.results.map((result) => (
                                    <div
                                        key={result._id}
                                        className="flex items-center justify-between gap-3 px-4 py-3 sm:px-5"
                                    >
                                        <div className="min-w-0">
                                            <p className="truncate text-sm font-bold text-slate-900">
                                                {result.exam?.name}
                                            </p>
                                            <p className="text-[11px] font-medium text-slate-500">
                                                {result.exam?.type} · {displayDate(result.exam?.examDate)}
                                            </p>
                                        </div>
                                        <div className="shrink-0 text-right">
                                            {result.resultStatus === 'Completed' ? (
                                                <span className="rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-extrabold text-blue-700">
                                                    {result.marksObtained}/{result.exam?.totalMarks} (
                                                    {Math.round(result.percentage)}% · {getOLGrade(result.percentage)})
                                                </span>
                                            ) : (
                                                <span className="text-xs font-bold text-slate-400">
                                                    {result.resultStatus}
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p className="p-6 text-center text-xs font-medium text-slate-500">
                                {report.year} සඳහා ප්‍රතිඵල නොමැත (No published results).
                            </p>
                        )}
                    </section>

                    {/* Fees Summary */}
                    <section className="app-card overflow-hidden">
                        <div className="border-b border-slate-100 px-4 py-3 sm:px-5">
                            <h3 className="text-sm font-bold text-slate-900">පන්ති ගාස්තු · Fees</h3>
                        </div>
                        <div className="grid grid-cols-2 divide-x divide-y divide-slate-100 lg:grid-cols-4 lg:divide-y-0">
                            <div className="p-3.5 sm:p-4">
                                <p className="text-[11px] font-bold text-slate-500">Billed</p>
                                <p className="mt-1 whitespace-nowrap text-lg font-black text-slate-900 leading-none">
                                    {money(report.fees.summary.billed)}
                                </p>
                            </div>
                            <div className="bg-emerald-50/40 p-3.5 sm:p-4">
                                <p className="text-[11px] font-bold text-emerald-800">Paid</p>
                                <p className="mt-1 whitespace-nowrap text-lg font-black text-emerald-700 leading-none">
                                    {money(report.fees.summary.paid)}
                                </p>
                            </div>
                            <div className="bg-rose-50/40 p-3.5 sm:p-4">
                                <p className="text-[11px] font-bold text-rose-800">Outstanding</p>
                                <p className="mt-1 whitespace-nowrap text-lg font-black text-rose-600 leading-none">
                                    {money(report.fees.summary.outstanding)}
                                </p>
                            </div>
                            <div className="p-3.5 sm:p-4">
                                <p className="text-[11px] font-bold text-slate-500">Months</p>
                                <p className="mt-1 text-lg font-black text-slate-900 leading-none">
                                    {report.fees.invoices.length}
                                </p>
                                {report.fees.summary.waivedCount > 0 && (
                                    <p className="mt-0.5 text-[11px] font-medium text-blue-700">
                                        {report.fees.summary.waivedCount} Free Card
                                    </p>
                                )}
                            </div>
                        </div>
                    </section>
                </article>
            )}
        </div>
    );
};

export default Reports;

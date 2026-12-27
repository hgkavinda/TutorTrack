import { useCallback, useEffect, useState } from 'react';
import api from '../api/client';

const GRADES = ['6', '7', '8', '9', '10', '11'];

const STATUS_FILTERS = [
    { id: 'all', label: 'All Students' },
    { id: 'Completed', label: '✓ Completed' },
    { id: 'In Progress', label: '⏳ In Progress' },
    { id: 'Not Started', label: '✕ Not Started' },
];

const DalisaTracker = () => {
    const [grade, setGrade] = useState('');
    const [classId, setClassId] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');
    const [search, setSearch] = useState('');
    const [classes, setClasses] = useState([]);
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [targetInput, setTargetInput] = useState(3);
    const [savingTarget, setSavingTarget] = useState(false);
    const [targetSavedMsg, setTargetSavedMsg] = useState('');

    useEffect(() => {
        api.get('/classes')
            .then((res) => setClasses(res.data.data || []))
            .catch(() => {});
    }, []);

    const fetchTracker = useCallback(async () => {
        setLoading(true);
        setError('');
        try {
            const params = new URLSearchParams();
            if (grade) params.set('grade', grade);
            if (classId) params.set('classId', classId);
            const res = await api.get(`/dalisa/teacher/tracker?${params.toString()}`);
            setData(res.data.data);
            setTargetInput(res.data.data.weeklyTarget || 3);
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to load Dalisa tracker');
        } finally {
            setLoading(false);
        }
    }, [grade, classId]);

    useEffect(() => {
        fetchTracker();
    }, [fetchTracker]);

    const handleSaveTarget = async (e) => {
        e.preventDefault();
        setSavingTarget(true);
        setTargetSavedMsg('');
        try {
            await api.put('/dalisa/teacher/settings', { weeklyTarget: Number(targetInput) });
            setTargetSavedMsg('Weekly target updated!');
            await fetchTracker();
            setTimeout(() => setTargetSavedMsg(''), 2500);
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to update weekly target');
        } finally {
            setSavingTarget(false);
        }
    };

    const filteredStudents = (data?.students || []).filter((s) => {
        if (statusFilter !== 'all' && s.status !== statusFilter) return false;
        const q = search.trim().toLowerCase();
        if (!q) return true;
        return (
            s.fullName.toLowerCase().includes(q) ||
            s.studentId.toLowerCase().includes(q)
        );
    });

    const filteredClasses = grade
        ? classes.filter((c) => String(c.grade) === String(grade))
        : classes;

    return (
        <div className="animate-fade-in space-y-5 sm:space-y-6">
            {/* Header + Weekly Target Config */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <p className="page-eyebrow">Speed Maths Monitoring</p>
                    <h1 className="page-title mt-0.5">දැලිස වගු වාර්තාව · Dalisa Tracker</h1>
                    <p className="page-copy mt-1">
                        සතියේ අනිවාර්ය දැලිස වගු ඉලක්කය සම්පූර්ණ කළ සහ නොකළ සිසුන් බලන්න
                        {data?.weekKey ? ` (${data.weekKey})` : ''}.
                    </p>
                </div>

                <form
                    onSubmit={handleSaveTarget}
                    className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-white p-2.5 shadow-2xs"
                >
                    <label htmlFor="weeklyTargetInput" className="text-xs font-bold text-slate-600 pl-1">
                        සතියේ ඉලක්කය (Target/Week):
                    </label>
                    <input
                        id="weeklyTargetInput"
                        type="number"
                        min="1"
                        max="20"
                        value={targetInput}
                        onChange={(e) => setTargetInput(e.target.value)}
                        className="w-16 rounded-xl border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-center text-sm font-black text-slate-900"
                    />
                    <button
                        type="submit"
                        disabled={savingTarget}
                        className="rounded-xl bg-blue-600 px-3.5 py-1.5 text-xs font-bold text-white shadow-2xs transition hover:bg-blue-700 disabled:opacity-50"
                    >
                        {savingTarget ? 'Saving...' : 'Save'}
                    </button>
                    {targetSavedMsg && (
                        <span className="text-xs font-bold text-emerald-600">{targetSavedMsg}</span>
                    )}
                </form>
            </div>

            {error && (
                <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs font-semibold text-rose-700">
                    {error}
                </div>
            )}

            {/* Summary KPI Cards */}
            {data && (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <div className="app-card p-4">
                        <p className="text-xs font-bold text-slate-500">මුළු සිසුන් · Total</p>
                        <p className="mt-1 text-2xl sm:text-3xl font-black text-slate-900">
                            {data.summary.totalStudents}
                        </p>
                    </div>
                    <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
                        <p className="text-xs font-bold text-emerald-800">✓ සම්පූර්ණයි · Completed</p>
                        <p className="mt-1 text-2xl sm:text-3xl font-black text-emerald-700">
                            {data.summary.completedCount}
                        </p>
                    </div>
                    <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4">
                        <p className="text-xs font-bold text-amber-800">⏳ සිදුකරමින් · In Progress</p>
                        <p className="mt-1 text-2xl sm:text-3xl font-black text-amber-700">
                            {data.summary.inProgressCount}
                        </p>
                    </div>
                    <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-4">
                        <p className="text-xs font-bold text-rose-800">✕ නොකළ · Not Started</p>
                        <p className="mt-1 text-2xl sm:text-3xl font-black text-rose-700">
                            {data.summary.notStartedCount}
                        </p>
                    </div>
                </div>
            )}

            {/* Filters */}
            <div className="app-card p-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex flex-wrap items-center gap-2">
                    <select
                        aria-label="Filter by grade"
                        value={grade}
                        onChange={(e) => {
                            setGrade(e.target.value);
                            setClassId('');
                        }}
                        className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs sm:text-sm font-bold text-slate-800"
                    >
                        <option value="">All Grades</option>
                        {GRADES.map((g) => (
                            <option key={g} value={g}>
                                Grade {g}
                            </option>
                        ))}
                    </select>

                    <select
                        aria-label="Filter by class"
                        value={classId}
                        onChange={(e) => setClassId(e.target.value)}
                        className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs sm:text-sm font-bold text-slate-800"
                    >
                        <option value="">All Classes</option>
                        {filteredClasses.map((c) => (
                            <option key={c._id} value={c._id}>
                                {c.className}
                            </option>
                        ))}
                    </select>

                    <input
                        type="search"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search student..."
                        className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs sm:text-sm font-medium text-slate-800"
                    />
                </div>

                <div className="flex flex-wrap gap-1.5">
                    {STATUS_FILTERS.map((f) => (
                        <button
                            key={f.id}
                            type="button"
                            onClick={() => setStatusFilter(f.id)}
                            className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                                statusFilter === f.id
                                    ? 'border-blue-600 bg-blue-50 text-blue-700'
                                    : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                            }`}
                        >
                            {f.label}
                        </button>
                    ))}
                </div>
            </div>

            {/* Weekly Top 5 Leaderboard Strip */}
            {data?.leaderboard?.length > 0 && (
                <section className="app-card p-4 sm:p-5">
                    <h2 className="text-sm sm:text-base font-bold text-slate-900 mb-3">
                        🏆 මේ සතියේ වේගවත්ම සිසුන් {grade ? `(Grade ${grade})` : '(All Grades)'}
                    </h2>
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
                        {data.leaderboard.map((item, i) => (
                            <div
                                key={item._id}
                                className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3"
                            >
                                <div className="min-w-0">
                                    <p className="text-xs font-black text-amber-600">#{i + 1}</p>
                                    <p className="truncate text-sm font-bold text-slate-900">
                                        {item.fullName}
                                    </p>
                                    <p className="text-[11px] font-medium text-slate-500">
                                        G{item.grade} · {item.avgPercentage ?? 0}% avg
                                    </p>
                                </div>
                                <span className="shrink-0 rounded-lg bg-blue-50 border border-blue-200 px-2 py-1 text-xs font-black text-blue-700">
                                    {item.weeklyXp} XP
                                </span>
                            </div>
                        ))}
                    </div>
                </section>
            )}

            {/* Student Completion Table */}
            <section className="app-card overflow-hidden">
                {loading ? (
                    <div className="p-8 text-center text-sm font-medium text-slate-400">
                        Loading Dalisa tracking data...
                    </div>
                ) : filteredStudents.length === 0 ? (
                    <div className="p-10 text-center text-sm font-medium text-slate-500">
                        No students match the current filter.
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="border-b border-slate-100 bg-slate-50/80 text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                                <tr>
                                    <th className="px-4 py-3">Student</th>
                                    <th className="px-4 py-3">Grade</th>
                                    <th className="px-4 py-3">Weekly Goal</th>
                                    <th className="px-4 py-3">Avg Score</th>
                                    <th className="px-4 py-3">Highest Level</th>
                                    <th className="px-4 py-3">Status</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {filteredStudents.map((s) => (
                                    <tr key={s._id} className="hover:bg-slate-50/70 transition">
                                        <td className="px-4 py-3">
                                            <p className="font-bold text-slate-900">{s.fullName}</p>
                                            <p className="font-mono text-[11px] text-slate-500">
                                                {s.studentId}
                                            </p>
                                        </td>
                                        <td className="px-4 py-3 font-semibold text-slate-700">
                                            Grade {s.grade}
                                        </td>
                                        <td className="px-4 py-3 font-extrabold text-slate-900">
                                            {s.weeklyQualified} / {data?.weeklyTarget || 3}
                                            <span className="ml-1.5 text-[11px] font-medium text-slate-400">
                                                ({s.weeklyAttempts} tries)
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 font-bold text-slate-800">
                                            {s.avgPercentage != null ? `${s.avgPercentage}%` : '—'}
                                        </td>
                                        <td className="px-4 py-3">
                                            <span className="rounded-lg bg-indigo-50 border border-indigo-200/70 px-2 py-0.5 text-xs font-bold text-indigo-700">
                                                LVL {s.highestLevel || 0}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3">
                                            <span
                                                className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-bold ${
                                                    s.status === 'Completed'
                                                        ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                                        : s.status === 'In Progress'
                                                        ? 'border-amber-200 bg-amber-50 text-amber-800'
                                                        : 'border-rose-200 bg-rose-50 text-rose-700'
                                                }`}
                                            >
                                                {s.status}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>
        </div>
    );
};

export default DalisaTracker;

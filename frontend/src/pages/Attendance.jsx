import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../api/client';

const currentYear = new Date().getFullYear();

const getToday = () => {
    const now = new Date();
    const offset = now.getTimezoneOffset();
    return new Date(now.getTime() - offset * 60000).toISOString().slice(0, 10);
};

const STATUS_STYLES = {
    Present: 'bg-emerald-50 text-emerald-700 border-emerald-300',
    Absent: 'bg-rose-50 text-rose-700 border-rose-300',
};

const STATUS_ACTIVE_BTN = {
    Present: 'bg-emerald-600 text-white border-emerald-600 shadow-2xs',
    Absent: 'bg-rose-600 text-white border-rose-600 shadow-2xs',
};

const Attendance = () => {
    const [searchParams] = useSearchParams();
    const initialClass = searchParams.get('class') || '';
    const [activeTab, setActiveTab] = useState(
        searchParams.get('tab') === 'history' ? 'history' : 'mark'
    );
    const [classes, setClasses] = useState([]);
    const [students, setStudents] = useState([]);
    const [selectedClass, setSelectedClass] = useState(initialClass);
    const [selectedDate, setSelectedDate] = useState(getToday());
    const [session, setSession] = useState(null);
    const [roster, setRoster] = useState([]);
    const [rosterSearch, setRosterSearch] = useState('');
    const [rosterFilter, setRosterFilter] = useState('all');
    const [openNoteId, setOpenNoteId] = useState(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');

    const [reportStudent, setReportStudent] = useState('');
    const [reportType, setReportType] = useState('month');
    const [reportYear, setReportYear] = useState(currentYear);
    const [reportMonth, setReportMonth] = useState(new Date().getMonth() + 1);
    const [summary, setSummary] = useState(null);
    const [summaryLoading, setSummaryLoading] = useState(false);

    const [historyClass, setHistoryClass] = useState(initialClass);
    const [historyYear, setHistoryYear] = useState(currentYear);
    const [historyMonth, setHistoryMonth] = useState('');
    const [classHistory, setClassHistory] = useState(null);
    const [historyLoading, setHistoryLoading] = useState(false);
    const [expandedSessionId, setExpandedSessionId] = useState(null);
    const [historyPage, setHistoryPage] = useState(1);

    const yearOptions = useMemo(() => [currentYear - 1, currentYear, currentYear + 1], []);

    useEffect(() => {
        const loadPageData = async () => {
            try {
                const [classesResponse, studentsResponse] = await Promise.all([
                    api.get('/classes'),
                    api.get('/students'),
                ]);
                const loadedClasses = classesResponse.data.data || [];
                setClasses(loadedClasses);
                setStudents(studentsResponse.data.data || []);
                if (!initialClass && loadedClasses.length > 0) {
                    setHistoryClass(loadedClasses[0]._id);
                }
            } catch {
                setError('Failed to load classes and students');
            } finally {
                setLoading(false);
            }
        };

        loadPageData();
    }, [initialClass]);

    // Auto-load Class History whenever History tab or filters change
    useEffect(() => {
        if (activeTab !== 'history' || !historyClass) return;
        let cancelled = false;
        const fetchHistory = async () => {
            setHistoryLoading(true);
            setError('');
            try {
                const monthQuery = historyMonth ? `&month=${historyMonth}` : '';
                const response = await api.get(
                    `/attendance/classes/${historyClass}/history?year=${historyYear}${monthQuery}`
                );
                if (!cancelled) {
                    setClassHistory(response.data.data);
                    setHistoryPage(1);
                    setExpandedSessionId(null);
                }
            } catch (requestError) {
                if (!cancelled) {
                    setError(
                        requestError.response?.data?.error || 'Failed to load class attendance history'
                    );
                }
            } finally {
                if (!cancelled) setHistoryLoading(false);
            }
        };
        fetchHistory();
        return () => {
            cancelled = true;
        };
    }, [activeTab, historyClass, historyYear, historyMonth]);

    const openSession = async () => {
        if (!selectedClass || !selectedDate) {
            setError('කරුණාකර පන්තියක් සහ දිනයක් තෝරන්න (Select a class and date).');
            return;
        }

        setLoading(true);
        setError('');
        setMessage('');
        setRosterSearch('');
        setRosterFilter('all');
        setOpenNoteId(null);

        try {
            const sessionResponse = await api.post('/attendance/sessions', {
                assignedClass: selectedClass,
                date: selectedDate,
            });
            const sessionData = sessionResponse.data.data;
            const rosterResponse = await api.get(`/attendance/sessions/${sessionData._id}`);
            setSession(rosterResponse.data.data.session);
            setRoster(rosterResponse.data.data.roster || []);
        } catch (requestError) {
            setError(requestError.response?.data?.error || 'Failed to open attendance session');
        } finally {
            setLoading(false);
        }
    };

    const updateStatus = (studentId, status) => {
        setRoster((currentRoster) =>
            currentRoster.map((item) =>
                item.student._id === studentId ? { ...item, status } : item
            )
        );
        setMessage('');
    };

    const updateNote = (studentId, note) => {
        setRoster((currentRoster) =>
            currentRoster.map((row) =>
                row.student._id === studentId ? { ...row, note } : row
            )
        );
    };

    const markAllPresent = () => {
        setRoster((currentRoster) =>
            currentRoster.map((item) => ({
                ...item,
                status: 'Present',
            }))
        );
        setMessage('');
    };

    const completeSession = async () => {
        if (!session || roster.length === 0) return;

        setSaving(true);
        setError('');
        setMessage('');

        try {
            const response = await api.put(`/attendance/sessions/${session._id}/complete`, {
                records: roster.map((item) => ({
                    student: item.student._id,
                    status: item.status,
                    note: item.note,
                })),
            });
            setSession(response.data.data.session);
            setMessage('පැමිණීම සාර්ථකව සුරකින ලදී! (Attendance saved & session completed)');
        } catch (requestError) {
            setError(requestError.response?.data?.error || 'Failed to save attendance');
        } finally {
            setSaving(false);
        }
    };

    const loadSummary = async () => {
        if (!reportStudent) {
            setError('කරුණාකර සිසුවෙක් තෝරන්න (Please select a student).');
            return;
        }

        setSummaryLoading(true);
        setError('');
        setSummary(null);

        try {
            const query =
                reportType === 'month'
                    ? `year=${reportYear}&month=${reportMonth}`
                    : `year=${reportYear}`;
            const response = await api.get(`/attendance/student/${reportStudent}/summary?${query}`);
            setSummary(response.data.data);
        } catch (requestError) {
            setError(requestError.response?.data?.error || 'Failed to load attendance summary');
        } finally {
            setSummaryLoading(false);
        }
    };

    const loadClassHistory = async () => {
        if (!historyClass) {
            setError('කරුණාකර පන්තියක් තෝරන්න (Please select a class).');
            return;
        }
        setHistoryLoading(true);
        setError('');
        setClassHistory(null);
        try {
            const monthQuery = historyMonth ? `&month=${historyMonth}` : '';
            const response = await api.get(
                `/attendance/classes/${historyClass}/history?year=${historyYear}${monthQuery}`
            );
            setClassHistory(response.data.data);
        } catch (requestError) {
            setError(requestError.response?.data?.error || 'Failed to load class attendance history');
        } finally {
            setHistoryLoading(false);
        }
    };

    const counts = roster.reduce(
        (result, item) => {
            if (result[item.status] !== undefined) result[item.status] += 1;
            return result;
        },
        { Present: 0, Absent: 0 }
    );

    const visibleRoster = useMemo(() => {
        const q = rosterSearch.trim().toLowerCase();
        return roster.filter((item) => {
            const matchesStatus = rosterFilter === 'all' || item.status === rosterFilter;
            const matchesQuery =
                !q ||
                String(item.student?.fullName || '').toLowerCase().includes(q) ||
                String(item.student?.studentId || '').toLowerCase().includes(q);
            return matchesStatus && matchesQuery;
        });
    }, [roster, rosterSearch, rosterFilter]);

    if (loading && classes.length === 0) {
        return (
            <div className="app-card flex min-h-56 items-center justify-center text-sm font-medium text-blue-600">
                Loading Attendance...
            </div>
        );
    }

    return (
        <div className="animate-fade-in space-y-5">
            {/* Clean Header + 3-Column Segmented Tab Bar */}
            <div className="flex flex-col gap-3.5 sm:flex-row sm:items-end sm:justify-between px-0.5">
                <div>
                    <p className="page-eyebrow">පන්ති වාර්තා · Attendance</p>
                    <h1 className="page-title mt-0.5">පැමිණීම</h1>
                    <p className="page-copy mt-1">
                        පන්ති සැසි සහ ශිෂ්‍ය පැමිණීම කළමනාකරණය කරන්න.
                    </p>
                </div>

                <div className="grid w-full grid-cols-3 rounded-xl border border-slate-200 bg-white p-1 shadow-2xs sm:w-auto">
                    {[
                        ['mark', 'Mark'],
                        ['summary', 'Student'],
                        ['history', 'History'],
                    ].map(([tabId, label]) => (
                        <button
                            key={tabId}
                            type="button"
                            onClick={() => {
                                setActiveTab(tabId);
                                setError('');
                                setMessage('');
                            }}
                            className={`rounded-lg px-3.5 py-2 text-xs sm:text-sm font-bold transition whitespace-nowrap ${
                                activeTab === tabId
                                    ? 'bg-blue-600 text-white shadow-2xs'
                                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                            }`}
                        >
                            {label}
                        </button>
                    ))}
                </div>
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

            {/* TAB 1: MARK ATTENDANCE */}
            {activeTab === 'mark' ? (
                <>
                    <div className="app-card p-4 sm:p-5">
                        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-[1fr_200px_auto] md:items-end">
                            <div>
                                <label className="mb-1.5 block text-xs font-bold text-slate-700">
                                    පන්තිය · Class
                                </label>
                                <select
                                    value={selectedClass}
                                    onChange={(event) => {
                                        setSelectedClass(event.target.value);
                                        setSession(null);
                                        setRoster([]);
                                    }}
                                    className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-sm font-medium text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                                >
                                    <option value="">පන්තියක් තෝරන්න (Select class)</option>
                                    {classes.map((classItem) => (
                                        <option key={classItem._id} value={classItem._id}>
                                            {classItem.className} — {classItem.location || 'Main Hall'} (Grade{' '}
                                            {classItem.grade})
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="mb-1.5 block text-xs font-bold text-slate-700">
                                    දිනය · Session Date
                                </label>
                                <input
                                    type="date"
                                    value={selectedDate}
                                    onChange={(event) => {
                                        setSelectedDate(event.target.value);
                                        setSession(null);
                                        setRoster([]);
                                    }}
                                    className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-sm font-medium text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                                />
                            </div>
                            <button
                                type="button"
                                onClick={openSession}
                                disabled={!selectedClass || !selectedDate || loading}
                                className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-blue-700 active:scale-[0.98] disabled:bg-slate-300 whitespace-nowrap"
                            >
                                {loading ? 'Opening...' : 'Open Session'}
                            </button>
                        </div>
                    </div>

                    {session && (
                        <div className="space-y-4">
                            {/* Session Info + Mark All Present */}
                            <div className="app-card flex flex-col justify-between gap-3 p-4 sm:p-5 sm:flex-row sm:items-center">
                                <div className="min-w-0">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <h2 className="text-base sm:text-lg font-bold text-slate-900">
                                            {session.assignedClass.className}
                                        </h2>
                                        <span
                                            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                                                session.status === 'Completed'
                                                    ? 'border-blue-200 bg-blue-50 text-blue-700'
                                                    : 'border-amber-200 bg-amber-50 text-amber-800'
                                            }`}
                                        >
                                            {session.status}
                                        </span>
                                    </div>
                                    <p className="mt-0.5 text-xs font-medium text-slate-500">
                                        {new Date(session.date).toLocaleDateString('en-US', {
                                            weekday: 'short',
                                            month: 'short',
                                            day: 'numeric',
                                            year: 'numeric',
                                        })}{' '}
                                        · {session.location || 'Main Hall'}
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={markAllPresent}
                                    disabled={roster.length === 0}
                                    className="rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-2 text-xs sm:text-sm font-bold text-emerald-700 transition hover:bg-emerald-100 disabled:border-slate-200 disabled:bg-slate-50 disabled:text-slate-400 whitespace-nowrap"
                                >
                                    ✓ Mark All Present
                                </button>
                            </div>

                            {/* Perfectly Aligned 2-Col Count Bar */}
                            <div className="grid grid-cols-2 gap-3">
                                <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3.5 sm:p-4">
                                    <p className="text-xs font-bold text-emerald-800">පැමිණි · Present</p>
                                    <p className="mt-1 text-2xl sm:text-3xl font-black text-emerald-700 leading-none">
                                        {counts.Present}
                                    </p>
                                </div>
                                <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-3.5 sm:p-4">
                                    <p className="text-xs font-bold text-rose-800">නොපැමිණි · Absent</p>
                                    <p className="mt-1 text-2xl sm:text-3xl font-black text-rose-700 leading-none">
                                        {counts.Absent}
                                    </p>
                                </div>
                            </div>

                            {/* Roster Card with Quick Search & Status Filter Chips */}
                            <div className="app-card overflow-hidden">
                                {roster.length > 0 && (
                                    <div className="space-y-2.5 border-b border-slate-100 bg-slate-50/70 p-3 sm:flex sm:items-center sm:justify-between sm:gap-3 sm:space-y-0 sm:px-5">
                                        <input
                                            type="search"
                                            value={rosterSearch}
                                            onChange={(e) => setRosterSearch(e.target.value)}
                                            placeholder="නම හෝ ID සොයන්න... (Search)"
                                            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20 sm:max-w-xs"
                                        />
                                        <div className="grid grid-cols-3 gap-1.5 sm:flex sm:shrink-0">
                                            {[
                                                ['all', `All (${roster.length})`],
                                                ['Present', `Present (${counts.Present})`],
                                                ['Absent', `Absent (${counts.Absent})`],
                                            ].map(([filterKey, label]) => (
                                                <button
                                                    key={filterKey}
                                                    type="button"
                                                    onClick={() => setRosterFilter(filterKey)}
                                                    className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-bold transition whitespace-nowrap ${
                                                        rosterFilter === filterKey
                                                            ? 'border-blue-600 bg-blue-600 text-white shadow-2xs'
                                                            : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                                                    }`}
                                                >
                                                    {label}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {roster.length === 0 ? (
                                    <div className="p-10 text-center text-sm font-medium text-slate-500">
                                        මෙම පන්තියට සක්‍රීය සිසුන් ඇතුළත් කර නැත (No active students assigned).
                                    </div>
                                ) : visibleRoster.length === 0 ? (
                                    <div className="p-8 text-center text-sm font-medium text-slate-500">
                                        ගැළපෙන සිසුවෙක් හමු නොවීය.
                                    </div>
                                ) : (
                                    <>
                                        {/* Mobile Ultra-Compact Single-Line Roll-Call (7-9 students per screen!) */}
                                        <div className="divide-y divide-slate-100 md:hidden">
                                            {visibleRoster.map((item) => {
                                                const isNoteOpen = openNoteId === item.student._id;
                                                const hasNote = Boolean(String(item.note || '').trim());
                                                return (
                                                    <div key={item.student._id} className="px-3.5 py-2.5">
                                                        <div className="flex items-center justify-between gap-2">
                                                            <div className="min-w-0 flex-1">
                                                                <p className="truncate text-sm font-bold text-slate-900 leading-snug">
                                                                    {item.student.fullName}
                                                                </p>
                                                                <p className="truncate text-[11px] font-medium text-slate-500">
                                                                    {item.student.studentId}
                                                                    {hasNote && !isNoteOpen ? ` · ${item.note}` : ''}
                                                                </p>
                                                            </div>

                                                            <div className="flex items-center gap-1.5 shrink-0">
                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        updateStatus(item.student._id, 'Present')
                                                                    }
                                                                    aria-label="Mark Present"
                                                                    className={`flex h-9 w-10 items-center justify-center rounded-xl border text-xs font-black transition active:scale-95 ${
                                                                        item.status === 'Present'
                                                                            ? STATUS_ACTIVE_BTN.Present
                                                                            : 'border-slate-200 bg-white text-slate-500'
                                                                    }`}
                                                                >
                                                                    P
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        updateStatus(item.student._id, 'Absent')
                                                                    }
                                                                    aria-label="Mark Absent"
                                                                    className={`flex h-9 w-10 items-center justify-center rounded-xl border text-xs font-black transition active:scale-95 ${
                                                                        item.status === 'Absent'
                                                                            ? STATUS_ACTIVE_BTN.Absent
                                                                            : 'border-slate-200 bg-white text-slate-500'
                                                                    }`}
                                                                >
                                                                    A
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        setOpenNoteId(
                                                                            isNoteOpen ? null : item.student._id
                                                                        )
                                                                    }
                                                                    title="Add optional note"
                                                                    aria-label="Toggle optional note"
                                                                    className={`flex h-9 w-9 items-center justify-center rounded-xl border text-xs transition ${
                                                                        isNoteOpen || hasNote
                                                                            ? 'border-blue-200 bg-blue-50 text-blue-700'
                                                                            : 'border-slate-200 bg-slate-50 text-slate-400'
                                                                    }`}
                                                                >
                                                                    📝
                                                                </button>
                                                            </div>
                                                        </div>

                                                        {isNoteOpen && (
                                                            <input
                                                                autoFocus
                                                                value={item.note || ''}
                                                                onChange={(e) =>
                                                                    updateNote(item.student._id, e.target.value)
                                                                }
                                                                placeholder="සටහනක් එක් කරන්න... (Optional note)"
                                                                className="mt-2 w-full rounded-xl border border-blue-200 bg-blue-50/30 px-3 py-1.5 text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none"
                                                            />
                                                        )}
                                                    </div>
                                                );
                                            })}
                                        </div>

                                        {/* Desktop Table */}
                                        <div className="hidden overflow-x-auto md:block">
                                            <table className="w-full border-collapse text-left">
                                                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold text-slate-600">
                                                    <tr>
                                                        <th className="px-5 py-3">Student</th>
                                                        <th className="px-5 py-3">Status</th>
                                                        <th className="px-5 py-3">Note</th>
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y divide-slate-100">
                                                    {visibleRoster.map((item) => (
                                                        <tr key={item.student._id} className="hover:bg-slate-50/60">
                                                            <td className="px-5 py-3">
                                                                <p className="text-sm font-bold text-slate-900">
                                                                    {item.student.fullName}
                                                                </p>
                                                                <p className="font-mono text-xs text-slate-500">
                                                                    {item.student.studentId}
                                                                </p>
                                                            </td>
                                                            <td className="px-5 py-3">
                                                                <div className="flex gap-2">
                                                                    {['Present', 'Absent'].map((status) => {
                                                                        const active = item.status === status;
                                                                        return (
                                                                            <button
                                                                                key={status}
                                                                                type="button"
                                                                                onClick={() =>
                                                                                    updateStatus(
                                                                                        item.student._id,
                                                                                        status
                                                                                    )
                                                                                }
                                                                                className={`rounded-xl border px-3.5 py-1.5 text-xs font-bold transition ${
                                                                                    active
                                                                                        ? STATUS_ACTIVE_BTN[status]
                                                                                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                                                                                }`}
                                                                            >
                                                                                {status === 'Present'
                                                                                    ? '✓ Present'
                                                                                    : '✕ Absent'}
                                                                            </button>
                                                                        );
                                                                    })}
                                                                </div>
                                                            </td>
                                                            <td className="px-5 py-3">
                                                                <input
                                                                    value={item.note || ''}
                                                                    onChange={(e) =>
                                                                        updateNote(item.student._id, e.target.value)
                                                                    }
                                                                    placeholder="Optional note"
                                                                    className="w-full rounded-xl border border-slate-200 px-3 py-1.5 text-sm text-slate-800 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                                                />
                                                            </td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    </>
                                )}

                                <div className="flex justify-end border-t border-slate-200 bg-slate-50 p-3.5 sm:px-5">
                                    <button
                                        type="button"
                                        onClick={completeSession}
                                        disabled={saving || roster.length === 0}
                                        className="w-full rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-blue-700 active:scale-[0.99] disabled:bg-slate-300 sm:w-auto"
                                    >
                                        {saving
                                            ? 'Saving...'
                                            : session.status === 'Completed'
                                            ? 'Update Attendance'
                                            : 'Confirm Attendance'}
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}
                </>
            ) : activeTab === 'history' ? (
                /* TAB 3: CLASS HISTORY (Auto-loading, 2 Clean Cards, Paginated) */
                <div className="space-y-4">
                    <div className="app-card p-3.5 sm:p-4">
                        <div className="grid grid-cols-1 gap-3 md:grid-cols-[1fr_130px_170px]">
                            <div>
                                <label className="mb-1 block text-xs font-bold text-slate-600">
                                    පන්තිය · Class
                                </label>
                                <select
                                    value={historyClass}
                                    onChange={(event) => setHistoryClass(event.target.value)}
                                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-900"
                                >
                                    {classes.map((classItem) => (
                                        <option key={classItem._id} value={classItem._id}>
                                            {classItem.className} (Grade {classItem.grade})
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div className="grid grid-cols-2 gap-3 md:contents">
                                <div>
                                    <label className="mb-1 block text-xs font-bold text-slate-600">Year</label>
                                    <select
                                        value={historyYear}
                                        onChange={(event) => setHistoryYear(Number(event.target.value))}
                                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-bold text-slate-900"
                                    >
                                        {yearOptions.map((y) => (
                                            <option key={y} value={y}>
                                                {y}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="mb-1 block text-xs font-bold text-slate-600">Month</label>
                                    <select
                                        value={historyMonth}
                                        onChange={(event) => setHistoryMonth(event.target.value)}
                                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900"
                                    >
                                        <option value="">All months</option>
                                        {Array.from({ length: 12 }, (_, index) => (
                                            <option key={index + 1} value={index + 1}>
                                                {new Date(2026, index).toLocaleString('en', { month: 'long' })}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>
                        </div>
                    </div>

                    {historyLoading ? (
                        <div className="app-card p-8 text-center text-xs font-semibold text-slate-500">
                            පැමිණීමේ ඉතිහාසය ලබාගනිමින් පවතී...
                        </div>
                    ) : classHistory ? (
                        (() => {
                            const HISTORY_PAGE_SIZE = 8;
                            const totalHistoryPages = Math.max(
                                1,
                                Math.ceil((classHistory.history?.length || 0) / HISTORY_PAGE_SIZE)
                            );
                            const safeHistoryPage = Math.min(historyPage, totalHistoryPages);
                            const pagedHistory = (classHistory.history || []).slice(
                                (safeHistoryPage - 1) * HISTORY_PAGE_SIZE,
                                safeHistoryPage * HISTORY_PAGE_SIZE
                            );

                            return (
                                <>
                                    {/* Card 1: Unified Class Summary */}
                                    <section className="app-card overflow-hidden">
                                        <div className="flex items-center justify-between gap-3 border-b border-slate-100 p-4 sm:p-5">
                                            <div className="min-w-0">
                                                <h2 className="truncate text-base sm:text-lg font-bold text-slate-900">
                                                    {classHistory.assignedClass.className}
                                                </h2>
                                                <p className="text-xs font-medium text-slate-500">
                                                    {classHistory.assignedClass.location || 'Main Hall'} · Grade{' '}
                                                    {classHistory.assignedClass.grade}
                                                </p>
                                            </div>
                                            <div className="shrink-0 text-right">
                                                <p className="text-2xl sm:text-3xl font-black text-blue-600 leading-none">
                                                    {classHistory.summary.attendanceRate}%
                                                </p>
                                                <p className="mt-0.5 text-[11px] font-medium text-slate-500">
                                                    Attendance Rate
                                                </p>
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-3 divide-x divide-slate-100 text-center">
                                            <div className="p-3 sm:p-4">
                                                <p className="text-xl sm:text-2xl font-black text-slate-900 leading-none">
                                                    {classHistory.summary.sessions}
                                                </p>
                                                <p className="mt-1 text-[11px] font-bold text-slate-500">
                                                    Sessions
                                                </p>
                                            </div>
                                            <div className="p-3 sm:p-4 bg-emerald-50/40">
                                                <p className="text-xl sm:text-2xl font-black text-emerald-700 leading-none">
                                                    {classHistory.summary.counts?.Present ?? 0}
                                                </p>
                                                <p className="mt-1 text-[11px] font-bold text-emerald-800">
                                                    Present
                                                </p>
                                            </div>
                                            <div className="p-3 sm:p-4 bg-rose-50/40">
                                                <p className="text-xl sm:text-2xl font-black text-rose-700 leading-none">
                                                    {classHistory.summary.counts?.Absent ?? 0}
                                                </p>
                                                <p className="mt-1 text-[11px] font-bold text-rose-800">
                                                    Absent
                                                </p>
                                            </div>
                                        </div>
                                    </section>

                                    {/* Card 2: Compact Expandable Session List */}
                                    <section className="app-card overflow-hidden">
                                        <div className="border-b border-slate-100 px-4 py-3 sm:px-5">
                                            <h3 className="text-sm font-bold text-slate-900">
                                                පැවැත්වූ පන්ති දින ({classHistory.history.length})
                                            </h3>
                                            <p className="text-[11px] font-medium text-slate-500">
                                                දිනයක් මත tap කර එදින පැමිණි සිසුන් බලන්න
                                            </p>
                                        </div>

                                        {pagedHistory.length ? (
                                            <div className="divide-y divide-slate-100">
                                                {pagedHistory.map((historySession) => {
                                                    const isOpen = expandedSessionId === historySession._id;
                                                    return (
                                                        <div key={historySession._id}>
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    setExpandedSessionId(
                                                                        isOpen ? null : historySession._id
                                                                    )
                                                                }
                                                                aria-expanded={isOpen}
                                                                className="flex w-full items-center justify-between gap-2 px-4 py-3 text-left transition hover:bg-slate-50/80 sm:px-5"
                                                            >
                                                                <div className="min-w-0">
                                                                    <p className="truncate text-sm font-bold text-slate-900">
                                                                        {new Date(
                                                                            historySession.date
                                                                        ).toLocaleDateString('en-US', {
                                                                            weekday: 'short',
                                                                            month: 'short',
                                                                            day: 'numeric',
                                                                            year: 'numeric',
                                                                        })}
                                                                    </p>
                                                                    <p className="text-[11px] font-medium text-slate-500">
                                                                        {historySession.records.length}{' '}
                                                                        {historySession.records.length === 1
                                                                            ? 'student'
                                                                            : 'students'}
                                                                    </p>
                                                                </div>

                                                                <div className="flex items-center gap-1.5 shrink-0">
                                                                    <span className="rounded-lg border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-extrabold text-emerald-700">
                                                                        ✓ {historySession.counts?.Present ?? 0}
                                                                    </span>
                                                                    <span className="rounded-lg border border-rose-200 bg-rose-50 px-2 py-0.5 text-[11px] font-extrabold text-rose-700">
                                                                        ✕ {historySession.counts?.Absent ?? 0}
                                                                    </span>
                                                                    <svg
                                                                        viewBox="0 0 24 24"
                                                                        fill="none"
                                                                        stroke="currentColor"
                                                                        strokeWidth="2.4"
                                                                        className={`ml-0.5 h-4 w-4 text-slate-400 transition-transform duration-200 ${
                                                                            isOpen ? 'rotate-180 text-blue-600' : ''
                                                                        }`}
                                                                    >
                                                                        <path
                                                                            strokeLinecap="round"
                                                                            strokeLinejoin="round"
                                                                            d="M6 9l6 6 6-6"
                                                                        />
                                                                    </svg>
                                                                </div>
                                                            </button>

                                                            {isOpen && (
                                                                <div className="divide-y divide-slate-100 border-t border-slate-100 bg-slate-50/60">
                                                                    {historySession.records.map((record) => (
                                                                        <div
                                                                            key={record._id}
                                                                            className="flex items-center justify-between gap-3 px-4 py-2.5 sm:px-5"
                                                                        >
                                                                            <div className="min-w-0">
                                                                                <p className="truncate text-xs sm:text-sm font-bold text-slate-900">
                                                                                    {record.student?.fullName}
                                                                                </p>
                                                                                <p className="truncate text-[11px] text-slate-500">
                                                                                    {record.student?.studentId}
                                                                                    {record.note
                                                                                        ? ` · ${record.note}`
                                                                                        : ''}
                                                                                </p>
                                                                            </div>
                                                                            <span
                                                                                className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                                                                                    STATUS_STYLES[record.status] ||
                                                                                    'border-slate-200 bg-slate-50 text-slate-600'
                                                                                }`}
                                                                            >
                                                                                {record.status}
                                                                            </span>
                                                                        </div>
                                                                    ))}
                                                                </div>
                                                            )}
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        ) : (
                                            <div className="p-8 text-center text-xs sm:text-sm font-medium text-slate-500">
                                                මෙම කාලසීමාව සඳහා පැවැත්වූ පන්ති දින හමු නොවීය (No completed sessions).
                                            </div>
                                        )}

                                        {totalHistoryPages > 1 && (
                                            <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/70 px-4 py-2.5 text-xs font-bold text-slate-600">
                                                <span>
                                                    Page {safeHistoryPage} of {totalHistoryPages}
                                                </span>
                                                <div className="flex gap-1.5">
                                                    <button
                                                        type="button"
                                                        disabled={safeHistoryPage <= 1}
                                                        onClick={() =>
                                                            setHistoryPage((p) => Math.max(1, p - 1))
                                                        }
                                                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-bold text-slate-700 disabled:opacity-40"
                                                    >
                                                        ← Prev
                                                    </button>
                                                    <button
                                                        type="button"
                                                        disabled={safeHistoryPage >= totalHistoryPages}
                                                        onClick={() =>
                                                            setHistoryPage((p) =>
                                                                Math.min(totalHistoryPages, p + 1)
                                                            )
                                                        }
                                                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-bold text-slate-700 disabled:opacity-40"
                                                    >
                                                        Next →
                                                    </button>
                                                </div>
                                            </div>
                                        )}
                                    </section>
                                </>
                            );
                        })()
                    ) : null}
                </div>
            ) : (
                /* TAB 2: STUDENT SUMMARY */
                <div className="space-y-4">
                    <div className="app-card p-4 sm:p-5">
                        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 lg:grid-cols-5 lg:items-end">
                            <div className="lg:col-span-2">
                                <label className="mb-1.5 block text-xs font-bold text-slate-700">
                                    සිසුවා · Student
                                </label>
                                <select
                                    value={reportStudent}
                                    onChange={(event) => setReportStudent(event.target.value)}
                                    className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-sm font-medium text-slate-900"
                                >
                                    <option value="">Select student</option>
                                    {students.map((student) => (
                                        <option key={student._id} value={student._id}>
                                            {student.studentId} — {student.fullName}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div className="grid grid-cols-2 gap-3 lg:contents">
                                <div>
                                    <label className="mb-1.5 block text-xs font-bold text-slate-700">
                                        Report
                                    </label>
                                    <select
                                        value={reportType}
                                        onChange={(event) => setReportType(event.target.value)}
                                        className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-sm font-medium text-slate-900"
                                    >
                                        <option value="month">Monthly</option>
                                        <option value="year">Yearly</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="mb-1.5 block text-xs font-bold text-slate-700">
                                        Year
                                    </label>
                                    <select
                                        value={reportYear}
                                        onChange={(event) => setReportYear(Number(event.target.value))}
                                        className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-sm font-bold text-slate-900"
                                    >
                                        {yearOptions.map((y) => (
                                            <option key={y} value={y}>
                                                {y}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>
                            {reportType === 'month' && (
                                <div>
                                    <label className="mb-1.5 block text-xs font-bold text-slate-700">
                                        Month
                                    </label>
                                    <select
                                        value={reportMonth}
                                        onChange={(event) => setReportMonth(Number(event.target.value))}
                                        className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-sm font-medium text-slate-900"
                                    >
                                        {Array.from({ length: 12 }, (_, index) => (
                                            <option key={index + 1} value={index + 1}>
                                                {new Date(2026, index).toLocaleString('en', { month: 'long' })}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            )}
                        </div>
                        <div className="mt-4 flex justify-end">
                            <button
                                type="button"
                                onClick={loadSummary}
                                disabled={!reportStudent || summaryLoading}
                                className="w-full rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-blue-700 disabled:bg-slate-300 sm:w-auto"
                            >
                                {summaryLoading ? 'Loading...' : 'Generate Summary'}
                            </button>
                        </div>
                    </div>

                    {summary && (
                        <>
                            <div className="app-card flex flex-col justify-between gap-3 p-4 sm:p-5 sm:flex-row sm:items-end">
                                <div>
                                    <p className="font-mono text-xs font-semibold text-slate-500">
                                        {summary.student.studentId}
                                    </p>
                                    <h2 className="mt-0.5 text-lg font-bold text-slate-900">
                                        {summary.student.fullName}
                                    </h2>
                                    <p className="text-xs font-medium text-slate-500">
                                        Grade {summary.student.grade} ·{' '}
                                        {reportType === 'month' ? 'Monthly' : 'Yearly'} attendance
                                    </p>
                                </div>
                                <div className="sm:text-right">
                                    <p className="text-3xl sm:text-4xl font-black text-blue-600 leading-none">
                                        {summary.attendanceRate}%
                                    </p>
                                    <p className="mt-1 text-xs font-medium text-slate-500">Attendance rate</p>
                                </div>
                            </div>

                            <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
                                <div className="rounded-2xl border border-slate-200 bg-white p-3.5 text-center sm:p-4 sm:text-left">
                                    <p className="text-xs font-bold text-slate-500">Sessions</p>
                                    <p className="mt-1 text-2xl font-black text-slate-900 leading-none">
                                        {summary.totalEligibleSessions}
                                    </p>
                                </div>
                                <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3.5 text-center sm:p-4 sm:text-left">
                                    <p className="text-xs font-bold text-emerald-800">Present</p>
                                    <p className="mt-1 text-2xl font-black text-emerald-700 leading-none">
                                        {summary.counts?.Present ?? 0}
                                    </p>
                                </div>
                                <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-3.5 text-center sm:p-4 sm:text-left">
                                    <p className="text-xs font-bold text-rose-800">Absent</p>
                                    <p className="mt-1 text-2xl font-black text-rose-700 leading-none">
                                        {summary.counts?.Absent ?? 0}
                                    </p>
                                </div>
                            </div>

                            <div className="app-card overflow-hidden">
                                <div className="border-b border-slate-100 p-4">
                                    <h3 className="text-sm sm:text-base font-bold text-slate-900">
                                        Attendance History
                                    </h3>
                                </div>
                                {summary.history.length === 0 ? (
                                    <div className="p-8 text-center text-sm font-medium text-slate-500">
                                        No completed sessions in this period.
                                    </div>
                                ) : (
                                    <div className="divide-y divide-slate-100">
                                        {summary.history.map((record) => (
                                            <div
                                                key={record.sessionId}
                                                className="flex items-center justify-between gap-3 p-4"
                                            >
                                                <div className="min-w-0">
                                                    <p className="text-sm font-bold text-slate-900">
                                                        {new Date(record.date).toLocaleDateString('en-US', {
                                                            weekday: 'short',
                                                            month: 'short',
                                                            day: 'numeric',
                                                            year: 'numeric',
                                                        })}
                                                    </p>
                                                    <p className="truncate text-xs font-medium text-slate-500">
                                                        {record.assignedClass?.className || 'Class'}
                                                        {record.note ? ` · ${record.note}` : ''}
                                                    </p>
                                                </div>
                                                <span
                                                    className={`shrink-0 rounded-full border px-2.5 py-0.5 text-xs font-bold ${
                                                        STATUS_STYLES[record.status] ||
                                                        'border-slate-200 bg-slate-50 text-slate-600'
                                                    }`}
                                                >
                                                    {record.status}
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </>
                    )}
                </div>
            )}
        </div>
    );
};

export default Attendance;

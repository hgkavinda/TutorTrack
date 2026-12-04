import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/client';
import Icon from '../components/Icon';

const QUICK_ACTIONS = [
    {
        label: 'Attendance',
        path: '/attendance',
        icon: 'attendance',
        tileClass: 'bg-blue-600 text-white shadow-blue-600/20',
    },
    {
        label: 'Fees',
        path: '/fees',
        icon: 'fees',
        tileClass: 'bg-emerald-600 text-white shadow-emerald-600/20',
    },
    {
        label: 'Marks',
        path: '/marks',
        icon: 'marks',
        tileClass: 'bg-indigo-600 text-white shadow-indigo-600/20',
    },
    {
        label: '+ Student',
        path: '/students',
        icon: 'students',
        tileClass: 'bg-amber-500 text-white shadow-amber-500/20',
    },
];

const Dashboard = () => {
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const fetchDashboardStats = async () => {
            try {
                const res = await api.get('/dashboard');
                setStats(res.data.data);
            } catch {
                setError('Failed to load dashboard data');
            } finally {
                setLoading(false);
            }
        };

        fetchDashboardStats();
    }, []);

    if (loading) {
        return (
            <div className="app-card flex min-h-56 items-center justify-center text-sm font-medium text-blue-600">
                Loading Dashboard...
            </div>
        );
    }

    if (error) {
        return (
            <div className="app-card border-rose-200 bg-rose-50 p-4 text-sm font-semibold text-rose-700">
                {error}
            </div>
        );
    }

    const hasTodaysClasses = Boolean(stats?.todaysClasses?.length);
    const hasUpcomingClasses = Boolean(stats?.upcomingClasses?.length);
    const collectedAmount = Number(stats?.monthlyRevenue?.collected ?? 0);
    const outstandingAmount = Number(stats?.monthlyRevenue?.outstanding ?? 0);
    const monthlyUnpaidCount = Number(stats?.monthlyRevenue?.unpaidCount ?? 0);
    const draftExamsCount = Number(stats?.draftExamsCount ?? 0);
    const currentMonthLabel = new Date().toLocaleString('en-US', {
        month: 'long',
        year: 'numeric',
    });

    return (
        <div className="animate-fade-in space-y-5 sm:space-y-6">
            {/* Compact Header */}
            <div className="px-0.5">
                <p className="page-eyebrow">ගුරු මධ්‍යස්ථානය · Teacher Dashboard</p>
                <h1 className="page-title mt-0.5">සුබ දවසක්!</h1>
                <p className="page-copy mt-1">
                    අද පන්ති සහ පාලන කටයුතු එකම තැනකින් කළමනාකරණය කරන්න.
                </p>
            </div>

            {/* Auto-Hiding Draft Exams Reminder (Only visible when unpublished draft exams exist) */}
            {draftExamsCount > 0 && (
                <Link
                    to="/marks"
                    className="flex items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50/90 px-4 py-3 text-xs sm:text-sm font-bold text-amber-900 shadow-2xs transition hover:bg-amber-100/80"
                >
                    <span className="truncate">
                        📝 Publish නොකළ විභාග {draftExamsCount}ක් ඇත (Draft Exams)
                    </span>
                    <span className="shrink-0 text-amber-700">Publish →</span>
                </Link>
            )}

            {/* Single-Row 4-Icon Quick Actions Strip (Unmistakably Action Buttons) */}
            <div className="grid grid-cols-4 gap-2 sm:gap-3">
                {QUICK_ACTIONS.map((action) => (
                    <Link
                        key={action.label}
                        to={action.path}
                        className="group flex flex-col items-center justify-center gap-1.5 rounded-2xl py-2.5 px-1 text-center transition hover:bg-white/80 active:scale-95"
                    >
                        <span
                            className={`flex h-12 w-12 sm:h-13 sm:w-13 items-center justify-center rounded-2xl shadow-sm transition group-hover:-translate-y-0.5 ${action.tileClass}`}
                        >
                            <Icon name={action.icon} size={21} />
                        </span>
                        <span className="whitespace-nowrap text-[11px] sm:text-xs font-bold text-slate-800">
                            {action.label}
                        </span>
                    </Link>
                ))}
            </div>

            {/* Unified Clean Overview Card (1 Card = 4 Clickable Stats, Zero Box Clutter) */}
            <section className="app-card overflow-hidden">
                <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-4 py-3 sm:px-6 sm:py-3.5">
                    <div>
                        <h2 className="text-sm sm:text-base font-bold text-slate-900 leading-snug">
                            මේ මස සාරාංශය
                        </h2>
                        <p className="text-[11px] sm:text-xs font-semibold text-blue-700">
                            Overview · {currentMonthLabel}
                        </p>
                    </div>
                </div>

                <div className="grid grid-cols-2 divide-x divide-y divide-slate-100 lg:grid-cols-4 lg:divide-y-0">
                    <Link
                        to="/students"
                        className="group p-4 sm:p-5 transition hover:bg-blue-50/40"
                    >
                        <div className="flex items-center justify-between">
                            <span className="text-[11px] sm:text-xs font-bold text-slate-500">
                                මුළු සිසුන්
                            </span>
                            <span className="text-xs font-bold text-slate-300 group-hover:text-blue-600 transition">
                                →
                            </span>
                        </div>
                        <p className="mt-1.5 text-2xl sm:text-3xl font-black tracking-tight text-slate-900 leading-none">
                            {stats?.totalStudents ?? 0}
                        </p>
                        <p className="mt-1 text-[11px] font-medium text-slate-400">Total Students</p>
                    </Link>

                    <Link
                        to="/classes"
                        className="group p-4 sm:p-5 transition hover:bg-indigo-50/40"
                    >
                        <div className="flex items-center justify-between">
                            <span className="text-[11px] sm:text-xs font-bold text-slate-500">
                                සක්‍රීය පන්ති
                            </span>
                            <span className="text-xs font-bold text-slate-300 group-hover:text-indigo-600 transition">
                                →
                            </span>
                        </div>
                        <p className="mt-1.5 text-2xl sm:text-3xl font-black tracking-tight text-slate-900 leading-none">
                            {stats?.totalClasses ?? 0}
                        </p>
                        <p className="mt-1 text-[11px] font-medium text-slate-400">Active Classes</p>
                    </Link>

                    <Link
                        to="/fees"
                        className="group p-4 sm:p-5 transition hover:bg-emerald-50/40"
                    >
                        <div className="flex items-center justify-between">
                            <span className="text-[11px] sm:text-xs font-bold text-slate-500">
                                මේ මස එකතු වූ
                            </span>
                            <span className="text-xs font-bold text-slate-300 group-hover:text-emerald-600 transition">
                                →
                            </span>
                        </div>
                        <p className="mt-1.5 whitespace-nowrap text-xl sm:text-2xl font-black tracking-tight text-emerald-700 leading-none">
                            Rs. {collectedAmount.toLocaleString()}
                        </p>
                        <p className="mt-1 text-[11px] font-medium text-slate-400">Collected</p>
                    </Link>

                    <Link
                        to="/fees"
                        className="group p-4 sm:p-5 transition hover:bg-rose-50/40"
                    >
                        <div className="flex items-center justify-between">
                            <span className="text-[11px] sm:text-xs font-bold text-slate-500">
                                හිඟ ගාස්තු
                            </span>
                            <span className="text-xs font-bold text-slate-300 group-hover:text-rose-600 transition">
                                →
                            </span>
                        </div>
                        <p className="mt-1.5 whitespace-nowrap text-xl sm:text-2xl font-black tracking-tight text-rose-600 leading-none">
                            Rs. {outstandingAmount.toLocaleString()}
                        </p>
                        <p className="mt-1 text-[11px] font-medium text-slate-400">
                            {monthlyUnpaidCount > 0 ? `සිසුන් ${monthlyUnpaidCount} · Due Fees` : 'Due Fees'}
                        </p>
                    </Link>
                </div>
            </section>

            {/* Today's Classes (First on Mobile!) & Recent Announcements */}
            <div className="grid grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-3">
                {/* Today's / Upcoming Classes */}
                <section className="app-card order-1 p-4 sm:p-6 lg:order-2">
                    <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
                        <div className="min-w-0">
                            <h2 className="text-base sm:text-lg font-bold leading-snug text-slate-900">
                                {hasTodaysClasses ? 'අද පන්ති' : 'ඉදිරි පන්ති'}
                            </h2>
                            <p className="text-xs font-semibold text-blue-700">
                                {hasTodaysClasses ? "Today's Classes" : 'Upcoming Batches'}
                            </p>
                        </div>
                        <Link
                            to="/classes"
                            className="shrink-0 text-xs font-bold text-blue-600 hover:text-blue-800"
                        >
                            All Classes →
                        </Link>
                    </div>

                    <div className="mt-3.5">
                        {hasTodaysClasses ? (
                            <div className="space-y-2.5">
                                {stats.todaysClasses.map((cls) => (
                                    <div
                                        key={cls._id}
                                        className="flex items-center justify-between gap-2.5 rounded-xl border border-blue-200 bg-blue-50/50 p-3.5"
                                    >
                                        <div className="min-w-0">
                                            <h3 className="truncate text-sm font-bold text-slate-900">
                                                {cls.className}
                                            </h3>
                                            <p className="mt-0.5 truncate text-xs font-semibold text-blue-700">
                                                {cls.startTime} - {cls.endTime} · {cls.location || 'Main Hall'}
                                            </p>
                                        </div>
                                        <Link
                                            to={`/attendance?class=${cls._id}`}
                                            className="shrink-0 rounded-xl bg-blue-600 px-3 py-2 text-xs font-bold text-white shadow-2xs transition hover:bg-blue-700"
                                        >
                                            Attendance
                                        </Link>
                                    </div>
                                ))}
                            </div>
                        ) : hasUpcomingClasses ? (
                            <div className="space-y-2.5">
                                <p className="text-xs font-medium text-slate-500">
                                    අද දින පන්ති නොමැත. ඉදිරි පන්ති මෙන්න:
                                </p>
                                {stats.upcomingClasses.map((cls) => (
                                    <div
                                        key={cls._id}
                                        className="flex items-center justify-between gap-2.5 rounded-xl border border-slate-200/80 bg-slate-50/80 p-3"
                                    >
                                        <div className="min-w-0">
                                            <h3 className="truncate text-sm font-bold text-slate-900">
                                                {cls.className}
                                            </h3>
                                            <p className="mt-0.5 truncate text-xs font-medium text-slate-500">
                                                {cls.day} · {cls.startTime} - {cls.endTime}
                                            </p>
                                        </div>
                                        <Link
                                            to={`/attendance?class=${cls._id}`}
                                            className="shrink-0 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
                                        >
                                            Attendance
                                        </Link>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p className="py-6 text-center text-xs font-medium text-slate-400">
                                තවම පන්ති සකස් කර නොමැත.
                            </p>
                        )}
                    </div>
                </section>

                {/* Recent Announcements */}
                <section className="app-card order-2 p-4 sm:p-6 lg:order-1 lg:col-span-2">
                    <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
                        <div>
                            <h2 className="text-base sm:text-lg font-bold leading-snug text-slate-900">
                                නවතම නිවේදන
                            </h2>
                            <p className="text-xs font-semibold text-blue-700">Recent Announcements</p>
                        </div>
                        <Link
                            to="/announcements"
                            className="shrink-0 text-xs font-bold text-blue-600 hover:text-blue-800"
                        >
                            View All →
                        </Link>
                    </div>

                    {!stats?.recentAnnouncements || stats.recentAnnouncements.length === 0 ? (
                        <p className="py-6 text-center text-xs font-medium text-slate-500">
                            තවම නිවේදන නිකුත් කර නැත (No recent announcements).
                        </p>
                    ) : (
                        <div className="mt-3.5 space-y-2.5">
                            {stats.recentAnnouncements.map((ann) => (
                                <div
                                    key={ann._id}
                                    className="rounded-xl border border-slate-200/80 border-l-4 border-l-blue-600 bg-slate-50/50 p-3.5"
                                >
                                    <div className="flex items-start justify-between gap-2">
                                        <h3 className="text-sm font-bold text-slate-900 leading-snug">
                                            {ann.title}
                                        </h3>
                                        <span className="shrink-0 text-[11px] font-medium text-slate-400">
                                            {new Date(ann.createdAt).toLocaleDateString('en-US', {
                                                month: 'short',
                                                day: 'numeric',
                                            })}
                                        </span>
                                    </div>
                                    <p className="mt-1 text-xs sm:text-sm text-slate-600 line-clamp-2 leading-relaxed">
                                        {ann.message}
                                    </p>
                                </div>
                            ))}
                        </div>
                    )}
                </section>
            </div>

            {/* Recently Added Students (Mobile Card List + Desktop Table) */}
            <section className="app-card overflow-hidden p-4 sm:p-6">
                <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
                    <div>
                        <h2 className="text-base sm:text-lg font-bold leading-snug text-slate-900">
                            නව සිසුන්
                        </h2>
                        <p className="text-xs font-semibold text-blue-700">Recently Added Students</p>
                    </div>
                    <Link
                        to="/students"
                        className="shrink-0 text-xs font-bold text-blue-600 hover:text-blue-800"
                    >
                        Manage Students →
                    </Link>
                </div>

                {!stats?.recentStudents || stats.recentStudents.length === 0 ? (
                    <p className="py-6 text-center text-xs font-medium text-slate-500">
                        තවම සිසුන් ලියාපදිංචි කර නැත (No students found).
                    </p>
                ) : (
                    <>
                        {/* Mobile Card List */}
                        <div className="mt-3.5 divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white sm:hidden">
                            {stats.recentStudents.map((student) => (
                                <div
                                    key={student._id}
                                    className="flex items-center justify-between gap-3 p-3.5"
                                >
                                    <div className="min-w-0">
                                        <p className="truncate text-sm font-bold text-slate-900">
                                            {student.fullName}
                                        </p>
                                        <p className="mt-0.5 text-[11px] font-medium text-slate-500">
                                            {student.studentId} ·{' '}
                                            {new Date(student.joinedDate).toLocaleDateString('en-US', {
                                                month: 'short',
                                                day: 'numeric',
                                                year: 'numeric',
                                            })}
                                        </p>
                                    </div>
                                    <span className="shrink-0 rounded-lg border border-blue-200 bg-blue-50 px-2 py-0.5 text-[11px] font-bold text-blue-700">
                                        {student.assignedClass?.className || `Grade ${student.grade || '—'}`}
                                    </span>
                                </div>
                            ))}
                        </div>

                        {/* Desktop Table */}
                        <div className="mt-3.5 hidden overflow-x-auto sm:block">
                            <table className="w-full border-collapse text-left">
                                <thead>
                                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-bold text-slate-600">
                                        <th className="rounded-tl-lg px-4 py-3">ID</th>
                                        <th className="px-4 py-3">Name</th>
                                        <th className="px-4 py-3">Class</th>
                                        <th className="rounded-tr-lg px-4 py-3">Joined</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {stats.recentStudents.map((student) => (
                                        <tr key={student._id} className="transition-colors hover:bg-slate-50/80">
                                            <td className="px-4 py-3 text-sm font-semibold text-slate-500">
                                                {student.studentId}
                                            </td>
                                            <td className="px-4 py-3 text-sm font-bold text-slate-900">
                                                {student.fullName}
                                            </td>
                                            <td className="px-4 py-3 text-sm">
                                                <span className="inline-flex items-center rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-xs font-bold text-blue-700">
                                                    {student.assignedClass?.className || `Grade ${student.grade || '—'}`}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3 text-sm font-medium text-slate-500">
                                                {new Date(student.joinedDate).toLocaleDateString('en-US', {
                                                    month: 'short',
                                                    day: 'numeric',
                                                    year: 'numeric',
                                                })}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </>
                )}
            </section>
        </div>
    );
};

export default Dashboard;

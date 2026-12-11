const StudentSummaryReport = ({ summary, reportType, statusStyles }) => {
    if (!summary) return null;

    return (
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
                                        statusStyles[record.status] ||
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
    );
};

export default StudentSummaryReport;

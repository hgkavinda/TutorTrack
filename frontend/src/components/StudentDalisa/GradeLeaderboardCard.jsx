import { formatTime } from './dalisaLevels';

const MEDALS = ['🥇', '🥈', '🥉', '4', '5'];

const GradeLeaderboardCard = ({ grade, leaderboard = [], myWeeklyRank, gradeParticipants }) => {
    return (
        <section className="app-card p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2 pb-3">
                <div>
                    <h2 className="text-sm sm:text-base font-bold text-slate-900 leading-snug">
                        🏆 Grade {grade} · මේ සතියේ ප්‍රමුඛයන්
                    </h2>
                    <p className="text-[11px] font-semibold text-blue-600">
                        Weekly Grade Leaderboard ({gradeParticipants || 0} active)
                    </p>
                </div>
                {myWeeklyRank && (
                    <span className="shrink-0 rounded-full border border-indigo-200/80 bg-indigo-50 px-2.5 py-1 text-[11px] font-extrabold text-indigo-700">
                        ඔබේ ස්ථානය: #{myWeeklyRank}
                    </span>
                )}
            </div>

            {leaderboard.length > 0 ? (
                <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200/70 bg-white">
                    {leaderboard.map((entry, idx) => (
                        <div
                            key={entry.rankKey || idx}
                            className={`flex items-center justify-between gap-2.5 p-3 sm:px-4 ${
                                entry.isMe ? 'bg-blue-50/70' : idx === 0 ? 'bg-amber-50/45' : ''
                            }`}
                        >
                            <div className="flex items-center gap-2.5 min-w-0">
                                <span
                                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-xl text-xs font-black ${
                                        idx < 3
                                            ? 'bg-amber-100/80 text-amber-800 text-sm'
                                            : 'bg-slate-100 text-slate-600'
                                    }`}
                                >
                                    {MEDALS[idx] || idx + 1}
                                </span>
                                {entry.profilePhoto ? (
                                    <img
                                        src={entry.profilePhoto}
                                        alt={entry.fullName}
                                        loading="lazy"
                                        className="h-8 w-8 shrink-0 rounded-full border border-slate-200 object-cover"
                                    />
                                ) : (
                                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-50 border border-blue-200/70 text-xs font-extrabold text-blue-700">
                                        {entry.fullName?.charAt(0)?.toUpperCase() || 'S'}
                                    </span>
                                )}
                                <div className="min-w-0">
                                    <p className="truncate text-xs sm:text-sm font-bold text-slate-900">
                                        {entry.fullName}
                                        {entry.isMe && (
                                            <span className="ml-1.5 inline-flex items-center rounded-md bg-blue-100 px-1.5 py-0.5 text-[10px] font-extrabold text-blue-700">
                                                ඔබ
                                            </span>
                                        )}
                                    </p>
                                    <p className="text-[10px] sm:text-[11px] font-medium text-slate-500">
                                        {entry.avgPercentage}% avg
                                        {entry.bestTime ? ` · Best ${formatTime(entry.bestTime)}` : ''}
                                    </p>
                                </div>
                            </div>

                            <div className="shrink-0 text-right">
                                <span className="inline-flex items-center gap-1 rounded-xl bg-blue-50 border border-blue-200/70 px-2.5 py-1 text-xs font-black text-blue-700">
                                    {entry.weeklyXp} XP
                                </span>
                            </div>
                        </div>
                    ))}
                </div>
            ) : (
                <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/60 p-6 text-center">
                    <p className="text-xs sm:text-sm font-bold text-slate-700">
                        මේ සතියේ පළමු ප්‍රමුඛයා ඔබ වන්න! 🚀
                    </p>
                    <p className="mt-1 text-[11px] text-slate-500">
                        Complete any level to appear on the Grade {grade} leaderboard.
                    </p>
                </div>
            )}
        </section>
    );
};

export default GradeLeaderboardCard;

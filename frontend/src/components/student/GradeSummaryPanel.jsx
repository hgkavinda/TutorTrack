const GradeSummaryPanel = ({
    avgScore,
    displayGrade,
    gradeMeta,
    examCount,
    subjectLabel,
    latestPct,
    latestRank,
    cohortSize,
    scoreDiff,
}) => (
    <>
        <div className="mt-2 flex items-start justify-between gap-2">
            <div>
                <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
                    <p className="text-4xl sm:text-5xl font-black tracking-tight text-blue-600 leading-none">
                        {avgScore}%
                    </p>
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
            {subjectLabel && (
                <span className="mt-1.5 rounded-lg bg-slate-100/80 px-2.5 py-1 text-[11px] sm:text-xs font-bold text-slate-600 shrink-0">
                    {subjectLabel}
                </span>
            )}
        </div>

        {/* Sri Lankan O/L Grade Scale Bar (F:0-34, S:35-49, C:50-64, B:65-74, A:75-100) */}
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

        {/* 3 Aligned Summary Tiles */}
        <div className="mt-4 grid grid-cols-3 gap-2 sm:gap-2.5">
            <div className="min-w-0 rounded-2xl bg-slate-50/90 border border-slate-200/60 px-2 py-2.5 sm:py-3 text-center">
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

            <div className="min-w-0 rounded-2xl bg-slate-50/90 border border-slate-200/60 px-2 py-2.5 sm:py-3 text-center">
                <p className="text-base sm:text-xl font-black text-slate-900 leading-none">
                    {latestRank && cohortSize ? `${latestRank}/${cohortSize}` : '—'}
                </p>
                <p className="mt-1.5 text-[10px] sm:text-[11px] font-bold text-slate-700 leading-tight">
                    ස්ථානය
                </p>
                <p className="mt-0.5 text-[9.5px] sm:text-[10px] font-medium text-slate-400 leading-tight truncate">
                    {latestRank && cohortSize ? `ළමුන් ${cohortSize}න්` : 'Rank'}
                </p>
            </div>

            <div
                className={`min-w-0 rounded-2xl border px-2 py-2.5 sm:py-3 text-center ${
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
);

export default GradeSummaryPanel;

import { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import api from '../api/client';
import { AuthContext } from '../context/AuthContextValue';
import StudentPageHeader from '../components/StudentPageHeader';
import ConstellationCanvas from '../components/ConstellationCanvas';
import GradeLeaderboardCard from '../components/StudentDalisa/GradeLeaderboardCard';
import {
    formatHeaderNum,
    formatTime,
    getLevelsForGrade,
} from '../components/StudentDalisa/dalisaLevels';

const StarsRow = ({ count = 0, size = 'sm' }) => (
    <span className={`inline-flex items-center gap-0.5 ${size === 'lg' ? 'text-2xl' : 'text-xs'}`} aria-label={`${count} out of 3 stars`}>
        {[1, 2, 3].map((n) => (
            <span key={n} className={n <= count ? 'text-amber-400' : 'text-slate-300'}>
                ★
            </span>
        ))}
    </span>
);

const StudentDalisa = () => {
    const { user } = useContext(AuthContext);
    const grade = String(user?.grade || '10');
    const levels = useMemo(() => getLevelsForGrade(grade), [grade]);

    const [overview, setOverview] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    // Active game state
    const [activeLevel, setActiveLevel] = useState(null);
    const [board, setBoard] = useState(null);
    const [answers, setAnswers] = useState({});
    const [status, setStatus] = useState('map'); // 'map' | 'playing' | 'finished'
    const [elapsed, setElapsed] = useState(0);
    const [submitting, setSubmitting] = useState(false);
    const [lastAttempt, setLastAttempt] = useState(null);

    const inputRefs = useRef({});

    const loadOverview = useCallback(async () => {
        try {
            const res = await api.get('/dalisa/student/overview');
            setOverview(res.data.data);
            setError('');
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to load Dalisa progress');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadOverview();
    }, [loadOverview]);

    useEffect(() => {
        if (status !== 'playing') return undefined;
        const timer = setInterval(() => setElapsed((prev) => prev + 1), 1000);
        return () => clearInterval(timer);
    }, [status]);

    const startLevel = (levelObj) => {
        const generated = levelObj.generate(levelObj.size);
        setActiveLevel(levelObj);
        setBoard(generated);
        setAnswers({});
        setElapsed(0);
        setLastAttempt(null);
        setStatus('playing');
        setTimeout(() => inputRefs.current['0-0']?.focus(), 60);
    };

    const handleCellChange = (r, c, rawVal) => {
        if (status !== 'playing') return;
        const cleaned = rawVal.replace(/[^0-9-]/g, '').replace(/(?!^)-/g, '');
        setAnswers((prev) => ({ ...prev, [`${r}-${c}`]: cleaned }));
    };

    const handleCellKeyDown = (e, r, c) => {
        if (!activeLevel) return;
        const size = activeLevel.size;
        if (e.key === 'Enter' || e.key === 'ArrowRight') {
            e.preventDefault();
            const nextC = c + 1 < size ? c + 1 : 0;
            const nextR = c + 1 < size ? r : r + 1;
            if (nextR < size) {
                inputRefs.current[`${nextR}-${nextC}`]?.focus();
            } else if (e.key === 'Enter') {
                handleSubmitAttempt();
            }
        } else if (e.key === 'ArrowLeft') {
            e.preventDefault();
            const prevC = c - 1 >= 0 ? c - 1 : size - 1;
            const prevR = c - 1 >= 0 ? r : r - 1;
            if (prevR >= 0) inputRefs.current[`${prevR}-${prevC}`]?.focus();
        } else if (e.key === 'ArrowDown' && r + 1 < size) {
            e.preventDefault();
            inputRefs.current[`${r + 1}-${c}`]?.focus();
        } else if (e.key === 'ArrowUp' && r - 1 >= 0) {
            e.preventDefault();
            inputRefs.current[`${r - 1}-${c}`]?.focus();
        }
    };

    const handleSubmitAttempt = async () => {
        if (status !== 'playing' || !activeLevel || !board || submitting) return;
        const size = activeLevel.size;
        const total = size * size;
        let correct = 0;

        for (let r = 0; r < size; r += 1) {
            for (let c = 0; c < size; c += 1) {
                const raw = (answers[`${r}-${c}`] || '').trim();
                const expected = activeLevel.compute(board.rows[r], board.cols[c]);
                if (raw !== '' && raw !== '-' && Number(raw) === expected) {
                    correct += 1;
                }
            }
        }

        const timeSeconds = Math.max(1, elapsed);
        setSubmitting(true);
        setStatus('finished');

        try {
            const res = await api.post('/dalisa/student/attempts', {
                level: activeLevel.level,
                modeId: activeLevel.modeId,
                modeLabel: `${activeLevel.title} · ${activeLevel.sinhala}`,
                size,
                correct,
                total,
                timeSeconds,
            });
            setLastAttempt(res.data.data);
            await loadOverview();
        } catch {
            const pct = Math.round((correct / total) * 100);
            setLastAttempt({
                correct,
                total,
                percentage: pct,
                timeSeconds,
                stars: pct >= 95 ? 3 : pct >= 80 ? 2 : pct >= 60 ? 1 : 0,
                xpEarned: 0,
                passed: pct >= 80,
                qualified: pct >= 60,
            });
        } finally {
            setSubmitting(false);
        }
    };

    const totalCells = activeLevel ? activeLevel.size * activeLevel.size : 0;
    const filledCells = activeLevel
        ? Object.values(answers).filter((v) => String(v || '').trim() !== '' && v !== '-').length
        : 0;

    const unlockedLevel = overview?.unlockedLevel || 1;
    const weeklyTarget = overview?.weeklyTarget || 3;
    const weeklyCompleted = overview?.weeklyCompleted || 0;
    const weeklyPct = Math.min(100, Math.round((weeklyCompleted / weeklyTarget) * 100));
    const goalMet = weeklyCompleted >= weeklyTarget;

    return (
        <div className="animate-fade-in space-y-5">
            <StudentPageHeader
                eyebrow={`Grade ${grade} · Speed Maths`}
                title="දැලිස ගණිත පුහුණුව"
                description="Level එකින් එක pass වෙලා XP, Stars සහ ඔබේ පන්තියේ ස්ථානය දිනාගන්න!"
            >
                {status !== 'map' && (
                    <button
                        type="button"
                        onClick={() => setStatus('map')}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 shadow-2xs transition hover:bg-slate-50 active:scale-[0.98]"
                    >
                        ← Levels වලට යන්න
                    </button>
                )}
            </StudentPageHeader>

            {error && (
                <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs font-semibold text-rose-700">
                    {error}
                </div>
            )}

            {loading ? (
                <div className="animate-pulse space-y-4">
                    <div className="h-[130px] rounded-[22px] bg-slate-200/80" />
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        {[1, 2, 3, 4].map((i) => (
                            <div key={i} className="h-32 rounded-2xl bg-white border border-slate-200/60" />
                        ))}
                    </div>
                </div>
            ) : status === 'map' ? (
                <>
                    {/* Top Gamified Weekly Goal + Rank Banner */}
                    <section className="relative overflow-hidden rounded-[22px] border border-indigo-200/70 bg-gradient-to-br from-[#0f172a] via-[#1e3a8a] to-[#312e81] p-4 sm:p-6 text-white shadow-[0_14px_34px_-12px_rgba(30,58,138,0.4)]">
                        <ConstellationCanvas tone="dark" maxNodes={38} />
                        <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-blue-400/20 blur-2xl" />
                        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                            <div className="space-y-1">
                                <div className="flex flex-wrap items-center gap-2">
                                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/20 border border-amber-300/35 px-2.5 py-0.5 text-[11px] font-extrabold text-amber-200">
                                        🏅 {overview?.rank?.title || 'Starter'} · {overview?.rank?.sinhala || 'ආරම්භකයා'}
                                    </span>
                                    <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-bold text-blue-100">
                                        ⚡ {overview?.totalXp || 0} XP
                                    </span>
                                    <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-bold text-amber-200">
                                        ★ {overview?.totalStars || 0} / {levels.length * 3}
                                    </span>
                                </div>
                                <h2 className="text-lg sm:text-xl font-extrabold tracking-tight">
                                    මේ සතියේ අනිවාර්ය ඉලක්කය: {weeklyCompleted} / {weeklyTarget}
                                </h2>
                                <p className="text-[11px] sm:text-xs font-medium text-blue-200/90">
                                    {goalMet
                                        ? '🎉 සුපිරි! මේ සතියේ ඉලක්කය සම්පූර්ණයි — තවත් XP දිනාගන්න!'
                                        : `60%+ ලකුණු ගත් දැලිස වගු ${weeklyTarget}ක් සතිය තුළ සම්පූර්ණ කරන්න.`}
                                </p>
                            </div>

                            <div className="w-full sm:w-56 shrink-0">
                                <div className="mb-1.5 flex items-center justify-between text-xs font-extrabold">
                                    <span className={goalMet ? 'text-emerald-300' : 'text-blue-200'}>
                                        {goalMet ? '✓ Completed' : `${weeklyPct}% Done`}
                                    </span>
                                    <span className="text-white/80">
                                        {weeklyCompleted}/{weeklyTarget}
                                    </span>
                                </div>
                                <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/15">
                                    <div
                                        className={`h-full rounded-full transition-all duration-500 ${
                                            goalMet ? 'bg-emerald-400' : 'bg-gradient-to-r from-sky-400 to-amber-300'
                                        }`}
                                        style={{ width: `${weeklyPct}%` }}
                                    />
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* Level Progression Map */}
                    <section className="app-card p-4 sm:p-6">
                        <div className="flex flex-wrap items-center justify-between gap-2 pb-4">
                            <div>
                                <h2 className="text-base sm:text-lg font-bold text-slate-900">
                                    Grade {grade} · පුහුණු මට්ටම් (Levels 1 – {levels.length})
                                </h2>
                                <p className="text-[11px] sm:text-xs font-semibold text-blue-600">
                                    80%+ ලකුණු ගත්තම ඊළඟ Level එක Unlock වේ 🔓
                                </p>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                            {levels.map((lvl) => {
                                const unlocked = lvl.level <= unlockedLevel;
                                const isCurrent = lvl.level === unlockedLevel;
                                const best = overview?.levelBests?.[lvl.level];

                                return (
                                    <button
                                        key={lvl.level}
                                        type="button"
                                        disabled={!unlocked}
                                        onClick={() => startLevel(lvl)}
                                        className={`group relative flex flex-col justify-between rounded-2xl border p-3.5 text-left transition-all ${
                                            !unlocked
                                                ? 'cursor-not-allowed border-slate-200/70 bg-slate-50/70 opacity-65'
                                                : isCurrent
                                                ? 'border-blue-400 bg-gradient-to-br from-blue-50/90 to-indigo-50/70 shadow-[0_6px_20px_-8px_rgba(37,99,235,0.28)] hover:border-blue-500 active:scale-[0.98]'
                                                : 'border-slate-200/80 bg-white hover:border-blue-300 hover:shadow-xs active:scale-[0.98]'
                                        }`}
                                    >
                                        <div>
                                            <div className="flex items-center justify-between gap-1">
                                                <span
                                                    className={`inline-flex items-center rounded-lg px-2 py-0.5 text-[10px] font-extrabold ${
                                                        !unlocked
                                                            ? 'bg-slate-200/80 text-slate-500'
                                                            : isCurrent
                                                            ? 'bg-blue-600 text-white'
                                                            : 'bg-blue-50 text-blue-700'
                                                    }`}
                                                >
                                                    LVL {lvl.level}
                                                </span>
                                                <span className="text-[10px] font-bold text-slate-400">
                                                    {lvl.size}×{lvl.size}
                                                </span>
                                            </div>

                                            <p className="mt-2.5 text-sm font-extrabold text-slate-900 leading-tight">
                                                {lvl.sinhala}
                                            </p>
                                            <p className="mt-0.5 text-[11px] font-semibold text-slate-500">
                                                {lvl.title}
                                            </p>
                                        </div>

                                        <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2">
                                            {!unlocked ? (
                                                <span className="text-[11px] font-bold text-slate-400">
                                                    🔒 Locked
                                                </span>
                                            ) : best ? (
                                                <>
                                                    <StarsRow count={best.stars} />
                                                    <span className="text-[11px] font-extrabold text-emerald-700">
                                                        {best.bestPercentage}%
                                                    </span>
                                                </>
                                            ) : (
                                                <span className="text-[11px] font-extrabold text-blue-600 group-hover:translate-x-0.5 transition">
                                                    Start →
                                                </span>
                                            )}
                                        </div>
                                    </button>
                                );
                            })}
                        </div>
                    </section>

                    {/* Grade-Wise Leaderboard & Recent History */}
                    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                        <GradeLeaderboardCard
                            grade={grade}
                            leaderboard={overview?.leaderboard || []}
                            myWeeklyRank={overview?.myWeeklyRank}
                            gradeParticipants={overview?.gradeParticipants}
                        />

                        <section className="app-card p-4 sm:p-5">
                            <div className="pb-3">
                                <h2 className="text-sm sm:text-base font-bold text-slate-900">
                                    පසුගිය පුහුණු වාර්තා
                                </h2>
                                <p className="text-[11px] font-semibold text-blue-600">
                                    Recent Dalisa Attempts
                                </p>
                            </div>
                            {overview?.recentAttempts?.length > 0 ? (
                                <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200/70 bg-white">
                                    {overview.recentAttempts.slice(0, 6).map((item) => (
                                        <div
                                            key={item._id}
                                            className="flex items-center justify-between gap-2 p-3 sm:px-4"
                                        >
                                            <div className="min-w-0">
                                                <p className="truncate text-xs sm:text-sm font-bold text-slate-900">
                                                    LVL {item.level} · {item.modeLabel.split(' · ')[0]}
                                                </p>
                                                <p className="text-[11px] font-medium text-slate-500">
                                                    {formatTime(item.timeSeconds)} · +{item.xpEarned} XP
                                                </p>
                                            </div>
                                            <div className="flex items-center gap-2 shrink-0">
                                                <StarsRow count={item.stars} />
                                                <span
                                                    className={`rounded-lg border px-2 py-0.5 text-xs font-black ${
                                                        item.percentage >= 80
                                                            ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                                            : item.percentage >= 60
                                                            ? 'border-amber-200 bg-amber-50 text-amber-800'
                                                            : 'border-rose-200 bg-rose-50 text-rose-700'
                                                    }`}
                                                >
                                                    {item.percentage}%
                                                </span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <p className="py-8 text-center text-xs font-medium text-slate-400">
                                    තවම පුහුණු වාර්තා නැත. Level 1 ආරම්භ කරන්න!
                                </p>
                            )}
                        </section>
                    </div>
                </>
            ) : (
                /* ACTIVE DALISA BOARD + RESULT SUMMARY */
                <section className="app-card p-4 sm:p-6 space-y-4">
                    {/* Top Bar: Level Info + Live Timer */}
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
                        <div>
                            <div className="flex items-center gap-2">
                                <span className="rounded-lg bg-blue-600 px-2 py-0.5 text-[11px] font-extrabold text-white">
                                    LVL {activeLevel.level}
                                </span>
                                <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                                    {activeLevel.sinhala}
                                </h2>
                            </div>
                            <p className="mt-0.5 text-xs font-semibold text-slate-500">
                                රීතිය: <span className="font-mono font-bold text-blue-700">{activeLevel.ruleHint}</span>
                            </p>
                        </div>

                        <div className="flex items-center gap-2.5">
                            <span className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700">
                                {filledCells}/{totalCells}
                            </span>
                            <span className="rounded-xl border border-blue-200 bg-blue-50 px-3 py-1.5 font-mono text-sm font-black text-blue-700">
                                ⏱ {formatTime(elapsed)}
                            </span>
                        </div>
                    </div>

                    {/* Result Celebration Banner */}
                    {status === 'finished' && lastAttempt && (
                        <div
                            className={`rounded-2xl border p-4 sm:p-5 text-center space-y-2 animate-fade-in ${
                                lastAttempt.passed
                                    ? 'border-emerald-200 bg-gradient-to-br from-emerald-50 to-teal-50/70'
                                    : 'border-amber-200 bg-amber-50/70'
                            }`}
                        >
                            <StarsRow count={lastAttempt.stars} size="lg" />
                            <h3 className="text-lg sm:text-xl font-black text-slate-900">
                                {lastAttempt.passed
                                    ? `සුපිරි! ${lastAttempt.percentage}% — Level ${activeLevel.level} Pass!`
                                    : `${lastAttempt.percentage}% — තව ටිකක් උත්සාහ කරන්න!`}
                            </h3>
                            <p className="text-xs sm:text-sm font-semibold text-slate-600">
                                නිවැරදි: {lastAttempt.correct}/{lastAttempt.total} · කාලය: {formatTime(lastAttempt.timeSeconds)} ·{' '}
                                <span className="font-extrabold text-blue-700">+{lastAttempt.xpEarned} XP</span>
                            </p>
                            <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                                <button
                                    type="button"
                                    onClick={() => startLevel(activeLevel)}
                                    className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 shadow-2xs transition hover:bg-slate-50 active:scale-[0.98]"
                                >
                                    ↻ නැවත කරන්න
                                </button>
                                {lastAttempt.passed && activeLevel.level < levels.length && (
                                    <button
                                        type="button"
                                        onClick={() => startLevel(levels[activeLevel.level])}
                                        className="rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-5 py-2 text-xs font-extrabold text-white shadow-sm transition hover:from-blue-700 hover:to-indigo-700 active:scale-[0.98]"
                                    >
                                        ඊළඟ Level {activeLevel.level + 1} →
                                    </button>
                                )}
                                <button
                                    type="button"
                                    onClick={() => setStatus('map')}
                                    className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white transition hover:bg-slate-800 active:scale-[0.98]"
                                >
                                    Levels බලන්න
                                </button>
                            </div>
                        </div>
                    )}

                    {/* Dalisa Grid */}
                    {board && (
                        <div className="overflow-x-auto pb-1">
                            <table className="mx-auto border-separate border-spacing-1.5 sm:border-spacing-2">
                                <thead>
                                    <tr>
                                        <th className="h-10 w-12 min-[390px]:h-11 min-[390px]:w-14 sm:h-12 sm:w-16 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-xs sm:text-sm font-black text-white shadow-xs">
                                            {activeLevel.symbol}
                                        </th>
                                        {board.cols.map((colVal, cIdx) => (
                                            <th
                                                key={cIdx}
                                                className="h-10 w-12 min-[390px]:h-11 min-[390px]:w-14 sm:h-12 sm:w-16 rounded-xl border border-blue-200/80 bg-blue-50/90 text-xs sm:text-sm font-black text-blue-900"
                                            >
                                                {formatHeaderNum(colVal)}
                                            </th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody>
                                    {board.rows.map((rowVal, rIdx) => (
                                        <tr key={rIdx}>
                                            <th className="h-10 w-12 min-[390px]:h-11 min-[390px]:w-14 sm:h-12 sm:w-16 rounded-xl border border-indigo-200/80 bg-indigo-50/90 text-xs sm:text-sm font-black text-indigo-900">
                                                {formatHeaderNum(rowVal, activeLevel.rowSuffix || '')}
                                            </th>
                                            {board.cols.map((colVal, cIdx) => {
                                                const key = `${rIdx}-${cIdx}`;
                                                const val = answers[key] || '';
                                                const expected = activeLevel.compute(rowVal, colVal);
                                                const isCorrect =
                                                    val.trim() !== '' &&
                                                    val.trim() !== '-' &&
                                                    Number(val.trim()) === expected;

                                                return (
                                                    <td key={cIdx} className="p-0">
                                                        {status === 'playing' ? (
                                                            <input
                                                                ref={(el) => {
                                                                    inputRefs.current[key] = el;
                                                                }}
                                                                type="text"
                                                                inputMode="text"
                                                                autoComplete="off"
                                                                value={val}
                                                                onChange={(e) =>
                                                                    handleCellChange(rIdx, cIdx, e.target.value)
                                                                }
                                                                onKeyDown={(e) =>
                                                                    handleCellKeyDown(e, rIdx, cIdx)
                                                                }
                                                                aria-label={`Row ${rowVal} ${activeLevel.symbol} Column ${colVal}`}
                                                                className="h-10 w-12 min-[390px]:h-11 min-[390px]:w-14 sm:h-12 sm:w-16 rounded-xl border border-slate-200 bg-white text-center text-sm sm:text-base font-extrabold text-slate-900 outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-500/20"
                                                            />
                                                        ) : (
                                                            <div
                                                                className={`flex h-10 w-12 min-[390px]:h-11 min-[390px]:w-14 sm:h-12 sm:w-16 flex-col items-center justify-center rounded-xl border text-center ${
                                                                    isCorrect
                                                                        ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                                                                        : 'border-rose-300 bg-rose-50 text-rose-700'
                                                                }`}
                                                            >
                                                                <span className="text-xs sm:text-sm font-black leading-none">
                                                                    {val || '—'}
                                                                </span>
                                                                {!isCorrect && (
                                                                    <span className="mt-0.5 text-[10px] font-bold text-emerald-700 leading-none">
                                                                        ✓ {expected}
                                                                    </span>
                                                                )}
                                                            </div>
                                                        )}
                                                    </td>
                                                );
                                            })}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}

                    {/* Action Bar while playing */}
                    {status === 'playing' && (
                        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                            <button
                                type="button"
                                onClick={() => startLevel(activeLevel)}
                                className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-600 transition hover:bg-slate-50 active:scale-[0.98]"
                            >
                                ↻ අලුත් අංක (Shuffle)
                            </button>
                            <button
                                type="button"
                                disabled={submitting}
                                onClick={handleSubmitAttempt}
                                className="flex-1 sm:flex-none rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-6 py-3 text-sm font-extrabold text-white shadow-md shadow-blue-600/20 transition hover:from-blue-700 hover:to-indigo-700 active:scale-[0.98] disabled:opacity-60"
                            >
                                {submitting ? 'පරීක්ෂා කරමින්...' : 'පිළිතුරු පරීක්ෂා කරන්න (Check) ✓'}
                            </button>
                        </div>
                    )}
                </section>
            )}
        </div>
    );
};

export default StudentDalisa;

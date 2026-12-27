import { MONTH_OPTIONS } from '../../utils/studentGrades';

const PeriodFilterControls = ({ year, yearOptions, onYearChange, month, onMonthChange }) => (
    <div className="grid w-full grid-cols-[96px_1fr] gap-2 sm:flex sm:w-auto sm:items-center">
        <div className="flex items-center justify-between gap-1 rounded-xl border border-slate-200/90 bg-white px-2.5 py-2 sm:px-3 sm:py-1.5 shadow-2xs">
            <span className="text-[11px] sm:text-xs font-semibold text-slate-400">Year:</span>
            <select
                aria-label="Select academic year"
                value={year}
                onChange={(e) => onYearChange(Number(e.target.value))}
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
                value={month}
                onChange={(e) => onMonthChange(e.target.value)}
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
);

export default PeriodFilterControls;

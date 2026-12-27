const StudentPageHeader = ({ eyebrow, title, description, children }) => (
    <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-1">
        <div className="min-w-0">
            {eyebrow && (
                <p className="text-[11px] font-extrabold uppercase tracking-widest text-blue-600 mb-1 flex items-center gap-1.5">
                    <span className="h-1 w-3.5 rounded-full bg-blue-600"></span>
                    {eyebrow}
                </p>
            )}
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-[-0.02em] text-slate-900 leading-tight">
                {title}
            </h1>
            {description && (
                <p className="text-xs sm:text-sm font-medium text-slate-500 mt-1 leading-relaxed">
                    {description}
                </p>
            )}
        </div>
        {children && <div className="w-full flex-none sm:w-auto">{children}</div>}
    </header>
);

export default StudentPageHeader;

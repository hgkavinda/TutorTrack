const TeacherHeroBanner = () => {
    return (
        <div className="relative overflow-hidden rounded-[22px] border border-blue-200/75 bg-gradient-to-br from-[#e6efff] via-[#eff4ff] to-[#e2e9ff] shadow-[0_10px_28px_-10px_rgba(37,99,235,0.16),0_1px_3px_rgba(15,23,42,0.03)]">
            {/* Subtle brand accents */}
            <div className="pointer-events-none absolute inset-y-0 left-0 w-1 bg-gradient-to-b from-blue-600 via-indigo-500 to-blue-500" />
            <div className="pointer-events-none absolute -left-14 -top-14 h-44 w-44 rounded-full bg-white/60 blur-2xl" />
            <div className="pointer-events-none absolute right-6 -bottom-16 h-40 w-40 rounded-full bg-indigo-200/35 blur-3xl" />

            <div className="relative flex items-stretch justify-between gap-2">
                {/* Left: Teacher Brand Details */}
                <div className="flex min-w-0 flex-1 flex-col justify-center py-4 pl-5 pr-1 sm:py-6 sm:pl-7 sm:pr-4">
                    <div>
                        <span className="inline-flex items-center rounded-full border border-blue-200/80 bg-white/85 px-2.5 py-0.5 text-[10px] sm:text-[11px] font-extrabold uppercase tracking-wider text-blue-700 shadow-2xs backdrop-blur-xs">
                            Grade 6 – 11
                        </span>
                    </div>

                    <h2 className="mt-2 text-[22px] sm:text-3xl font-extrabold tracking-tight text-slate-900 leading-tight truncate">
                        HG Kavinda
                    </h2>
                    <p className="mt-0.5 text-xs sm:text-sm font-bold text-blue-700 leading-snug">
                        ගණිතය · Mathematics
                    </p>

                    <p className="mt-2.5 text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.14em] text-slate-500/80">
                        Think · Solve · Achieve
                    </p>
                </div>

                {/* Right: Seamless Studio Cutout Portrait (WebP with JPG fallback) */}
                <div className="relative flex h-[148px] w-[134px] sm:h-[178px] sm:w-[172px] shrink-0 self-end items-end justify-end pr-1 sm:pr-4 pt-2 overflow-hidden">
                    <picture className="h-full w-full">
                        <source srcSet="/teacher-photo.webp" type="image/webp" />
                        <img
                            src="/teacher-photo.jpg"
                            alt="HG Kavinda — Mathematics Teacher"
                            decoding="async"
                            className="h-full w-full object-cover object-top mix-blend-multiply select-none pointer-events-none"
                        />
                    </picture>
                </div>
            </div>
        </div>
    );
};

export default TeacherHeroBanner;

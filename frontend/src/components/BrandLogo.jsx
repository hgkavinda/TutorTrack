const BrandLogo = ({ size = 'md', className = '' }) => {
    const sizeMap = {
        sm: 'h-9 w-[54px]',
        md: 'h-11 w-[64px] sm:h-12 sm:w-[70px]',
        lg: 'h-14 w-[84px]',
        xl: 'h-[142px] w-[200px]',
    };

    const containerSize = sizeMap[size] || sizeMap.md;

    return (
        <div
            className={`relative flex ${containerSize} shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white ${className}`}
        >
            <video
                src="/logo-animation.mp4"
                poster="/hgk-mathematics-monogram.png"
                autoPlay
                loop
                muted
                playsInline
                preload="metadata"
                aria-label="HGK Maths logo"
                className="h-full w-full object-cover object-[50%_52%] pointer-events-none select-none mix-blend-multiply"
            />
        </div>
    );
};

export default BrandLogo;

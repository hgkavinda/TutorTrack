import { useEffect, useRef } from 'react';

const TONE_PALETTES = {
    light: {
        dot: '30, 41, 59',
        line: '30, 58, 138',
        dotAlpha: 0.52,
        lineAlpha: 0.28,
    },
    dark: {
        dot: '191, 219, 254',
        line: '147, 197, 253',
        dotAlpha: 0.62,
        lineAlpha: 0.34,
    },
};

/**
 * Lightweight geometric constellation (nodes + connecting lines) canvas backdrop.
 * Scales node count to container area and respects prefers-reduced-motion.
 */
const ConstellationCanvas = ({ tone = 'light', maxNodes = 42, className = '' }) => {
    const canvasRef = useRef(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        const parent = canvas?.parentElement;
        if (!canvas || !parent) return undefined;

        const ctx = canvas.getContext('2d');
        if (!ctx) return undefined;

        const palette = TONE_PALETTES[tone] || TONE_PALETTES.light;
        const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

        let width = 0;
        let height = 0;
        let nodes = [];
        let rafId = 0;

        const createNodes = (w, h) => {
            const areaTarget = Math.round((w * h) / 5500);
            const count = Math.max(20, Math.min(maxNodes, areaTarget));
            return Array.from({ length: count }, () => ({
                x: Math.random() * w,
                y: Math.random() * h,
                vx: (Math.random() - 0.5) * 0.28,
                vy: (Math.random() - 0.5) * 0.28,
                r: 1.5 + Math.random() * 2.1,
            }));
        };

        const resize = () => {
            const rect = parent.getBoundingClientRect();
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            width = Math.max(1, rect.width);
            height = Math.max(1, rect.height);
            canvas.width = Math.round(width * dpr);
            canvas.height = Math.round(height * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            nodes = createNodes(width, height);
        };

        const drawFrame = (animate) => {
            ctx.clearRect(0, 0, width, height);
            const linkDist = Math.min(140, Math.max(95, Math.min(width, height) * 0.55));
            const linkDistSq = linkDist * linkDist;

            if (animate) {
                for (let i = 0; i < nodes.length; i += 1) {
                    const n = nodes[i];
                    n.x += n.vx;
                    n.y += n.vy;
                    if (n.x < 0 || n.x > width) n.vx *= -1;
                    if (n.y < 0 || n.y > height) n.vy *= -1;
                }
            }

            ctx.lineWidth = 1.05;
            for (let i = 0; i < nodes.length; i += 1) {
                const a = nodes[i];
                for (let j = i + 1; j < nodes.length; j += 1) {
                    const b = nodes[j];
                    const dx = a.x - b.x;
                    const dy = a.y - b.y;
                    const distSq = dx * dx + dy * dy;
                    if (distSq < linkDistSq) {
                        const alpha = (1 - Math.sqrt(distSq) / linkDist) * palette.lineAlpha;
                        ctx.strokeStyle = `rgba(${palette.line}, ${alpha.toFixed(3)})`;
                        ctx.beginPath();
                        ctx.moveTo(a.x, a.y);
                        ctx.lineTo(b.x, b.y);
                        ctx.stroke();
                    }
                }
            }

            ctx.fillStyle = `rgba(${palette.dot}, ${palette.dotAlpha})`;
            for (let i = 0; i < nodes.length; i += 1) {
                const n = nodes[i];
                ctx.beginPath();
                ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
                ctx.fill();
            }
        };

        resize();
        drawFrame(false);

        const observer = new ResizeObserver(() => {
            resize();
            if (reduceMotion) drawFrame(false);
        });
        observer.observe(parent);

        if (!reduceMotion) {
            const loop = () => {
                drawFrame(true);
                rafId = window.requestAnimationFrame(loop);
            };
            rafId = window.requestAnimationFrame(loop);
        }

        return () => {
            if (rafId) window.cancelAnimationFrame(rafId);
            observer.disconnect();
        };
    }, [tone, maxNodes]);

    return (
        <canvas
            ref={canvasRef}
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 h-full w-full ${className}`}
        />
    );
};

export default ConstellationCanvas;

import { useEffect, useRef, useState } from "react";

interface AnimatedNumberProps {
    value: number;
    /** Cómo se muestra el número (p. ej. formatPrice). */
    format: (value: number) => string;
    /** Duración de la animación en ms. */
    duration?: number;
}

const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Número que «cuenta» suavemente hasta su nuevo valor cuando cambia (curva ease-out).
 * Con movimiento reducido activado, cambia directamente.
 */
export default function AnimatedNumber({ value, format, duration = 450 }: AnimatedNumberProps) {
    const [display, setDisplay] = useState(value);
    const fromRef = useRef(value);

    useEffect(() => {
        const from = fromRef.current;
        if (from === value || prefersReducedMotion()) {
            fromRef.current = value;
            setDisplay(value);
            return;
        }

        let frame = 0;
        const start = performance.now();
        const tick = (now: number) => {
            const t = Math.min(1, (now - start) / duration);
            const eased = 1 - Math.pow(1 - t, 3); // ease-out cúbico
            const current = from + (value - from) * eased;
            fromRef.current = current;
            setDisplay(current);
            if (t < 1) frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(frame);
    }, [value, duration]);

    return <>{format(display)}</>;
}

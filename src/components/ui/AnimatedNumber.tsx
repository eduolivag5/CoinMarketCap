import { useLayoutEffect, useRef } from "react";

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
 * Rendimiento: durante la animación escribe el texto directamente en el DOM en cada fotograma,
 * sin pasar por React (antes se re-renderizaba el componente 60 veces por segundo).
 * Con movimiento reducido activado, cambia directamente.
 */
export default function AnimatedNumber({ value, format, duration = 450 }: AnimatedNumberProps) {
    const spanRef = useRef<HTMLSpanElement>(null);
    const currentRef = useRef(value);
    // El formato puede cambiar de identidad en cada render: se usa la versión más reciente sin reiniciar la animación
    const formatRef = useRef(format);
    formatRef.current = format;

    // useLayoutEffect: el primer valor se escribe antes de pintar (sin parpadeo de texto vacío)
    useLayoutEffect(() => {
        const span = spanRef.current;
        if (!span) return;

        const from = currentRef.current;
        if (from === value || prefersReducedMotion()) {
            currentRef.current = value;
            span.textContent = formatRef.current(value);
            return;
        }

        let frame = 0;
        const start = performance.now();
        const tick = (now: number) => {
            const t = Math.min(1, (now - start) / duration);
            const eased = 1 - Math.pow(1 - t, 3); // ease-out cúbico
            currentRef.current = from + (value - from) * eased;
            span.textContent = formatRef.current(currentRef.current);
            if (t < 1) frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(frame);
    }, [value, duration]);

    // El texto lo gestiona solo este componente (React no le pone hijos, así nunca se pisan)
    return <span ref={spanRef} />;
}

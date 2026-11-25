import { PointerEvent, ReactNode, useEffect, useRef, useState } from "react";

export interface SwipeAction {
    key: string;
    label: string;
    icon: ReactNode;
    /** Colores del botón (fondo y texto). */
    className: string;
    onClick: () => void;
}

interface SwipeableRowProps {
    /** Si las acciones están a la vista (controlado por el padre: solo una fila abierta a la vez). */
    open: boolean;
    onOpenChange: (open: boolean) => void;
    actions: SwipeAction[];
    /** Toque sobre la fila (con las acciones cerradas). */
    onTap?: () => void;
    children: ReactNode;
}

const ACTION_WIDTH = 76;   // ancho de cada botón de acción (px)
const AXIS_THRESHOLD = 8;  // px antes de decidir si el gesto es horizontal o vertical

/**
 * Fila que se desliza hacia la izquierda para mostrar acciones rápidas (gesto táctil, como en las apps nativas).
 * - El scroll vertical de la página sigue funcionando (solo los gestos horizontales mueven la fila).
 * - Al soltar, se queda abierta si se ha deslizado más de la mitad; si no, vuelve a su sitio.
 * - Con las acciones abiertas, tocar la fila la cierra en lugar de abrirla.
 */
export default function SwipeableRow({ open, onOpenChange, actions, onTap, children }: SwipeableRowProps) {
    const width = actions.length * ACTION_WIDTH;
    const [offset, setOffset] = useState(open ? -width : 0);
    const gesture = useRef<{ x: number; y: number; base: number; axis: "h" | "v" | null } | null>(null);
    const justSwiped = useRef(false);
    /*
     * El arrastre NO pasa por el estado de React: se escribe directamente en el DOM.
     * Antes, la transición de 300 ms solo se quitaba cuando React volvía a pintar, y React retrasa los
     * re-renders de eventos continuos (pointermove): los primeros movimientos se animaban 300 ms y la fila
     * parecía «atascada» siguiendo al dedo con retraso.
     */
    const frontRef = useRef<HTMLDivElement>(null);
    const dragging = useRef(false);
    const dragOffset = useRef(0);
    // Últimas posiciones del dedo, para detectar un gesto rápido («flick»)
    const samples = useRef<{ x: number; t: number }[]>([]);

    // Sincronizar con el estado del padre (p. ej. al abrir otra fila, esta se cierra)
    useEffect(() => {
        if (!dragging.current) setOffset(open ? -width : 0);
    }, [open, width]);

    const setTransform = (x: number) => {
        if (frontRef.current) frontRef.current.style.transform = `translate3d(${x}px, 0, 0)`;
    };

    const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
        if (e.pointerType === "mouse") return; // en escritorio están los botones al pasar el ratón
        gesture.current = { x: e.clientX, y: e.clientY, base: open ? -width : 0, axis: null };
        samples.current = [{ x: e.clientX, t: e.timeStamp }];
    };

    const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
        const g = gesture.current;
        if (!g) return;
        const dx = e.clientX - g.x;
        const dy = e.clientY - g.y;

        if (!g.axis) {
            if (Math.abs(dx) < AXIS_THRESHOLD && Math.abs(dy) < AXIS_THRESHOLD) return;
            g.axis = Math.abs(dx) > Math.abs(dy) ? "h" : "v";
            if (g.axis !== "h") return;
            // Empieza el arrastre: sin transición desde YA (no se espera a React) para que siga al dedo al instante
            e.currentTarget.setPointerCapture(e.pointerId);
            dragging.current = true;
            if (frontRef.current) frontRef.current.style.transition = "none";
        }
        if (g.axis !== "h") return;

        // Fuera de los límites, resistencia «elástica»
        let next = g.base + dx;
        if (next > 0) next *= 0.25;
        if (next < -width) next = -width + (next + width) * 0.25;
        dragOffset.current = next;
        setTransform(next);

        samples.current.push({ x: e.clientX, t: e.timeStamp });
        if (samples.current.length > 4) samples.current.shift();
    };

    const finish = () => {
        const g = gesture.current;
        gesture.current = null;
        if (!g || g.axis !== "h" || !dragging.current) return;
        dragging.current = false;
        justSwiped.current = true; // evita que el «click» al soltar abra la fila
        setTimeout(() => { justSwiped.current = false; }, 80);

        // Velocidad final (px/ms): un gesto rápido abre o cierra aunque no se llegue a la mitad
        const s = samples.current;
        const first = s[0];
        const last = s[s.length - 1];
        const velocity = s.length > 1 && last.t > first.t ? (last.x - first.x) / (last.t - first.t) : 0;
        const shouldOpen = velocity < -0.4 ? true : velocity > 0.4 ? false : dragOffset.current < -width / 2;
        const target = shouldOpen ? -width : 0;

        // Se recupera la transición y se anima hacia la posición final directamente (sin esperar a React)
        if (frontRef.current) frontRef.current.style.transition = "";
        setTransform(target);
        setOffset(target);
        onOpenChange(shouldOpen);
    };

    const onClick = () => {
        if (justSwiped.current) return;
        if (open) onOpenChange(false);
        else onTap?.();
    };

    return (
        <div className="relative overflow-hidden">
            {/* Acciones (detrás de la fila, a la derecha) */}
            <div className="absolute inset-y-0 right-0 flex" style={{ width }} aria-hidden={!open}>
                {actions.map((action) => (
                    <button
                        key={action.key}
                        type="button"
                        tabIndex={open ? 0 : -1}
                        onClick={action.onClick}
                        className={`flex h-full flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors ${action.className}`}
                        style={{ width: ACTION_WIDTH }}
                    >
                        <span className="text-lg">{action.icon}</span>
                        {action.label}
                    </button>
                ))}
            </div>

            {/* Fila deslizable (fondo opaco para tapar las acciones) */}
            <div
                ref={frontRef}
                role="button"
                tabIndex={0}
                onClick={onClick}
                onKeyDown={(e) => { if (e.key === "Enter") onClick(); }}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={finish}
                onPointerCancel={finish}
                // Solo cuando la pierde la propia fila. Al empezar el arrastre, el elemento que se tocó (logo, texto…)
                // pierde la captura en favor de la fila y ese aviso sube hasta aquí: no debe terminar el gesto
                onLostPointerCapture={(e) => { if (e.target === e.currentTarget) finish(); }}
                // Capa de GPU permanente (sin tirón al empezar), sin selección de texto y solo scroll vertical nativo
                className="relative select-none bg-background transition-transform duration-300 ease-smooth will-change-transform [touch-action:pan-y]"
                // Si React vuelve a pintar durante el arrastre (p. ej. al refrescarse precios), respeta la posición del dedo
                style={{ transform: `translate3d(${dragging.current ? dragOffset.current : offset}px, 0, 0)` }}
            >
                {children}
            </div>
        </div>
    );
}

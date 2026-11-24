import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { HiCalendarDays, HiChevronLeft, HiChevronRight } from "react-icons/hi2";

/* Fechas en formato «YYYY-MM-DD», siempre en hora local (sin desfases por zona horaria). */
const pad = (n: number) => String(n).padStart(2, "0");
const toISODate = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseISODate = (value: string) => {
    const [y, m, d] = value.split("-").map(Number);
    return y && m && d ? new Date(y, m - 1, d) : null;
};

const WEEKDAYS = ["L", "M", "X", "J", "V", "S", "D"];
const POPOVER_WIDTH = 296;
const GAP = 8;      // separación entre el campo y el calendario
const MARGIN = 8;   // margen mínimo con los bordes de la pantalla

interface DatePickerProps {
    id?: string;
    /** Fecha seleccionada («YYYY-MM-DD») o cadena vacía. */
    value: string;
    onChange: (value: string) => void;
    /** Fecha máxima seleccionable («YYYY-MM-DD»): los días posteriores se desactivan. */
    max?: string;
    /** Clases del botón (para que se vea igual que el resto de campos). */
    className?: string;
}

/**
 * Selector de fecha propio (sustituye al calendario del sistema operativo).
 * El calendario se dibuja en <body> con posición fija, para que no lo recorte un contenedor con scroll
 * (p. ej. el panel del formulario); se abre hacia arriba si no hay sitio debajo.
 */
export default function DatePicker({ id, value, onChange, max, className = "" }: DatePickerProps) {
    const selected = parseISODate(value);
    const maxDate = max ? parseISODate(max) : null;
    const today = new Date();

    const [open, setOpen] = useState(false);
    const [view, setView] = useState<"days" | "years">("days");
    // Mes visible en el calendario (día 1)
    const [cursor, setCursor] = useState(() => {
        const base = selected ?? today;
        return new Date(base.getFullYear(), base.getMonth(), 1);
    });
    const [position, setPosition] = useState<{ top: number; left: number } | null>(null);

    const triggerRef = useRef<HTMLButtonElement>(null);
    const popoverRef = useRef<HTMLDivElement>(null);

    // Al abrir: mostrar el mes de la fecha elegida
    useEffect(() => {
        if (!open) return;
        const base = parseISODate(value) ?? new Date();
        setCursor(new Date(base.getFullYear(), base.getMonth(), 1));
        setView("days");
    }, [open, value]);

    /**
     * Colocar el calendario junto al campo usando su ALTURA REAL (medida tras dibujarse):
     * 1) debajo si cabe; 2) si no, encima si cabe; 3) si no cabe en ninguno de los dos lados,
     * se desplaza lo necesario para quedar entero dentro de la pantalla. Nunca se sale por abajo.
     */
    const place = useCallback(() => {
        const rect = triggerRef.current?.getBoundingClientRect();
        const popover = popoverRef.current;
        if (!rect || !popover) return;

        const height = popover.offsetHeight;
        const viewport = window.innerHeight;
        const fitsBelow = rect.bottom + GAP + height <= viewport - MARGIN;
        const fitsAbove = rect.top - GAP - height >= MARGIN;

        let top: number;
        if (fitsBelow) top = rect.bottom + GAP;
        else if (fitsAbove) top = rect.top - GAP - height;
        else top = viewport - MARGIN - height; // lo más abajo posible sin salirse

        const left = Math.min(Math.max(MARGIN, rect.left), window.innerWidth - POPOVER_WIDTH - MARGIN);
        setPosition({ top: Math.max(MARGIN, top), left });
    }, []);

    // Recolocar al abrir y cada vez que cambia su altura (meses de 5 o 6 semanas, vista de años)
    useLayoutEffect(() => {
        if (!open) {
            setPosition(null);
            return;
        }
        place();
    }, [open, view, cursor, place]);

    useEffect(() => {
        if (!open) return;
        window.addEventListener("resize", place);
        window.addEventListener("scroll", place, true); // también el scroll del panel
        return () => {
            window.removeEventListener("resize", place);
            window.removeEventListener("scroll", place, true);
        };
    }, [open, place]);

    // Cerrar al pulsar fuera o con Esc (sin cerrar también la ventana que lo contiene)
    useEffect(() => {
        if (!open) return;
        const onPointerDown = (e: PointerEvent) => {
            const target = e.target as Node;
            if (!popoverRef.current?.contains(target) && !triggerRef.current?.contains(target)) setOpen(false);
        };
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key !== "Escape") return;
            e.stopPropagation();
            setOpen(false);
            triggerRef.current?.focus();
        };
        document.addEventListener("pointerdown", onPointerDown);
        window.addEventListener("keydown", onKeyDown, true);
        return () => {
            document.removeEventListener("pointerdown", onPointerDown);
            window.removeEventListener("keydown", onKeyDown, true);
        };
    }, [open]);

    const isDisabled = (d: Date) => !!maxDate && d > maxDate;
    const sameDay = (a: Date | null, b: Date) => !!a && a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

    const choose = (d: Date) => {
        if (isDisabled(d)) return;
        onChange(toISODate(d));
        setOpen(false);
        triggerRef.current?.focus();
    };

    // Días del mes visible, empezando la semana en lunes
    const year = cursor.getFullYear();
    const month = cursor.getMonth();
    const leading = (new Date(year, month, 1).getDay() + 6) % 7;
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: (Date | null)[] = [
        ...Array.from({ length: leading }, () => null),
        ...Array.from({ length: daysInMonth }, (_, i) => new Date(year, month, i + 1)),
    ];

    const nextMonthDisabled = !!maxDate && new Date(year, month + 1, 1) > maxDate;
    const monthLabel = cursor.toLocaleDateString("es-ES", { month: "long", year: "numeric" });

    // Vista de años: bloques de 12, el último termina en el año máximo permitido
    const lastYear = (maxDate ?? today).getFullYear();
    const yearPageEnd = lastYear - Math.floor((lastYear - year) / 12) * 12;
    const years = Array.from({ length: 12 }, (_, i) => yearPageEnd - 11 + i);

    const navButton = "grid h-8 w-8 place-items-center rounded-lg text-text/60 transition-colors hover:bg-secondary hover:text-text disabled:pointer-events-none disabled:opacity-25";

    return (
        <>
            <button
                ref={triggerRef}
                id={id}
                type="button"
                onClick={() => setOpen((o) => !o)}
                aria-haspopup="dialog"
                aria-expanded={open}
                className={`flex items-center justify-between gap-2 text-left ${className}`}
            >
                <span className={selected ? "" : "font-medium text-text/30"}>
                    {selected ? selected.toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "numeric" }) : "Elegir fecha"}
                </span>
                <HiCalendarDays className={`h-4 w-4 shrink-0 transition-colors ${open ? "text-primary" : "text-text/45"}`} />
            </button>

            {/* Se dibuja invisible hasta medirlo y colocarlo (así nunca aparece cortado ni salta de sitio) */}
            {open && createPortal(
                <div
                    ref={popoverRef}
                    role="dialog"
                    aria-label="Elegir fecha"
                    className={`fixed z-[70] overflow-y-auto overscroll-contain rounded-2xl border border-secondary/80 bg-background p-3 shadow-[0_16px_40px_-12px_rgb(0_0_0/0.7)]
                        ${position ? "animate-fade" : "invisible"}`}
                    style={{
                        top: position?.top ?? 0,
                        left: position?.left ?? 0,
                        width: POPOVER_WIDTH,
                        // En pantallas muy bajas, scroll interno: todos los días siguen siendo alcanzables
                        maxHeight: `calc(100dvh - ${MARGIN * 2}px)`,
                    }}
                >
                    {/* Cabecera: mes/año (pulsable para elegir año) y navegación */}
                    <div className="mb-2 flex items-center justify-between">
                        <button
                            type="button"
                            onClick={() => setView((v) => (v === "days" ? "years" : "days"))}
                            className="rounded-lg px-2 py-1 text-sm font-semibold capitalize transition-colors hover:bg-secondary"
                            aria-label={view === "days" ? "Elegir año" : "Volver a los días"}
                        >
                            {view === "days" ? monthLabel : `${years[0]} – ${years[years.length - 1]}`}
                        </button>
                        <div className="flex items-center">
                            <button
                                type="button"
                                aria-label={view === "days" ? "Mes anterior" : "Años anteriores"}
                                className={navButton}
                                onClick={() => setCursor(view === "days" ? new Date(year, month - 1, 1) : new Date(year - 12, month, 1))}
                            >
                                <HiChevronLeft className="h-4 w-4" />
                            </button>
                            <button
                                type="button"
                                aria-label={view === "days" ? "Mes siguiente" : "Años siguientes"}
                                className={navButton}
                                disabled={view === "days" ? nextMonthDisabled : yearPageEnd >= lastYear}
                                onClick={() => setCursor(view === "days" ? new Date(year, month + 1, 1) : new Date(year + 12, month, 1))}
                            >
                                <HiChevronRight className="h-4 w-4" />
                            </button>
                        </div>
                    </div>

                    {view === "days" ? (
                        <>
                            <div className="grid grid-cols-7 text-center text-[11px] font-semibold text-text/40">
                                {WEEKDAYS.map((d) => <span key={d} className="py-1">{d}</span>)}
                            </div>
                            <div className="grid grid-cols-7 gap-0.5">
                                {cells.map((d, i) => {
                                    if (!d) return <span key={`empty-${i}`} />;
                                    const isSelected = sameDay(selected, d);
                                    const isToday = sameDay(today, d);
                                    const disabled = isDisabled(d);
                                    return (
                                        <button
                                            key={d.getDate()}
                                            type="button"
                                            disabled={disabled}
                                            onClick={() => choose(d)}
                                            aria-pressed={isSelected}
                                            aria-label={d.toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric" })}
                                            className={`relative h-9 rounded-lg text-sm tabular-nums transition-colors disabled:pointer-events-none disabled:text-text/20
                                                ${isSelected
                                                    ? "bg-primary font-semibold text-white shadow-sm shadow-primary/30"
                                                    : isToday
                                                        ? "font-semibold text-primary hover:bg-secondary"
                                                        : "text-text/80 hover:bg-secondary"}`}
                                        >
                                            {d.getDate()}
                                            {/* Punto bajo el día de hoy */}
                                            {isToday && !isSelected && <span className="absolute bottom-1 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-primary" />}
                                        </button>
                                    );
                                })}
                            </div>
                        </>
                    ) : (
                        <div className="grid grid-cols-3 gap-1.5 py-1">
                            {years.map((y) => {
                                const disabled = y > lastYear;
                                const current = y === (selected ?? today).getFullYear();
                                return (
                                    <button
                                        key={y}
                                        type="button"
                                        disabled={disabled}
                                        onClick={() => {
                                            // Si el mes cae en el futuro del año máximo, se ajusta al último mes permitido
                                            const m = maxDate && y === lastYear ? Math.min(month, maxDate.getMonth()) : month;
                                            setCursor(new Date(y, m, 1));
                                            setView("days");
                                        }}
                                        className={`h-10 rounded-lg text-sm tabular-nums transition-colors disabled:pointer-events-none disabled:text-text/20
                                            ${current ? "bg-primary/15 font-semibold text-primary" : "text-text/80 hover:bg-secondary"}`}
                                    >
                                        {y}
                                    </button>
                                );
                            })}
                        </div>
                    )}

                    {/* Atajos */}
                    <div className="mt-2 flex items-center justify-between border-t border-secondary/70 pt-2">
                        <button
                            type="button"
                            onClick={() => choose(new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1))}
                            className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-text/60 transition-colors hover:bg-secondary hover:text-text"
                        >
                            Ayer
                        </button>
                        <button
                            type="button"
                            onClick={() => choose(new Date(today.getFullYear(), today.getMonth(), today.getDate()))}
                            className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-primary transition-colors hover:bg-primary/10"
                        >
                            Hoy
                        </button>
                    </div>
                </div>,
                document.body
            )}
        </>
    );
}

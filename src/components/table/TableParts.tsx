import { ReactNode, useEffect, useRef } from "react";
import { FaSearch } from "react-icons/fa";
import Loading from "../Loading";
import { HiChevronDown, HiChevronUp, HiOutlineSearch, HiX } from "react-icons/hi";

/* Piezas comunes de las tablas (Categorías, Monedas…) para que todas compartan diseño. */

export type SortOrder = "asc" | "desc";

/** Cambio porcentual como chip con color, o guion neutro si no hay dato. */
export function ChangeChip({ value }: { value: number | null | undefined }) {
    if (value === null || value === undefined || isNaN(value)) {
        return <span className="text-text/40">—</span>;
    }
    const positive = value >= 0;
    return (
        <span
            className={`inline-flex items-center justify-end gap-0.5 rounded-lg px-2 py-1 text-xs font-semibold tabular-nums
                ${positive ? "bg-positive/10 text-positive" : "bg-negative/10 text-negative"}`}
        >
            {positive ? <HiChevronUp className="h-3.5 w-3.5" /> : <HiChevronDown className="h-3.5 w-3.5" />}
            {Math.abs(value).toFixed(2)}%
        </span>
    );
}

/** Cambio porcentual como texto coloreado (versión ligera del chip). */
export function ChangeText({ value }: { value: number | null | undefined }) {
    if (value === null || value === undefined || isNaN(value)) {
        return <span className="text-text/40">—</span>;
    }
    const positive = value >= 0;
    return (
        <span className={`inline-flex items-center justify-end gap-0.5 text-xs font-semibold tabular-nums ${positive ? "text-positive" : "text-negative"}`}>
            {positive ? <HiChevronUp className="h-3.5 w-3.5" /> : <HiChevronDown className="h-3.5 w-3.5" />}
            {Math.abs(value).toFixed(2)}%
        </span>
    );
}

interface SortHeaderProps<T extends string> {
    column: T;
    label: ReactNode;
    sortColumn: T;
    sortOrder: SortOrder;
    onSort: (column: T) => void;
    className?: string;
    align?: "left" | "right";
}

/** Cabecera de columna ordenable con indicador de dirección. */
export function SortHeader<T extends string>({ column, label, sortColumn, sortOrder, onSort, className = "", align = "right" }: SortHeaderProps<T>) {
    const active = sortColumn === column;
    return (
        <th
            scope="col"
            aria-sort={active ? (sortOrder === "asc" ? "ascending" : "descending") : "none"}
            className={`px-2 py-3 font-medium md:px-3 ${align === "right" ? "text-right" : "text-left"} ${className}`}
        >
            <button
                type="button"
                onClick={() => onSort(column)}
                className={`inline-flex items-center gap-1 whitespace-nowrap select-none transition-colors
                    ${align === "right" ? "flex-row-reverse" : ""}
                    ${active ? "text-text" : "hover:text-text"}`}
            >
                {label}
                <span className={`transition-opacity ${active ? "opacity-100" : "opacity-0"}`}>
                    {active && sortOrder === "asc"
                        ? <HiChevronUp className="h-3.5 w-3.5" />
                        : <HiChevronDown className="h-3.5 w-3.5" />}
                </span>
            </button>
        </th>
    );
}

/** Buscador de tabla con icono y botón de limpiar. */
export function TableSearch({ value, onChange, placeholder, label }: {
    value: string;
    onChange: (value: string) => void;
    placeholder: string;
    label: string;
}) {
    return (
        <div className="relative flex items-center rounded-2xl bg-secondary/40 px-4 py-2.5 transition-colors focus-within:bg-secondary/60 md:max-w-sm md:flex-1">
            <FaSearch className="mr-3 h-3.5 w-3.5 shrink-0 text-text/40" />
            <input
                type="text"
                value={value}
                onChange={(e) => onChange(e.target.value)}
                placeholder={placeholder}
                aria-label={label}
                className="w-full bg-transparent text-sm font-medium outline-none placeholder:text-text/40"
            />
            {value && (
                <button
                    type="button"
                    onClick={() => onChange("")}
                    aria-label="Limpiar búsqueda"
                    className="ml-2 grid h-6 w-6 shrink-0 place-items-center rounded-full text-text/50 transition-colors hover:bg-secondary hover:text-text"
                >
                    <HiX className="h-3.5 w-3.5" />
                </button>
            )}
        </div>
    );
}

/** Estado vacío cuando una búsqueda o un filtro no devuelve resultados. */
export function EmptySearch({ message, onReset }: { message: string; onReset?: () => void }) {
    return (
        <div className="flex flex-col items-center justify-center space-y-3 rounded-3xl bg-secondary/20 p-12 text-center">
            <div className="grid h-14 w-14 place-items-center rounded-2xl bg-secondary/50 text-primary">
                <HiOutlineSearch className="h-7 w-7 opacity-70" />
            </div>
            <div className="space-y-1">
                <p className="font-bold">Sin resultados</p>
                <p className="text-xs font-medium text-text/60">{message}</p>
            </div>
            {onReset && (
                <button
                    type="button"
                    onClick={onReset}
                    className="rounded-full bg-secondary/60 px-4 py-2 text-xs font-semibold transition-colors hover:bg-secondary"
                >
                    Limpiar filtros
                </button>
            )}
        </div>
    );
}

/**
 * Pie de tabla con scroll infinito: cuando este elemento se acerca al viewport,
 * llama a `onLoadMore` para mostrar el siguiente bloque de filas.
 *
 * - Se vuelve a observar tras cada carga: si el pie sigue visible (pantallas altas),
 *   carga otro bloque sin que el usuario tenga que moverse.
 * - Una breve pausa entre bloques evita que se encadene todo de golpe y da feedback visual.
 */
export function InfiniteLoader({ shown, total, noun, onLoadMore }: {
    shown: number;
    total: number;
    /** Nombre en plural de lo que se lista: «monedas», «categorías»… */
    noun: string;
    /** Debe ser estable (useCallback) para no reiniciar el observador en cada render. */
    onLoadMore: () => void;
}) {
    const sentinelRef = useRef<HTMLDivElement>(null);
    const hasMore = shown < total;

    useEffect(() => {
        const el = sentinelRef.current;
        if (!hasMore || !el) return;

        let timer: ReturnType<typeof setTimeout> | undefined;
        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting && timer === undefined) {
                    timer = setTimeout(onLoadMore, 350);
                }
            },
            // Empieza a cargar un poco antes de llegar al final
            { rootMargin: "0px 0px 300px 0px" }
        );
        observer.observe(el);

        return () => {
            observer.disconnect();
            clearTimeout(timer);
        };
    }, [hasMore, shown, onLoadMore]);

    // Al llegar al final no se muestra nada
    if (!hasMore) return null;

    return (
        <div ref={sentinelRef} className="pt-1">
            <Loading size="sm" label={`Cargando más ${noun}… (${shown} de ${total})`} />
        </div>
    );
}

/** Clases comunes de las filas: separador inferior, hover suave y fundido de entrada (solo opacidad, sin desplazamiento: así no puede asomar una barra de scroll en el contenedor). */
export const rowClass =
    "group animate-fade cursor-pointer [&>td]:border-b [&>td]:border-secondary/50 [&>td]:transition-colors [&>td]:duration-150 [&:hover>td]:bg-secondary/40";

export const headRowClass = "[&>th]:border-b [&>th]:border-secondary";

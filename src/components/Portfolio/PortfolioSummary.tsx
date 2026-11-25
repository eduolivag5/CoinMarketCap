import type { ReactNode } from "react";
import { HiArrowTrendingDown, HiArrowTrendingUp } from "react-icons/hi2";
import type { PortfolioTotals, Position } from "../../hooks/usePortfolio";
import { useImageColor } from "../../hooks/useImageColor";
import { formatPrice, formatSignedUsd } from "../../utils";
import AnimatedNumber from "../ui/AnimatedNumber";

const signedPct = (value: number | null) => (value === null ? "—" : `${value > 0 ? "+" : value < 0 ? "−" : ""}${Math.abs(value).toFixed(2)}%`);
const tone = (value: number | null) => (value === null || value === 0 ? "text-text/60" : value > 0 ? "text-positive" : "text-negative");

/** Colores de reserva para monedas cuyo logo no tiene un color claro. */
const FALLBACK_COLORS = ["#4c74ff", "#a78bfa", "#22d3ee", "#f472b6", "#facc15", "#fb923c"];
/** Posiciones con nombre propio en el reparto; el resto se agrupa en «Otros». */
const MAX_SLICES = 5;
const OTHERS_COLOR = "rgb(var(--color-text) / 0.18)";

/** Color de marca de la moneda (sacado de su logo) o uno de reserva. */
function useCoinColor(logo: string | undefined, index: number) {
    const rgb = useImageColor(logo);
    return rgb ? `rgb(${rgb.join(" ")})` : FALLBACK_COLORS[index % FALLBACK_COLORS.length];
}

/* ---------- Reparto en anillo (compacto) ---------- */

const RADIUS = 50;
const STROKE = 14;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const GAP = 3; // separación entre segmentos (en unidades del trazo)

interface Slice {
    key: string;
    symbol: string;
    logo?: string;
    share: number;
    index: number;
}

/** Segmento del anillo: un arco del círculo dibujado con stroke-dasharray, con su color de marca. */
function DonutSegment({ slice, start }: { slice: Slice; start: number }) {
    const color = useCoinColor(slice.logo, slice.index);
    const length = Math.max(0, (slice.share / 100) * CIRCUMFERENCE - GAP);
    return (
        <circle
            cx="64" cy="64" r={RADIUS}
            fill="none"
            stroke={slice.key === "others" ? OTHERS_COLOR : color}
            strokeWidth={STROKE}
            strokeDasharray={`${length} ${CIRCUMFERENCE}`}
            strokeDashoffset={-(start / 100) * CIRCUMFERENCE}
            className="transition-[stroke-dasharray,stroke-dashoffset] duration-700 ease-smooth"
        />
    );
}

function LegendItem({ slice }: { slice: Slice }) {
    const color = useCoinColor(slice.logo, slice.index);
    return (
        <li className="flex min-w-0 items-center gap-2 text-xs md:text-sm">
            <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: slice.key === "others" ? OTHERS_COLOR : color }} />
            <span className="min-w-0 flex-1 truncate font-semibold uppercase">{slice.symbol}</span>
            <span className="shrink-0 tabular-nums text-text/60">{slice.share.toFixed(1)}%</span>
        </li>
    );
}

/**
 * Reparto de la cartera: anillo con el color de marca de cada moneda y el nº de activos en el centro;
 * al lado, la leyenda (una moneda debajo de otra) con el símbolo y el peso de cada una.
 */
export function PortfolioAllocation({ positions }: { positions: Position[] }) {
    const top = positions.slice(0, MAX_SLICES);
    const rest = positions.slice(MAX_SLICES);
    const slices: Slice[] = [
        ...top.map((p, i) => ({ key: String(p.coin.id), symbol: p.coin.symbol, logo: p.coin.logo, share: p.share, index: i })),
        ...(rest.length ? [{ key: "others", symbol: `+${rest.length}`, share: rest.reduce((s, p) => s + p.share, 0), index: MAX_SLICES }] : []),
    ];
    const starts = slices.map((_, i) => slices.slice(0, i).reduce((s, x) => s + x.share, 0));

    return (
        <div className="flex items-center gap-5 md:gap-6">
            {/* Anillo: empieza arriba (rotado -90º) y lleva el nº de activos en el centro */}
            <div className="relative h-[104px] w-[104px] shrink-0 md:h-28 md:w-28">
                <svg viewBox="0 0 128 128" className="h-full w-full -rotate-90">
                    <circle cx="64" cy="64" r={RADIUS} fill="none" stroke="rgb(var(--color-secondary) / 0.5)" strokeWidth={STROKE} />
                    {slices.map((slice, i) => <DonutSegment key={slice.key} slice={slice} start={starts[i]} />)}
                </svg>
                <div className="absolute inset-0 grid place-items-center text-center">
                    <div>
                        <p className="text-lg font-black leading-none tabular-nums">{positions.length}</p>
                        <p className="mt-0.5 text-[10px] text-text/50">{positions.length === 1 ? "activo" : "activos"}</p>
                    </div>
                </div>
            </div>

            <ul className="min-w-0 max-w-[220px] flex-1 space-y-1.5">
                {slices.map((slice) => <LegendItem key={slice.key} slice={slice} />)}
            </ul>
        </div>
    );
}

/* ---------- Valor total y cifras clave ---------- */

/** Cifra clave en su caja: etiqueta, importe y, debajo, su porcentaje (si lo tiene). */
function Metric({ label, value, pct, valueClass = "" }: { label: string; value: ReactNode; pct?: number | null; valueClass?: string }) {
    return (
        <div className="min-w-0 rounded-2xl bg-secondary/20 p-4 md:p-5">
            <dt className="truncate text-xs text-text/50 md:text-sm">{label}</dt>
            <dd className={`mt-1 truncate text-xl font-bold leading-tight tracking-tight tabular-nums md:text-2xl ${valueClass}`}>{value}</dd>
            {/* Misma altura en las dos cajas aunque una no tenga porcentaje */}
            <dd className={`mt-0.5 text-xs font-semibold tabular-nums md:text-sm ${pct === undefined ? "invisible" : tone(pct)}`} aria-hidden={pct === undefined}>
                {pct === undefined ? "—" : signedPct(pct)}
            </dd>
        </div>
    );
}

/** Variación de 24 h en una sola píldora: flecha, porcentaje e importe, con el color de la tendencia. */
function Change24h({ amount, pct }: { amount: number; pct: number | null }) {
    const up = amount > 0;
    const flat = amount === 0;
    const colors = flat ? "bg-secondary/50 text-text/60" : up ? "bg-positive/10 text-positive" : "bg-negative/10 text-negative";
    return (
        <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold tabular-nums md:text-sm ${colors}`}>
            {!flat && (up ? <HiArrowTrendingUp className="h-3.5 w-3.5 md:h-4 md:w-4" /> : <HiArrowTrendingDown className="h-3.5 w-3.5 md:h-4 md:w-4" />)}
            {signedPct(pct)}
            <span className="font-medium opacity-75">
                (<AnimatedNumber value={amount} format={formatSignedUsd} />)
            </span>
            <span className="font-medium text-text/45">24 h</span>
        </span>
    );
}

/**
 * Resumen de la cartera: el valor total con su variación de 24 h a la derecha y, debajo,
 * lo invertido y el beneficio, cada uno en su caja.
 * El reparto (PortfolioAllocation) va aparte para que la página lo coloque donde mejor encaje.
 */
export default function PortfolioSummary({ totals }: { totals: PortfolioTotals }) {
    return (
        <section aria-label="Resumen de la cartera" className="min-w-0 space-y-5">
            <div>
                <span className="text-xs text-text/50 md:text-sm">Valor total</span>
                <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-2">
                    <p className="text-3xl font-black leading-none tracking-tight tabular-nums md:text-4xl">
                        <AnimatedNumber value={totals.value} format={(v) => formatPrice(v)} />
                    </p>
                    {/* Variación de 24 h a la derecha del valor (si no cabe, pasa debajo) */}
                    <Change24h amount={totals.change24h} pct={totals.change24hPct} />
                </div>
            </div>

            <dl className="grid grid-cols-2 gap-3 md:max-w-xl md:gap-4">
                <Metric label="Invertido" value={<AnimatedNumber value={totals.invested} format={(v) => formatPrice(v)} />} />
                <Metric
                    label="Beneficio"
                    value={<AnimatedNumber value={totals.pnl} format={formatSignedUsd} />}
                    pct={totals.pnlPct}
                    valueClass={tone(totals.pnl)}
                />
            </dl>
        </section>
    );
}

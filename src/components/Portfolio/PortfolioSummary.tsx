import { ReactNode } from "react";
import { Link } from "react-router-dom";
import type { PortfolioTotals, Position } from "../../hooks/usePortfolio";
import { useImageColor } from "../../hooks/useImageColor";
import { formatPrice, formatSignedUsd } from "../../utils";
import AnimatedNumber from "../ui/AnimatedNumber";
import { ChangeChip } from "../table/TableParts";

const signedPct = (value: number | null) => (value === null ? "—" : `${value > 0 ? "+" : value < 0 ? "−" : ""}${Math.abs(value).toFixed(2)}%`);
const tone = (value: number | null) => (value === null || value === 0 ? "text-text/60" : value > 0 ? "text-positive" : "text-negative");

/** Colores de reserva para monedas cuyo logo no tiene un color claro. */
const FALLBACK_COLORS = ["#4c74ff", "#a78bfa", "#22d3ee", "#f472b6", "#facc15", "#fb923c"];

/** Color de marca de la moneda (sacado de su logo) o uno de reserva. */
function useCoinColor(logo: string | undefined, index: number) {
    const rgb = useImageColor(logo);
    return rgb ? `rgb(${rgb.join(" ")})` : FALLBACK_COLORS[index % FALLBACK_COLORS.length];
}

function AllocationSegment({ position, index }: { position: Position; index: number }) {
    const color = useCoinColor(position.coin.logo, index);
    return (
        <div
            className="h-full rounded-full transition-[width] duration-700 ease-smooth first:rounded-l-full last:rounded-r-full"
            style={{ width: `${position.share}%`, background: color }}
            title={`${position.coin.symbol} · ${position.share.toFixed(1)}%`}
        />
    );
}

function AllocationLegendItem({ position, index }: { position: Position; index: number }) {
    const color = useCoinColor(position.coin.logo, index);
    return (
        <li className="flex items-center justify-between gap-3 py-1.5 text-sm">
            <span className="flex min-w-0 items-center gap-2">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: color }} />
                <span className="truncate font-medium">{position.coin.name}</span>
                <span className="text-xs uppercase text-text/45">{position.coin.symbol}</span>
            </span>
            <span className="shrink-0 font-semibold tabular-nums">{position.share.toFixed(1)}%</span>
        </li>
    );
}

function StatTile({ label, children }: { label: string; children: ReactNode }) {
    return (
        <div className="flex min-w-0 flex-col justify-between gap-2 rounded-2xl bg-secondary/20 p-4">
            <span className="truncate text-[11px] font-bold uppercase tracking-wider text-text/50">{label}</span>
            <div className="min-w-0">{children}</div>
        </div>
    );
}

/** Mejor o peor posición por rentabilidad. */
function PerformerTile({ label, position }: { label: string; position: Position | undefined }) {
    return (
        <StatTile label={label}>
            {position ? (
                <Link to={`/details/${position.coin.id}`} className="group flex items-center gap-2.5">
                    {position.coin.logo && <img src={position.coin.logo} alt="" className="h-7 w-7 shrink-0 rounded-full" />}
                    <div className="min-w-0">
                        <p className="truncate text-sm font-semibold uppercase leading-tight transition-colors group-hover:text-primary">{position.coin.symbol}</p>
                        <p className={`text-xs font-semibold tabular-nums ${tone(position.pnlPct)}`}>{signedPct(position.pnlPct)}</p>
                    </div>
                </Link>
            ) : (
                <p className="text-sm text-text/40">—</p>
            )}
        </StatTile>
    );
}

/** Cabecera de la cartera: valor total, variación diaria, cifras clave y reparto. */
export default function PortfolioSummary({ positions, totals }: { positions: Position[]; totals: PortfolioTotals }) {
    const ranked = positions.filter((p) => p.pnlPct !== null).sort((a, b) => (b.pnlPct ?? 0) - (a.pnlPct ?? 0));
    const best = ranked[0];
    const worst = ranked.length > 1 ? ranked[ranked.length - 1] : undefined;

    return (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-6">
            <div className="space-y-4">
                {/* Valor total + variación de 24 h */}
                <div>
                    <span className="text-xs font-medium text-text/50">Valor total</span>
                    <p className="mt-1 text-4xl font-black tracking-tight tabular-nums md:text-5xl">
                        <AnimatedNumber value={totals.value} format={(v) => formatPrice(v)} />
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
                        <ChangeChip value={totals.change24hPct} />
                        <span className={`font-semibold tabular-nums ${tone(totals.change24h)}`}>{formatSignedUsd(totals.change24h)}</span>
                        <span className="text-xs text-text/45">en 24 h</span>
                    </div>
                </div>

                {/* Cifras clave */}
                <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                    <StatTile label="Beneficio total">
                        <p className={`truncate text-lg font-black tracking-tight tabular-nums ${tone(totals.pnl)}`}>
                            <AnimatedNumber value={totals.pnl} format={formatSignedUsd} />
                        </p>
                        <p className={`text-xs font-semibold tabular-nums ${tone(totals.pnlPct)}`}>{signedPct(totals.pnlPct)}</p>
                    </StatTile>
                    <StatTile label="Coste base">
                        <p className="truncate text-lg font-black tracking-tight tabular-nums">
                            <AnimatedNumber value={totals.invested} format={(v) => formatPrice(v)} />
                        </p>
                        <p className="text-xs text-text/45">{positions.length} {positions.length === 1 ? "activo" : "activos"}</p>
                    </StatTile>
                    <PerformerTile label="Mejor" position={best} />
                    <PerformerTile label="Peor" position={worst} />
                </div>
            </div>

            {/* Reparto de la cartera con el color de cada moneda */}
            {positions.length > 0 && (
                <div className="rounded-3xl border border-secondary/70 bg-secondary/10 p-5">
                    <h2 className="text-sm font-semibold">Reparto</h2>
                    <div className="mt-3 flex h-2.5 gap-0.5 overflow-hidden rounded-full bg-secondary/60">
                        {positions.map((p, i) => <AllocationSegment key={p.coin.id} position={p} index={i} />)}
                    </div>
                    <ul className="mt-3">
                        {positions.slice(0, 6).map((p, i) => <AllocationLegendItem key={p.coin.id} position={p} index={i} />)}
                    </ul>
                    {positions.length > 6 && (
                        <p className="mt-1 text-xs text-text/45">y {positions.length - 6} más</p>
                    )}
                </div>
            )}
        </div>
    );
}

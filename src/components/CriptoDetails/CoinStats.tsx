import { ReactNode } from "react";
import type { QuoteSchemaType } from "../../types";
import type { YearStats } from "../../hooks/useYearStats";
import { formatBigNumber, formatPrice } from "../../utils";
import { ChangeText } from "../table/TableParts";

const usd = (value: number | null | undefined) => (value === null || value === undefined ? "—" : `$${formatBigNumber(value, 2)}`);
const amount = (value: number | null | undefined) => (value === null || value === undefined ? "∞" : formatBigNumber(value, 2));

function Row({ label, value, extra }: { label: string; value: ReactNode; extra?: ReactNode }) {
    return (
        <div className="flex items-center justify-between gap-3 py-3">
            <dt className="text-sm text-text/55">{label}</dt>
            <dd className="flex items-center gap-2 text-right">
                {extra}
                <span className="text-sm font-semibold tabular-nums">{value}</span>
            </dd>
        </div>
    );
}

/** Bloque con separador superior (rango anual, volumen por tipo de exchange, suministro). */
function Block({ title, aside, children }: { title: string; aside?: ReactNode; children: ReactNode }) {
    return (
        <div className="border-t border-secondary/70 pt-4">
            <div className="flex items-baseline justify-between gap-3">
                <span className="text-sm text-text/55">{title}</span>
                {aside}
            </div>
            {children}
        </div>
    );
}

/** Estadísticas de mercado como lista limpia (sin cajas). */
export default function CoinStats({ quote, year }: { quote: QuoteSchemaType; year: YearStats | null }) {
    const q = quote.quote.USD;
    const price = q.price ?? 0;
    const { circulating_supply: circulating, total_supply: total, max_supply: max } = quote;

    const turnover = q.market_cap ? (q.volume_24h / q.market_cap) * 100 : null;
    // Suministro en circulación respecto al máximo (o al total si no hay máximo)
    const supplyCap = max ?? total;
    const supplyProgress = circulating !== null && supplyCap ? Math.min(100, (circulating / supplyCap) * 100) : null;
    // Reparto del volumen entre exchanges centralizados y descentralizados
    const cex = q.cex_volume_24h ?? 0;
    const dex = q.dex_volume_24h ?? 0;
    const cexShare = cex + dex > 0 ? (cex / (cex + dex)) * 100 : null;
    // Posición del precio actual dentro del rango de 52 semanas
    const yearPosition = year && year.high > year.low ? Math.min(100, Math.max(0, ((price - year.low) / (year.high - year.low)) * 100)) : null;

    return (
        <div>
            <h2 className="text-sm font-semibold">Estadísticas</h2>

            <dl className="mt-1 divide-y divide-secondary/70">
                <Row label="Capitalización" value={usd(q.market_cap)} />
                <Row label="Volumen 24h" value={usd(q.volume_24h)} extra={<ChangeText value={q.volume_change_24h} />} />
                <Row label="FDV" value={usd(q.fully_diluted_market_cap)} />
                <Row label="Dominancia" value={`${q.market_cap_dominance.toFixed(2)}%`} />
                {turnover !== null && <Row label="Volumen / Cap." value={`${turnover.toFixed(2)}%`} />}
                {!!quote.num_market_pairs && <Row label="Pares de mercado" value={quote.num_market_pairs.toLocaleString("es-ES")} />}
                {!!q.tvl && <Row label="TVL" value={usd(q.tvl)} />}
                {!!quote.tvl_ratio && <Row label="Cap. / TVL" value={quote.tvl_ratio.toFixed(2)} />}
            </dl>

            <div className="mt-2 space-y-4">
                {/* Rango de 52 semanas con marcador del precio actual */}
                {year && yearPosition !== null && (
                    <Block title="Rango 1 año">
                        <div className="relative mt-3 h-1.5 rounded-full bg-gradient-to-r from-negative/60 via-secondary to-positive/60">
                            <span
                                className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-background bg-text shadow"
                                style={{ left: `${yearPosition}%` }}
                                title={`Precio actual: ${formatPrice(price)}`}
                            />
                        </div>
                        <div className="mt-2 flex justify-between text-xs tabular-nums">
                            <span><span className="text-text/45">Mín.</span> <span className="font-semibold">{formatPrice(year.low)}</span></span>
                            <span><span className="text-text/45">Máx.</span> <span className="font-semibold">{formatPrice(year.high)}</span></span>
                        </div>
                    </Block>
                )}

                {/* Volumen por tipo de exchange */}
                {cexShare !== null && (
                    <Block title="Volumen CEX / DEX">
                        <div className="mt-3 flex h-1.5 gap-0.5 overflow-hidden rounded-full">
                            <div className="h-full rounded-full bg-primary" style={{ width: `${cexShare}%` }} />
                            <div className="h-full flex-1 rounded-full bg-[#a78bfa]" />
                        </div>
                        <div className="mt-2 flex justify-between text-xs">
                            <span className="flex items-center gap-1.5">
                                <span className="h-2 w-2 rounded-full bg-primary" />
                                <span className="text-text/45">Centralizados</span>
                                <span className="font-semibold tabular-nums">{cexShare.toFixed(1)}%</span>
                            </span>
                            <span className="flex items-center gap-1.5">
                                <span className="h-2 w-2 rounded-full bg-[#a78bfa]" />
                                <span className="text-text/45">DEX</span>
                                <span className="font-semibold tabular-nums">{(100 - cexShare).toFixed(1)}%</span>
                            </span>
                        </div>
                    </Block>
                )}

                {/* Suministro */}
                <Block
                    title="En circulación"
                    aside={
                        <span className="text-sm font-semibold tabular-nums">
                            {amount(circulating)} <span className="text-xs font-medium text-text/45">{quote.symbol}</span>
                        </span>
                    }
                >
                    {supplyProgress !== null && (
                        <>
                            <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-secondary/70">
                                {/* scaleX (GPU) en lugar de width */}
                                <div className="h-full w-full origin-left rounded-full bg-primary transition-transform duration-700 ease-smooth" style={{ transform: `scaleX(${supplyProgress / 100})` }} />
                            </div>
                            <p className="mt-1.5 text-right text-[11px] tabular-nums text-text/45">
                                {supplyProgress.toFixed(1)}% {max ? "del máximo" : "del total"}
                            </p>
                        </>
                    )}
                    <dl className="mt-3 grid grid-cols-2 gap-3 text-xs">
                        <div>
                            <dt className="text-text/45">Total</dt>
                            <dd className="mt-0.5 font-semibold tabular-nums">{amount(total)}</dd>
                        </div>
                        <div className="text-right">
                            <dt className="text-text/45">Máximo</dt>
                            <dd className="mt-0.5 font-semibold tabular-nums">
                                {max === null && quote.infinite_supply ? "Sin límite" : amount(max)}
                            </dd>
                        </div>
                    </dl>
                </Block>
            </div>
        </div>
    );
}

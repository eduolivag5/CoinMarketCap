import { ReactNode, useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { FaBitcoin, FaCoins, FaCubes, FaDollarSign, FaEthereum } from 'react-icons/fa';
import { HiChartBar, HiOutlineArrowPath, HiOutlineArrowsRightLeft, HiOutlineBuildingLibrary, HiOutlineSquares2X2 } from 'react-icons/hi2';
import { getFearAndGreedIndex, getGlobalMetrics } from '../api/market';
import FearAndGreedIndex from '../components/HomeHighlights/FearAndGreedIndex';
import { FG_BANDS, getBand } from '../components/HomeHighlights/fearAndGreedBands';
import Loading from '../components/Loading';
import PageHeader from '../components/PageHeader';
import { ChangeChip } from '../components/table/TableParts';
import { formatBigNumber } from '../utils';

const BTC_COLOR = '#f7931a';
const ETH_COLOR = '#627eea';

const usd = (value: number) => `$${formatBigNumber(value, 2)}`;
const pct = (value: number, decimals = 1) => `${value.toFixed(decimals)}%`;
const int = (value: number) => value.toLocaleString('es-ES');

/** Fecha legible o undefined si la API envía un formato no reconocible. */
const formatUpdateTime = (value: string) => {
    const date = new Date(value);
    return isNaN(date.getTime())
        ? undefined
        : date.toLocaleString('es-ES', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
};

/** Pequeño retraso para que las barras crezcan desde 0 al cargar. */
function useMounted() {
    const [mounted, setMounted] = useState(false);
    useEffect(() => {
        const id = requestAnimationFrame(() => setMounted(true));
        return () => cancelAnimationFrame(id);
    }, []);
    return mounted;
}

/** Título de sección con, opcionalmente, un subtítulo debajo. */
function SectionTitle({ children, hint }: { children: ReactNode; hint?: ReactNode }) {
    return (
        <div>
            <h2 className="text-lg font-bold tracking-tight">{children}</h2>
            {hint && <p className="mt-0.5 text-xs font-medium text-text/50">{hint}</p>}
        </div>
    );
}

/** Tarjeta principal: valor grande, variación y comparación con ayer. */
function HeroStat({ label, value, change, yesterday }: { label: string; value: number; change: number; yesterday: number }) {
    return (
        <div className="flex min-w-0 flex-col justify-between gap-4 rounded-3xl bg-secondary/20 p-4 md:p-6">
            <div className="flex items-start justify-between gap-2">
                <span className="truncate text-[11px] font-bold uppercase tracking-wider text-text/50 md:text-xs">{label}</span>
                <span className="hidden sm:block"><ChangeChip value={change} /></span>
            </div>
            <div>
                <p className="truncate text-2xl font-black tracking-tight tabular-nums md:text-4xl">{usd(value)}</p>
                <div className="mt-1.5 flex items-center gap-2 text-xs text-text/50">
                    <span className="sm:hidden"><ChangeChip value={change} /></span>
                    <span className="truncate tabular-nums">Ayer {usd(yesterday)}</span>
                </div>
            </div>
        </div>
    );
}

/** Segmento del mercado (Altcoins, Stablecoins, DeFi) con su peso sobre el total. */
function SegmentCard({ icon, label, marketCap, volume, change, share, mounted }: {
    icon: ReactNode;
    label: string;
    marketCap: number;
    volume: number;
    change?: number;
    share: number;
    mounted: boolean;
}) {
    return (
        <div className="flex flex-col gap-4 rounded-3xl bg-secondary/20 p-5">
            <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                    <span className="grid h-8 w-8 place-items-center rounded-xl bg-primary/10 text-sm text-primary">{icon}</span>
                    <span className="font-semibold">{label}</span>
                </div>
                {change !== undefined && <ChangeChip value={change} />}
            </div>

            <div className="grid grid-cols-2 gap-3">
                <div className="min-w-0">
                    <span className="block text-[11px] font-medium text-text/50">Capitalización</span>
                    <span className="block truncate text-lg font-bold tabular-nums">{usd(marketCap)}</span>
                </div>
                <div className="min-w-0">
                    <span className="block text-[11px] font-medium text-text/50">Volumen 24h</span>
                    <span className="block truncate text-lg font-bold tabular-nums">{usd(volume)}</span>
                </div>
            </div>

            <div className="space-y-1.5">
                <div className="h-1.5 overflow-hidden rounded-full bg-secondary/70">
                    <div
                        className="h-full w-full origin-left rounded-full bg-primary transition-transform duration-700 ease-smooth"
                        // scaleX (GPU) en lugar de width
                        style={{ transform: `scaleX(${mounted ? Math.min(share, 100) / 100 : 0})` }}
                    />
                </div>
                <span className="block text-[11px] font-medium tabular-nums text-text/50">{pct(share)} del mercado total</span>
            </div>
        </div>
    );
}

function EcoStat({ icon, label, value, detail }: { icon: ReactNode; label: string; value: string; detail?: string }) {
    return (
        <div className="flex min-w-0 flex-col gap-3 rounded-3xl bg-secondary/20 p-4 md:p-5">
            <span className="grid h-8 w-8 place-items-center rounded-xl bg-secondary/70 text-base text-text/70">{icon}</span>
            <div className="min-w-0">
                <p className="truncate text-xl font-black tracking-tight tabular-nums md:text-2xl">{value}</p>
                <p className="truncate text-xs font-medium text-text/60">{label}</p>
                {detail && <p className="mt-0.5 truncate text-[11px] tabular-nums text-text/40">{detail}</p>}
            </div>
        </div>
    );
}

/** Fear & Greed Index con el indicador y la leyenda de colores; resalta el tramo actual. */
function SentimentCard({ value, classification, updatedAt }: { value: number; classification: string; updatedAt?: string }) {
    const current = getBand(value);

    return (
        <div className="flex flex-col gap-6 rounded-3xl bg-secondary/20 p-5 md:flex-row md:items-center md:gap-8 md:p-6">
            {/* Indicador */}
            <div className="flex flex-col items-center gap-3 md:w-60 md:shrink-0">
                <FearAndGreedIndex value={value} classification={classification} />
                <p className="max-w-[16rem] text-center text-xs text-text/60">{current.description}</p>
                {updatedAt && <p className="text-[11px] tabular-nums text-text/40">Actualizado {updatedAt}</p>}
            </div>

            {/* Leyenda */}
            <ul className="flex-1 space-y-1" aria-label="Leyenda del Fear & Greed Index">
                {FG_BANDS.map((band) => {
                    const active = band === current;
                    return (
                        <li
                            key={band.label}
                            aria-current={active ? 'true' : undefined}
                            className={`flex items-center gap-3 rounded-2xl px-3 py-2.5 transition-colors
                                ${active ? 'bg-secondary/70' : ''}`}
                        >
                            <span
                                className="h-3 w-3 shrink-0 rounded-full"
                                style={{ background: band.color, boxShadow: active ? `0 0 0 4px ${band.color}33` : undefined }}
                            />
                            <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-2">
                                    <span className={`text-sm ${active ? 'font-bold' : 'font-semibold'}`}>{band.label}</span>
                                    {active && (
                                        <span className="rounded-md bg-primary/10 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-primary">
                                            Actual
                                        </span>
                                    )}
                                </div>
                                <p className="hidden truncate text-xs text-text/50 sm:block">{band.description}</p>
                            </div>
                            <span className="shrink-0 text-xs font-medium tabular-nums text-text/50">
                                {band.min}–{band.max}
                            </span>
                        </li>
                    );
                })}
            </ul>
        </div>
    );
}

export default function Metrics() {
    const { data, isError, isLoading } = useQuery({
        queryKey: ['global-metrics'],
        queryFn: () => getGlobalMetrics(),
        // Los datos globales cambian despacio: se refrescan como mucho cada 5 min al volver a la página
        staleTime: 1000 * 60 * 5,
    });

    // Misma consulta que en Home: si ya se cargó allí, no se repite la petición
    const { data: fearGreed } = useQuery({
        queryKey: ['fear-and-greed'],
        queryFn: () => getFearAndGreedIndex(),
        staleTime: 1000 * 60 * 60,
    });

    const mounted = useMounted();

    const lastUpdated = data
        ? new Date(data.quote.USD.last_updated).toLocaleString('es-ES', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
        : null;

    return (
        <div className='page-stack'>
            <PageHeader
                icon={<HiChartBar />}
                eyebrow="Mercado global"
                title="Métricas"
                actions={lastUpdated && (
                    <span className="hidden items-center gap-2 rounded-full bg-secondary/40 px-3 py-1.5 text-xs font-medium tabular-nums text-text/60 sm:flex">
                        <span className="h-1.5 w-1.5 rounded-full bg-positive" />
                        Actualizado {lastUpdated}
                    </span>
                )}
            />

            {isError && (
                <div className="rounded-xl border border-secondary bg-secondary/10 p-4 font-medium text-negative">
                    Error al cargar los datos.
                </div>
            )}

            {isLoading && (
                <Loading label="Cargando métricas globales…" />
            )}

            {data && (() => {
                const q = data.quote.USD;
                const total = q.total_market_cap;
                const btc = data.btc_dominance;
                const eth = data.eth_dominance;
                const others = Math.max(0, 100 - btc - eth);
                const turnover = total > 0 ? (q.total_volume_24h / total) * 100 : 0;

                const dominance = [
                    { key: 'btc', label: 'Bitcoin', icon: <FaBitcoin />, value: btc, change: data.btc_dominance_24h_percentage_change, color: BTC_COLOR },
                    { key: 'eth', label: 'Ethereum', icon: <FaEthereum />, value: eth, change: data.eth_dominance_24h_percentage_change, color: ETH_COLOR },
                    { key: 'others', label: 'Resto', icon: <FaCoins />, value: others, change: undefined, color: 'rgb(var(--color-text) / 0.25)' },
                ];

                return (
                    <>
                        {/* 1. Cifras principales */}
                        <section className="grid grid-cols-2 gap-3 md:gap-4" aria-label="Cifras principales">
                            <HeroStat
                                label="Capitalización total"
                                value={total}
                                change={q.total_market_cap_yesterday_percentage_change}
                                yesterday={q.total_market_cap_yesterday}
                            />
                            <HeroStat
                                label="Volumen 24h"
                                value={q.total_volume_24h}
                                change={q.total_volume_24h_yesterday_percentage_change}
                                yesterday={q.total_volume_24h_yesterday}
                            />
                        </section>

                        {/* Sentimiento del mercado */}
                        {fearGreed && (
                            <section className="space-y-3">
                                <SectionTitle hint="Fear & Greed Index · 0 a 100">Sentimiento del mercado</SectionTitle>
                                <SentimentCard
                                    value={fearGreed.value}
                                    classification={fearGreed.value_classification}
                                    updatedAt={formatUpdateTime(fearGreed.update_time)}
                                />
                            </section>
                        )}

                        {/* 2. Dominancia */}
                        <section className="space-y-3">
                            <SectionTitle hint="Peso sobre la capitalización total">Dominancia</SectionTitle>
                            <div className="space-y-5 rounded-3xl bg-secondary/20 p-5 md:p-6">
                                <div className="flex h-3 gap-1 overflow-hidden rounded-full" role="img"
                                    aria-label={`Bitcoin ${pct(btc)}, Ethereum ${pct(eth)}, resto ${pct(others)}`}>
                                    {dominance.map((d) => (
                                        <div
                                            key={d.key}
                                            className="h-full rounded-full transition-[width] duration-700 ease-smooth"
                                            style={{ width: mounted ? `${d.value}%` : '0%', background: d.color }}
                                        />
                                    ))}
                                </div>

                                <div className="grid grid-cols-3 gap-3">
                                    {dominance.map((d) => (
                                        <div key={d.key} className="min-w-0">
                                            <div className="flex items-center gap-1.5 text-xs font-medium text-text/60">
                                                <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: d.color }} />
                                                <span className="truncate">{d.label}</span>
                                            </div>
                                            <p className="mt-1 text-xl font-black tracking-tight tabular-nums md:text-2xl">{pct(d.value)}</p>
                                            {d.change !== undefined ? (
                                                <p className={`text-[11px] font-semibold tabular-nums ${d.change >= 0 ? 'text-positive' : 'text-negative'}`}>
                                                    {d.change >= 0 ? '+' : ''}{d.change.toFixed(2)}% 24h
                                                </p>
                                            ) : (
                                                <p className="text-[11px] text-text/40">Altcoins</p>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </section>

                        {/* 3. Segmentos del mercado */}
                        <section className="space-y-3">
                            <SectionTitle>Segmentos</SectionTitle>
                            <div className="grid grid-cols-1 gap-3 md:grid-cols-3 md:gap-4">
                                <SegmentCard
                                    icon={<FaCoins />}
                                    label="Altcoins"
                                    marketCap={q.altcoin_market_cap}
                                    volume={q.altcoin_volume_24h}
                                    share={(q.altcoin_market_cap / total) * 100}
                                    mounted={mounted}
                                />
                                <SegmentCard
                                    icon={<FaDollarSign />}
                                    label="Stablecoins"
                                    marketCap={q.stablecoin_market_cap}
                                    volume={q.stablecoin_volume_24h}
                                    change={q.stablecoin_24h_percentage_change}
                                    share={(q.stablecoin_market_cap / total) * 100}
                                    mounted={mounted}
                                />
                                <SegmentCard
                                    icon={<FaCubes />}
                                    label="DeFi"
                                    marketCap={q.defi_market_cap}
                                    volume={q.defi_volume_24h}
                                    change={q.defi_24h_percentage_change}
                                    share={(q.defi_market_cap / total) * 100}
                                    mounted={mounted}
                                />
                            </div>
                        </section>

                        {/* 4. Ecosistema */}
                        <section className="space-y-3">
                            <SectionTitle>Ecosistema</SectionTitle>
                            <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
                                <EcoStat
                                    icon={<HiOutlineSquares2X2 />}
                                    label="Criptomonedas activas"
                                    value={int(data.active_cryptocurrencies)}
                                    detail={`de ${int(data.total_cryptocurrencies)} listadas`}
                                />
                                <EcoStat
                                    icon={<HiOutlineBuildingLibrary />}
                                    label="Exchanges activos"
                                    value={int(data.active_exchanges)}
                                    detail={`de ${int(data.total_exchanges)} listados`}
                                />
                                <EcoStat
                                    icon={<HiOutlineArrowsRightLeft />}
                                    label="Pares de mercado"
                                    value={int(data.active_market_pairs)}
                                />
                                <EcoStat
                                    icon={<HiOutlineArrowPath />}
                                    label="Rotación diaria"
                                    value={pct(turnover, 2)}
                                    detail="Volumen 24h / capitalización"
                                />
                            </div>
                        </section>
                    </>
                );
            })()}
        </div>
    )
}

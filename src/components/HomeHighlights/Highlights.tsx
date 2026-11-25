import { ReactNode, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { HiChevronDown, HiChevronUp, HiArrowUpRight } from 'react-icons/hi2'
import { formatBigNumber } from '../../utils'
import FearAndGreedIndex from './FearAndGreedIndex'
import { getFearAndGreedIndex, getGlobalMetrics } from '../../api/market'

const STORAGE_KEY = 'home-highlights-open';
const BTC_COLOR = '#f7931a';
const ETH_COLOR = '#627eea';

const usd = (value: number) => `$${formatBigNumber(value.toFixed(0)).replace(' ', '')}`;

/*
 * Móvil: 3 tarjetas en una sola fila (Fear & Greed, capitalización y dominancia BTC), sin scroll horizontal.
 * Desde md: tarjetas completas con flecha al pasar el ratón y pie con datos de apoyo.
 */
const tileBase = "flex min-w-0 flex-col gap-1.5 rounded-xl bg-secondary/20 p-2.5 md:gap-3 md:rounded-2xl md:p-4";
const valueClass = "truncate text-base font-black leading-tight tracking-tight tabular-nums md:text-2xl";

function Change({ value, suffix }: { value: number; suffix?: string }) {
    const positive = value >= 0;
    return (
        <span className={`inline-flex items-center gap-0.5 text-[11px] font-semibold tabular-nums md:text-xs ${positive ? 'text-positive' : 'text-negative'}`}>
            {positive ? <HiChevronUp className="h-3 w-3 shrink-0" /> : <HiChevronDown className="h-3 w-3 shrink-0" />}
            {Math.abs(value).toFixed(2)}%
            {suffix && <span className="ml-1 hidden font-medium text-text/40 md:inline">{suffix}</span>}
        </span>
    );
}

/**
 * Tarjeta común: etiqueta · contenido · pie anclado abajo (solo desde md).
 * `shortLabel` se usa en móvil, donde cada tarjeta mide ~80px de ancho.
 */
function Tile({ label, shortLabel, children, footer, className = "" }: {
    label: string; shortLabel: string; children: ReactNode; footer?: ReactNode;
    /** Clases extra, p. ej. «hidden md:flex» para ocultar la tarjeta en móvil. */
    className?: string;
}) {
    return (
        <Link
            to="/global-metrics"
            aria-label={label}
            className={`group ${tileBase} transition-colors duration-200 hover:bg-secondary/40 active:bg-secondary/50 ${className}`}
        >
            <div className="flex items-center justify-between gap-2">
                <span className="truncate text-[9px] font-bold uppercase tracking-wide text-text/50 md:text-[11px] md:tracking-wider">
                    <span className="md:hidden">{shortLabel}</span>
                    <span className="hidden md:inline">{label}</span>
                </span>
                <HiArrowUpRight className="hidden h-3.5 w-3.5 shrink-0 text-text/40 opacity-0 transition-[transform,opacity] duration-200 group-hover:translate-x-0.5 group-hover:opacity-100 md:block" />
            </div>
            {/* Sin pie (Fear & Greed): ocupa el alto restante, centrado.
                Con pie: en móvil (pie oculto) los datos se anclan abajo para no dejar hueco bajo la cifra. */}
            <div className={`min-w-0 ${footer ? "max-md:mt-auto" : "flex flex-1 flex-col justify-center"}`}>{children}</div>
            {footer && (
                <div className="mt-auto hidden space-y-1 border-t border-secondary/60 pt-2.5 md:block">{footer}</div>
            )}
        </Link>
    );
}

/** Fila «etiqueta ····· valor» del pie de las tarjetas (escritorio). */
function FooterRow({ label, value, dot }: { label: string; value: string; dot?: string }) {
    return (
        <div className="flex items-center justify-between gap-2 text-[11px]">
            <span className="flex min-w-0 items-center gap-1.5 text-text/50">
                {dot && <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: dot }} />}
                <span className="truncate">{label}</span>
            </span>
            <span className="shrink-0 font-semibold tabular-nums text-text/80">{value}</span>
        </div>
    );
}

function TileSkeleton({ className = "" }: { className?: string }) {
    return (
        <div className={`${tileBase} min-h-[96px] md:min-h-[166px] ${className}`}>
            <div className="h-2.5 w-10 animate-pulse rounded bg-secondary/70 md:h-3 md:w-20" />
            <div className="space-y-1.5 md:space-y-2">
                <div className="h-4 w-12 animate-pulse rounded bg-secondary/70 md:h-6 md:w-24" />
                <div className="h-2.5 w-9 animate-pulse rounded bg-secondary/70 md:h-3 md:w-14" />
            </div>
            <div className="mt-auto hidden space-y-1.5 border-t border-secondary/60 pt-2.5 md:block">
                <div className="h-2.5 w-full animate-pulse rounded bg-secondary/70" />
                <div className="h-2.5 w-3/4 animate-pulse rounded bg-secondary/70" />
            </div>
        </div>
    );
}

export default function Highlights() {

    const { data: fearGreed, isError: isErrorFearGreed } = useQuery({
        queryKey: ['fear-and-greed'],
        queryFn: () => getFearAndGreedIndex(),
        staleTime: 1000 * 60 * 60
    })

    const { data: global, isError: isErrorGlobal } = useQuery({
        queryKey: ['global-metrics'],
        queryFn: () => getGlobalMetrics(),
        staleTime: 1000 * 60 * 5
    })

    // Se recuerda si el usuario plegó la sección
    const [open, setOpen] = useState(() => localStorage.getItem(STORAGE_KEY) !== 'false');
    useEffect(() => {
        localStorage.setItem(STORAGE_KEY, String(open));
    }, [open]);

    if (isErrorFearGreed && isErrorGlobal) {
        return (
            <div className="rounded-xl border border-secondary bg-secondary/10 p-4 font-medium text-negative">
                Error al cargar los datos del mercado.
            </div>
        );
    }

    const loading = !global || !fearGreed;

    return (
        <section aria-labelledby="highlights-title" className="space-y-2.5 md:space-y-3">
            <div className="flex items-center justify-between gap-4">
                <h2 id="highlights-title" className="text-base font-bold tracking-tight md:text-lg">Highlights</h2>
                <button
                    type="button"
                    onClick={() => setOpen((o) => !o)}
                    aria-expanded={open}
                    aria-controls="homeHighlights"
                    className="-mr-2 flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-text/60 transition-colors hover:bg-secondary/60 hover:text-text"
                >
                    {open ? 'Ocultar' : 'Mostrar'}
                    <HiChevronDown className={`h-4 w-4 transition-transform duration-300 ease-smooth ${open ? 'rotate-180' : 'rotate-0'}`} />
                </button>
            </div>

            {/* Despliegue fluido de altura + opacidad */}
            <div
                className={`grid transition-[grid-template-rows,opacity,visibility] duration-300 ease-smooth ${
                    open ? 'grid-rows-[1fr] opacity-100' : 'invisible grid-rows-[0fr] opacity-0'
                }`}
            >
                <div id="homeHighlights" className="overflow-hidden">
                    {/* Una sola fila: 3 tarjetas en móvil (Fear & Greed más ancha, sin volumen); 4 desde md */}
                    <div className="grid grid-cols-[1.35fr_1fr_1fr] gap-2 md:grid-cols-4 md:gap-4">
                        {loading ? (
                            <>
                                <TileSkeleton /><TileSkeleton /><TileSkeleton /><TileSkeleton className="hidden md:flex" />
                            </>
                        ) : (() => {
                            const q = global.quote.USD;
                            const btc = global.btc_dominance;
                            const eth = global.eth_dominance;
                            const others = Math.max(0, 100 - btc - eth);
                            const turnover = q.total_market_cap > 0 ? (q.total_volume_24h / q.total_market_cap) * 100 : 0;

                            return (
                                <>
                                    {/* 1. Sentimiento: lo primero que se ve */}
                                    <Tile label="Fear & Greed" shortLabel="Fear & Greed">
                                        <div className="flex justify-center">
                                            <FearAndGreedIndex fluid value={fearGreed.value} classification={fearGreed.value_classification} />
                                        </div>
                                    </Tile>

                                    <Tile
                                        label="Capitalización"
                                        shortLabel="Cap. total"
                                        footer={<>
                                            <FooterRow label="Ayer" value={usd(q.total_market_cap_yesterday)} />
                                            <FooterRow label="Altcoins" value={usd(q.altcoin_market_cap)} />
                                        </>}
                                    >
                                        <p className={valueClass}>{usd(q.total_market_cap)}</p>
                                        <Change value={q.total_market_cap_yesterday_percentage_change} suffix="24h" />
                                        {/* Móvil: referencia de ayer (en escritorio va en el pie) */}
                                        <p className="mt-1 truncate text-[10px] font-medium tabular-nums text-text/45 md:hidden">Ayer {usd(q.total_market_cap_yesterday)}</p>
                                    </Tile>

                                    <Tile
                                        label="Volumen 24h"
                                        className="hidden md:flex"
                                        shortLabel="Vol. 24h"
                                        footer={<>
                                            <FooterRow label="Ayer" value={usd(q.total_volume_24h_yesterday)} />
                                            <FooterRow label="Rotación" value={`${turnover.toFixed(2)}%`} />
                                        </>}
                                    >
                                        <p className={valueClass}>{usd(q.total_volume_24h)}</p>
                                        <Change value={q.total_volume_24h_yesterday_percentage_change} suffix="24h" />
                                    </Tile>

                                    <Tile
                                        label="Dominancia BTC"
                                        shortLabel="Dom. BTC"
                                        footer={<>
                                            <FooterRow label="Ethereum" value={`${eth.toFixed(1)}%`} dot={ETH_COLOR} />
                                            <FooterRow label="Resto" value={`${others.toFixed(1)}%`} dot="rgb(var(--color-text) / 0.25)" />
                                        </>}
                                    >
                                        <p className={valueClass}>{btc.toFixed(1)}%</p>
                                        <Change value={global.btc_dominance_24h_percentage_change} suffix="24h" />
                                        {/* Reparto BTC / ETH / resto */}
                                        <div className="mt-2 flex h-1.5 gap-0.5 overflow-hidden rounded-full md:mt-2.5" aria-hidden>
                                            <div className="h-full rounded-full" style={{ width: `${btc}%`, background: BTC_COLOR }} />
                                            <div className="h-full rounded-full" style={{ width: `${eth}%`, background: ETH_COLOR }} />
                                            <div className="h-full flex-1 rounded-full bg-text/25" />
                                        </div>
                                    </Tile>
                                </>
                            );
                        })()}
                    </div>
                </div>
            </div>
        </section>
    )
}

import { ReactNode, useMemo, useState } from "react"
import { Link } from "react-router-dom"
import { HiArrowTrendingDown, HiArrowTrendingUp } from "react-icons/hi2"
import { CategoryDetailsType, CryptoPrincipalDataType } from "../../types"
import { formatBigNumber, formatPrice } from "../../utils"
import { ChangeChip } from "../table/TableParts"
import { CATEGORY_SECTIONS, SECTION_SCROLL_MARGIN, getAboutText } from "./categorySections"

interface HighlightsProps {
    data: CategoryDetailsType
}

const usd = (value: number) => `$${formatBigNumber(value, 2)}`;

/** Cifra resumen con el mismo estilo que las tarjetas de Home y Métricas. */
function StatTile({ label, value, change }: { label: string; value: ReactNode; change?: number | null }) {
    return (
        <div className="flex min-w-0 flex-col justify-between gap-3 rounded-2xl bg-secondary/20 p-4 md:p-5">
            <span className="truncate text-[11px] font-bold uppercase tracking-wider text-text/50">{label}</span>
            <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                <span className="truncate text-xl font-black tracking-tight tabular-nums md:text-2xl">{value}</span>
                {change !== undefined && <ChangeChip value={change} />}
            </div>
        </div>
    );
}

/** Lista corta de monedas destacadas (mayores subidas o caídas en 24h). */
function MoversCard({ title, icon, tone, coins }: {
    title: string;
    icon: ReactNode;
    tone: "positive" | "negative";
    coins: CryptoPrincipalDataType[];
}) {
    return (
        <div className="rounded-3xl bg-secondary/20 p-4 md:p-5">
            <div className="mb-2 flex items-center gap-2.5">
                <span className={`grid h-8 w-8 place-items-center rounded-xl text-base ${tone === "positive" ? "bg-positive/10 text-positive" : "bg-negative/10 text-negative"}`}>
                    {icon}
                </span>
                <h3 className="font-semibold">{title}</h3>
                <span className="ml-auto text-[11px] font-medium text-text/40">24h</span>
            </div>

            {coins.length === 0 ? (
                <p className="py-6 text-center text-xs text-text/50">No hay monedas en esta lista ahora mismo.</p>
            ) : (
                <ul className="-mx-2">
                    {coins.map((coin) => (
                        <li key={coin.id}>
                            <Link
                                to={`/details/${coin.id}`}
                                className="flex items-center gap-3 rounded-xl px-2 py-2.5 transition-colors hover:bg-secondary/50"
                            >
                                {coin.logo
                                    ? <img decoding="async" src={coin.logo} alt="" loading="lazy" className="h-8 w-8 shrink-0 rounded-full" />
                                    : <span className="h-8 w-8 shrink-0 rounded-full bg-secondary" />}
                                <div className="min-w-0 flex-1">
                                    <p className="truncate text-sm font-semibold leading-tight">{coin.name}</p>
                                    <p className="mt-0.5 truncate text-xs font-medium uppercase text-text/50">{coin.symbol}</p>
                                </div>
                                <span className="hidden text-sm font-semibold tabular-nums sm:block">{formatPrice(coin.quote.USD.price)}</span>
                                <span className="w-[5.5rem] shrink-0 text-right">
                                    <ChangeChip value={coin.quote.USD.percent_change_24h} />
                                </span>
                            </Link>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}

/** Descripción de la categoría, recortada a 3 líneas con opción de ver el texto completo. */
function About({ text }: { text: string }) {
    const [expanded, setExpanded] = useState(false);
    const long = text.length > 220;

    return (
        <section id={CATEGORY_SECTIONS.about} className={`rounded-3xl bg-secondary/20 p-4 md:p-5 ${SECTION_SCROLL_MARGIN}`}>
            <h3 className="mb-2 font-semibold">Acerca de la categoría</h3>
            <p className={`text-sm leading-relaxed text-text/70 ${!expanded && long ? "line-clamp-3" : ""}`}>{text}</p>
            {long && (
                <button
                    type="button"
                    onClick={() => setExpanded((e) => !e)}
                    className="mt-2 text-xs font-semibold text-primary transition-opacity hover:opacity-80"
                >
                    {expanded ? "Ver menos" : "Ver más"}
                </button>
            )}
        </section>
    );
}

/** Resumen de la categoría: cifras clave, descripción y mayores subidas/caídas del día. */
export default function Highlights({ data }: HighlightsProps) {
    const category = data.data;

    // Copias ordenadas: nunca se reordena el array original (vive en la caché de React Query)
    const { gainers, losers } = useMemo(() => {
        const byChange = [...category.coins].sort((a, b) => b.quote.USD.percent_change_24h - a.quote.USD.percent_change_24h);
        return {
            gainers: byChange.filter((c) => c.quote.USD.percent_change_24h > 0).slice(0, 3),
            losers: byChange.filter((c) => c.quote.USD.percent_change_24h < 0).reverse().slice(0, 3),
        };
    }, [category.coins]);

    const about = getAboutText(category);

    return (
        <div className="space-y-4 md:space-y-6">
            {/* Cifras clave */}
            <section id={CATEGORY_SECTIONS.overview} className={`grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4 ${SECTION_SCROLL_MARGIN}`} aria-label="Cifras de la categoría">
                <StatTile label="Capitalización" value={usd(category.market_cap)} change={category.market_cap_change} />
                <StatTile label="Volumen 24h" value={usd(category.volume)} change={category.volume_change} />
                <StatTile label="Cambio medio 24h" value={
                    category.avg_price_change === null
                        ? "—"
                        : <span className={category.avg_price_change >= 0 ? "text-positive" : "text-negative"}>
                            {category.avg_price_change >= 0 ? "+" : ""}{category.avg_price_change.toFixed(2)}%
                          </span>
                } />
                <StatTile label="Monedas" value={category.num_tokens.toLocaleString("es-ES")} />
            </section>

            {about && <About text={about} />}

            {/* Mayores subidas y caídas */}
            <section id={CATEGORY_SECTIONS.movers} className={`grid gap-3 md:grid-cols-2 md:gap-4 ${SECTION_SCROLL_MARGIN}`} aria-label="Mayores movimientos del día">
                <MoversCard title="Mayores subidas" icon={<HiArrowTrendingUp />} tone="positive" coins={gainers} />
                <MoversCard title="Mayores caídas" icon={<HiArrowTrendingDown />} tone="negative" coins={losers} />
            </section>
        </div>
    )
}

import { ReactNode } from "react";
import { HiArrowTrendingDown, HiArrowTrendingUp, HiListBullet, HiOutlineStar, HiStar } from "react-icons/hi2";
import { useActiveIndicator } from "../Navbar/useActiveIndicator";
import { TableSearch } from "./TableParts";
import { CoinFilters, TREND_OPTIONS, Trend } from "./coinFilters";

interface CoinsFilterBarProps {
    filters: CoinFilters;
    onChange: (patch: Partial<CoinFilters>) => void;
    /** Nº de monedas de cada pestaña (con la búsqueda aplicada). */
    trendCounts: Record<Trend, number>;
}

/** Icono y color de cada filtro rápido. El color se intensifica cuando la pestaña está activa. */
const TREND_ICONS: Record<Trend, { icon: ReactNode; color: string }> = {
    all: { icon: <HiListBullet />, color: "text-primary" },
    gainers: { icon: <HiArrowTrendingUp />, color: "text-positive" },
    losers: { icon: <HiArrowTrendingDown />, color: "text-negative" },
    watchlist: { icon: <HiStar />, color: "text-yellow-400" },
};

export default function CoinsFilterBar({ filters, onChange, trendCounts }: CoinsFilterBarProps) {
    const activeIndex = TREND_OPTIONS.findIndex((o) => o.value === filters.trend);
    const { containerRef, setItemRef, style, ready } = useActiveIndicator(activeIndex);

    const favoritesOnly = filters.trend === "watchlist";

    return (
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            {/* Móvil: buscador + interruptor de Favoritos. Desde md el wrapper desaparece (contents) */}
            <div className="flex items-center gap-2 md:contents">
                <div className="min-w-0 flex-1 md:max-w-sm">
                    <TableSearch
                        value={filters.search}
                        onChange={(search) => onChange({ search })}
                        placeholder="Buscar moneda o símbolo…"
                        label="Buscar moneda"
                    />
                </div>

                <button
                    type="button"
                    aria-pressed={favoritesOnly}
                    onClick={() => onChange({ trend: favoritesOnly ? "all" : "watchlist" })}
                    className={`flex h-11 shrink-0 items-center gap-1.5 rounded-2xl px-3.5 text-sm font-semibold transition-colors active:scale-95 md:hidden
                        ${favoritesOnly ? "bg-yellow-400/15 text-yellow-400" : "bg-secondary/40 text-text/70"}`}
                >
                    {favoritesOnly ? <HiStar className="h-[18px] w-[18px]" /> : <HiOutlineStar className="h-[18px] w-[18px]" />}
                    Favoritos
                    {favoritesOnly && (
                        <span className="rounded-md bg-yellow-400/20 px-1.5 text-[10px] tabular-nums">{trendCounts.watchlist}</span>
                    )}
                </button>
            </div>

            {/* Filtros rápidos completos (solo desde md; en móvil solo queda el interruptor de Favoritos) */}
            <div
                ref={containerRef}
                role="tablist"
                aria-label="Mostrar monedas"
                className="relative hidden rounded-2xl bg-secondary/40 p-1 md:inline-flex"
            >
                <span
                    aria-hidden
                    className={`absolute inset-y-1 rounded-xl bg-background shadow-sm
                        ${ready ? "transition-[left,width] duration-300 ease-smooth" : ""}`}
                    style={{ left: style.left, width: style.width, opacity: style.visible ? 1 : 0 }}
                />
                {TREND_OPTIONS.map((option, i) => {
                    const active = option.value === filters.trend;
                    const { icon, color } = TREND_ICONS[option.value];
                    return (
                        <button
                            key={option.value}
                            ref={setItemRef(i)}
                            type="button"
                            role="tab"
                            aria-selected={active}
                            onClick={() => onChange({ trend: option.value })}
                            className={`relative z-10 flex items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-1.5
                                text-xs font-semibold transition-colors
                                ${active ? "text-text" : "text-text/55 hover:text-text"}`}
                        >
                            <span
                                className={`text-[15px] transition-opacity duration-200 ${color} ${active ? "opacity-100" : "opacity-60"}`}
                            >
                                {icon}
                            </span>
                            {option.label}
                            <span
                                className={`hidden rounded-md px-1.5 text-[10px] tabular-nums transition-colors md:inline
                                    ${active ? "bg-primary/10 text-primary" : "bg-secondary/60 text-text/50"}`}
                            >
                                {trendCounts[option.value]}
                            </span>
                        </button>
                    );
                })}
            </div>
        </div>
    );
}

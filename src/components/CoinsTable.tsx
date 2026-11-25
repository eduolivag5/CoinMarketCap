import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FaRegStar, FaStar } from "react-icons/fa";
import useWatchlistStore from "../store/watchlist";
import { CryptoPrincipalDataType } from "../types";
import { formatBigNumber, formatPrice } from "../utils";
import { FlashDirection, usePriceFlashes } from "../hooks/usePriceFlashes";
import { useMediaQuery } from "../hooks/useMediaQuery";
import { ChangeText, EmptySearch, InfiniteLoader, SortHeader, SortOrder, TableSearch, headRowClass, rowClass } from "./table/TableParts";
import CoinsFilterBar from "./table/CoinsFilterBar";
import { CoinFilters, DEFAULT_FILTERS, Trend, matchesSearch, matchesTrend } from "./table/coinFilters";

interface CoinsTableProps {
    data: CryptoPrincipalDataType[];
    /** Muestra solo el buscador sobre la tabla. */
    searchable?: boolean;
    /** Muestra la barra completa de filtros (tendencia, capitalización, precio, volumen). */
    showFilters?: boolean;
    /** Clave de sessionStorage para recordar filtros, orden y página. */
    persistKey?: string;
    pageSize?: number;
}

const SORT_COLUMNS = ["rank", "name", "price", "1h", "24h", "7d", "market_cap", "volume"] as const;
type SortColumn = typeof SORT_COLUMNS[number];

const getSortValue = (coin: CryptoPrincipalDataType, column: SortColumn): number | string | null => {
    const q = coin.quote.USD;
    switch (column) {
        case "rank": return coin.cmc_rank;
        case "name": return coin.name;
        case "price": return q.price;
        case "1h": return q.percent_change_1h;
        case "24h": return q.percent_change_24h;
        case "7d": return q.percent_change_7d;
        case "market_cap": return q.market_cap;
        case "volume": return q.volume_24h;
    }
};

const flashClass: Record<FlashDirection, string> = {
    up: "bg-positive/15 text-positive",
    down: "bg-negative/15 text-negative",
};

interface TableView {
    filters: CoinFilters;
    sortColumn: SortColumn;
    sortOrder: SortOrder;
    page: number;
}

const DEFAULT_VIEW: TableView = { filters: DEFAULT_FILTERS, sortColumn: "rank", sortOrder: "asc", page: 1 };

/** Estado de la tabla, opcionalmente guardado en sessionStorage (se conserva al volver desde el detalle). */
function useTableView(persistKey?: string) {
    const [view, setView] = useState<TableView>(() => {
        if (!persistKey) return DEFAULT_VIEW;
        try {
            const stored = sessionStorage.getItem(persistKey);
            if (stored) {
                const parsed = JSON.parse(stored) as Partial<TableView>;
                // Se recuerdan búsqueda, pestaña y orden; el scroll infinito siempre empieza por el primer bloque.
                // Solo se toman los campos actuales (ignora restos de versiones anteriores con más filtros).
                const filters: CoinFilters = {
                    search: parsed.filters?.search ?? DEFAULT_FILTERS.search,
                    trend: parsed.filters?.trend ?? DEFAULT_FILTERS.trend,
                };
                const sortColumn = parsed.sortColumn && SORT_COLUMNS.includes(parsed.sortColumn) ? parsed.sortColumn : DEFAULT_VIEW.sortColumn;
                return { ...DEFAULT_VIEW, ...parsed, sortColumn, page: 1, filters };
            }
        } catch { /* valor corrupto: se ignora */ }
        return DEFAULT_VIEW;
    });

    useEffect(() => {
        if (persistKey) sessionStorage.setItem(persistKey, JSON.stringify(view));
    }, [persistKey, view]);

    return [view, setView] as const;
}

export default function CoinsTable({ data, searchable = true, showFilters = false, persistKey, pageSize = 20 }: CoinsTableProps) {
    const navigate = useNavigate();
    const { watchlist, addCoin, removeCoin } = useWatchlistStore();
    const [view, setView] = useTableView(persistKey);
    const { filters, sortColumn, sortOrder } = view;

    // Desde md están las 4 pestañas. En móvil solo existe el interruptor de Favoritos:
    // ganadoras/perdedoras guardadas desde escritorio se tratan como «todas»
    // (y se vuelven a respetar al pasar a una pantalla grande).
    const isDesktop = useMediaQuery("(min-width: 768px)");
    const trend: Trend = !showFilters
        ? "all"
        : isDesktop || filters.trend === "watchlist"
            ? filters.trend
            : "all";

    // Destello verde/rojo de 5 s cuando cambia el precio entre actualizaciones
    const priced = useMemo(() => data.map((c) => ({ id: c.id, price: c.quote.USD.price })), [data]);
    const flashes = usePriceFlashes(priced, 5000);

    // 1) búsqueda  2) contadores por pestaña  3) tendencia + orden
    const baseRows = useMemo(() => data.filter((c) => matchesSearch(c, filters.search)), [data, filters.search]);

    const trendCounts = useMemo(() => {
        const counts: Record<Trend, number> = { all: 0, gainers: 0, losers: 0, watchlist: 0 };
        for (const coin of baseRows) {
            for (const t of Object.keys(counts) as Trend[]) {
                if (matchesTrend(coin, t, watchlist)) counts[t]++;
            }
        }
        return counts;
    }, [baseRows, watchlist]);

    const rows = useMemo(() => {
        const filtered = baseRows.filter((c) => matchesTrend(c, trend, watchlist));
        const dir = sortOrder === "asc" ? 1 : -1;
        return filtered.sort((a, b) => {
            const av = getSortValue(a, sortColumn);
            const bv = getSortValue(b, sortColumn);
            // Los valores nulos siempre al final
            if (av === null) return 1;
            if (bv === null) return -1;
            if (typeof av === "string" && typeof bv === "string") return av.localeCompare(bv) * dir;
            return ((av as number) - (bv as number)) * dir;
        });
    }, [baseRows, trend, watchlist, sortColumn, sortOrder]);

    // Scroll infinito: `page` es el nº de bloques ya mostrados
    const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
    const page = Math.min(view.page, totalPages);
    const pageRows = rows.slice(0, page * pageSize);

    const loadMore = useCallback(() => setView((v) => ({ ...v, page: v.page + 1 })), [setView]);

    // Filtrar no cambia el orden: se mantiene el elegido (por defecto, ranking por capitalización)
    const updateFilters = (patch: Partial<CoinFilters>) => {
        setView((v) => ({ ...v, filters: { ...v.filters, ...patch }, page: 1 }));
    };

    const resetFilters = () => setView(DEFAULT_VIEW);

    const handleSort = (column: SortColumn) => {
        setView((v) => ({
            ...v,
            page: 1,
            ...(v.sortColumn === column
                ? { sortOrder: v.sortOrder === "asc" ? "desc" : "asc" }
                // Nombre y ranking empiezan ascendentes; las cifras, de mayor a menor
                : { sortColumn: column, sortOrder: column === "name" || column === "rank" ? "asc" : "desc" }),
        }));
    };

    const toggleWatchlist = (coinId: number) => {
        if (watchlist.includes(coinId)) removeCoin(coinId);
        else addCoin(coinId);
    };

    const sortProps = { sortColumn, sortOrder, onSort: handleSort };

    return (
        <div className="space-y-4">
            {showFilters ? (
                <CoinsFilterBar filters={filters} onChange={updateFilters} trendCounts={trendCounts} />
            ) : searchable && (
                <TableSearch
                    value={filters.search}
                    onChange={(search) => updateFilters({ search })}
                    placeholder="Buscar moneda o símbolo…"
                    label="Buscar moneda"
                />
            )}

            {rows.length === 0 ? (
                <EmptySearch
                    message={
                        trend === "watchlist" && !filters.search.trim()
                            ? "Aún no tienes monedas favoritas. Pulsa la estrella de cualquier moneda para añadirla."
                            : filters.search.trim()
                                ? `No hay monedas que coincidan con «${filters.search.trim()}».`
                                : "No hay monedas en esta vista ahora mismo."
                    }
                    onReset={resetFilters}
                />
            ) : (
                <>
                    {/* Móvil: 2 columnas (moneda | precio + 24h). Desde md: tabla completa. */}
                    <div className="-mx-2 overflow-x-auto overflow-y-hidden md:-mx-3">
                        <table className="w-full table-fixed border-separate border-spacing-0 text-sm md:table-auto">
                            <thead className="text-xs text-text/50">
                                <tr className={headRowClass}>
                                    <th scope="col" className="w-8 py-3 pl-1 md:w-10 md:px-1"><span className="sr-only">Favorito</span></th>
                                    <SortHeader {...sortProps} column="rank" label="#" align="left" className="hidden md:table-cell md:w-12" />
                                    <SortHeader {...sortProps} column="name" label="Moneda" align="left" />
                                    <SortHeader
                                        {...sortProps}
                                        column="price"
                                        label={<><span className="md:hidden">Precio / 24h</span><span className="hidden md:inline">Precio</span></>}
                                        className="w-[42%] md:w-32"
                                    />
                                    <SortHeader {...sortProps} column="1h" label="1h %" className="hidden lg:table-cell lg:w-24" />
                                    <SortHeader {...sortProps} column="24h" label="24h %" className="hidden md:table-cell md:w-28" />
                                    <SortHeader {...sortProps} column="7d" label="7d %" className="hidden lg:table-cell lg:w-24" />
                                    <SortHeader {...sortProps} column="market_cap" label="Cap. de mercado" className="hidden md:table-cell md:w-36" />
                                    <SortHeader {...sortProps} column="volume" label="Volumen 24h" className="hidden lg:table-cell lg:w-36" />
                                </tr>
                            </thead>
                            <tbody>
                                {pageRows.map((coin) => {
                                    const q = coin.quote.USD;
                                    const inWatchlist = watchlist.includes(coin.id);
                                    const flash = flashes[coin.id];

                                    return (
                                        <tr key={coin.id} onClick={() => navigate(`/details/${coin.id}`)} className={rowClass}>
                                            <td className="py-3 pl-1 md:px-1 md:py-4">
                                                <button
                                                    type="button"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        toggleWatchlist(coin.id);
                                                    }}
                                                    aria-label={inWatchlist ? `Quitar ${coin.name} de favoritos` : `Añadir ${coin.name} a favoritos`}
                                                    aria-pressed={inWatchlist}
                                                    className={`grid h-7 w-7 place-items-center rounded-full transition-colors hover:bg-secondary/70
                                                        ${inWatchlist ? "text-yellow-400" : "text-text/30 hover:text-text/70"}`}
                                                >
                                                    {inWatchlist ? <FaStar className="h-3.5 w-3.5" /> : <FaRegStar className="h-3.5 w-3.5" />}
                                                </button>
                                            </td>

                                            <td className="hidden px-3 py-4 text-xs font-medium tabular-nums text-text/50 md:table-cell">
                                                {coin.cmc_rank ?? "—"}
                                            </td>

                                            <td className="px-2 py-3 md:max-w-0 md:px-3 md:py-4">
                                                <div className="flex min-w-0 items-center gap-2.5 md:gap-3">
                                                    {coin.logo
                                                        ? <img decoding="async" src={coin.logo} alt="" loading="lazy" className="h-7 w-7 shrink-0 rounded-full md:h-8 md:w-8" />
                                                        : <span className="h-7 w-7 shrink-0 rounded-full bg-secondary md:h-8 md:w-8" />}
                                                    <div className="min-w-0">
                                                        <p className="truncate font-semibold leading-tight transition-colors group-hover:text-primary">{coin.name}</p>
                                                        <p className="mt-0.5 flex items-center gap-1.5 truncate text-xs font-medium uppercase text-text/50">
                                                            {/* En móvil el ranking va aquí, en vez de en su propia columna */}
                                                            {coin.cmc_rank !== null && (
                                                                <span className="rounded bg-secondary/70 px-1 text-[10px] tabular-nums md:hidden">{coin.cmc_rank}</span>
                                                            )}
                                                            {coin.symbol}
                                                        </p>
                                                    </div>
                                                </div>
                                            </td>

                                            <td className="py-3 pl-1 pr-2 text-right md:px-3 md:py-4">
                                                <span
                                                    className={`-mr-1.5 inline-block rounded-lg px-1.5 py-0.5 font-semibold tabular-nums transition-colors duration-700
                                                        ${flash ? flashClass[flash] : "bg-transparent"}`}
                                                >
                                                    {formatPrice(q.price)}
                                                </span>
                                                {/* 24h bajo el precio solo en móvil */}
                                                <div className="mt-0.5 md:hidden">
                                                    <ChangeText value={q.percent_change_24h} />
                                                </div>
                                            </td>

                                            <td className="hidden px-3 py-4 text-right lg:table-cell">
                                                <ChangeText value={q.percent_change_1h} />
                                            </td>

                                            <td className="hidden px-3 py-4 text-right md:table-cell">
                                                <ChangeText value={q.percent_change_24h} />
                                            </td>

                                            <td className="hidden px-3 py-4 text-right lg:table-cell">
                                                <ChangeText value={q.percent_change_7d} />
                                            </td>

                                            <td className="hidden px-3 py-4 text-right font-medium tabular-nums md:table-cell">
                                                {q.market_cap ? `$${formatBigNumber(q.market_cap)}` : "—"}
                                            </td>

                                            <td className="hidden px-3 py-4 text-right font-medium tabular-nums text-text/70 lg:table-cell">
                                                ${formatBigNumber(q.volume_24h)}
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>

                    <InfiniteLoader shown={pageRows.length} total={rows.length} noun="monedas" onLoadMore={loadMore} />
                </>
            )}
        </div>
    );
}

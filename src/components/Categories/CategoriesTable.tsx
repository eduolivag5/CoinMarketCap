import { useCallback, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CategoryType } from "../../types";
import { formatBigNumber } from "../../utils";
import { ChangeText, EmptySearch, InfiniteLoader, SortHeader, SortOrder, TableSearch, headRowClass, rowClass } from "../table/TableParts";

interface CategoriesTableProps {
    categories: CategoryType[];
}

type SortColumn = "rank" | "title" | "market_cap" | "volume" | "num_tokens" | "avg_price_change";

const ITEMS_PER_PAGE = 20;

/** Variación bajo una cifra (capitalización, volumen): mismo formato que el resto de porcentajes. */
function SubChange({ value }: { value: number | null }) {
    if (value === null) return null;
    return (
        <div className="mt-0.5">
            <ChangeText value={value} />
        </div>
    );
}

export default function CategoriesTable({ categories }: CategoriesTableProps) {
    const navigate = useNavigate();
    const [currentPage, setCurrentPage] = useState(1);
    const [searchTerm, setSearchTerm] = useState("");
    const [sortColumn, setSortColumn] = useState<SortColumn>("market_cap");
    const [sortOrder, setSortOrder] = useState<SortOrder>("desc");

    // Ranking fijo por capitalización (no cambia al filtrar u ordenar)
    const rankById = useMemo(() => {
        const map = new Map<string, number>();
        [...categories]
            .sort((a, b) => b.market_cap - a.market_cap)
            .forEach((c, i) => map.set(c.id, i + 1));
        return map;
    }, [categories]);

    const rows = useMemo(() => {
        const term = searchTerm.trim().toLowerCase();
        const filtered = term
            ? categories.filter((c) =>
                c.name.toLowerCase().includes(term) || c.title.toLowerCase().includes(term))
            : categories;

        const dir = sortOrder === "asc" ? 1 : -1;
        return [...filtered].sort((a, b) => {
            if (sortColumn === "title") return a.name.localeCompare(b.name) * dir;
            if (sortColumn === "rank") return ((rankById.get(a.id) ?? 0) - (rankById.get(b.id) ?? 0)) * dir;
            // Los valores nulos siempre al final
            const av = a[sortColumn];
            const bv = b[sortColumn];
            if (av === null) return 1;
            if (bv === null) return -1;
            return (av - bv) * dir;
        });
    }, [categories, searchTerm, sortColumn, sortOrder, rankById]);

    // Scroll infinito: `currentPage` es el nº de bloques ya mostrados
    const totalPages = Math.max(1, Math.ceil(rows.length / ITEMS_PER_PAGE));
    const page = Math.min(currentPage, totalPages);
    const pageRows = rows.slice(0, page * ITEMS_PER_PAGE);

    const loadMore = useCallback(() => setCurrentPage((p) => p + 1), []);

    const handleSort = (column: SortColumn) => {
        if (sortColumn === column) {
            setSortOrder((o) => (o === "asc" ? "desc" : "asc"));
        } else {
            setSortColumn(column);
            // Texto y ranking empiezan ascendentes; las cifras, de mayor a menor
            setSortOrder(column === "title" || column === "rank" ? "asc" : "desc");
        }
        setCurrentPage(1);
    };

    const sortProps = { sortColumn, sortOrder, onSort: handleSort };

    return (
        <div className="space-y-4">
            <TableSearch
                value={searchTerm}
                onChange={(v) => { setSearchTerm(v); setCurrentPage(1); }}
                placeholder="Buscar categoría…"
                label="Buscar categoría"
            />

            {rows.length === 0 ? (
                <EmptySearch message={`No hay categorías que coincidan con «${searchTerm}».`} onReset={() => setSearchTerm("")} />
            ) : (
                <>
                    {/* Móvil: 2 columnas (categoría | capitalización + 24h). Desde md: tabla completa. */}
                    <div className="-mx-2 overflow-x-auto overflow-y-hidden md:-mx-3">
                        <table className="w-full table-fixed border-separate border-spacing-0 text-sm md:table-auto">
                            <thead className="text-xs text-text/50">
                                <tr className={headRowClass}>
                                    <SortHeader {...sortProps} column="rank" label="#" align="left" className="hidden md:table-cell md:w-12" />
                                    <SortHeader {...sortProps} column="title" label="Categoría" align="left" />
                                    <SortHeader {...sortProps} column="avg_price_change" label="24h %" className="hidden md:table-cell md:w-28" />
                                    <SortHeader
                                        {...sortProps}
                                        column="market_cap"
                                        label={<><span className="md:hidden">Cap. / 24h</span><span className="hidden md:inline">Cap. de mercado</span></>}
                                        className="w-[38%] md:w-40"
                                    />
                                    <SortHeader {...sortProps} column="volume" label="Volumen 24h" className="hidden md:table-cell md:w-40" />
                                    <SortHeader {...sortProps} column="num_tokens" label="Tokens" className="hidden lg:table-cell lg:w-24" />
                                </tr>
                            </thead>
                            <tbody>
                                {pageRows.map((category) => (
                                    <tr key={category.id} onClick={() => navigate(`/categories/${category.id}`)} className={rowClass}>
                                        <td className="hidden px-3 py-4 text-xs font-medium tabular-nums text-text/50 md:table-cell">
                                            {rankById.get(category.id)}
                                        </td>

                                        <td className="px-2 py-3 md:max-w-0 md:px-3 md:py-4">
                                            <p className="truncate font-semibold leading-tight transition-colors group-hover:text-primary">
                                                {category.name}
                                            </p>
                                            <p className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-text/50">
                                                {/* En móvil, ranking y nº de tokens van bajo el nombre */}
                                                <span className="rounded bg-secondary/70 px-1 text-[10px] font-medium tabular-nums md:hidden">
                                                    {rankById.get(category.id)}
                                                </span>
                                                <span className="truncate md:hidden">{category.num_tokens} tokens</span>
                                                {category.title && category.title !== category.name && (
                                                    <span className="hidden truncate md:inline">{category.title}</span>
                                                )}
                                            </p>
                                        </td>

                                        <td className="hidden px-3 py-4 text-right md:table-cell">
                                            <ChangeText value={category.avg_price_change} />
                                        </td>

                                        <td className="py-3 pl-1 pr-2 text-right md:px-3 md:py-4">
                                            <p className="font-semibold tabular-nums">${formatBigNumber(category.market_cap)}</p>
                                            {/* Móvil: cambio medio 24h. Desde md: variación de la capitalización */}
                                            <div className="mt-0.5 md:hidden">
                                                <ChangeText value={category.avg_price_change} />
                                            </div>
                                            <div className="hidden md:block">
                                                <SubChange value={category.market_cap_change} />
                                            </div>
                                        </td>

                                        <td className="hidden px-3 py-4 text-right md:table-cell">
                                            <p className="font-medium tabular-nums">${formatBigNumber(category.volume)}</p>
                                            <SubChange value={category.volume_change} />
                                        </td>

                                        <td className="hidden px-3 py-4 text-right font-medium tabular-nums text-text/70 lg:table-cell">
                                            {category.num_tokens.toLocaleString("es-ES")}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    <InfiniteLoader shown={pageRows.length} total={rows.length} noun="categorías" onLoadMore={loadMore} />
                </>
            )}
        </div>
    );
}

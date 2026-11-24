import { CryptoPrincipalDataType } from "../../types";

/** Filtros rápidos de la tabla de monedas. Ganadoras/perdedoras se miden siempre en 24h. */
export type Trend = "all" | "gainers" | "losers" | "watchlist";

export interface CoinFilters {
    search: string;
    trend: Trend;
}

export const DEFAULT_FILTERS: CoinFilters = {
    search: "",
    trend: "all",
};

export const TREND_OPTIONS: { value: Trend; label: string }[] = [
    { value: "all", label: "Todas" },
    { value: "gainers", label: "Ganadoras" },
    { value: "losers", label: "Perdedoras" },
    { value: "watchlist", label: "Favoritas" },
];

export function matchesSearch(coin: CryptoPrincipalDataType, search: string) {
    const term = search.trim().toLowerCase();
    return !term || coin.name.toLowerCase().includes(term) || coin.symbol.toLowerCase().includes(term);
}

export function matchesTrend(coin: CryptoPrincipalDataType, trend: Trend, watchlist: number[]) {
    switch (trend) {
        case "gainers": return coin.quote.USD.percent_change_24h > 0;
        case "losers": return coin.quote.USD.percent_change_24h < 0;
        case "watchlist": return watchlist.includes(coin.id);
        default: return true;
    }
}

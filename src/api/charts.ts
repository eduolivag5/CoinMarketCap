import axios from "axios";

/*
 * Histórico de precios para los gráficos propios (sustituye al widget de TradingView).
 *
 * 1) Binance (API pública de velas, sin clave): todas las temporalidades y velas OHLC.
 *    Solo monedas con par SYMBOL/USDT en Binance.
 * 2) CoinGecko (respaldo): casi todas las monedas, solo línea de precio. Se busca por el slug de
 *    CoinMarketCap, que en la gran mayoría de monedas coincide con el id de CoinGecko.
 *    Por defecto se llama a la API pública (con límite de peticiones); si se define
 *    VITE_COINGECKO_PROXY, se usa ese endpoint del backend (recomendado: añade caché y clave).
 */

export type ChartRange = "1D" | "7D" | "1M" | "3M" | "1A" | "MAX";

export const CHART_RANGES: { value: ChartRange; label: string }[] = [
    { value: "1D", label: "1D" },
    { value: "7D", label: "7D" },
    { value: "1M", label: "1M" },
    { value: "3M", label: "3M" },
    { value: "1A", label: "1A" },
    { value: "MAX", label: "Todo" },
];

/** Segundos UNIX (formato que espera Lightweight Charts). */
export interface LinePoint { time: number; value: number }
export interface Candle { time: number; open: number; high: number; low: number; close: number }

export interface CoinChartData {
    source: "binance" | "coingecko";
    line: LinePoint[];
    /** Solo disponible con Binance. */
    candles: Candle[] | null;
}

/** Intervalo de vela y nº de velas de Binance para cada rango. */
const BINANCE_RANGES: Record<ChartRange, { interval: string; limit: number }> = {
    "1D": { interval: "5m", limit: 288 },   // 24 h
    "7D": { interval: "1h", limit: 168 },   // 7 días
    "1M": { interval: "4h", limit: 180 },   // 30 días
    "3M": { interval: "12h", limit: 180 },  // 90 días
    "1A": { interval: "1d", limit: 365 },   // 1 año
    "MAX": { interval: "1w", limit: 1000 }, // toda la historia
};

const COINGECKO_DAYS: Record<ChartRange, string> = {
    "1D": "1", "7D": "7", "1M": "30", "3M": "90", "1A": "365", "MAX": "max",
};

/** Monedas cuyo par con USDT no tiene sentido (las propias stablecoins en dólares). */
const NO_USDT_PAIR = new Set(["USDT", "USDC", "DAI", "FDUSD", "TUSD", "USDE", "PYUSD", "USDD", "BUSD"]);

const BINANCE_HOSTS = ["https://data-api.binance.vision", "https://api.binance.com"];

type BinanceKline = [number, string, string, string, string, ...unknown[]];

async function fetchBinance(symbol: string, range: ChartRange, signal?: AbortSignal): Promise<CoinChartData | null> {
    const pair = `${symbol.toUpperCase()}USDT`;
    if (NO_USDT_PAIR.has(symbol.toUpperCase())) return null;
    const { interval, limit } = BINANCE_RANGES[range];

    for (const host of BINANCE_HOSTS) {
        try {
            const { data } = await axios.get<BinanceKline[]>(`${host}/api/v3/klines`, {
                params: { symbol: pair, interval, limit },
                signal,
            });
            if (!Array.isArray(data) || data.length === 0) return null;

            const candles: Candle[] = data.map((k) => ({
                time: Math.floor(k[0] / 1000),
                open: Number(k[1]),
                high: Number(k[2]),
                low: Number(k[3]),
                close: Number(k[4]),
            }));
            return {
                source: "binance",
                candles,
                line: candles.map((c) => ({ time: c.time, value: c.close })),
            };
        } catch (error) {
            if (axios.isCancel(error)) throw error;
            // 400 = el par no existe en Binance → no tiene sentido probar el otro host
            if (axios.isAxiosError(error) && error.response?.status === 400) return null;
            // Otro fallo (red, bloqueo regional…): se prueba el siguiente host
        }
    }
    return null;
}

async function fetchCoinGecko(slug: string, range: ChartRange, signal?: AbortSignal): Promise<CoinChartData | null> {
    const proxy = import.meta.env.VITE_COINGECKO_PROXY as string | undefined;
    const days = COINGECKO_DAYS[range];

    try {
        const { data } = proxy
            ? await axios.get(proxy, { params: { id: slug, days }, signal })
            : await axios.get(`https://api.coingecko.com/api/v3/coins/${encodeURIComponent(slug)}/market_chart`, {
                params: { vs_currency: "usd", days },
                signal,
            });

        const prices: [number, number][] | undefined = data?.prices;
        if (!Array.isArray(prices) || prices.length === 0) return null;

        // CoinGecko puede repetir marcas de tiempo: se dejan únicas y ordenadas (lo exige el gráfico)
        const byTime = new Map<number, number>();
        for (const [ms, value] of prices) byTime.set(Math.floor(ms / 1000), value);
        const line = [...byTime.entries()].sort((a, b) => a[0] - b[0]).map(([time, value]) => ({ time, value }));

        return { source: "coingecko", candles: null, line };
    } catch (error) {
        if (axios.isCancel(error)) throw error;
        return null;
    }
}

/**
 * Histórico de una moneda para un rango: primero Binance y, si la moneda no cotiza allí, CoinGecko.
 * Devuelve null si ninguna fuente tiene datos.
 */
export async function getCoinChart(
    { symbol, slug, range }: { symbol: string; slug: string; range: ChartRange },
    signal?: AbortSignal,
): Promise<CoinChartData | null> {
    return (await fetchBinance(symbol, range, signal)) ?? (await fetchCoinGecko(slug, range, signal));
}

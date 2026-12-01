import axios from "axios";
import { z } from "zod";

const urlBackend = import.meta.env.VITE_URL_BACKEND;

/*
 * Histórico de precios para el gráfico de detalle, desde el backend propio
 * (GET /crypto/quotes/historical, datos de CoinMarketCap).
 *
 * Límites del endpoint:
 * - Como mucho 1 año hacia atrás.
 * - Los intervalos intradía (5m, 15m, 1h, 4h) solo funcionan en rangos de ~1 mes; para 3 meses
 *   y 1 año se usa el intervalo diario.
 * - Devuelve precios puntuales (no velas OHLC), así que el gráfico es de línea/área.
 */

export type ChartRange = "1D" | "7D" | "1M" | "3M" | "1A";

export const CHART_RANGES: { value: ChartRange; label: string }[] = [
    { value: "1D", label: "1D" },
    { value: "7D", label: "7D" },
    { value: "1M", label: "1M" },
    { value: "3M", label: "3M" },
    { value: "1A", label: "1A" },
];

/** Segundos UNIX (formato que espera Lightweight Charts). */
export interface LinePoint { time: number; value: number }

export interface CoinChartData {
    line: LinePoint[];
}

const DAY = 24 * 60 * 60;

/** Intervalo y días hacia atrás de cada rango (≈ 170–370 puntos, suficiente para una línea fluida). */
const RANGES: Record<ChartRange, { interval: string; days: number }> = {
    "1D": { interval: "5m", days: 1 },      // 288 puntos
    "7D": { interval: "1h", days: 7 },      // 168
    "1M": { interval: "4h", days: 30 },     // 180
    "3M": { interval: "daily", days: 90 },  // 90 (el intradía no llega a 3 meses)
    "1A": { interval: "daily", days: 365 }, // 365 (máximo del endpoint)
};

// Solo se valida lo que usa el gráfico: el resto de campos de cada cotización se ignoran
const HistoricalSchema = z.object({
    data: z.record(
        z.string(),
        z.object({
            quotes: z.array(
                z.object({
                    timestamp: z.string(),
                    quote: z.object({ USD: z.object({ price: z.number().nullable() }) }),
                }),
            ).optional(),
        }),
    ),
});

/**
 * Histórico de precios de una moneda (por su id de CoinMarketCap) para un rango.
 * Devuelve null si el backend no tiene datos de esa moneda.
 */
export async function getCoinChart({ id, range }: { id: number; range: ChartRange }, signal?: AbortSignal): Promise<CoinChartData | null> {
    const { interval, days } = RANGES[range];
    const now = Math.floor(Date.now() / 1000);

    try {
        const { data } = await axios.get(`${urlBackend}/crypto/quotes/historical`, {
            params: { id, interval, time_start: now - days * DAY, time_end: now, convert: "USD" },
            signal,
        });

        const parsed = HistoricalSchema.safeParse(data);
        if (!parsed.success) return null;
        const quotes = parsed.data.data[String(id)]?.quotes ?? [];

        // Marcas de tiempo únicas y ordenadas (lo exige el gráfico); fuera los puntos sin precio
        const byTime = new Map<number, number>();
        for (const q of quotes) {
            const time = Math.floor(Date.parse(q.timestamp) / 1000);
            const price = q.quote.USD.price;
            if (Number.isFinite(time) && price !== null && Number.isFinite(price)) byTime.set(time, price);
        }
        const line = [...byTime.entries()].sort((a, b) => a[0] - b[0]).map(([time, value]) => ({ time, value }));

        return line.length > 1 ? { line } : null;
    } catch (error) {
        if (axios.isCancel(error)) throw error;
        if (axios.isAxiosError(error) && error.response) throw new Error(error.response.data?.error ?? "Error al cargar el histórico");
        throw error instanceof Error ? error : new Error("Error desconocido");
    }
}

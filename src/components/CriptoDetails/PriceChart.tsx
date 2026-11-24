/*
 * Aviso de atribución (licencia de Lightweight Charts, Apache 2.0):
 * TradingView Lightweight Charts™
 * Copyright (c) TradingView, Inc. https://www.tradingview.com/
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
    AreaSeries, CandlestickSeries, ColorType, CrosshairMode, LineStyle, createChart,
    type IChartApi, type ISeriesApi, type MouseEventParams, type SeriesType, type UTCTimestamp,
} from "lightweight-charts";
import { HiChartBar, HiPresentationChartLine } from "react-icons/hi2";
import { CHART_RANGES, ChartRange, getCoinChart } from "../../api/charts";
import { useMediaQuery } from "../../hooks/useMediaQuery";
import { useActiveIndicator } from "../Navbar/useActiveIndicator";
import { ChangeChip } from "../table/TableParts";
import Loading from "../Loading";

type ChartType = "area" | "candles";

/** Punto bajo el cursor, para que la cabecera de la página muestre su precio y fecha. */
export interface ChartHover {
    price: number;
    label: string;
}

const RANGE_STORAGE_KEY = "coin-chart-range";
const TYPE_STORAGE_KEY = "coin-chart-type";
const INTRADAY: ChartRange[] = ["1D", "7D", "1M"];

const POSITIVE = [21, 199, 131];  // #15c783
const NEGATIVE = [204, 74, 81];   // #cc4a51

const rgba = ([r, g, b]: number[], alpha = 1) => `rgba(${r}, ${g}, ${b}, ${alpha})`;

/** Lee una variable de color del tema («56 97 251») como canales RGB. */
function themeColor(variable: string) {
    const raw = getComputedStyle(document.documentElement).getPropertyValue(variable).trim();
    return raw.split(/\s+/).map(Number);
}

/** Decimales adecuados al precio: 2 para ≥ 1 $, más para monedas pequeñas (0.00001234). */
function precisionFor(price: number) {
    if (!price || price >= 1) return 2;
    return Math.min(10, Math.max(4, Math.ceil(-Math.log10(price)) + 3));
}

function formatTime(time: number, range: ChartRange) {
    return new Date(time * 1000).toLocaleString("es-ES", INTRADAY.includes(range)
        ? { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }
        : { day: "numeric", month: "short", year: "numeric" });
}

const RANGE_TEXT: Record<ChartRange, string> = {
    "1D": "en 24 h", "7D": "en 7 días", "1M": "en 30 días", "3M": "en 90 días", "1A": "en 1 año", "MAX": "desde el inicio",
};

/** Colores del gráfico a partir de las variables de color de la web. */
function chartThemeOptions() {
    const text = themeColor("--color-text");
    const secondary = themeColor("--color-secondary");
    const primary = themeColor("--color-primary");
    return {
        layout: {
            background: { type: ColorType.Solid, color: "transparent" },
            textColor: rgba(text, 0.45),
        },
        grid: {
            vertLines: { visible: false },
            horzLines: { color: rgba(secondary, 0.55), style: LineStyle.Dotted },
        },
        crosshair: {
            vertLine: { color: rgba(text, 0.25), labelBackgroundColor: rgba(primary) },
            horzLine: { color: rgba(text, 0.25), labelBackgroundColor: rgba(primary) },
        },
    };
}

interface PriceChartProps {
    symbol: string;
    /** Slug de CoinMarketCap (se usa como id de CoinGecko en el respaldo). */
    slug: string;
    /** Se llama al mover el cursor por el gráfico (null al salir). */
    onHover?: (hover: ChartHover | null) => void;
}

/**
 * Gráfico de precio propio (Lightweight Charts), sin contenedor, con los colores de la web.
 * - Alto según la pantalla del dispositivo; en móvil ocupa todo el ancho y oculta la escala de precios.
 * - Deslizar en vertical sobre el gráfico hace scroll de la página (no se queda «atrapado»).
 * - El precio bajo el cursor se comunica con `onHover` para mostrarlo en grande en la cabecera.
 */
export default function PriceChart({ symbol, slug, onHover }: PriceChartProps) {
    const isMobile = useMediaQuery("(max-width: 639px)");
    const containerRef = useRef<HTMLDivElement>(null);
    const chartRef = useRef<IChartApi | null>(null);
    const seriesRef = useRef<ISeriesApi<SeriesType> | null>(null);
    // Refs para usar valores actuales dentro del callback del cursor (creado una sola vez)
    const onHoverRef = useRef(onHover);
    onHoverRef.current = onHover;

    const [range, setRange] = useState<ChartRange>(() => {
        const stored = localStorage.getItem(RANGE_STORAGE_KEY) as ChartRange | null;
        return stored && CHART_RANGES.some((r) => r.value === stored) ? stored : "7D";
    });
    const rangeRef = useRef(range);
    rangeRef.current = range;
    const [type, setType] = useState<ChartType>(() => (localStorage.getItem(TYPE_STORAGE_KEY) === "candles" ? "candles" : "area"));

    useEffect(() => localStorage.setItem(RANGE_STORAGE_KEY, range), [range]);
    useEffect(() => localStorage.setItem(TYPE_STORAGE_KEY, type), [type]);

    const { data, isFetching, isPending, isPlaceholderData } = useQuery({
        queryKey: ["coin-chart", symbol, slug, range],
        queryFn: ({ signal }) => getCoinChart({ symbol, slug, range }, signal),
        // Mientras llega el nuevo rango se sigue viendo el anterior (sin parpadeos)
        placeholderData: keepPreviousData,
        staleTime: range === "1D" ? 60_000 : 10 * 60_000,
        refetchInterval: range === "1D" ? 2 * 60_000 : false,
        refetchIntervalInBackground: false,
        retry: 1,
    });

    const canCandles = !!data?.candles;
    const effectiveType: ChartType = type === "candles" && canCandles ? "candles" : "area";

    // Variación en el rango visible (primer → último precio)
    const change = useMemo(() => {
        if (!data || data.line.length < 2) return null;
        const first = data.line[0].value;
        const last = data.line[data.line.length - 1].value;
        return first ? ((last - first) / first) * 100 : 0;
    }, [data]);

    // 1) Crear el gráfico una sola vez
    useEffect(() => {
        const el = containerRef.current;
        if (!el) return;

        const themed = chartThemeOptions();
        const chart = createChart(el, {
            autoSize: true,
            ...themed,
            layout: {
                ...themed.layout,
                fontFamily: "Inter, system-ui, sans-serif",
                fontSize: 11,
                // Sin logo sobre el gráfico: la atribución que exige la licencia va como enlace en el pie
                attributionLogo: false,
            },
            rightPriceScale: { borderVisible: false, scaleMargins: { top: 0.1, bottom: 0.05 } },
            timeScale: { borderVisible: false, fixLeftEdge: true, fixRightEdge: true },
            crosshair: { ...themed.crosshair, mode: CrosshairMode.Magnet },
            localization: { locale: "es-ES" },
            // En pantallas táctiles, deslizar en vertical hace scroll de la página
            handleScroll: { vertTouchDrag: false },
            handleScale: { axisPressedMouseMove: false },
        });
        chartRef.current = chart;

        const onMove = (param: MouseEventParams) => {
            const series = seriesRef.current;
            const point = series && param.time !== undefined ? param.seriesData.get(series) : undefined;
            if (!point || !param.point) {
                onHoverRef.current?.(null);
                return;
            }
            // Área → value; velas → close
            const raw: unknown = "value" in point ? point.value : "close" in point ? point.close : null;
            if (typeof raw === "number") {
                onHoverRef.current?.({ price: raw, label: formatTime(param.time as number, rangeRef.current) });
            }
        };
        chart.subscribeCrosshairMove(onMove);

        return () => {
            chart.unsubscribeCrosshairMove(onMove);
            chart.remove();
            chartRef.current = null;
            seriesRef.current = null;
        };
    }, []);

    // 2) Adaptación a móvil: sin escala de precios (el precio se ve arriba en grande) y texto más pequeño
    useEffect(() => {
        chartRef.current?.applyOptions({
            rightPriceScale: { visible: !isMobile },
            layout: { fontSize: isMobile ? 10 : 11 },
        });
    }, [isMobile]);

    // 3) Serie (área o velas) con los datos del rango; color según suba o baje en el periodo
    useEffect(() => {
        const chart = chartRef.current;
        if (!chart || !data) return;

        if (seriesRef.current) {
            chart.removeSeries(seriesRef.current);
            seriesRef.current = null;
        }

        const reference = data.line[data.line.length - 1]?.value ?? 0;
        const precision = precisionFor(reference);
        const priceFormat = { type: "price" as const, precision, minMove: 1 / 10 ** precision };
        const trend = (change ?? 0) >= 0 ? POSITIVE : NEGATIVE;

        if (effectiveType === "candles" && data.candles) {
            const series = chart.addSeries(CandlestickSeries, {
                upColor: rgba(POSITIVE), downColor: rgba(NEGATIVE),
                wickUpColor: rgba(POSITIVE), wickDownColor: rgba(NEGATIVE),
                borderVisible: false, priceLineVisible: false, priceFormat,
            });
            series.setData(data.candles.map((c) => ({ ...c, time: c.time as UTCTimestamp })));
            seriesRef.current = series;
        } else {
            const series = chart.addSeries(AreaSeries, {
                lineColor: rgba(trend), lineWidth: 2,
                topColor: rgba(trend, 0.22), bottomColor: rgba(trend, 0),
                crosshairMarkerRadius: 4, crosshairMarkerBorderColor: rgba(trend), crosshairMarkerBackgroundColor: "#ffffff",
                priceLineVisible: false, lastValueVisible: false, priceFormat,
            });
            series.setData(data.line.map((p) => ({ ...p, time: p.time as UTCTimestamp })));
            seriesRef.current = series;
        }

        chart.applyOptions({ timeScale: { timeVisible: INTRADAY.includes(range), secondsVisible: false } });
        chart.timeScale().fitContent();
    }, [data, effectiveType, range, change]);

    // Pestañas de rango con la píldora deslizante del resto de la web
    const rangeIndex = CHART_RANGES.findIndex((r) => r.value === range);
    const { containerRef: rangesRef, setItemRef, style, ready } = useActiveIndicator(rangeIndex);

    const empty = !isPending && !isFetching && data === null;

    return (
        <div>
            {/* Controles (encima del gráfico): variación del periodo · rangos · tipo */}
            <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-2">
                <div className="hidden min-w-0 items-center gap-2 text-xs text-text/50 md:flex">
                    {change !== null && <ChangeChip value={change} />}
                    <span>{RANGE_TEXT[range]}</span>
                </div>

                <div className="flex w-full items-center gap-2 md:ml-auto md:w-auto">
                    <div ref={rangesRef} className="relative flex flex-1 rounded-xl bg-secondary/40 p-1 md:flex-none" role="group" aria-label="Periodo">
                        <span
                            aria-hidden
                            className={`absolute inset-y-1 rounded-lg bg-background shadow-sm ${ready ? "transition-[left,width] duration-300 ease-smooth" : ""}`}
                            style={{ left: style.left, width: style.width, opacity: style.visible ? 1 : 0 }}
                        />
                        {CHART_RANGES.map((r, i) => (
                            <button
                                key={r.value}
                                ref={setItemRef(i)}
                                type="button"
                                onClick={() => setRange(r.value)}
                                aria-pressed={r.value === range}
                                className={`relative z-10 h-8 flex-1 rounded-lg px-2.5 text-xs font-semibold tabular-nums transition-colors md:flex-none
                                    ${r.value === range ? "text-text" : "text-text/55 hover:text-text"}`}
                            >
                                {r.label}
                            </button>
                        ))}
                    </div>

                    <div className="flex shrink-0 rounded-xl bg-secondary/40 p-1" role="group" aria-label="Tipo de gráfico">
                        {([
                            { value: "area", label: "Área", icon: <HiPresentationChartLine className="h-4 w-4" /> },
                            { value: "candles", label: "Velas", icon: <HiChartBar className="h-4 w-4" /> },
                        ] as const).map((option) => {
                            const active = effectiveType === option.value;
                            const disabled = option.value === "candles" && !canCandles;
                            return (
                                <button
                                    key={option.value}
                                    type="button"
                                    onClick={() => setType(option.value)}
                                    disabled={disabled}
                                    aria-pressed={active}
                                    title={disabled ? "Velas no disponibles para esta moneda" : option.label}
                                    className={`grid h-8 w-8 place-items-center rounded-lg transition-colors disabled:cursor-not-allowed disabled:opacity-30
                                        ${active ? "bg-background text-primary shadow-sm" : "text-text/55 hover:text-text"}`}
                                >
                                    {option.icon}
                                    <span className="sr-only">{option.label}</span>
                                </button>
                            );
                        })}
                    </div>
                </div>
            </div>

            {/* Gráfico: alto según la pantalla (entre 240 y 520 px); en móvil, de borde a borde */}
            <div className="relative -mx-4 h-[clamp(240px,42svh,520px)] sm:mx-0">
                <div
                    ref={containerRef}
                    className={`absolute inset-0 transition-opacity duration-300 ${isPlaceholderData && isFetching ? "opacity-40" : "opacity-100"} ${empty ? "invisible" : ""}`}
                    onMouseLeave={() => onHover?.(null)}
                    onTouchEnd={() => onHover?.(null)}
                />

                {isPending && (
                    <div className="absolute inset-0 grid place-items-center">
                        <Loading size="sm" label="Cargando gráfico…" />
                    </div>
                )}

                {empty && (
                    <div className="absolute inset-0 grid place-items-center px-6 text-center">
                        <div>
                            <p className="text-sm font-semibold">Gráfico no disponible</p>
                            <p className="mt-1 text-xs text-text/50">No hemos encontrado histórico de precios para {symbol}.</p>
                        </div>
                    </div>
                )}
            </div>

            {/* Pie: fuente de datos + atribución de la librería (requisito de su licencia al no mostrar su logo) */}
            <div className="mt-2 flex flex-wrap items-center justify-end gap-x-3 gap-y-1 text-[11px] text-text/40">
                {data && (
                    <span>Datos: {data.source === "binance" ? `Binance (${symbol.toUpperCase()}/USDT)` : "CoinGecko"}</span>
                )}
                <a href="https://www.tradingview.com/" target="_blank" rel="noopener noreferrer" className="transition-colors hover:text-text/70">
                    Gráfico: TradingView Lightweight Charts™
                </a>
            </div>
        </div>
    );
}

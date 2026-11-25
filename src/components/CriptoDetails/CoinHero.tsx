import { HiOutlineStar, HiStar } from "react-icons/hi2";
import type { CoinInfoType, QuoteSchemaType } from "../../types";
import { formatPrice, logoSrcSet } from "../../utils";
import { FlashDirection } from "../../hooks/usePriceFlashes";
import { useImageColor } from "../../hooks/useImageColor";
import { ChangeChip } from "../table/TableParts";
import type { ChartHover } from "./PriceChart";

const flashClass: Record<FlashDirection, string> = {
    up: "bg-positive/15 text-positive",
    down: "bg-negative/15 text-negative",
};

interface CoinHeroProps {
    info: CoinInfoType;
    quote: QuoteSchemaType;
    /** Destello del precio cuando cambia en una actualización. */
    flash?: FlashDirection;
    /** Punto del gráfico bajo el cursor: si existe, se muestra su precio y fecha. */
    hover: ChartHover | null;
    /** Variación del último año (calculada con el histórico), si está disponible. */
    yearChange: number | null;
    inWatchlist: boolean;
    onToggleWatchlist: () => void;
}

/**
 * Cabecera de la moneda. El logo es el ancla del bloque: a su derecha, en la misma columna,
 * nombre/símbolo/ranking y el precio, de modo que todo queda alineado.
 * El color principal del logo solo aparece como un halo suave bajo él.
 */
export default function CoinHero({ info, quote, flash, hover, yearChange, inWatchlist, onToggleWatchlist }: CoinHeroProps) {
    const q = quote.quote.USD;
    const brand = useImageColor(info.logo);
    const halo = brand ? `rgb(${brand.join(" ")} / 0.5)` : "rgb(var(--color-primary) / 0.4)";

    const periods = [
        { label: "1h", value: q.percent_change_1h },
        { label: "7d", value: q.percent_change_7d },
        { label: "30d", value: q.percent_change_30d },
        { label: "90d", value: q.percent_change_90d },
        ...(yearChange !== null ? [{ label: "1 año", value: yearChange }] : []),
    ];

    return (
        <header className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3.5 md:gap-x-5">
            {/* Logo: ocupa las dos filas (nombre + precio). Máx. 64 px para no ampliar más de la cuenta */}
            <img decoding="async"
                src={info.logo}
                // Versión 128/200 px en pantallas de alta densidad: nítido aunque la original sea de 64×64
                srcSet={logoSrcSet(info.logo)}
                width={64}
                height={64}
                alt=""
                className="row-span-2 h-14 w-14 rounded-full transition-shadow duration-700 md:h-16 md:w-16"
                style={{ boxShadow: `0 0 0 4px rgb(var(--color-background)), 0 10px 28px -8px ${halo}` }}
            />

            {/* Fila 1: nombre · símbolo · ranking */}
            <div className="flex min-w-0 items-baseline gap-2 self-end">
                <h1 className="truncate text-base font-semibold text-text/80 md:text-lg">{info.name}</h1>
                <span className="shrink-0 text-sm font-medium uppercase text-text/45">{info.symbol}</span>
                <span className="shrink-0 self-center rounded-md bg-secondary/60 px-1.5 py-0.5 text-[10px] font-bold tabular-nums text-text/70">
                    #{quote.cmc_rank}
                </span>
            </div>

            <button
                type="button"
                onClick={onToggleWatchlist}
                aria-pressed={inWatchlist}
                aria-label={inWatchlist ? `Quitar ${info.name} de favoritos` : `Añadir ${info.name} a favoritos`}
                className={`row-span-2 flex h-9 items-center gap-1.5 self-start rounded-full px-3 text-xs font-semibold transition-colors active:scale-95 sm:px-3.5
                    ${inWatchlist ? "bg-yellow-400/15 text-yellow-400" : "bg-secondary/50 text-text/70 hover:bg-secondary/80 hover:text-text"}`}
            >
                {inWatchlist ? <HiStar className="h-4 w-4" /> : <HiOutlineStar className="h-4 w-4" />}
                <span className="hidden sm:inline">{inWatchlist ? "En favoritos" : "Favorito"}</span>
            </button>

            {/* Fila 2: precio (el actual, o el del punto del gráfico bajo el cursor) + variación o fecha */}
            <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 self-start">
                <span
                    className={`-ml-1.5 rounded-xl px-1.5 text-[32px] font-black leading-tight tracking-tight tabular-nums transition-colors duration-700 md:text-5xl
                        ${!hover && flash ? flashClass[flash] : "bg-transparent"}`}
                >
                    {formatPrice(hover?.price ?? q.price)}
                </span>
                {hover ? (
                    <span className="text-sm font-medium tabular-nums text-text/55">{hover.label}</span>
                ) : (
                    <span className="flex items-center gap-1.5">
                        <ChangeChip value={q.percent_change_24h} />
                        <span className="text-xs text-text/45">24 h</span>
                    </span>
                )}
            </div>

            {/* Rendimiento, alineado con el nombre y el precio (misma columna) */}
            <div className="col-start-2 col-end-4 mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs md:mt-4">
                {periods.map((p) => (
                    <span key={p.label} className="inline-flex items-center gap-1.5">
                        <span className="font-medium text-text/45">{p.label}</span>
                        <span className={`font-semibold tabular-nums ${p.value >= 0 ? "text-positive" : "text-negative"}`}>
                            {p.value >= 0 ? "+" : ""}{p.value.toFixed(2)}%
                        </span>
                    </span>
                ))}
            </div>
        </header>
    );
}

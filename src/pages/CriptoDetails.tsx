import { useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { getCoinInfo, getCoinQuote } from "../api/coins";
import Loading from "../components/Loading";
import CoinHero from "../components/CriptoDetails/CoinHero";
import PriceChart, { ChartHover } from "../components/CriptoDetails/PriceChart";
import CoinStats from "../components/CriptoDetails/CoinStats";
import Converter from "../components/CriptoDetails/Converter";
import AboutCoin from "../components/CriptoDetails/AboutCoin";
import Contracts from "../components/CriptoDetails/Contracts";
import { usePriceFlashes } from "../hooks/usePriceFlashes";
import { useYearStats } from "../hooks/useYearStats";
import useWatchlistStore from "../store/watchlist";

const QUOTE_REFRESH_MS = 2 * 60_000; // igual que la tabla del Home

/** Un único reintento para fallos de red; si la respuesta no es válida, reintentar no sirve de nada. */
const retryUnlessInvalid = (failureCount: number, error: Error) =>
    failureCount < 1 && !error.message.includes("no válida");

/** Panel de la columna lateral: borde fino y fondo muy sutil, para que no parezca una caja pesada. */
const panelClass = "rounded-3xl border border-secondary/70 bg-secondary/10 p-5";

export default function CriptoDetails() {
    const { id } = useParams<{ id: string }>();
    const { watchlist, addCoin, removeCoin } = useWatchlistStore();
    const [hover, setHover] = useState<ChartHover | null>(null);

    // Información fija (descripción, enlaces, contratos): cambia muy poco
    const infoQuery = useQuery({
        queryKey: ["coin-info", id],
        queryFn: ({ signal }) => getCoinInfo(id!, signal),
        enabled: !!id,
        staleTime: 1000 * 60 * 60 * 24,
        retry: retryUnlessInvalid,
    });

    // Precio y mercado: se refresca cada 2 min (pausado con la pestaña oculta)
    const quoteQuery = useQuery({
        queryKey: ["coin-quote", id],
        queryFn: ({ signal }) => getCoinQuote(id!, signal),
        enabled: !!id,
        staleTime: QUOTE_REFRESH_MS - 5_000,
        refetchInterval: QUOTE_REFRESH_MS,
        refetchIntervalInBackground: false,
        retry: retryUnlessInvalid,
    });

    const info = infoQuery.data;
    const quote = quoteQuery.data;

    // Destello verde/rojo en el precio cuando cambia entre actualizaciones
    const priced = useMemo(() => (quote ? [{ id: quote.id, price: quote.quote.USD.price }] : []), [quote]);
    const flash = usePriceFlashes(priced, 5000)[quote?.id ?? -1];

    // Variación de 1 año y rango de 52 semanas (con el histórico diario; comparte caché con el rango «1A» del gráfico)
    const year = useYearStats(info?.symbol ?? "", quote?.slug ?? "");

    const coinId = Number(id);
    const inWatchlist = watchlist.includes(coinId);

    // Error solo si no hay nada que mostrar (si falla un refresco, se conservan los datos anteriores)
    const isError = (infoQuery.isError && !info) || (quoteQuery.isError && !quote);

    if (isError) {
        return (
            <div className="rounded-xl border border-secondary bg-secondary/10 p-4 font-medium text-negative">
                Error al cargar los datos.
            </div>
        );
    }

    if (!info || !quote) {
        return <Loading label="Cargando datos de la moneda…" />;
    }

    return (
        <div className="space-y-8 md:space-y-10">
            <CoinHero
                info={info}
                quote={quote}
                flash={flash}
                hover={hover}
                yearChange={year?.change ?? null}
                inWatchlist={inWatchlist}
                onToggleWatchlist={() => (inWatchlist ? removeCoin(coinId) : addCoin(coinId))}
            />

            {/* Gráfico a todo el ancho, sin contenedor; al recorrerlo, el precio de arriba muestra el del cursor */}
            <PriceChart symbol={info.symbol} slug={quote.slug} onHover={setHover} />

            {/* Contenido + columna lateral fija (en móvil, la columna lateral va primero) */}
            <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-12">
                <aside className="space-y-4 lg:sticky lg:top-24 lg:order-2 lg:self-start">
                    <div className={panelClass}>
                        <Converter symbol={info.symbol} price={quote.quote.USD.price} logo={info.logo} />
                    </div>
                    <div className={panelClass}>
                        <CoinStats quote={quote} year={year} />
                    </div>
                </aside>

                <div className="min-w-0 space-y-10 lg:order-1">
                    <section aria-labelledby="about-title" className="space-y-4">
                        <h2 id="about-title" className="text-xl font-bold tracking-tight">Acerca de {info.name}</h2>
                        <AboutCoin info={info} network={quote.platform?.name ?? null} />
                    </section>

                    {info.contract_address.length > 0 && (
                        <section aria-labelledby="contracts-title" className="space-y-4">
                            <h2 id="contracts-title" className="text-xl font-bold tracking-tight">Contratos</h2>
                            <Contracts contracts={info.contract_address} />
                        </section>
                    )}
                </div>
            </div>
        </div>
    );
}

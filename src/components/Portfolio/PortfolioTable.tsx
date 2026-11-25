import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { HiArrowsRightLeft, HiOutlineTrash, HiPlus } from "react-icons/hi2";
import type { Position } from "../../hooks/usePortfolio";
import { useTransactionStore } from "../../store/transactions";
import { formatPrice, formatSignedUsd } from "../../utils";
import AddTransaction from "./AddTransaction";
import SwipeableRow from "../ui/SwipeableRow";
import { ChangeText, headRowClass, rowClass } from "../table/TableParts";
import { FlashDirection, usePriceFlashes } from "../../hooks/usePriceFlashes";

/** Cantidad exacta de monedas (sin abreviar). */
const formatAmount = (value: number) => new Intl.NumberFormat("es-ES", { maximumFractionDigits: 8 }).format(value);
const tone = (value: number | null) => (value === null || value === 0 ? "text-text/60" : value > 0 ? "text-positive" : "text-negative");

/** Destello verde/rojo al cambiar el precio entre actualizaciones (igual que en Home). */
const flashClass: Record<FlashDirection, string> = {
    up: "bg-positive/15 text-positive",
    down: "bg-negative/15 text-negative",
};
const flashBase = "-mr-1.5 inline-block rounded-lg px-1.5 py-0.5 tabular-nums transition-colors duration-700";

/** Posiciones de la cartera, de mayor a menor valor. Pulsar una fila abre sus transacciones. */
export default function PortfolioTable({ positions }: { positions: Position[] }) {
    const navigate = useNavigate();
    const { removeAllCoinTransactions } = useTransactionStore();

    // Precios en vivo (cada 2 min): destello de 5 s en la fila cuya cotización ha cambiado.
    // Solo cuentan las cotizaciones en vivo: al llegar la primera no debe destellar por compararla con el precio guardado
    const priced = useMemo(() => positions.filter((p) => p.live).map((p) => ({ id: Number(p.coin.id), price: p.price })), [positions]);
    const flashes = usePriceFlashes(priced, 5000);

    // Formulario para añadir una operación con la moneda de la fila ya elegida
    const [formOpen, setFormOpen] = useState(false);
    const [formCoin, setFormCoin] = useState<Position["coin"] | null>(null);
    const closeForm = useCallback(() => setFormOpen(false), []);

    // Eliminar todas las transacciones de una moneda: en dos pasos (confirmación durante 3 s)
    const [confirmId, setConfirmId] = useState<number | null>(null);
    useEffect(() => {
        if (confirmId === null) return;
        const timer = setTimeout(() => setConfirmId(null), 3000);
        return () => clearTimeout(timer);
    }, [confirmId]);

    const actionButton = "grid h-8 w-8 place-items-center rounded-lg text-text/60 transition-colors hover:bg-secondary hover:text-text";

    // Móvil/tablet: fila con las acciones a la vista (solo una a la vez)
    const [swipedId, setSwipedId] = useState<number | null>(null);

    const addFor = (coin: Position["coin"]) => {
        setSwipedId(null);
        setFormCoin(coin);
        setFormOpen(true);
    };

    return (
        <>
            {/* Móvil y tablet: lista con acciones rápidas al deslizar la fila hacia la izquierda */}
            <ul className="-mx-4 divide-y divide-secondary/60 border-y border-secondary/60 md:-mx-8 lg:hidden">
                {positions.map((p) => {
                    const id = Number(p.coin.id);
                    const confirming = confirmId === id;
                    const flash = flashes[id];
                    return (
                        <li key={p.coin.id} className="animate-fade">
                            <SwipeableRow
                                open={swipedId === id}
                                onOpenChange={(isOpen) => { setSwipedId(isOpen ? id : null); if (!isOpen) setConfirmId(null); }}
                                onTap={() => navigate(`/portfolio/transactions/${p.coin.id}`)}
                                actions={[
                                    { key: "add", label: "Añadir", icon: <HiPlus />, className: "bg-primary text-white", onClick: () => addFor(p.coin) },
                                    {
                                        key: "tx", label: "Historial", icon: <HiArrowsRightLeft />, className: "bg-secondary text-text",
                                        onClick: () => navigate(`/portfolio/transactions/${p.coin.id}`),
                                    },
                                    {
                                        key: "delete",
                                        label: confirming ? "¿Seguro?" : "Eliminar",
                                        icon: <HiOutlineTrash />,
                                        className: confirming ? "bg-negative text-white" : "bg-negative/80 text-white",
                                        onClick: () => {
                                            if (confirming) { removeAllCoinTransactions(id); setSwipedId(null); setConfirmId(null); }
                                            else setConfirmId(id);
                                        },
                                    },
                                ]}
                            >
                                {/* Compacta: izquierda símbolo y tenencia; derecha precio actual y beneficio */}
                                <div className="flex items-center gap-3 px-4 py-2.5 md:px-8">
                                    {p.coin.logo
                                        ? <img decoding="async" src={p.coin.logo} alt="" loading="lazy" className="h-8 w-8 shrink-0 rounded-full" />
                                        : <span className="h-8 w-8 shrink-0 rounded-full bg-secondary" />}
                                    <div className="min-w-0 flex-1">
                                        <p className="truncate font-semibold uppercase leading-tight">{p.coin.symbol}</p>
                                        <p className="mt-0.5 truncate text-xs tabular-nums text-text/50">
                                            {formatAmount(p.amount)} <span className="uppercase">{p.coin.symbol}</span>
                                        </p>
                                    </div>
                                    <div className="shrink-0 text-right">
                                        <p className="leading-tight">
                                            <span className={`font-semibold ${flashBase} -my-0.5 ${flash ? flashClass[flash] : "bg-transparent"}`}>{formatPrice(p.price)}</span>
                                        </p>
                                        <p className={`mt-0.5 text-xs font-semibold tabular-nums ${tone(p.pnl)}`}>
                                            {formatSignedUsd(p.pnl)}
                                            {p.pnlPct !== null && <span className="font-medium opacity-80"> ({p.pnlPct >= 0 ? "+" : ""}{p.pnlPct.toFixed(1)}%)</span>}
                                        </p>
                                    </div>
                                </div>
                            </SwipeableRow>
                        </li>
                    );
                })}
            </ul>

            {/* Escritorio: tabla con acciones al pasar el ratón */}
            <div className="hidden overflow-x-auto overflow-y-hidden lg:-mx-3 lg:block">
                <table className="w-full table-fixed border-separate border-spacing-0 text-sm md:table-auto">
                    <thead className="text-xs text-text/50">
                        <tr className={headRowClass}>
                            <th scope="col" className="px-2 py-3 text-left font-medium md:px-3">Activo</th>
                            <th scope="col" className="hidden px-3 py-3 text-right font-medium md:table-cell">Precio</th>
                            <th scope="col" className="w-[44%] px-2 py-3 text-right font-medium md:w-auto md:px-3">Tenencia</th>
                            <th scope="col" className="hidden px-3 py-3 text-right font-medium lg:table-cell">Precio medio</th>
                            <th scope="col" className="hidden px-3 py-3 text-right font-medium md:table-cell">Beneficio</th>
                            <th scope="col" className="hidden px-3 py-3 text-right font-medium lg:table-cell">Peso</th>
                            <th scope="col" className="hidden w-28 px-3 py-3 md:table-cell"><span className="sr-only">Acciones</span></th>
                        </tr>
                    </thead>
                    <tbody>
                        {positions.map((p) => {
                            const id = Number(p.coin.id);
                            const confirming = confirmId === id;
                            const flash = flashes[id];
                            return (
                                <tr key={p.coin.id} onClick={() => navigate(`/portfolio/transactions/${p.coin.id}`)} className={rowClass}>
                                    {/* Activo (en móvil, con el precio y la variación de 24 h debajo) */}
                                    <td className="px-2 py-3 md:px-3 md:py-4">
                                        <div className="flex min-w-0 items-center gap-3">
                                            {p.coin.logo
                                                ? <img decoding="async" src={p.coin.logo} alt="" loading="lazy" className="h-8 w-8 shrink-0 rounded-full" />
                                                : <span className="h-8 w-8 shrink-0 rounded-full bg-secondary" />}
                                            <div className="min-w-0">
                                                <p className="truncate font-semibold leading-tight transition-colors group-hover:text-primary">{p.coin.name}</p>
                                                <p className="mt-0.5 flex items-center gap-1.5 text-xs text-text/50">
                                                    <span className="uppercase">{p.coin.symbol}</span>
                                                    <span className="md:hidden">· {formatPrice(p.price)}</span>
                                                </p>
                                            </div>
                                        </div>
                                    </td>

                                    <td className="hidden px-3 py-4 text-right md:table-cell">
                                        <p><span className={`font-medium ${flashBase} ${flash ? flashClass[flash] : "bg-transparent"}`}>{formatPrice(p.price)}</span></p>
                                        <ChangeText value={p.change24h} />
                                    </td>

                                    {/* Tenencia: valor y cantidad (en móvil, también el beneficio) */}
                                    <td className="px-2 py-3 text-right md:px-3 md:py-4">
                                        <p className="font-semibold tabular-nums">{formatPrice(p.value)}</p>
                                        <p className="mt-0.5 truncate text-xs tabular-nums text-text/50">
                                            {formatAmount(p.amount)} <span className="uppercase">{p.coin.symbol}</span>
                                        </p>
                                        <p className={`mt-0.5 text-xs font-semibold tabular-nums md:hidden ${tone(p.pnl)}`}>
                                            {formatSignedUsd(p.pnl)}
                                            {p.pnlPct !== null && <span className="font-medium opacity-80"> ({p.pnlPct >= 0 ? "+" : ""}{p.pnlPct.toFixed(1)}%)</span>}
                                        </p>
                                    </td>

                                    <td className="hidden px-3 py-4 text-right tabular-nums text-text/70 lg:table-cell">{formatPrice(p.averagePrice)}</td>

                                    <td className="hidden px-3 py-4 text-right md:table-cell">
                                        <p className={`font-semibold tabular-nums ${tone(p.pnl)}`}>{formatSignedUsd(p.pnl)}</p>
                                        <ChangeText value={p.pnlPct} />
                                    </td>

                                    {/* Peso en la cartera, con mini barra */}
                                    <td className="hidden px-3 py-4 lg:table-cell">
                                        <div className="ml-auto w-20">
                                            <p className="text-right text-xs font-semibold tabular-nums">{p.share.toFixed(1)}%</p>
                                            <div className="mt-1 h-1 overflow-hidden rounded-full bg-secondary/70">
                                                <div className="h-full rounded-full bg-primary" style={{ width: `${p.share}%` }} />
                                            </div>
                                        </div>
                                    </td>

                                    <td className="hidden px-3 py-4 md:table-cell">
                                        <div className={`flex items-center justify-end gap-1 transition-opacity focus-within:opacity-100 group-hover:opacity-100 ${confirming ? "opacity-100" : "opacity-0"}`}>
                                            <button
                                                type="button"
                                                onClick={(e) => { e.stopPropagation(); setFormCoin(p.coin); setFormOpen(true); }}
                                                aria-label={`Añadir transacción de ${p.coin.name}`}
                                                title="Añadir transacción"
                                                className={actionButton}
                                            >
                                                <HiPlus className="h-4 w-4" />
                                            </button>
                                            <button
                                                type="button"
                                                onClick={(e) => { e.stopPropagation(); navigate(`/portfolio/transactions/${p.coin.id}`); }}
                                                aria-label={`Ver transacciones de ${p.coin.name}`}
                                                title="Ver transacciones"
                                                className={actionButton}
                                            >
                                                <HiArrowsRightLeft className="h-4 w-4" />
                                            </button>
                                            <button
                                                type="button"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    if (confirming) removeAllCoinTransactions(id);
                                                    else setConfirmId(id);
                                                }}
                                                aria-label={confirming ? "Confirmar eliminación" : `Eliminar ${p.coin.name} de la cartera`}
                                                title={confirming ? undefined : "Eliminar de la cartera"}
                                                className={`flex h-8 items-center gap-1 rounded-lg px-2 text-xs font-semibold transition-colors
                                                    ${confirming ? "bg-negative text-white" : "text-text/60 hover:bg-negative/10 hover:text-negative"}`}
                                            >
                                                <HiOutlineTrash className="h-4 w-4" />
                                                {confirming && "¿Seguro?"}
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>

            <AddTransaction isOpen={formOpen} onClose={closeForm} defaultCoin={formCoin} />
        </>
    );
}

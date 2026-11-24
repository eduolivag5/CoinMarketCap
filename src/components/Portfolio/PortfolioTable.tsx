import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { HiArrowsRightLeft, HiOutlineTrash, HiPlus } from "react-icons/hi2";
import type { Position } from "../../hooks/usePortfolio";
import { useTransactionStore } from "../../store/transactions";
import { formatPrice, formatSignedUsd } from "../../utils";
import AddTransaction from "./AddTransaction";
import { ChangeText, headRowClass, rowClass } from "../table/TableParts";

/** Cantidad exacta de monedas (sin abreviar). */
const formatAmount = (value: number) => new Intl.NumberFormat("es-ES", { maximumFractionDigits: 8 }).format(value);
const tone = (value: number | null) => (value === null || value === 0 ? "text-text/60" : value > 0 ? "text-positive" : "text-negative");

/** Posiciones de la cartera, de mayor a menor valor. Pulsar una fila abre sus transacciones. */
export default function PortfolioTable({ positions }: { positions: Position[] }) {
    const navigate = useNavigate();
    const { removeAllCoinTransactions } = useTransactionStore();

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

    return (
        <>
            <div className="-mx-2 overflow-x-auto overflow-y-hidden md:mx-0">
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
                            return (
                                <tr key={p.coin.id} onClick={() => navigate(`/portfolio/transactions/${p.coin.id}`)} className={rowClass}>
                                    {/* Activo (en móvil, con el precio y la variación de 24 h debajo) */}
                                    <td className="px-2 py-3 md:px-3 md:py-4">
                                        <div className="flex min-w-0 items-center gap-3">
                                            {p.coin.logo
                                                ? <img src={p.coin.logo} alt="" loading="lazy" className="h-8 w-8 shrink-0 rounded-full" />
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
                                        <p className="font-medium tabular-nums">{formatPrice(p.price)}</p>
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

import { useEffect, useMemo, useState } from "react";
import { HiOutlinePencilSquare, HiOutlineReceiptRefund, HiOutlineTrash } from "react-icons/hi2";
import { Transaction, useTransactionStore } from "../../store/transactions";
import { formatPrice } from "../../utils";
import { headRowClass, rowClass } from "../table/TableParts";
import SwipeableRow from "../ui/SwipeableRow";

/** Cantidad exacta de monedas (sin abreviar). */
const formatAmount = (value: number) => new Intl.NumberFormat("es-ES", { maximumFractionDigits: 8 }).format(value);

const formatDate = (value: string) => {
    const date = new Date(`${value}T00:00:00`);
    return isNaN(date.getTime()) ? value : date.toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "numeric" });
};

function TypeBadge({ sell }: { sell: boolean }) {
    return (
        <span className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${sell ? "bg-negative/10 text-negative" : "bg-positive/10 text-positive"}`}>
            {sell ? "Venta" : "Compra"}
        </span>
    );
}

interface TransactionsTableProps {
    transactions: Transaction[];
    /** Abrir la edición de una transacción (al pulsar la fila o el lápiz). */
    onEdit: (transaction: Transaction) => void;
    /** Transacción recién añadida/editada: su fila se ilumina un instante (`stamp` permite repetirlo). */
    highlight?: { id: string; stamp: number } | null;
}

/** Duración de la animación de salida de una fila antes de eliminarla. */
const REMOVE_ANIMATION_MS = 220;

/** Listado de operaciones, de la más reciente a la más antigua. */
export default function TransactionsTable({ transactions, onEdit, highlight }: TransactionsTableProps) {
    const { removeTransaction } = useTransactionStore();
    // Eliminar en dos pasos: el primer clic pide confirmación durante 3 s
    const [confirmId, setConfirmId] = useState<string | null>(null);
    // Fila que se está eliminando: primero se desvanece y luego se borra
    const [removingId, setRemovingId] = useState<string | null>(null);
    // Móvil/tablet: fila con las acciones a la vista (solo una a la vez)
    const [swipedId, setSwipedId] = useState<string | null>(null);

    const removeWithAnimation = (id: string) => {
        setRemovingId(id);
        setConfirmId(null);
        setTimeout(() => {
            removeTransaction(id);
            setRemovingId(null);
        }, REMOVE_ANIMATION_MS);
    };

    useEffect(() => {
        if (!confirmId) return;
        const timer = setTimeout(() => setConfirmId(null), 3000);
        return () => clearTimeout(timer);
    }, [confirmId]);

    const sorted = useMemo(
        // Más recientes primero; a igual fecha, la última registrada arriba
        () => transactions.map((t, i) => ({ t, i })).sort((a, b) => b.t.date.localeCompare(a.t.date) || b.i - a.i).map(({ t }) => t),
        [transactions]
    );

    if (transactions.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center space-y-3 rounded-3xl bg-secondary/20 p-12 text-center">
                <div className="grid h-14 w-14 place-items-center rounded-2xl bg-secondary/50 text-primary">
                    <HiOutlineReceiptRefund className="h-7 w-7 opacity-70" />
                </div>
                <div className="space-y-1">
                    <p className="font-bold">No hay transacciones registradas</p>
                    <p className="text-xs font-medium text-text/60">Añade tu primera compra o venta para verla listada aquí.</p>
                </div>
            </div>
        );
    }

    return (
        <>
        {/* Móvil y tablet: lista con acciones rápidas al deslizar la fila hacia la izquierda */}
        <ul className="-mx-4 divide-y divide-secondary/60 border-y border-secondary/60 md:-mx-8 lg:hidden">
            {sorted.map((transaction) => {
                const sell = transaction.amount < 0;
                const total = Math.abs(transaction.amount) * transaction.price;
                const confirming = confirmId === transaction.id;
                const removing = removingId === transaction.id;
                const highlighted = highlight?.id === transaction.id;

                return (
                    <li
                        // Al resaltarla, la fila se remonta para repetir el destello aunque sea la misma
                        key={highlighted ? `${transaction.id}-${highlight!.stamp}` : transaction.id}
                        className={`grid transition-[grid-template-rows,opacity,transform] duration-200 ease-out
                            ${removing ? "grid-rows-[0fr] -translate-x-4 opacity-0" : "grid-rows-[1fr]"}
                            ${highlighted ? "animate-row-flash" : "animate-fade"}`}
                    >
                        <div className="overflow-hidden">
                            <SwipeableRow
                                open={swipedId === transaction.id}
                                onOpenChange={(isOpen) => { setSwipedId(isOpen ? transaction.id : null); if (!isOpen) setConfirmId(null); }}
                                onTap={() => onEdit(transaction)}
                                actions={[
                                    {
                                        key: "edit", label: "Editar", icon: <HiOutlinePencilSquare />, className: "bg-primary text-white",
                                        onClick: () => { setSwipedId(null); onEdit(transaction); },
                                    },
                                    {
                                        key: "delete",
                                        label: confirming ? "¿Seguro?" : "Eliminar",
                                        icon: <HiOutlineTrash />,
                                        className: confirming ? "bg-negative text-white" : "bg-negative/80 text-white",
                                        onClick: () => {
                                            if (confirming) { setSwipedId(null); removeWithAnimation(transaction.id); }
                                            else setConfirmId(transaction.id);
                                        },
                                    },
                                ]}
                            >
                                <div className="flex items-center gap-3 px-4 py-3.5 md:px-8">
                                    {transaction.coin.logo
                                        ? <img decoding="async" src={transaction.coin.logo} alt="" loading="lazy" className="h-9 w-9 shrink-0 rounded-full" />
                                        : <span className="h-9 w-9 shrink-0 rounded-full bg-secondary" />}
                                    <div className="min-w-0 flex-1">
                                        <p className="truncate font-semibold leading-tight">{transaction.coin.name}</p>
                                        <p className="mt-0.5 flex items-center gap-1.5 text-xs text-text/50">
                                            <TypeBadge sell={sell} />
                                            <span className="truncate">{formatDate(transaction.date)}</span>
                                        </p>
                                    </div>
                                    <div className="shrink-0 text-right">
                                        <p className={`font-semibold tabular-nums ${sell ? "text-positive" : ""}`}>
                                            {sell ? "+" : ""}{formatPrice(total)}
                                        </p>
                                        <p className="mt-0.5 text-xs tabular-nums text-text/50">
                                            {sell ? "−" : "+"}{formatAmount(Math.abs(transaction.amount))} <span className="uppercase">{transaction.coin.symbol}</span>
                                        </p>
                                    </div>
                                </div>
                            </SwipeableRow>
                        </div>
                    </li>
                );
            })}
        </ul>

        {/* Escritorio: tabla con acciones al pasar el ratón */}
        <div className="hidden overflow-x-auto overflow-y-hidden lg:-mx-3 lg:block">
            <table className="w-full table-fixed border-separate border-spacing-0 text-sm md:table-auto">
                <thead className="text-xs text-text/50">
                    <tr className={headRowClass}>
                        <th scope="col" className="px-2 py-3 text-left font-medium md:px-3">Moneda</th>
                        <th scope="col" className="hidden px-3 py-3 text-left font-medium md:table-cell">Tipo</th>
                        <th scope="col" className="hidden px-3 py-3 text-right font-medium md:table-cell">Cantidad</th>
                        <th scope="col" className="hidden px-3 py-3 text-right font-medium md:table-cell">Precio</th>
                        <th scope="col" className="w-[40%] px-2 py-3 text-right font-medium md:w-auto md:px-3">Total</th>
                        <th scope="col" className="hidden px-3 py-3 text-right font-medium lg:table-cell">Fecha</th>
                        <th scope="col" className="hidden w-24 px-3 py-3 md:table-cell"><span className="sr-only">Acciones</span></th>
                    </tr>
                </thead>
                <tbody>
                    {sorted.map((transaction) => {
                        const sell = transaction.amount < 0;
                        const total = Math.abs(transaction.amount) * transaction.price;
                        const confirming = confirmId === transaction.id;
                        const removing = removingId === transaction.id;
                        const highlighted = highlight?.id === transaction.id;

                        return (
                            <tr
                                // Al resaltarla, la fila se remonta para repetir el destello aunque sea la misma
                                key={highlighted ? `${transaction.id}-${highlight!.stamp}` : transaction.id}
                                onClick={() => onEdit(transaction)}
                                className={`${rowClass} transition-[opacity,transform] duration-200 ease-out
                                    ${highlighted ? "animate-row-flash" : ""}
                                    ${removing ? "pointer-events-none -translate-x-3 opacity-0" : ""}`}
                            >
                                <td className="px-2 py-3 md:px-3 md:py-4">
                                    <div className="flex min-w-0 items-center gap-3">
                                        {transaction.coin.logo
                                            ? <img decoding="async" src={transaction.coin.logo} alt="" loading="lazy" className="h-8 w-8 shrink-0 rounded-full" />
                                            : <span className="h-8 w-8 shrink-0 rounded-full bg-secondary" />}
                                        <div className="min-w-0">
                                            <p className="truncate font-semibold leading-tight transition-colors group-hover:text-primary">{transaction.coin.name}</p>
                                            <p className="mt-0.5 flex items-center gap-1.5 text-xs text-text/50">
                                                {/* En móvil, tipo y fecha bajo el nombre */}
                                                <span className="md:hidden"><TypeBadge sell={sell} /></span>
                                                <span className="truncate uppercase md:normal-case">
                                                    <span className="md:hidden">{formatDate(transaction.date)}</span>
                                                    <span className="hidden uppercase md:inline">{transaction.coin.symbol}</span>
                                                </span>
                                            </p>
                                        </div>
                                    </div>
                                </td>

                                <td className="hidden px-3 py-4 md:table-cell"><TypeBadge sell={sell} /></td>

                                <td className="hidden px-3 py-4 text-right font-medium tabular-nums md:table-cell">
                                    {formatAmount(Math.abs(transaction.amount))} <span className="text-xs uppercase text-text/45">{transaction.coin.symbol}</span>
                                </td>

                                <td className="hidden px-3 py-4 text-right tabular-nums text-text/70 md:table-cell">{formatPrice(transaction.price)}</td>

                                <td className="px-2 py-3 text-right md:px-3 md:py-4">
                                    <p className={`font-semibold tabular-nums ${sell ? "text-positive" : ""}`}>
                                        {sell ? "+" : ""}{formatPrice(total)}
                                    </p>
                                    {/* En móvil, la cantidad bajo el total */}
                                    <p className="mt-0.5 truncate text-xs tabular-nums text-text/50 md:hidden">
                                        {sell ? "−" : "+"}{formatAmount(Math.abs(transaction.amount))} <span className="uppercase">{transaction.coin.symbol}</span>
                                    </p>
                                </td>

                                <td className="hidden px-3 py-4 text-right text-xs tabular-nums text-text/60 lg:table-cell">{formatDate(transaction.date)}</td>

                                <td className="hidden px-3 py-4 md:table-cell">
                                    {/* Acciones: visibles al pasar el ratón por la fila (o con el teclado) */}
                                    <div className={`flex items-center justify-end gap-1 transition-opacity focus-within:opacity-100 group-hover:opacity-100 ${confirming ? "opacity-100" : "opacity-0"}`}>
                                        <button
                                            type="button"
                                            onClick={(e) => { e.stopPropagation(); onEdit(transaction); }}
                                            aria-label={`Editar transacción de ${transaction.coin.name}`}
                                            className="grid h-8 w-8 place-items-center rounded-lg text-text/60 transition-colors hover:bg-secondary hover:text-text"
                                        >
                                            <HiOutlinePencilSquare className="h-4 w-4" />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                if (confirming) removeWithAnimation(transaction.id);
                                                else setConfirmId(transaction.id);
                                            }}
                                            aria-label={confirming ? "Confirmar eliminación" : `Eliminar transacción de ${transaction.coin.name}`}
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
        </>
    );
}

import { ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { v4 as uuidv4 } from "uuid";
import { HiMagnifyingGlass, HiOutlineTrash, HiXMark } from "react-icons/hi2";
import { preloadSearchIndex, searchCoins } from "../../api/coins";
import { SearchItemType } from "../../types";
import { Transaction, useTransactionStore } from "../../store/transactions";
import { formatPrice } from "../../utils";
import Modal from "../ui/Modal";
import DatePicker from "../ui/DatePicker";
import AnimatedNumber from "../ui/AnimatedNumber";
import Loading from "../Loading";

type TradeType = "buy" | "sell";

interface AddTransactionProps {
    isOpen: boolean;
    onClose: () => void;
    /**
     * Se llama tras guardar (con el id de la transacción guardada, para resaltarla) o eliminar (sin id).
     * Por defecto, solo se cierra.
     */
    onConfirm?: (savedId?: string) => void;
    /** Transacción a editar; null/undefined para crear una nueva. */
    transaction?: Transaction | null;
    /** Moneda preseleccionada al crear (p. ej. desde la fila de una moneda en la cartera). */
    defaultCoin?: SearchItemType | null;
}

/** Fecha de hoy («YYYY-MM-DD») en hora local (toISOString usaría UTC y de madrugada daría el día anterior). */
const today = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

/** Cantidad exacta de monedas (sin abreviar): 0,0153 · 1.250,5… */
const formatAmount = (value: number) => new Intl.NumberFormat("es-ES", { maximumFractionDigits: 8 }).format(value);

/** Valor de un campo numérico (admite coma decimal); NaN si no es un número. */
const toNumber = (value: string) => Number(value.replace(",", "."));

/** Retrasa un valor (para no buscar en cada pulsación de tecla). */
function useDebounced<T>(value: T, delay = 350) {
    const [debounced, setDebounced] = useState(value);
    useEffect(() => {
        const timer = setTimeout(() => setDebounced(value), delay);
        return () => clearTimeout(timer);
    }, [value, delay]);
    return debounced;
}

const labelClass = "text-xs font-medium text-text/55";
const fieldClass =
    "w-full rounded-xl bg-secondary/40 px-3.5 py-2.5 text-sm font-semibold tabular-nums outline-none transition-colors placeholder:font-medium placeholder:text-text/30 focus:bg-secondary/60 " +
    "[appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none";
/** Atajo junto a la etiqueta de un campo («Usar todo», «Precio actual»). */
const shortcutClass = "text-[11px] font-semibold text-primary transition-opacity hover:opacity-80";

/** Etiqueta de campo con un atajo opcional a la derecha (ocupa una sola línea). */
function FieldLabel({ htmlFor, children, action }: { htmlFor?: string; children: ReactNode; action?: ReactNode }) {
    return (
        <div className="mb-1.5 flex min-h-[18px] items-baseline justify-between gap-2">
            <label htmlFor={htmlFor} className={labelClass}>{children}</label>
            {action}
        </div>
    );
}

/** Formulario de compra/venta en una ventana modal (crear y editar). */
export default function AddTransaction({ isOpen, onClose, onConfirm, transaction, defaultCoin }: AddTransactionProps) {
    const { transactions, addTransaction, editTransaction, removeTransaction } = useTransactionStore();
    const isEditing = !!transaction;

    const [type, setType] = useState<TradeType>("buy");
    const [coin, setCoin] = useState<SearchItemType | null>(null);
    const [search, setSearch] = useState("");
    // Desplegable de resultados: se cierra al pulsar fuera o con Esc, y se reabre al tocar el buscador
    const [showResults, setShowResults] = useState(true);
    const searchRef = useRef<HTMLDivElement>(null);
    const [amount, setAmount] = useState("");
    const [price, setPrice] = useState("");
    const [date, setDate] = useState(today());
    const [submitted, setSubmitted] = useState(false);
    const [confirmDelete, setConfirmDelete] = useState(false);

    // Precargar el índice de búsqueda al abrir el formulario (la primera búsqueda será instantánea)
    useEffect(() => { if (isOpen) preloadSearchIndex(); }, [isOpen]);

    // Al abrir: cargar la transacción a editar, o dejar el formulario limpio (con la moneda sugerida, si la hay)
    useEffect(() => {
        if (!isOpen) return;
        setType(transaction && transaction.amount < 0 ? "sell" : "buy");
        setCoin(transaction?.coin ?? defaultCoin ?? null);
        setAmount(transaction ? String(Math.abs(transaction.amount)) : "");
        setPrice(transaction ? String(transaction.price) : defaultCoin?.quotes?.USD.price ? String(defaultCoin.quotes.USD.price) : "");
        setDate(transaction?.date ?? today());
        setSearch("");
        setShowResults(true);
        setSubmitted(false);
        setConfirmDelete(false);
    }, [isOpen, transaction, defaultCoin]);

    // Cerrar el desplegable de resultados al pulsar fuera del buscador
    useEffect(() => {
        if (!showResults) return;
        const onPointerDown = (e: PointerEvent) => {
            if (!searchRef.current?.contains(e.target as Node)) setShowResults(false);
        };
        document.addEventListener("pointerdown", onPointerDown);
        return () => document.removeEventListener("pointerdown", onPointerDown);
    }, [showResults]);

    // Búsqueda de monedas (con retardo y caché)
    const term = useDebounced(search.trim());
    const { data: results, isFetching: searching } = useQuery({
        queryKey: ["coin-search", term.toLowerCase()],
        queryFn: ({ signal }) => searchCoins(term, signal),
        enabled: isOpen && !coin && term.length >= 2,
        staleTime: 60_000,
    });

    // Cantidad disponible de la moneda (para no vender más de lo que se tiene)
    const holdings = useMemo(() => {
        if (!coin) return 0;
        return transactions
            .filter((t) => t.coin.id === coin.id && t.id !== transaction?.id)
            .reduce((sum, t) => sum + t.amount, 0);
    }, [transactions, coin, transaction]);

    const amountValue = toNumber(amount);
    const priceValue = toNumber(price);
    const total = amountValue > 0 && priceValue > 0 ? amountValue * priceValue : 0;
    const currentPrice = coin?.quotes?.USD.price ?? null;

    const errors = {
        coin: !coin ? "Elige una moneda." : null,
        amount: !(amountValue > 0)
            ? "Introduce una cantidad mayor que 0."
            : type === "sell" && amountValue > holdings + 1e-12
                ? `Solo tienes ${formatAmount(holdings)} ${coin?.symbol ?? ""}.`
                : null,
        price: !(priceValue > 0) ? "Introduce un precio mayor que 0." : null,
        date: !date ? "Elige una fecha." : date > today() ? "La fecha no puede ser futura." : null,
    };
    const isValid = Object.values(errors).every((e) => !e);

    const submit = () => {
        setSubmitted(true);
        if (!isValid || !coin) return;

        const data: Transaction = {
            // Al editar se conserva el id (antes se generaba uno nuevo y se perdía la referencia)
            id: transaction?.id ?? uuidv4(),
            amount: type === "sell" ? -amountValue : amountValue,
            price: priceValue,
            date,
            coin,
        };

        if (isEditing) editTransaction(data.id, data);
        else addTransaction(data);
        if (onConfirm) onConfirm(data.id);
        else onClose();
    };

    const remove = () => {
        if (!transaction) return;
        if (!confirmDelete) {
            setConfirmDelete(true);
            return;
        }
        removeTransaction(transaction.id);
        if (onConfirm) onConfirm();
        else onClose();
    };

    const showError = (key: keyof typeof errors) => submitted && errors[key];

    return (
        <Modal
            open={isOpen}
            onClose={onClose}
            title={isEditing ? "Editar transacción" : "Nueva transacción"}
            description={isEditing ? "Modifica los datos de la operación." : "Registra una compra o una venta en tu cartera."}
            footer={
                <div className="flex items-center gap-2">
                    {isEditing && (
                        <button
                            type="button"
                            onClick={remove}
                            onBlur={() => setConfirmDelete(false)}
                            className={`flex h-10 items-center gap-1.5 rounded-xl px-3.5 text-sm font-semibold transition-colors
                                ${confirmDelete ? "bg-negative text-white" : "text-negative hover:bg-negative/10"}`}
                        >
                            <HiOutlineTrash className="h-4 w-4" />
                            {confirmDelete ? "¿Seguro?" : <span className="hidden sm:inline">Eliminar</span>}
                        </button>
                    )}
                    <button
                        type="button"
                        onClick={onClose}
                        className="ml-auto h-10 rounded-xl px-3.5 text-sm font-semibold text-text/70 transition-colors hover:bg-secondary/60"
                    >
                        Cancelar
                    </button>
                    <button
                        type="submit"
                        form="transaction-form"
                        className="h-10 rounded-xl bg-primary px-5 text-sm font-semibold text-white shadow-sm shadow-primary/30 transition-opacity hover:opacity-90"
                    >
                        Guardar
                    </button>
                </div>
            }
        >
            <form
                id="transaction-form"
                onSubmit={(e) => {
                    e.preventDefault();
                    submit();
                }}
                className="space-y-4"
                noValidate
            >
                {/* Compra / Venta: selector compacto con una píldora que se desliza y cambia de color */}
                <div className="flex items-center justify-between gap-3">
                    <span className={labelClass}>Operación</span>
                    <div className="relative grid w-44 grid-cols-2 rounded-lg bg-secondary/40 p-0.5" role="radiogroup" aria-label="Tipo de operación">
                        <span
                            aria-hidden
                            className={`absolute inset-y-0.5 left-0.5 w-[calc(50%-2px)] rounded-md shadow-sm transition-[transform,background-color] duration-300 ease-smooth
                                ${type === "buy" ? "translate-x-0 bg-positive" : "translate-x-full bg-negative"}`}
                        />
                        {([
                            { value: "buy", label: "Compra" },
                            { value: "sell", label: "Venta" },
                        ] as const).map((option) => (
                            <button
                                key={option.value}
                                type="button"
                                role="radio"
                                aria-checked={type === option.value}
                                onClick={() => setType(option.value)}
                                className={`relative z-10 h-7 rounded-md text-xs font-semibold transition-colors duration-300
                                    ${type === option.value ? "text-white" : "text-text/55 hover:text-text"}`}
                            >
                                {option.label}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Moneda */}
                <div>
                    <FieldLabel>Moneda</FieldLabel>
                    {coin ? (
                        <div className="flex animate-fade items-center gap-3 rounded-xl bg-secondary/40 px-3.5 py-2.5">
                            {coin.logo
                                ? <img decoding="async" src={coin.logo} alt="" className="h-8 w-8 shrink-0 rounded-full" />
                                : <span className="h-8 w-8 shrink-0 rounded-full bg-secondary" />}
                            <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-semibold leading-tight">{coin.name}</p>
                                <p className="text-xs uppercase text-text/50">
                                    {coin.symbol}
                                    {currentPrice !== null && <span className="normal-case"> · {formatPrice(currentPrice)}</span>}
                                </p>
                            </div>
                            {!isEditing && (
                                <button
                                    type="button"
                                    onClick={() => setCoin(null)}
                                    className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-primary transition-colors hover:bg-primary/10"
                                >
                                    Cambiar
                                </button>
                            )}
                        </div>
                    ) : (
                        <div ref={searchRef} className="relative">
                            <label className="flex items-center gap-3 rounded-xl bg-secondary/40 px-3.5 py-2.5 transition-colors focus-within:bg-secondary/60">
                                <HiMagnifyingGlass className="h-4 w-4 shrink-0 text-text/40" />
                                <input
                                    type="text"
                                    value={search}
                                    onChange={(e) => { setSearch(e.target.value); setShowResults(true); }}
                                    onFocus={() => setShowResults(true)}
                                    onKeyDown={(e) => {
                                        // Esc cierra solo el desplegable (no la ventana)
                                        if (e.key === "Escape" && showResults && term.length >= 2) {
                                            e.stopPropagation();
                                            e.nativeEvent.stopImmediatePropagation();
                                            setShowResults(false);
                                        }
                                    }}
                                    placeholder="Busca por símbolo (BTC, ETH…)"
                                    aria-label="Buscar moneda"
                                    aria-expanded={showResults && term.length >= 2}
                                    autoFocus
                                    className="w-full bg-transparent text-sm font-medium outline-none placeholder:text-text/35"
                                />
                                {search && (
                                    <button type="button" onClick={() => setSearch("")} aria-label="Limpiar búsqueda" className="text-text/40 hover:text-text">
                                        <HiXMark className="h-4 w-4" />
                                    </button>
                                )}
                            </label>

                            {/* Resultados: desplegable flotante sobre el resto del formulario (no empuja nada hacia abajo) */}
                            {showResults && term.length >= 2 && (
                                <div className="absolute inset-x-0 top-full z-20 mt-1.5 max-h-72 animate-fade overflow-y-auto overscroll-contain rounded-xl border border-secondary bg-background shadow-[0_16px_40px_-12px_rgb(0_0_0/0.7)]">
                                    {searching && !results ? (
                                        <Loading size="sm" label="Buscando monedas…" />
                                    ) : results && results.length > 0 ? (
                                        <ul className="divide-y divide-secondary/60">
                                            {results.map((result) => (
                                                <li key={result.id}>
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            setCoin(result);
                                                            if (!price && result.quotes?.USD.price) setPrice(String(result.quotes.USD.price));
                                                        }}
                                                        className="flex w-full items-center gap-3 px-3.5 py-2 text-left transition-colors hover:bg-secondary/50"
                                                    >
                                                        {result.logo
                                                            ? <img decoding="async" src={result.logo} alt="" className="h-7 w-7 shrink-0 rounded-full" />
                                                            : <span className="h-7 w-7 shrink-0 rounded-full bg-secondary" />}
                                                        <div className="min-w-0 flex-1">
                                                            <p className="truncate text-sm font-semibold leading-tight">{result.name}</p>
                                                            <p className="text-xs uppercase text-text/50">{result.symbol}</p>
                                                        </div>
                                                    </button>
                                                </li>
                                            ))}
                                        </ul>
                                    ) : (
                                        <p className="px-4 py-4 text-center text-xs text-text/50">No hay monedas con ese símbolo.</p>
                                    )}
                                </div>
                            )}
                        </div>
                    )}
                    {showError("coin") && <p className="mt-1 animate-fade text-xs text-negative">{errors.coin}</p>}
                </div>

                {/* Cantidad y precio (los atajos van junto a la etiqueta para no añadir líneas) */}
                <div className="grid grid-cols-2 gap-3">
                    <div className="min-w-0">
                        <FieldLabel
                            htmlFor="tx-amount"
                            action={type === "sell" && coin && holdings > 0 && (
                                <button type="button" onClick={() => setAmount(String(holdings))} className={shortcutClass} title={`Disponible: ${formatAmount(holdings)}`}>
                                    Todo
                                </button>
                            )}
                        >
                            Cantidad {coin && <span className="uppercase">({coin.symbol})</span>}
                        </FieldLabel>
                        <input
                            id="tx-amount"
                            type="number"
                            inputMode="decimal"
                            min="0"
                            step="any"
                            value={amount}
                            onChange={(e) => setAmount(e.target.value)}
                            placeholder="0"
                            className={fieldClass}
                        />
                        {showError("amount") && <p className="mt-1 animate-fade text-xs text-negative">{errors.amount}</p>}
                    </div>

                    <div className="min-w-0">
                        <FieldLabel
                            htmlFor="tx-price"
                            action={currentPrice !== null && (
                                <button type="button" onClick={() => setPrice(String(currentPrice))} className={shortcutClass}>
                                    Actual
                                </button>
                            )}
                        >
                            Precio ($)
                        </FieldLabel>
                        <input
                            id="tx-price"
                            type="number"
                            inputMode="decimal"
                            min="0"
                            step="any"
                            value={price}
                            onChange={(e) => setPrice(e.target.value)}
                            placeholder="0.00"
                            className={fieldClass}
                        />
                        {showError("price") && <p className="mt-1 animate-fade text-xs text-negative">{errors.price}</p>}
                    </div>
                </div>

                {/* Fecha y total en la misma fila */}
                <div className="grid grid-cols-2 gap-3">
                    <div className="min-w-0">
                        <FieldLabel htmlFor="tx-date">Fecha</FieldLabel>
                        {/* Calendario propio (no el del sistema operativo) */}
                        <DatePicker id="tx-date" value={date} max={today()} onChange={setDate} className={fieldClass} />
                        {showError("date") && <p className="mt-1 animate-fade text-xs text-negative">{errors.date}</p>}
                    </div>

                    <div className="min-w-0">
                        <FieldLabel>{type === "buy" ? "Total invertido" : "Total recibido"}</FieldLabel>
                        <p
                            className={`truncate rounded-xl border border-secondary/70 px-3.5 py-2.5 text-sm font-black tabular-nums
                                ${total ? (type === "buy" ? "text-text" : "text-positive") : "text-text/30"}`}
                        >
                            {/* El total «cuenta» hasta el nuevo valor al cambiar cantidad o precio */}
                            <AnimatedNumber value={total} format={(v) => (v ? formatPrice(v) : "$0.00")} duration={300} />
                        </p>
                    </div>
                </div>

                {/* En ventas: cantidad disponible (sin errores ya se ve el atajo «Todo») */}
                {type === "sell" && coin && (
                    <p className="text-xs text-text/45">
                        Disponible: <span className="font-semibold tabular-nums text-text/70">{formatAmount(holdings)} {coin.symbol}</span>
                    </p>
                )}
            </form>
        </Modal>
    );
}

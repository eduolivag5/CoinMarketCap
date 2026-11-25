import { ReactNode, useCallback, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { HiArrowLeft, HiArrowsRightLeft, HiPlus, HiXMark } from 'react-icons/hi2';
import { Transaction, useTransactionStore } from '../store/transactions';
import TransactionsTable from '../components/Portfolio/TransactionsTable';
import AddTransaction from '../components/Portfolio/AddTransaction';
import PageHeader from '../components/PageHeader';
import AnimatedNumber from '../components/ui/AnimatedNumber';
import { formatPrice } from '../utils';

/** Importe en dólares; los negativos como «−$123» (no «$-123»). */
const formatUsd = (value: number) => `${value < 0 ? "−" : ""}${formatPrice(Math.abs(value))}`;

/** Cifra resumen con el mismo estilo que el resto de tarjetas de la web. */
function StatTile({ label, value, hint }: { label: string; value: ReactNode; hint?: string }) {
    return (
        <div className="flex min-w-0 flex-col justify-between gap-2 rounded-2xl bg-secondary/20 p-4">
            <span className="truncate text-[11px] font-bold uppercase tracking-wider text-text/50">{label}</span>
            <div className="min-w-0">
                <p className="truncate text-lg font-black tracking-tight tabular-nums md:text-xl">{value}</p>
                {hint && <p className="mt-0.5 truncate text-xs text-text/45">{hint}</p>}
            </div>
        </div>
    );
}

export default function Transactions() {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const { transactions } = useTransactionStore();

    // Un único formulario para crear y editar
    const [formOpen, setFormOpen] = useState(false);
    const [editing, setEditing] = useState<Transaction | null>(null);
    const closeForm = useCallback(() => setFormOpen(false), []);

    // Fila recién guardada: se ilumina un instante en la tabla
    const [highlight, setHighlight] = useState<{ id: string; stamp: number } | null>(null);
    const onSaved = useCallback((savedId?: string) => {
        setFormOpen(false);
        if (savedId) setHighlight({ id: savedId, stamp: Date.now() });
    }, []);

    const filtered = useMemo(
        () => (id ? transactions.filter((t) => t.coin.id === Number(id)) : transactions),
        [id, transactions]
    );
    // Moneda del filtro (para mostrarla y preseleccionarla al añadir)
    const filterCoin = id ? transactions.find((t) => t.coin.id === Number(id))?.coin ?? null : null;

    const summary = useMemo(() => {
        let bought = 0, sold = 0, buys = 0, sells = 0;
        for (const t of filtered) {
            const total = Math.abs(t.amount) * t.price;
            if (t.amount < 0) { sold += total; sells++; } else { bought += total; buys++; }
        }
        return { bought, sold, buys, sells, net: bought - sold };
    }, [filtered]);

    const openNew = () => {
        setEditing(null);
        setFormOpen(true);
    };

    const openEdit = (transaction: Transaction) => {
        setEditing(transaction);
        setFormOpen(true);
    };

    return (
        <div className='page-stack'>
            <PageHeader
                icon={<HiArrowsRightLeft />}
                eyebrow="Cartera"
                title="Transacciones"
                leading={
                    <button
                        type="button"
                        onClick={() => navigate('/portfolio')}
                        aria-label="Volver a la cartera"
                        className='-ml-1.5 grid h-8 w-8 shrink-0 place-items-center rounded-full text-text/60 transition-colors hover:bg-secondary/60 hover:text-text md:h-9 md:w-9'
                    >
                        <HiArrowLeft className="h-4 w-4" />
                    </button>
                }
                actions={
                    <button
                        type="button"
                        onClick={openNew}
                        aria-label="Añadir transacción"
                        className='flex h-10 items-center gap-2 rounded-2xl bg-primary px-3 text-sm font-semibold text-white shadow-sm shadow-primary/30 transition-opacity hover:opacity-90 md:px-4'
                    >
                        <HiPlus className="h-4 w-4" />
                        <span className='hidden md:inline'>Añadir transacción</span>
                    </button>
                }
            />

            {/* Filtro activo por moneda (al entrar desde una fila de la cartera) */}
            {filterCoin && (
                <div className="flex items-center gap-2">
                    <span className="text-xs text-text/50">Mostrando</span>
                    <Link
                        to="/transactions"
                        className="group flex items-center gap-2 rounded-full bg-secondary/50 py-1 pl-1 pr-2.5 text-xs font-semibold transition-colors hover:bg-secondary"
                        aria-label={`Quitar filtro de ${filterCoin.name}`}
                    >
                        {filterCoin.logo && <img decoding="async" src={filterCoin.logo} alt="" className="h-5 w-5 rounded-full" />}
                        {filterCoin.name}
                        <HiXMark className="h-3.5 w-3.5 text-text/50 transition-colors group-hover:text-text" />
                    </Link>
                </div>
            )}

            {/* Resumen */}
            {filtered.length > 0 && (
                <section className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4" aria-label="Resumen de operaciones">
                    <StatTile
                        label="Operaciones"
                        value={<AnimatedNumber value={filtered.length} format={(v) => Math.round(v).toLocaleString('es-ES')} />}
                        hint={`${summary.buys} compras · ${summary.sells} ventas`}
                    />
                    {/* Las cifras «cuentan» hasta su nuevo valor al añadir, editar o eliminar */}
                    <StatTile label="Total comprado" value={<AnimatedNumber value={summary.bought} format={formatUsd} />} />
                    <StatTile label="Total vendido" value={<AnimatedNumber value={summary.sold} format={formatUsd} />} />
                    <StatTile
                        label="Inversión neta"
                        value={<AnimatedNumber value={summary.net} format={formatUsd} />}
                        hint="Comprado − vendido"
                    />
                </section>
            )}

            <TransactionsTable transactions={filtered} onEdit={openEdit} highlight={highlight} />

            <AddTransaction
                isOpen={formOpen}
                onClose={closeForm}
                onConfirm={onSaved}
                transaction={editing}
                defaultCoin={editing ? null : filterCoin}
            />
        </div>
    );
}

import { useCallback, useState } from "react";
import { Link } from "react-router-dom";
import { HiArrowsRightLeft, HiOutlineWallet, HiPlus, HiWallet } from "react-icons/hi2";
import PageHeader from "../components/PageHeader";
import PortfolioSummary from "../components/Portfolio/PortfolioSummary";
import PortfolioTable from "../components/Portfolio/PortfolioTable";
import AddTransaction from "../components/Portfolio/AddTransaction";
import { usePortfolio } from "../hooks/usePortfolio";

export default function Portfolio() {
    const { positions, totals, hasTransactions } = usePortfolio();

    const [formOpen, setFormOpen] = useState(false);
    const closeForm = useCallback(() => setFormOpen(false), []);
    const openForm = () => setFormOpen(true);

    return (
        <div className="space-y-6 md:space-y-8">
            <PageHeader
                icon={<HiWallet />}
                eyebrow="Gestión de activos"
                title="Cartera"
                actions={
                    <>
                        <Link
                            to="/transactions"
                            aria-label="Ver transacciones"
                            className="flex h-10 items-center gap-2 rounded-2xl bg-secondary/40 px-3 text-sm font-semibold transition-colors hover:bg-secondary/70 md:px-4"
                        >
                            <HiArrowsRightLeft className="h-4 w-4 text-primary" />
                            <span className="hidden md:inline">Transacciones</span>
                        </Link>
                        <button
                            type="button"
                            onClick={openForm}
                            aria-label="Añadir transacción"
                            className="flex h-10 items-center gap-2 rounded-2xl bg-primary px-3 text-sm font-semibold text-white shadow-sm shadow-primary/30 transition-opacity hover:opacity-90 md:px-4"
                        >
                            <HiPlus className="h-4 w-4" />
                            <span className="hidden md:inline">Añadir</span>
                        </button>
                    </>
                }
            />

            {!hasTransactions || positions.length === 0 ? (
                // Sin posiciones abiertas: invitación a registrar la primera operación
                <div className="flex flex-col items-center justify-center space-y-4 rounded-3xl bg-secondary/20 p-10 text-center md:p-14">
                    <div className="grid h-16 w-16 place-items-center rounded-2xl bg-primary/10 text-primary">
                        <HiOutlineWallet className="h-8 w-8" />
                    </div>
                    <div className="max-w-sm space-y-1">
                        <h2 className="text-lg font-bold">{hasTransactions ? "No tienes posiciones abiertas" : "Tu cartera está vacía"}</h2>
                        <p className="text-sm text-text/60">
                            {hasTransactions
                                ? "Has vendido todo lo que tenías. Registra una nueva compra para volver a seguir tus activos."
                                : "Registra tus compras y ventas para seguir el valor de tus activos y tu rentabilidad."}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={openForm}
                        className="flex h-10 items-center gap-2 rounded-2xl bg-primary px-5 text-sm font-semibold text-white shadow-sm shadow-primary/30 transition-opacity hover:opacity-90"
                    >
                        <HiPlus className="h-4 w-4" />
                        Añadir transacción
                    </button>
                </div>
            ) : (
                <>
                    <PortfolioSummary positions={positions} totals={totals} />

                    <section aria-labelledby="positions-title" className="space-y-3">
                        <h2 id="positions-title" className="text-lg font-bold tracking-tight">Activos</h2>
                        <PortfolioTable positions={positions} />
                    </section>
                </>
            )}

            <AddTransaction isOpen={formOpen} onClose={closeForm} />
        </div>
    );
}

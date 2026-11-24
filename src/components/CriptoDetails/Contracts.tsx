import { useEffect, useState } from "react";
import { HiCheck, HiOutlineClipboardDocument } from "react-icons/hi2";
import type { CoinContractType } from "../../types";

/** 0x1234567890abcdef… → 0x1234…cdef (solo en móvil; en escritorio se ve entera si cabe). */
const shorten = (address: string) => (address.length > 16 ? `${address.slice(0, 8)}…${address.slice(-6)}` : address);

/** Contratos del token en cada red, con botón para copiar la dirección y animación de confirmación. */
export default function Contracts({ contracts }: { contracts: CoinContractType[] }) {
    // `id` cambia en cada copia: así la animación se repite aunque se copie la misma dirección dos veces
    const [copied, setCopied] = useState<{ address: string; id: number } | null>(null);

    // La confirmación desaparece sola a los 2 s
    useEffect(() => {
        if (!copied) return;
        const timer = setTimeout(() => setCopied(null), 2000);
        return () => clearTimeout(timer);
    }, [copied]);

    const copy = (address: string) => {
        navigator.clipboard.writeText(address)
            .then(() => setCopied({ address, id: Date.now() }))
            .catch((err) => console.error("No se pudo copiar la dirección:", err));
    };

    return (
        <ul className="divide-y divide-secondary/70 border-y border-secondary/70">
            {contracts.map((contract) => {
                const isCopied = copied?.address === contract.contract_address;
                return (
                    <li
                        // Al copiar, la fila se remonta con la animación de destello verde
                        key={`${contract.platform.name}-${contract.contract_address}-${isCopied ? copied!.id : "idle"}`}
                        className={`flex items-center gap-3 py-3 ${isCopied ? "animate-row-flash" : ""}`}
                    >
                        <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold">{contract.platform.name}</p>
                            <p className="mt-0.5 font-mono text-xs text-text/55" title={contract.contract_address}>
                                <span className="md:hidden">{shorten(contract.contract_address)}</span>
                                <span className="hidden break-all md:inline">{contract.contract_address}</span>
                            </p>
                        </div>

                        <div className="relative shrink-0">
                            {/* Aviso flotante «¡Copiado!» */}
                            {isCopied && (
                                <span
                                    role="status"
                                    className="pointer-events-none absolute -top-9 left-1/2 z-10 animate-toast whitespace-nowrap rounded-lg bg-positive px-2.5 py-1 text-[11px] font-bold text-background shadow-lg"
                                >
                                    ¡Copiado!
                                    <span className="absolute left-1/2 top-full -translate-x-1/2 border-4 border-transparent border-t-positive" />
                                </span>
                            )}

                            <button
                                type="button"
                                onClick={() => copy(contract.contract_address)}
                                aria-label={isCopied ? "Dirección copiada" : `Copiar dirección en ${contract.platform.name}`}
                                className={`flex h-9 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold transition-colors
                                    ${isCopied
                                        ? "animate-pop bg-positive/15 text-positive"
                                        : "bg-secondary/60 text-text/70 hover:bg-secondary hover:text-text active:scale-95"}`}
                            >
                                {isCopied
                                    // El ✓ se dibuja trazo a trazo
                                    ? <HiCheck className="h-4 w-4 [&_path]:animate-draw [&_path]:[stroke-dasharray:24]" strokeWidth={2.5} />
                                    : <HiOutlineClipboardDocument className="h-4 w-4" />}
                                <span className="hidden sm:inline">{isCopied ? "Copiado" : "Copiar"}</span>
                            </button>
                        </div>
                    </li>
                );
            })}
        </ul>
    );
}

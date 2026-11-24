import { ReactNode, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { HiXMark } from "react-icons/hi2";

interface ModalProps {
    open: boolean;
    onClose: () => void;
    title: string;
    description?: string;
    children: ReactNode;
    /** Zona fija inferior (botones de acción). */
    footer?: ReactNode;
}

/**
 * Ventana modal de la web.
 * - Escritorio: panel lateral que entra desde la derecha y ocupa toda la altura (pie siempre visible).
 * - Móvil: panel que sube desde abajo.
 * - Fondo oscurecido y desenfocado; animación de entrada y salida (se desmonta al terminar de cerrarse).
 * - Cierra con Esc, la X o pulsando fuera, y bloquea el scroll de la página mientras está abierta.
 */
export default function Modal({ open, onClose, title, description, children, footer }: ModalProps) {
    // Montada mientras está abierta y durante la animación de salida
    const [mounted, setMounted] = useState(open);

    // Entrada: animaciones CSS que se reproducen siempre al montarse (al crear y al editar, cargue lo que cargue).
    // Salida: se reproduce la animación inversa y se desmonta al terminar.
    useEffect(() => {
        if (open) {
            setMounted(true);
            return;
        }
        const timer = setTimeout(() => setMounted(false), 260);
        return () => clearTimeout(timer);
    }, [open]);

    const closing = mounted && !open;

    // Bloquear el scroll de fondo y cerrar con Esc
    useEffect(() => {
        if (!open) return;
        const previous = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        const onKeyDown = (e: KeyboardEvent) => e.key === "Escape" && onClose();
        window.addEventListener("keydown", onKeyDown);
        return () => {
            document.body.style.overflow = previous;
            window.removeEventListener("keydown", onKeyDown);
        };
    }, [open, onClose]);

    // El primer render con open=true ya monta la ventana (sin esperar al efecto)
    if (!mounted && !open) return null;

    return createPortal(
        <div
            className={`fixed inset-0 z-[60] flex items-end justify-center md:items-stretch md:justify-end ${closing ? "pointer-events-none" : ""}`}
            role="dialog"
            aria-modal="true"
            aria-label={title}
        >
            {/* Fondo */}
            <div
                onClick={onClose}
                className={`absolute inset-0 bg-black/60 backdrop-blur-sm ${closing ? "animate-fade-out" : "animate-fade"}`}
            />

            {/*
              Panel: sube desde abajo en móvil.
              En escritorio entra desde la derecha, ocupa todo el alto y queda pegado al borde de la pantalla
              (sin margen; solo se redondean las esquinas del lado de la página).
            */}
            <div
                className={`relative flex max-h-[94dvh] w-full flex-col rounded-t-3xl border border-secondary/70 bg-background shadow-[0_24px_60px_-12px_rgb(0_0_0/0.6)]
                    md:h-full md:max-h-none md:w-[440px] md:rounded-none md:rounded-l-3xl md:border-y-0 md:border-r-0 md:shadow-[-24px_0_60px_-12px_rgb(0_0_0/0.6)]
                    ${closing ? "animate-sheet-out md:animate-drawer-out" : "animate-sheet-in md:animate-drawer-in"}`}
            >
                {/* Asa (solo móvil) */}
                <div className="flex justify-center pt-2.5 md:hidden">
                    <span className="h-1 w-10 rounded-full bg-text/20" />
                </div>

                <div className="flex items-start justify-between gap-4 px-5 pb-1 pt-2 md:px-6 md:pb-2 md:pt-6">
                    <div>
                        <h2 className="text-lg font-bold tracking-tight">{title}</h2>
                        {description && <p className="mt-0.5 hidden text-sm text-text/50 md:block">{description}</p>}
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Cerrar"
                        className="-mr-1.5 -mt-1 grid h-9 w-9 shrink-0 place-items-center rounded-full text-text/60 transition-colors hover:bg-secondary/60 hover:text-text"
                    >
                        <HiXMark className="h-5 w-5" />
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-3 md:px-6 md:py-4">{children}</div>

                {footer && (
                    <div className="border-t border-secondary/70 px-5 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 md:px-6 md:pb-6 md:pt-4">
                        {footer}
                    </div>
                )}
            </div>
        </div>,
        document.body
    );
}

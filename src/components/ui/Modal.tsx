import { ReactNode, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { HiArrowLeft, HiXMark } from "react-icons/hi2";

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
 * Ventana de la web.
 * - Móvil y tablet: pantalla completa, como una pantalla nueva (entra desde la derecha, flecha «atrás»).
 * - Escritorio (lg): panel lateral pegado al borde derecho, a toda la altura, sobre la página oscurecida.
 * - Animación de entrada y salida (se desmonta al terminar de cerrarse).
 * - Cierra con Esc, el botón de cerrar/atrás o pulsando fuera (escritorio), y bloquea el scroll de la página.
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
            className={`fixed inset-0 z-[60] flex justify-end ${closing ? "pointer-events-none" : ""}`}
            role="dialog"
            aria-modal="true"
            aria-label={title}
        >
            {/* Fondo oscurecido (solo escritorio: en móvil y tablet la ventana ocupa toda la pantalla) */}
            <div
                onClick={onClose}
                className={`absolute inset-0 hidden bg-black/60 backdrop-blur-sm lg:block ${closing ? "animate-fade-out" : "animate-fade"}`}
            />

            {/* Panel: pantalla completa en móvil/tablet; panel lateral pegado al borde en escritorio. Entra desde la derecha. */}
            <div
                className={`relative flex h-full w-full flex-col bg-background pt-[env(safe-area-inset-top)]
                    lg:w-[440px] lg:rounded-l-3xl lg:border-l lg:border-secondary/70 lg:pt-0 lg:shadow-[-24px_0_60px_-12px_rgb(0_0_0/0.6)]
                    ${closing ? "animate-drawer-out" : "animate-drawer-in"}`}
            >
                {/* Cabecera. Móvil/tablet: «atrás» + título, como una pantalla de app. Escritorio: título + cerrar. */}
                <div className="flex items-center gap-2 border-b border-secondary/70 px-3 py-2.5 lg:items-start lg:justify-between lg:gap-4 lg:border-b-0 lg:px-6 lg:pb-2 lg:pt-6">
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Volver"
                        className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-text/70 transition-colors hover:bg-secondary/60 hover:text-text lg:hidden"
                    >
                        <HiArrowLeft className="h-5 w-5" />
                    </button>
                    <div className="min-w-0">
                        <h2 className="truncate text-lg font-bold tracking-tight">{title}</h2>
                        {description && <p className="mt-0.5 hidden text-sm text-text/50 lg:block">{description}</p>}
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Cerrar"
                        className="-mr-1.5 -mt-1 hidden h-9 w-9 shrink-0 place-items-center rounded-full text-text/60 transition-colors hover:bg-secondary/60 hover:text-text lg:grid"
                    >
                        <HiXMark className="h-5 w-5" />
                    </button>
                </div>

                {/* Contenido (centrado y con ancho cómodo en tablet) */}
                <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-5 lg:px-6 lg:py-4">
                    <div className="mx-auto w-full max-w-lg lg:max-w-none">{children}</div>
                </div>

                {footer && (
                    <div className="border-t border-secondary/70 px-5 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 lg:px-6 lg:pb-6 lg:pt-4">
                        <div className="mx-auto w-full max-w-lg lg:max-w-none">{footer}</div>
                    </div>
                )}
            </div>
        </div>,
        document.body
    );
}

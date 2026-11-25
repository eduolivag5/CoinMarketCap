import { ReactNode, useEffect, useRef } from 'react';

interface PageHeaderProps {
    /** Icono asociado a la página (el mismo que en la navbar). */
    icon: ReactNode;
    title: ReactNode;
    /** Contexto breve sobre el título (solo desde tablet; en móvil se omite para no recargar). */
    eyebrow?: ReactNode;
    /** Línea descriptiva bajo el título. */
    description?: ReactNode;
    /** Contenido a la derecha: botones, contadores… */
    actions?: ReactNode;
    /** Elemento antes del icono (p. ej. botón de volver). */
    leading?: ReactNode;
}

/** Variable CSS con la altura de la cabecera fija: la usan otras barras fijas (SectionNav) y los scroll-margin. */
export const PAGE_HEADER_HEIGHT_VAR = '--page-header-h';

/**
 * Cabecera común a todas las páginas.
 * Móvil: compacta, una línea de título con su icono y, como mucho, una descripción corta.
 * Desde md: algo más de aire y el texto de contexto encima del título.
 *
 * Se queda anclada arriba al hacer scroll (arriba del todo en móvil, bajo la navbar en escritorio),
 * con fondo translúcido y un degradado debajo (solo tras hacer scroll) para que el contenido se funda al pasar por debajo.
 */
export default function PageHeader({ icon, title, eyebrow, description, actions, leading }: PageHeaderProps) {
    const ref = useRef<HTMLElement>(null);

    // Publica su altura (cambia con el breakpoint o si hay descripción) para que lo que se ancle debajo sepa dónde
    useEffect(() => {
        const el = ref.current;
        if (!el) return;
        const root = document.documentElement;
        const observer = new ResizeObserver(() => root.style.setProperty(PAGE_HEADER_HEIGHT_VAR, `${el.offsetHeight}px`));
        observer.observe(el);
        return () => {
            observer.disconnect();
            root.style.removeProperty(PAGE_HEADER_HEIGHT_VAR);
        };
    }, []);

    // Fundido inferior solo tras hacer scroll. Se escribe en el DOM (atributo), sin re-render de React en cada scroll
    useEffect(() => {
        const el = ref.current;
        if (!el) return;
        let frame = 0;
        const update = () => {
            frame = 0;
            el.toggleAttribute('data-stuck', window.scrollY > 4);
        };
        const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
        update();
        window.addEventListener('scroll', onScroll, { passive: true });
        return () => {
            window.removeEventListener('scroll', onScroll);
            cancelAnimationFrame(frame);
        };
    }, []);

    return (
        <header
            ref={ref}
            // Márgenes negativos: llega hasta los bordes (arriba y a los lados) para tapar bien lo que pasa por debajo
            className="group sticky top-0 z-40 -mx-4 -mt-[calc(1rem+env(safe-area-inset-top))] flex transform-gpu items-center justify-between gap-3
                bg-background/90 px-4 pb-3 pt-[calc(0.75rem+env(safe-area-inset-top))] backdrop-blur-md backdrop-saturate-150
                md:top-16 md:-mx-8 md:-mt-8 md:px-8 md:pb-4 md:pt-6"
        >
            {/*
              Fundido bajo la cabecera: el contenido que sube se desvanece poco a poco en vez de cortarse en seco.
              Solo aparece tras hacer scroll; anima opacidad (barato para la GPU) y no captura clics.
            */}
            <span
                aria-hidden
                className="pointer-events-none absolute inset-x-0 top-full h-8 bg-gradient-to-b from-background/90 via-background/50 to-transparent
                    opacity-0 transition-opacity duration-300 group-data-[stuck]:opacity-100 md:h-10"
            />
            <div className="flex min-w-0 items-center gap-2.5 md:gap-3.5">
                {leading}
                <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-primary/10 text-lg text-primary md:h-11 md:w-11 md:rounded-2xl md:text-xl">
                    {icon}
                </div>
                <div className="min-w-0">
                    {eyebrow && (
                        <p className="hidden truncate text-xs font-medium text-text/45 md:block">{eyebrow}</p>
                    )}
                    <h1 className="truncate text-xl font-bold leading-tight tracking-tight md:text-[28px]">{title}</h1>
                    {description && (
                        <p className="mt-0.5 truncate text-xs text-text/55 md:text-sm">{description}</p>
                    )}
                </div>
            </div>
            {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
        </header>
    );
}

import { ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { useActiveIndicator } from './Navbar/useActiveIndicator';
import { PAGE_HEADER_HEIGHT_VAR } from './PageHeader';

export interface SectionNavItem {
    /** id del elemento de la página al que lleva. */
    id: string;
    label: string;
    icon?: ReactNode;
}

/** Margen superior (px) a partir del cual una sección se considera «actual»: barras fijas + respiro (sin contar la cabecera). */
const ACTIVE_OFFSET = { mobile: 96, desktop: 160 };

/** Altura actual de la cabecera de página fija (la publica PageHeader en una variable CSS). */
const headerHeight = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue(PAGE_HEADER_HEIGHT_VAR)) || 0;

/**
 * Navegación interna de una página («ir a sección»).
 * - Se queda fija al hacer scroll, justo debajo de la cabecera de página (y de la navbar en escritorio).
 * - Resalta la sección visible con la misma píldora deslizante de la navbar.
 * - Al pulsar, desplaza suavemente hasta la sección (las secciones llevan scroll-margin para no quedar tapadas).
 */
export default function SectionNav({ items, label = 'Secciones de la página' }: { items: SectionNavItem[]; label?: string }) {
    const [activeId, setActiveId] = useState(items[0]?.id);
    const activeIndex = Math.max(0, items.findIndex((i) => i.id === activeId));
    const { containerRef, setItemRef, indicatorStyle, indicatorTransition } = useActiveIndicator(activeIndex);
    // Mientras dura el scroll provocado por un clic, no se recalcula la sección (evita parpadeos)
    const lockUntil = useRef(0);
    const buttonRefs = useRef<(HTMLButtonElement | null)[]>([]);
    const navRef = useRef<HTMLElement>(null);
    const barRef = useRef<HTMLDivElement>(null);

    // ¿Está ya pegada arriba? Activa su fundido inferior (atributo en el DOM, sin re-render en cada scroll)
    useEffect(() => {
        const bar = barRef.current;
        if (!bar) return;
        let frame = 0;
        const update = () => {
            frame = 0;
            const stickyTop = parseFloat(getComputedStyle(bar).top) || 0;
            bar.toggleAttribute('data-stuck', window.scrollY > 4 && bar.getBoundingClientRect().top <= stickyTop + 1);
        };
        const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
        update();
        window.addEventListener('scroll', onScroll, { passive: true });
        window.addEventListener('resize', onScroll);
        return () => {
            window.removeEventListener('scroll', onScroll);
            window.removeEventListener('resize', onScroll);
            cancelAnimationFrame(frame);
        };
    }, []);

    // Sección actual según el scroll
    useEffect(() => {
        let frame = 0;

        const update = () => {
            frame = 0;
            if (Date.now() < lockUntil.current) return;

            const offset = (window.matchMedia('(min-width: 768px)').matches ? ACTIVE_OFFSET.desktop : ACTIVE_OFFSET.mobile) + headerHeight();
            const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;

            let current = items[0]?.id;
            if (atBottom) {
                current = items[items.length - 1]?.id;
            } else {
                for (const item of items) {
                    const el = document.getElementById(item.id);
                    if (el && el.getBoundingClientRect().top - offset <= 0) current = item.id;
                }
            }
            setActiveId(current);
        };

        const onScroll = () => {
            if (!frame) frame = requestAnimationFrame(update);
        };

        update();
        window.addEventListener('scroll', onScroll, { passive: true });
        window.addEventListener('resize', onScroll);
        return () => {
            window.removeEventListener('scroll', onScroll);
            window.removeEventListener('resize', onScroll);
            cancelAnimationFrame(frame);
        };
    }, [items]);

    // En móvil, si la barra no cabe, mantener visible la pestaña activa.
    // Se desplaza solo la barra (no scrollIntoView, que en iOS puede cortar la inercia del scroll de la página).
    useEffect(() => {
        const nav = navRef.current;
        const button = buttonRefs.current[activeIndex];
        if (!nav || !button || nav.scrollWidth <= nav.clientWidth) return;
        const left = button.offsetLeft - (nav.clientWidth - button.offsetWidth) / 2;
        nav.scrollTo({ left: Math.max(0, left), behavior: 'smooth' });
    }, [activeIndex]);

    const goTo = useCallback((id: string) => {
        const el = document.getElementById(id);
        if (!el) return;
        setActiveId(id);
        lockUntil.current = Date.now() + 800;
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, []);

    return (
        <div
            ref={barRef}
            // z-40 como la cabecera: al ir después en el DOM se pinta encima del fundido de la cabecera
            className="group sticky top-[var(--page-header-h,0px)] z-40 -mx-4 transform-gpu bg-background/90 px-4 py-2 backdrop-blur-md backdrop-saturate-150
                md:top-[calc(4rem+var(--page-header-h,0px))] md:-mx-8 md:px-8"
        >
            {/* Fundido inferior (el mismo que el de la cabecera de página), solo cuando la barra ya está fija */}
            <span
                aria-hidden
                className="pointer-events-none absolute inset-x-0 top-full h-8 bg-gradient-to-b from-background/90 via-background/50 to-transparent
                    opacity-0 transition-opacity duration-300 group-data-[stuck]:opacity-100 md:h-10"
            />
            <nav ref={navRef} aria-label={label} className="no-scrollbar overflow-x-auto overflow-y-hidden">
                <div ref={containerRef} className="relative inline-flex min-w-full rounded-2xl bg-secondary/40 p-1 md:min-w-0">
                    <span
                        aria-hidden
                        className={`absolute inset-y-1 left-0 rounded-xl bg-background shadow-sm ${indicatorTransition}`}
                        style={indicatorStyle}
                    />
                    {items.map((item, i) => {
                        const active = i === activeIndex;
                        return (
                            <button
                                key={item.id}
                                ref={(el) => {
                                    setItemRef(i)(el);
                                    buttonRefs.current[i] = el;
                                }}
                                type="button"
                                onClick={() => goTo(item.id)}
                                aria-current={active ? 'location' : undefined}
                                className={`relative z-10 flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-2
                                    text-xs font-semibold transition-colors md:flex-none md:px-4
                                    ${active ? 'text-text' : 'text-text/55 hover:text-text'}`}
                            >
                                {item.icon && (
                                    <span className={`hidden text-[15px] transition-colors md:inline ${active ? 'text-primary' : ''}`}>{item.icon}</span>
                                )}
                                {item.label}
                            </button>
                        );
                    })}
                </div>
            </nav>
        </div>
    );
}

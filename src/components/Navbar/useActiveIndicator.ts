import { CSSProperties, useLayoutEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';

export interface NavRoute {
  href: string;
  text: string;
  icon: JSX.Element;
  /** Icono cuando la sección está activa (versión rellena). */
  activeIcon?: JSX.Element;
}

/** Una ruta está activa si coincide exactamente o es una subruta (salvo '/'). */
export function matchRoute(pathname: string, href: string) {
  if (href === '/') return pathname === '/';
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** Rutas sin enlace propio que deben resaltar otra sección de la navbar. */
const ALIASES: Record<string, string> = {
  '/transactions': '/portfolio',
};

export function useActiveRoute(routes: NavRoute[]) {
  const { pathname } = useLocation();
  const aliased = Object.entries(ALIASES).find(([from]) => matchRoute(pathname, from))?.[1];
  const target = aliased ?? pathname;
  return routes.findIndex((r) => matchRoute(target, r.href));
}

interface IndicatorStyle {
  left: number;
  width: number;
  visible: boolean;
}

/**
 * Mide el enlace activo dentro del contenedor y devuelve la posición
 * de una "píldora" que se desliza suavemente entre enlaces.
 */
export function useActiveIndicator(activeIndex: number) {
  const containerRef = useRef<HTMLDivElement & HTMLElement>(null);
  const itemRefs = useRef<(HTMLElement | null)[]>([]);
  const [style, setStyle] = useState<IndicatorStyle>({ left: 0, width: 0, visible: false });
  const [ready, setReady] = useState(false);

  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const measure = () => {
      const el = activeIndex >= 0 ? itemRefs.current[activeIndex] : null;
      if (!el) {
        setStyle((s) => ({ ...s, visible: false }));
        return;
      }
      setStyle({ left: el.offsetLeft, width: el.offsetWidth, visible: true });
    };

    measure();
    // Activa las transiciones solo después de la primera medición (evita que "vuele" al cargar)
    const raf = requestAnimationFrame(() => setReady(true));

    const observer = new ResizeObserver(measure);
    observer.observe(container);
    itemRefs.current.forEach((el) => el && observer.observe(el));

    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
    };
  }, [activeIndex]);

  const setItemRef = (index: number) => (el: HTMLElement | null) => {
    itemRefs.current[index] = el;
  };

  /**
   * Estilo listo para la píldora: la posición se anima con `transform` (en la GPU, sin recalcular la página)
   * y no con `left`. La píldora debe ir con `absolute left-0`.
   */
  const indicatorStyle: CSSProperties = {
    transform: `translate3d(${style.left}px, 0, 0)`,
    width: style.width,
    opacity: style.visible ? 1 : 0,
  };
  /** Transición de la píldora (solo tras la primera medición, para que no «vuele» al cargar). */
  const indicatorTransition = ready ? "transition-[transform,width,opacity] duration-300 ease-smooth will-change-transform" : "";

  return { containerRef, setItemRef, style, ready, indicatorStyle, indicatorTransition };
}

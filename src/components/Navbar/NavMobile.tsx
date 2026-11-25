import { Link } from 'react-router-dom';
import { MOBILE_ROUTES } from './routes';
import { useActiveIndicator, useActiveRoute } from './useActiveIndicator';

/** Ancho de la píldora que resalta el icono activo (px). */
const PILL_WIDTH = 56;

/**
 * Barra de navegación inferior (solo móvil).
 * Pegada al borde como en las apps nativas, respeta el área segura del iPhone
 * y resalta la sección activa con una píldora que se desliza tras el icono.
 */
export default function NavMobile() {
  const activeIndex = useActiveRoute(MOBILE_ROUTES);
  const { containerRef, setItemRef, style, ready } = useActiveIndicator(activeIndex);

  // La píldora se centra sobre el elemento activo, con ancho fijo
  const pillLeft = style.left + style.width / 2 - PILL_WIDTH / 2;

  return (
    <nav
      aria-label="Principal"
      // transform-gpu: capa propia en la GPU (la página se desplaza por debajo sin repintar la barra)
      className="fixed inset-x-0 bottom-0 z-50 transform-gpu border-t border-secondary bg-background/90
        pb-[env(safe-area-inset-bottom)] backdrop-blur-md backdrop-saturate-150 md:hidden"
    >
      <div ref={containerRef} className="relative mx-auto flex max-w-md items-stretch px-1">
        {/* Píldora de ancho fijo: se mueve solo con transform (GPU) */}
        <span
          aria-hidden
          className={`absolute left-0 top-2 h-8 rounded-full bg-primary/15
            ${ready ? 'transition-[transform,opacity] duration-300 ease-smooth will-change-transform' : ''}`}
          style={{ transform: `translate3d(${pillLeft}px, 0, 0)`, width: PILL_WIDTH, opacity: style.visible ? 1 : 0 }}
        />
        {MOBILE_ROUTES.map((route, i) => {
          const isActive = i === activeIndex;
          return (
            <Link
              key={route.href}
              ref={setItemRef(i)}
              to={route.href}
              aria-current={isActive ? 'page' : undefined}
              className="relative z-10 flex flex-1 flex-col items-center gap-1 pb-2 pt-2 transition-transform duration-150 active:scale-95"
            >
              <span
                className={`grid h-8 w-14 place-items-center text-[22px] transition-colors duration-200
                  ${isActive ? 'text-primary' : 'text-text/55'}`}
              >
                {isActive ? route.activeIcon ?? route.icon : route.icon}
              </span>
              <span
                className={`text-[11px] leading-none transition-colors duration-200
                  ${isActive ? 'font-semibold text-text' : 'font-medium text-text/55'}`}
              >
                {route.text}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

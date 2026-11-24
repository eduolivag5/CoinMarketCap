import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import SearchButton from './SearchButton';
import { NAV_ROUTES } from './routes';
import { useActiveIndicator, useActiveRoute } from './useActiveIndicator';
import { useSearchShortcut } from './useSearchShortcut';

/** true cuando ya no estamos arriba del todo → la cabecera muestra fondo y borde. */
function useScrolled(threshold = 8) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      setScrolled(window.scrollY > threshold);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(frame);
    };
  }, [threshold]);

  return scrolled;
}

export default function Navbar() {
  const scrolled = useScrolled();
  const activeIndex = useActiveRoute(NAV_ROUTES);
  const { containerRef, setItemRef, style, ready } = useActiveIndicator(activeIndex);
  useSearchShortcut();

  return (
    // Solo desde md: en móvil la navegación vive en la barra inferior (con el logo) y no hace falta cabecera
    <header
      className={`sticky top-0 z-50 hidden w-full border-b backdrop-blur-xl backdrop-saturate-150 md:block
        transition-[background-color,border-color,box-shadow] duration-300
        ${scrolled
          ? 'border-secondary bg-background/80 shadow-[0_1px_12px_-6px_rgb(0_0_0/0.15)]'
          : 'border-transparent bg-background/0'}`}
    >
      {/* logo | navegación centrada | acciones */}
      <div className="page-container grid h-16 grid-cols-[1fr_auto_1fr] items-center gap-4">
        <Link to="/" aria-label="Inicio" className="shrink-0 justify-self-start transition-opacity hover:opacity-80">
          <img src="/coinmarketcap_2.svg" alt="CoinMarketCap" className="h-7 w-auto" />
        </Link>

        {/* Navegación de escritorio/tablet: iconos en md, iconos + texto en lg */}
        <nav
          ref={containerRef}
          aria-label="Principal"
          className="relative flex items-center gap-0.5 rounded-full bg-secondary/30 p-1"
        >
          <span
            aria-hidden
            className={`absolute inset-y-1 rounded-full bg-background shadow-sm
              ${ready ? 'transition-[left,width,opacity] duration-300 ease-smooth' : ''}`}
            style={{ left: style.left, width: style.width, opacity: style.visible ? 1 : 0 }}
          />
          {NAV_ROUTES.map((route, i) => {
            const isActive = i === activeIndex;
            return (
              <Link
                key={route.href}
                ref={setItemRef(i)}
                to={route.href}
                title={route.text}
                aria-current={isActive ? 'page' : undefined}
                className={`relative z-10 flex items-center gap-2 rounded-full px-3 py-1.5 text-[13px] font-medium
                  transition-colors duration-200 lg:px-3.5
                  ${isActive ? 'text-text' : 'text-text/55 hover:text-text'}`}
              >
                <span className={`text-base transition-colors duration-200 ${isActive ? 'text-primary' : ''}`}>
                  {isActive ? route.activeIcon ?? route.icon : route.icon}
                </span>
                <span className="hidden lg:inline">{route.text}</span>
              </Link>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-1 justify-self-end">
          <div className="hidden lg:block"><SearchButton variant="field" /></div>
          {/* Tablet: solo la lupa */}
          <div className="lg:hidden"><SearchButton variant="icon" /></div>
        </div>
      </div>
    </header>
  );
}

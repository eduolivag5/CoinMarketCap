import {
    HiChartBar, HiHome, HiMagnifyingGlass, HiOutlineChartBar, HiOutlineHome, HiOutlineMagnifyingGlass,
    HiOutlineSquares2X2, HiOutlineStar, HiOutlineWallet, HiSquares2X2, HiStar, HiWallet,
} from 'react-icons/hi2';
import { NavRoute } from './useActiveIndicator';

/*
 * Rutas de la navegación principal.
 * Una sola familia de iconos (Heroicons): contorno si la sección está inactiva, relleno si está activa.
 */

/** Escritorio/tablet. «Buscar» no está aquí: tiene su propio campo/lupa en la cabecera. */
export const NAV_ROUTES: NavRoute[] = [
    { href: '/', text: 'Inicio', icon: <HiOutlineHome />, activeIcon: <HiHome /> },
    { href: '/global-metrics', text: 'Métricas', icon: <HiOutlineChartBar />, activeIcon: <HiChartBar /> },
    { href: '/categories', text: 'Categorías', icon: <HiOutlineSquares2X2 />, activeIcon: <HiSquares2X2 /> },
    { href: '/watchlist', text: 'Favoritos', icon: <HiOutlineStar />, activeIcon: <HiStar /> },
    { href: '/portfolio', text: 'Cartera', icon: <HiOutlineWallet />, activeIcon: <HiWallet /> },
];

/**
 * Barra inferior de móvil: «Buscar» ocupa el sitio de «Favoritos»
 * (los favoritos se filtran desde el interruptor junto al buscador del Home).
 */
export const MOBILE_ROUTES: NavRoute[] = [
    // Inicio con el logo de CoinMarketCap (mismo icono activo e inactivo: cambia solo el color)
    { href: '/', text: 'Inicio', icon: <span className="cmc-logo-icon" aria-hidden /> },
    { href: '/global-metrics', text: 'Métricas', icon: <HiOutlineChartBar />, activeIcon: <HiChartBar /> },
    { href: '/categories', text: 'Categorías', icon: <HiOutlineSquares2X2 />, activeIcon: <HiSquares2X2 /> },
    { href: '/search', text: 'Buscar', icon: <HiOutlineMagnifyingGlass />, activeIcon: <HiMagnifyingGlass /> },
    { href: '/portfolio', text: 'Cartera', icon: <HiOutlineWallet />, activeIcon: <HiWallet /> },
];

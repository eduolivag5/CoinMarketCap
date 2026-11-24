import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

export const SEARCH_PATH = '/search';

const isTypingTarget = (el: EventTarget | null) =>
    el instanceof HTMLElement && (el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName));

/**
 * Atajos globales para buscar: Ctrl/⌘ + K, o «/» si no se está escribiendo.
 * Si ya estás en /search, enfoca el campo de búsqueda. Debe usarse una sola vez (en la Navbar).
 */
export function useSearchShortcut() {
    const navigate = useNavigate();
    const { pathname } = useLocation();

    useEffect(() => {
        const onKeyDown = (e: KeyboardEvent) => {
            const combo = e.key.toLowerCase() === 'k' && (e.metaKey || e.ctrlKey);
            const slash = e.key === '/' && !e.metaKey && !e.ctrlKey && !isTypingTarget(e.target);
            if (!combo && !slash) return;

            e.preventDefault();
            if (pathname === SEARCH_PATH) {
                document.querySelector<HTMLInputElement>('main input[type="text"]')?.focus();
            } else {
                navigate(SEARCH_PATH);
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [navigate, pathname]);
}

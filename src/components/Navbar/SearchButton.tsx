import { Link, useLocation } from 'react-router-dom';
import { HiOutlineMagnifyingGlass } from 'react-icons/hi2';

import { SEARCH_PATH } from './useSearchShortcut';

const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/i.test(navigator.platform);

/**
 * Acceso a la búsqueda.
 * - variant="field": píldora tipo campo con el atajo (escritorio).
 * - variant="icon": botón redondo solo con la lupa (móvil y tablet).
 */
export default function SearchButton({ variant }: { variant: 'field' | 'icon' }) {
    const { pathname } = useLocation();
    const active = pathname === SEARCH_PATH;

    if (variant === 'icon') {
        return (
            <Link
                to={SEARCH_PATH}
                aria-label="Buscar"
                aria-current={active ? 'page' : undefined}
                className={`grid h-9 w-9 place-items-center rounded-full transition-colors duration-200 active:scale-95
                    ${active ? 'bg-primary/10 text-primary' : 'text-text/70 hover:bg-secondary/60 hover:text-text'}`}
            >
                <HiOutlineMagnifyingGlass className="h-[18px] w-[18px]" />
            </Link>
        );
    }

    return (
        <Link
            to={SEARCH_PATH}
            aria-current={active ? 'page' : undefined}
            className={`flex h-9 w-44 items-center gap-2 rounded-full xl:w-56 px-3.5 text-[13px] font-medium transition-colors duration-200
                ${active
                    ? 'bg-primary/10 text-primary'
                    : 'bg-secondary/50 text-text/50 hover:bg-secondary/80 hover:text-text/80'}`}
        >
            <HiOutlineMagnifyingGlass className="h-4 w-4 shrink-0" />
            <span className="flex-1 truncate">Buscar…</span>
            <kbd className="rounded-md border border-text/10 bg-background/60 px-1.5 py-0.5 font-sans text-[10px] font-semibold text-text/50">
                {isMac ? '⌘K' : 'Ctrl K'}
            </kbd>
        </Link>
    );
}

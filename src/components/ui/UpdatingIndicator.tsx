import { HiOutlineArrowPath } from 'react-icons/hi2';

/**
 * Indicador de actualización: invisible en reposo; aparece con un fundido solo mientras
 * se están pidiendo los precios. Siempre ocupa su sitio para que la cabecera no salte.
 */
export default function UpdatingIndicator({ active }: { active: boolean }) {
    return (
        <span
            role="status"
            aria-live="polite"
            aria-hidden={!active}
            className={`flex shrink-0 items-center gap-1.5 rounded-full bg-secondary/40 px-2.5 py-1 text-[11px] font-medium text-text/60
                transition-opacity duration-300 ${active ? 'opacity-100' : 'opacity-0'}`}
        >
            <HiOutlineArrowPath className={`h-3 w-3 ${active ? 'animate-spin' : ''}`} aria-hidden />
            Actualizando…
        </span>
    );
}

import { ReactNode } from 'react';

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

/**
 * Cabecera común a todas las páginas.
 * Móvil: compacta, una línea de título con su icono y, como mucho, una descripción corta.
 * Desde md: algo más de aire y el texto de contexto encima del título.
 */
export default function PageHeader({ icon, title, eyebrow, description, actions, leading }: PageHeaderProps) {
    return (
        <header className="flex items-center justify-between gap-3">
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

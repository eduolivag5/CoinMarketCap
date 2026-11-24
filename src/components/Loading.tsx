import './Loading.css'

interface LoadingProps {
    /** Texto bajo la animación, p. ej. «Cargando mercado…». */
    label?: string;
    /** sm: para huecos pequeños; md (por defecto): cargas de página o sección. */
    size?: 'sm' | 'md';
}

/**
 * Indicador de carga: anillo con degradado que gira (con cabeza luminosa y halo)
 * y el logo de CoinMarketCap latiendo en el centro. El texto lleva un brillo que lo recorre.
 */
export default function Loading({ label = 'Cargando…', size = 'md' }: LoadingProps) {
    return (
        <div
            role="status"
            aria-live="polite"
            className={`flex flex-col items-center justify-center ${size === 'md' ? 'gap-4 py-16' : 'gap-2.5 py-6'}`}
        >
            <div className={`loader loader--${size}`} aria-hidden>
                <span className="loader__glow" />
                <span className="loader__track" />
                <span className="loader__ring" />
                <span className="loader__logo cmc-logo-icon" />
            </div>

            {label && (
                <p className={`loader__label font-medium ${size === 'md' ? 'text-xs' : 'text-[11px]'}`}>{label}</p>
            )}
        </div>
    )
}

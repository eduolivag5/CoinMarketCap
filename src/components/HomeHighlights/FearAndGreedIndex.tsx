import { getCoordinates } from '../../utils';
import { FG_BANDS, getBand, translateClassification } from './fearAndGreedBands';

interface FearAndGreedIndexProps {
    value: number;
    classification: string;
    /** Versión reducida: mismo indicador a la mitad de tamaño, con la clasificación debajo. */
    compact?: boolean;
    /** Se adapta al ancho del contenedor (máx. 200px) manteniendo número y nombre dentro del arco. */
    fluid?: boolean;
}

const ARCS = [
    'M 13 95 A 87 87 0 0 1 25.58 49.93',
    'M 30.7 42.4 A 87 87 0 0 1 67.97 14.11',
    'M 76.6 11.2 A 87 87 0 0 1 123.4 11.2',
    'M 132.03 14.11 A 87 87 0 0 1 169.3 42.4',
    'M 174.42 49.93 A 87 87 0 0 1 187 95',
];

/** Arco del semicírculo entre dos valores del índice (0 = izquierda, 100 = derecha). */
function arcPath(from: number, to: number, r = 87) {
    const start = getCoordinates(from, r);
    const end = getCoordinates(to, r);
    return `M ${start.cx.toFixed(2)} ${start.cy.toFixed(2)} A ${r} ${r} 0 0 1 ${end.cx.toFixed(2)} ${end.cy.toFixed(2)}`;
}

/**
 * Arcos con más separación para la tarjeta de móvil (~105px). Allí el trazo es grueso y los remates
 * redondeados se comían el hueco original. 5 secciones iguales + 4 huecos de 5 puntos (≈2,5px visibles)
 * con un trazo algo más fino que antes.
 */
const MOBILE_GAP = 5;
const MOBILE_SEGMENT = (100 - MOBILE_GAP * 4) / 5;
const MOBILE_ARCS = FG_BANDS.map((_, i) => {
    const from = i * (MOBILE_SEGMENT + MOBILE_GAP);
    return arcPath(from, from + MOBILE_SEGMENT);
});

export default function FearAndGreedIndex({ value, classification, compact = false, fluid = false } : FearAndGreedIndexProps) {

    const { cx, cy } = value ? getCoordinates(value) : { cx: 100, cy: 95 };

    // En tamaños pequeños el trazo se engrosa para que el arco se siga leyendo bien
    const stroke = compact ? 10 : fluid ? 8 : 6;
    const knob = compact ? { r: 11, inner: 9.5, ring: 3 } : fluid ? { r: 9, inner: 7.5, ring: 2.5 } : { r: 7, inner: 6, ring: 2 };

    return (
        <div className={`flex flex-col items-center ${fluid ? 'w-full' : ''}`}>
            <div className={`svg-container relative ${fluid ? 'w-full max-w-[200px]' : ''}`}>
                {/* El viewBox se mantiene: al cambiar el tamaño todo escala proporcionalmente */}
                <svg
                    viewBox="0 0 200 105"
                    className={fluid ? 'block h-auto w-full' : undefined}
                    width={fluid ? undefined : compact ? 92 : 200}
                    height={fluid ? undefined : compact ? 48 : 105}
                >
                    {/* Modo fluid en móvil: arcos algo más separados y trazo ajustado al tamaño (~105px) */}
                    {fluid && (
                        <g className="md:hidden">
                            {MOBILE_ARCS.map((d, i) => (
                                <path key={d} d={d} stroke={FG_BANDS[i].color} strokeWidth={9} strokeLinecap="round" fill="none" />
                            ))}
                        </g>
                    )}

                    {/* Diseño original (escritorio, y versiones normal y compacta) */}
                    <g className={fluid ? 'hidden md:inline' : undefined}>
                        {ARCS.map((d, i) => (
                            <path key={d} d={d} stroke={FG_BANDS[i].color} strokeWidth={stroke} strokeLinecap="round" fill="none" />
                        ))}
                    </g>

                    <circle cx={cx} cy={cy} r={knob.r} fill="none" stroke="white" strokeWidth={knob.ring}
                        className={fluid ? "[r:12px] [stroke-width:3px] md:[r:9px] md:[stroke-width:2.5px]" : undefined} />
                    <circle cx={cx} cy={cy} r={knob.inner} fill="black"
                        className={fluid ? "[r:10.5px] md:[r:7.5px]" : undefined} />
                </svg>

                <div className="absolute inset-0 flex flex-col items-center justify-end">
                    <p className={`font-semibold tabular-nums ${compact ? 'text-base leading-none' : fluid ? 'text-xl leading-none md:text-3xl' : 'text-3xl'}`}>
                        {value}
                    </p>
                    {!compact && (
                        <p
                            className={`max-w-[78%] truncate ${fluid ? 'mt-0.5 text-[10px] font-semibold leading-tight md:mt-1 md:text-xs' : 'text-xs text-gray-400'}`}
                            // En modo fluid (tarjetas de Highlights) el nombre va en el color de su tramo
                            style={fluid ? { color: getBand(value).color } : undefined}
                        >
                            {translateClassification(classification)}
                        </p>
                    )}
                </div>
            </div>
            {compact && <p className="mt-1 max-w-full truncate text-[10px] font-medium text-text/50">{translateClassification(classification)}</p>}
        </div>
    );
}

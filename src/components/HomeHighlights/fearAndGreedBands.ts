/**
 * Tramos del Fear & Greed Index. Son la fuente única de colores:
 * el indicador semicircular y la leyenda de /global-metrics los usan a la vez.
 * Los rangos coinciden con los 5 arcos del indicador (cada uno cubre ~20 puntos).
 */
export interface FearGreedBand {
    min: number;
    max: number;
    color: string;
    label: string;
    description: string;
}

export const FG_BANDS: FearGreedBand[] = [
    {
        min: 0, max: 20, color: '#EA3943', label: 'Miedo extremo',
        description: 'Pánico vendedor. Históricamente, momentos de posibles oportunidades de compra.',
    },
    {
        min: 21, max: 40, color: '#EA8C00', label: 'Miedo',
        description: 'Inversores cautelosos y precios bajo presión.',
    },
    {
        min: 41, max: 60, color: '#F3D42F', label: 'Neutral',
        description: 'Mercado equilibrado, sin un sentimiento dominante.',
    },
    {
        min: 61, max: 80, color: '#93D900', label: 'Codicia',
        description: 'Optimismo creciente y más presión compradora.',
    },
    {
        min: 81, max: 100, color: '#16C784', label: 'Codicia extrema',
        description: 'Euforia en el mercado. Riesgo elevado de corrección.',
    },
];

export function getBand(value: number): FearGreedBand {
    return FG_BANDS.find((b) => value <= b.max) ?? FG_BANDS[FG_BANDS.length - 1];
}

/** La API devuelve la clasificación en inglés: se traduce para mostrarla. */
const TRANSLATIONS: Record<string, string> = {
    'extreme fear': 'Miedo extremo',
    'fear': 'Miedo',
    'neutral': 'Neutral',
    'greed': 'Codicia',
    'extreme greed': 'Codicia extrema',
};

export function translateClassification(classification: string) {
    return TRANSLATIONS[classification.trim().toLowerCase()] ?? classification;
}

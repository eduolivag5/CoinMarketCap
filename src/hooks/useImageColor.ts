import { useEffect, useState } from 'react';

/** Canales RGB (0-255). */
export type RGB = [number, number, number];

/** Resultados ya calculados por URL (los logos no cambian durante la sesión). */
const cache = new Map<string, RGB | null>();

const SAMPLE_SIZE = 40; // se reduce el logo a 40×40: suficiente y muy rápido

function rgbToHsl(r: number, g: number, b: number) {
    const rn = r / 255, gn = g / 255, bn = b / 255;
    const max = Math.max(rn, gn, bn), min = Math.min(rn, gn, bn);
    const l = (max + min) / 2;
    const d = max - min;
    const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
    return { s, l };
}

/**
 * Color dominante «de marca» de una imagen:
 * - descarta píxeles transparentes, casi blancos, casi negros y grises (fondos y detalles);
 * - agrupa colores parecidos y elige el grupo con más presencia, ponderando por saturación;
 * - devuelve la media del grupo ganador, o null si la imagen no tiene un color claro (logos grises).
 */
function extractColor(image: HTMLImageElement): RGB | null {
    const canvas = document.createElement('canvas');
    canvas.width = SAMPLE_SIZE;
    canvas.height = SAMPLE_SIZE;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return null;

    ctx.drawImage(image, 0, 0, SAMPLE_SIZE, SAMPLE_SIZE);
    const { data } = ctx.getImageData(0, 0, SAMPLE_SIZE, SAMPLE_SIZE);

    const buckets = new Map<number, { score: number; r: number; g: number; b: number; n: number }>();

    for (let i = 0; i < data.length; i += 4) {
        const [r, g, b, a] = [data[i], data[i + 1], data[i + 2], data[i + 3]];
        if (a < 128) continue;

        const { s, l } = rgbToHsl(r, g, b);
        if (s < 0.25 || l < 0.12 || l > 0.92) continue; // grises, negros y blancos fuera

        // Agrupar colores parecidos (4 bits por canal)
        const key = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
        const bucket = buckets.get(key) ?? { score: 0, r: 0, g: 0, b: 0, n: 0 };
        bucket.score += 0.5 + s; // los colores más vivos pesan algo más
        bucket.r += r; bucket.g += g; bucket.b += b; bucket.n += 1;
        buckets.set(key, bucket);
    }

    let best: { score: number; r: number; g: number; b: number; n: number } | null = null;
    for (const bucket of buckets.values()) {
        if (!best || bucket.score > best.score) best = bucket;
    }
    // Se exige una presencia mínima para no quedarse con un detalle diminuto
    if (!best || best.n < 6) return null;

    return [Math.round(best.r / best.n), Math.round(best.g / best.n), Math.round(best.b / best.n)];
}

/**
 * Color principal de una imagen (p. ej. el naranja del logo de Bitcoin), calculado en el navegador.
 * La imagen debe permitir CORS (los logos de CoinMarketCap lo hacen). Devuelve null mientras
 * carga o si no se puede obtener un color claro.
 */
export function useImageColor(src: string | undefined) {
    const [color, setColor] = useState<RGB | null>(() => (src ? cache.get(src) ?? null : null));

    useEffect(() => {
        if (!src) {
            setColor(null);
            return;
        }
        if (cache.has(src)) {
            setColor(cache.get(src) ?? null);
            return;
        }

        let cancelled = false;
        const image = new Image();
        image.crossOrigin = 'anonymous'; // necesario para poder leer los píxeles
        image.decoding = 'async';
        image.onload = () => {
            let result: RGB | null = null;
            try {
                result = extractColor(image);
            } catch {
                result = null; // canvas bloqueado por CORS u otro problema: se usa el color por defecto
            }
            cache.set(src, result);
            if (!cancelled) setColor(result);
        };
        image.onerror = () => {
            cache.set(src, null);
            if (!cancelled) setColor(null);
        };
        image.src = src;

        return () => {
            cancelled = true;
        };
    }, [src]);

    return color;
}

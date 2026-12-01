import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getCoinChart } from '../api/charts';

export interface YearStats {
    /** Variación en el último año (%), o null si la moneda tiene menos de ~1 año de histórico. */
    change: number | null;
    /** Mínimo y máximo del último año (rango de 52 semanas). */
    low: number;
    high: number;
}

const DAY = 24 * 60 * 60;

/**
 * Estadísticas del último año calculadas con el histórico diario del backend (la cotización
 * no trae la variación anual). Usa exactamente la misma consulta que el rango «1A» del gráfico,
 * así que comparten caché: no hay petición extra si ya se ha abierto ese rango.
 */
export function useYearStats(id: number | undefined): YearStats | null {
    const { data } = useQuery({
        queryKey: ['coin-chart', id, '1A'],
        queryFn: ({ signal }) => getCoinChart({ id: id as number, range: '1A' }, signal),
        enabled: id !== undefined, // espera a tener la moneda
        staleTime: 10 * 60_000,
        retry: 1,
    });

    return useMemo(() => {
        if (!data || data.line.length < 2) return null;

        const first = data.line[0];
        const last = data.line[data.line.length - 1];
        // Solo se habla de «1 año» si el histórico cubre realmente casi todo el año
        const coversYear = last.time - first.time >= 330 * DAY;
        const values = data.line.map((p) => p.value);

        return {
            change: coversYear && first.value ? ((last.value - first.value) / first.value) * 100 : null,
            low: Math.min(...values),
            high: Math.max(...values),
        };
    }, [data]);
}

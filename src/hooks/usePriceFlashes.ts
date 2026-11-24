import { useEffect, useRef, useState } from 'react';

export type FlashDirection = 'up' | 'down';

interface PricedItem {
    id: number;
    price: number | null | undefined;
}

/**
 * Compara cada precio con el recibido en la actualización anterior y marca
 * la moneda como 'up' o 'down' durante `duration` ms.
 *
 * - El primer render no marca nada (no hay precio previo con el que comparar).
 * - Si una moneda vuelve a cambiar antes de que acabe el destello, se reinicia el temporizador.
 * - La comparación es por id, así que no depende de la paginación ni del orden de la tabla.
 */
export function usePriceFlashes(items: PricedItem[], duration = 5000) {
    const previous = useRef(new Map<number, number>());
    const timers = useRef(new Map<number, ReturnType<typeof setTimeout>>());
    const [flashes, setFlashes] = useState<Record<number, FlashDirection>>({});

    useEffect(() => {
        const changes: Record<number, FlashDirection> = {};

        for (const { id, price } of items) {
            if (price === null || price === undefined) continue;
            const old = previous.current.get(id);
            if (old !== undefined && price !== old) {
                changes[id] = price > old ? 'up' : 'down';
            }
            previous.current.set(id, price);
        }

        const ids = Object.keys(changes).map(Number);
        if (ids.length === 0) return;

        setFlashes((current) => ({ ...current, ...changes }));

        for (const id of ids) {
            clearTimeout(timers.current.get(id));
            timers.current.set(id, setTimeout(() => {
                timers.current.delete(id);
                setFlashes((current) => {
                    const next = { ...current };
                    delete next[id];
                    return next;
                });
            }, duration));
        }
    }, [items, duration]);

    // Limpieza de temporizadores al desmontar
    useEffect(() => {
        const pending = timers.current;
        return () => pending.forEach(clearTimeout);
    }, []);

    return flashes;
}

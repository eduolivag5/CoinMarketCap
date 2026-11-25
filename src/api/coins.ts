import axios, { isAxiosError } from "axios";
import { z } from "zod";
import { CryptoDetailsSchema, CryptoListingsListSchema, CryptoQuotesDetailsSchema, CryptoQuotesListSchema, SearchItemType, SearchSchema } from "../types";

const urlBackend = import.meta.env.VITE_URL_BACKEND;

/**
 * Listado del top 100. Se llama periódicamente (cada 2 min desde Home), así que:
 * - acepta un AbortSignal para cancelar la petición si el usuario sale de la página;
 * - solo hace UNA petición por refresco: los logos salen de la caché tras la primera vez;
 * - lanza error si la respuesta no es válida, para que React Query conserve los datos anteriores.
 */
export async function getTop100(signal?: AbortSignal) {
    try {
        const url = `${urlBackend}/listings`;
        const { data } = await axios.get(url, { signal });

        // Validación de la respuesta de la API usando Zod
        const response = CryptoListingsListSchema.safeParse(data);
        if (!response.success) {
            throw new Error('Respuesta de la API no válida');
        }

        const top100 = response.data.data;
        const logos = await getCryptoLogos(top100.map((crypto) => crypto.id), signal);

        return top100.map((crypto) => ({
            ...crypto,
            logo: logos[crypto.id]
        }));
    } catch (error) {
        if (axios.isCancel(error)) throw error; // cancelación: React Query la gestiona
        if (isAxiosError(error) && error.response) {
            throw new Error(error.response.data.error);
        }
        throw error instanceof Error ? error : new Error('Error desconocido');
    }
}

// Los logos no cambian: se guardan en memoria durante toda la sesión
const logoCache = new Map<string, string>();

// Función para obtener los logos de las criptomonedas por ID (solo pide los que no están en caché)
export async function getCryptoLogos(cryptoIds: number[], signal?: AbortSignal) {
    const missing = cryptoIds.filter((id) => !logoCache.has(String(id)));

    if (missing.length > 0) {
        try {
            const url = `${urlBackend}/crypto/info/id`;
            const params = { id: missing.join(',') };
            const { data } = await axios.get(url, { params, signal });

            for (const id in data.data) {
                logoCache.set(id, data.data[id].logo);
            }
        } catch (error) {
            if (axios.isCancel(error)) throw error;
            if (isAxiosError(error) && error.response) {
                throw new Error(error.response.data.error);
            }
            throw new Error('Error desconocido al obtener los logos');
        }
    }

    const logos: { [key: string]: string } = {};
    for (const id of cryptoIds) {
        const logo = logoCache.get(String(id));
        if (logo) logos[id] = logo;
    }
    return logos;
}


/** Convierte cualquier error de las peticiones de detalle en un Error legible (las cancelaciones se respetan). */
function toDetailsError(error: unknown, fallback: string): never {
    if (axios.isCancel(error)) throw error;
    if (isAxiosError(error) && error.response) throw new Error(error.response.data.error);
    throw error instanceof Error ? error : new Error(fallback);
}

/**
 * Información fija de una moneda (descripción, enlaces, contratos…). Cambia muy poco,
 * así que se pide por separado del precio y se guarda mucho más tiempo.
 */
export async function getCoinInfo(id: string, signal?: AbortSignal) {
    try {
        const { data } = await axios.get(`${urlBackend}/crypto/info/id`, { params: { id }, signal });
        const parsed = CryptoDetailsSchema.safeParse(data);
        const info = parsed.success ? parsed.data.data[id] : undefined;
        // Antes devolvía undefined en silencio y la página se quedaba en blanco
        if (!info) throw new Error('Respuesta de la API no válida');
        return info;
    } catch (error) {
        toDetailsError(error, 'Error desconocido al obtener la información de la criptomoneda.');
    }
}

/** Precio y datos de mercado de una moneda (se refrescan periódicamente). */
export async function getCoinQuote(id: string, signal?: AbortSignal) {
    try {
        const { data } = await axios.get(`${urlBackend}/crypto/quotes/id`, { params: { id }, signal });
        const parsed = CryptoQuotesDetailsSchema.safeParse(data);
        const quote = parsed.success ? parsed.data.data[id] : undefined;
        if (!quote) throw new Error('Respuesta de la API no válida');
        return quote;
    } catch (error) {
        toDetailsError(error, 'Error desconocido al obtener el precio de la criptomoneda.');
    }
}


/*
 * Buscador de monedas: SOLO usa la API del backend (VITE_URL_BACKEND).
 * El endpoint /crypto/map del backend solo encuentra símbolos exactos, así que para buscar por
 * coincidencia parcial (tipo LIKE: «NEA» → NEAR) se descarga una vez un índice con las primeras
 * monedas por capitalización (/listings, que ya incluye precios) y se filtra en el navegador.
 */
const SEARCH_INDEX_SIZE = 1000;          // ≈1,3 MB; 5.000 serían ≈6 MB
const SEARCH_INDEX_TTL = 10 * 60_000;    // se renueva como mucho cada 10 min
const MAX_RESULTS = 12;

type IndexedCoin = z.infer<typeof CryptoListingsListSchema>["data"][number];
let searchIndex: { coins: IndexedCoin[]; loadedAt: number } | null = null;
let searchIndexRequest: Promise<IndexedCoin[]> | null = null;

/** Índice de búsqueda (en memoria; varias búsquedas a la vez comparten la misma descarga). */
async function getSearchIndex(): Promise<IndexedCoin[]> {
    if (searchIndex && Date.now() - searchIndex.loadedAt < SEARCH_INDEX_TTL) return searchIndex.coins;
    searchIndexRequest ??= axios
        .get(`${urlBackend}/listings`, { params: { limit: SEARCH_INDEX_SIZE } })
        .then(({ data }) => {
            const parsed = CryptoListingsListSchema.safeParse(data);
            const coins = parsed.success ? parsed.data.data : [];
            searchIndex = { coins, loadedAt: Date.now() };
            return coins;
        })
        .finally(() => { searchIndexRequest = null; });
    return searchIndexRequest;
}

/** Descarga el índice de búsqueda por adelantado (al abrir el buscador), para que la primera búsqueda sea instantánea. */
export function preloadSearchIndex() {
    getSearchIndex().catch(() => { /* se reintentará al buscar */ });
}

/** Monedas de CoinMarketCap con ese símbolo exacto (vacío si no existe; el backend responde 500). */
async function mapSymbol(symbol: string, signal?: AbortSignal): Promise<SearchItemType[]> {
    try {
        const { data } = await axios.get(`${urlBackend}/crypto/map`, { params: { symbol }, signal });
        const parsed = SearchSchema.safeParse(data);
        return parsed.success ? parsed.data.data ?? [] : [];
    } catch (error) {
        if (axios.isCancel(error)) throw error;
        return [];
    }
}

/**
 * Pide un dato de varias monedas a la vez y, si la petición conjunta falla (el backend responde 500
 * si alguna moneda no tiene ese dato), lo pide moneda a moneda y se queda con las que respondan.
 */
async function fetchTolerant<T>(ids: number[], fetchMany: (ids: number[]) => Promise<T[]>): Promise<T[]> {
    try {
        return await fetchMany(ids);
    } catch (error) {
        if (axios.isCancel(error)) throw error;
        const settled = await Promise.allSettled(ids.map((id) => fetchMany([id])));
        return settled.flatMap((r) => (r.status === "fulfilled" ? r.value : []));
    }
}

/**
 * Busca monedas por coincidencia parcial de símbolo o nombre (tipo LIKE): «NEA» encuentra NEAR.
 * Orden: símbolo exacto → empieza por el texto → lo contiene; dentro de cada grupo, por ranking.
 * Si el símbolo exacto no está entre las primeras monedas del índice, se busca también en /crypto/map.
 */
export async function searchCoins(query: string, signal?: AbortSignal): Promise<SearchItemType[]> {
    const upper = query.trim().toUpperCase();
    if (!upper) return [];

    try {
        const index = await getSearchIndex();
        const score = (symbol: string, name: string) =>
            symbol === upper ? 0 : symbol.startsWith(upper) || name.startsWith(upper) ? 1 : 2;

        const matches = index
            .filter((c) => c.symbol.toUpperCase().includes(upper) || c.name.toUpperCase().includes(upper))
            .sort((a, b) =>
                score(a.symbol.toUpperCase(), a.name.toUpperCase()) - score(b.symbol.toUpperCase(), b.name.toUpperCase()) ||
                (a.cmc_rank ?? Infinity) - (b.cmc_rank ?? Infinity))
            .slice(0, MAX_RESULTS);

        // Resultados del índice (ya traen precio)
        const results: SearchItemType[] = matches.map((c) => ({
            id: c.id, rank: c.cmc_rank, name: c.name, symbol: c.symbol, slug: c.slug, platform: null, quotes: c.quote,
        }));

        // Símbolo exacto fuera del índice (monedas pequeñas): se busca en /crypto/map y se le añade el precio
        if (!matches.some((c) => c.symbol.toUpperCase() === upper)) {
            // Hay copias con el mismo símbolo: solo la mejor posicionada
            const exact = (await mapSymbol(upper, signal)).filter((c) => c.rank !== null).sort((a, b) => (a.rank ?? Infinity) - (b.rank ?? Infinity)).slice(0, 1);
            if (exact.length) {
                const quotes = await fetchTolerant(exact.map((c) => c.id), async (some) => (await getCriptoListInfo(some)) ?? []);
                results.unshift(...exact.map((c) => ({ ...c, quotes: quotes.find((q: { id: number }) => q.id === c.id)?.quote })));
            }
        }

        if (results.length === 0) return [];

        // Logos de los resultados (con caché; tolerante a fallos)
        const ids = results.map((c) => c.id);
        const logos: Record<string, string> = Object.fromEntries(
            await fetchTolerant(ids, async (some) => Object.entries(await getCryptoLogos(some, signal)))
        );
        return results.map((c) => ({ ...c, logo: logos[c.id] }));
    } catch (error) {
        if (axios.isCancel(error)) throw error;
        if (isAxiosError(error) && error.response) throw new Error(error.response.data?.error ?? 'Error al buscar');
        throw error instanceof Error ? error : new Error('Error desconocido');
    }
}




/** Cotizaciones de varias monedas por id. El `signal` cancela la petición si ya no hace falta (p. ej. al salir de la página). */
export async function getCriptoListInfo(id: number[], signal?: AbortSignal) {
    try {

        if (id.length === 0) {
            return [];
        }

        const listaIds = id.join(',');

        const url = `${urlBackend}/crypto/quotes/id`;
        const params = { id: listaIds };
        const { data } = await axios.get(url, { params, signal });

        // Validación de la respuesta de la API usando Zod
        const response = CryptoQuotesListSchema.safeParse(data);

        if (response.success) {
            const list = Object.values(response.data.data); // Convertir el objeto en un array
            
            // Obtener los logos de las criptomonedas
            const logos = await getCryptoLogos(id, signal);

            // Añadir los logos al top100 de criptomonedas
            const listWithLogos = list.map((crypto: any) => ({
                ...crypto,
                logo: logos[crypto.id]
            }));

            return listWithLogos;
        } else {
            console.log(response.error);
        }

    } catch (error) {
        if (axios.isCancel(error)) throw error;
        if (isAxiosError(error) && error.response) {
            throw new Error(error.response.data.error);
        } else {
            throw new Error('Error desconocido');
        }
    }
}

import axios, { isAxiosError } from "axios";
import { CryptoDetailsSchema, CryptoListingsListSchema, CryptoQuotesDetailsSchema, CryptoQuotesListSchema, SearchSchema } from "../types";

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


export async function searchCoins(query: string) {
    try {
        const url = `${urlBackend}/crypto/map`; 
        const params = { symbol: query };
        const { data } = await axios.get(url, { params });

        // Validación de la respuesta de la API usando Zod
        const response = SearchSchema.safeParse(data);

        if (response.success && response.data.data) {
            // Crear una lista con los ids de las criptomonedas
            const cryptoIds = response.data.data.map((crypto: any) => crypto.id);
            
            // Obtener los logos de las criptomonedas
            const logos = await getCryptoLogos(cryptoIds);
            
            // Obtener los precios de las criptomonedas
            const quotes = await getCriptoListInfo(cryptoIds);

            // Combinar los resultados con los logos y precios
            const searchResultsWithDetails = response.data.data.map((crypto: any) => {
                const priceInfo = quotes?.find((quote: any) => quote.id === crypto.id);
                return {
                    ...crypto,
                    logo: logos[crypto.id],
                    quotes: priceInfo ? priceInfo.quote : null, // Incluir la información de precios (USD)
                };
            });

            return searchResultsWithDetails;
        }

    } catch (error) {
        if (isAxiosError(error) && error.response) {
            throw new Error(error.response.data.error);
        } else {
            throw new Error('Error desconocido');
        }
    }
}




export async function getCriptoListInfo(id: number[]) {
    try {
        
        if (id.length === 0) {
            return [];
        }
        
        const listaIds = id.join(',');

        const url = `${urlBackend}/crypto/quotes/id`;
        const params = { id: listaIds };
        const { data } = await axios.get(url, { params });

        // Validación de la respuesta de la API usando Zod
        const response = CryptoQuotesListSchema.safeParse(data);

        if (response.success) {
            const list = Object.values(response.data.data); // Convertir el objeto en un array
            
            // Obtener los logos de las criptomonedas
            const logos = await getCryptoLogos(id);
            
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
        if (isAxiosError(error) && error.response) {
            throw new Error(error.response.data.error);
        } else {
            throw new Error('Error desconocido');
        }
    }
}

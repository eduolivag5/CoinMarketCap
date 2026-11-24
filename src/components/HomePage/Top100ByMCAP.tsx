import { useQuery } from '@tanstack/react-query'
import { HiOutlineArrowPath } from 'react-icons/hi2'
import { getTop100 } from '../../api/coins'
import Loading from '../Loading'
import CoinsTable from '../CoinsTable'

const REFRESH_MS = 2 * 60_000; // 2 minutos
/** Si una actualización falla, se espera más antes de volver a intentarlo. */
const ERROR_REFRESH_MS = 4 * 60_000; // 4 minutos

/**
 * Indicador de actualización: invisible en reposo; aparece con un fundido solo mientras
 * se están pidiendo los precios. Siempre ocupa su sitio para que la cabecera no salte.
 */
function UpdatingIndicator({ active }: { active: boolean }) {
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

export default function Top100ByMCAP() {

    const { data, isError, isLoading, isFetching } = useQuery({
        queryKey: ['top100coins'],
        // El signal cancela la petición si se sale de la página a mitad de carga
        queryFn: ({ signal }) => getTop100(signal),
        // Precios en vivo: refresco cada 2 min, más espaciado (4 min) si hay errores
        refetchInterval: (query) => (query.state.status === 'error' ? ERROR_REFRESH_MS : REFRESH_MS),
        // Con la pestaña oculta o minimizada no se hacen peticiones
        refetchIntervalInBackground: false,
        // Al volver a la pestaña o a Home solo se pide si los datos tienen más de 1 min 55 s
        staleTime: REFRESH_MS - 5_000,
        // Un único reintento y espaciado, para no encadenar peticiones si el backend falla
        retry: 1,
        retryDelay: 5_000,
    })

    // Error sin datos previos: no hay nada que mostrar
    if (isError && !data) {
        return (
            <div className="rounded-xl border border-secondary bg-secondary/10 p-4 font-medium text-negative">
                Error al cargar los datos.
            </div>
        );
    }

    return (
        <section aria-labelledby="top-coins-title" className="space-y-3">
            <div className="flex items-center justify-between gap-4">
                <h2 id="top-coins-title" className="min-w-0 truncate text-lg font-bold tracking-tight">
                    <span className="md:hidden">Top 100</span>
                    <span className="hidden md:inline">Principales monedas por capitalización</span>
                </h2>
                {/* Solo en refrescos en segundo plano (la carga inicial ya tiene su propio loader) */}
                {data && <UpdatingIndicator active={isFetching} />}
            </div>

            {isLoading && (
                <Loading label="Cargando precios del mercado…" />
            )}

            {data && <CoinsTable data={data} showFilters persistKey="home-coins-table" />}
        </section>
    )
}

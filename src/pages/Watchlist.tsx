import { HiStar } from 'react-icons/hi2';
import { useQuery } from '@tanstack/react-query';
import useWatchlistStore from '../store/watchlist';
import { getCriptoListInfo } from '../api/coins';
import Loading from '../components/Loading';
import CoinsTable from '../components/CoinsTable';
import PageHeader from '../components/PageHeader';
import { FaRegStar } from 'react-icons/fa';

export default function Watchlist() {
    const { watchlist } = useWatchlistStore();

    const { data, isError, isLoading } = useQuery({
        queryKey: ['watchlist'],
        queryFn: () => getCriptoListInfo(watchlist),
        staleTime: 1000 * 60 * 60,
        enabled: watchlist.length > 0, // Evita la query si no hay elementos guardados
    });

    return (
        <div className='page-stack'>
            <PageHeader
                icon={<HiStar />}
                eyebrow="Favoritos"
                title="Watchlist"
                actions={watchlist.length > 0 && (
                    <span className='hidden rounded-full bg-secondary/40 px-3 py-1.5 text-xs font-medium tabular-nums text-text/60 sm:inline-block'>
                        {watchlist.length} {watchlist.length === 1 ? 'moneda' : 'monedas'}
                    </span>
                )}
            />

            {isError && (
                <div className="p-4 rounded-xl border border-secondary text-negative font-medium bg-secondary/10">
                    Error al cargar los datos de la lista de seguimiento.
                </div>
            )}
            
            {isLoading && watchlist.length > 0 && (
                <Loading label="Cargando tus favoritos…" />
            )}

            {/* Estado vacío */}
            {(!watchlist.length || (data && data.length === 0)) && !isLoading && (
                <div className="flex flex-col items-center justify-center p-12 text-center rounded-3xl bg-secondary/20 space-y-4">
                    <div className="w-16 h-16 rounded-2xl bg-secondary/50 flex items-center justify-center text-primary">
                        <FaRegStar className="w-8 h-8 opacity-70" />
                    </div>
                    <div className="space-y-1 max-w-sm">
                        <h2 className="font-bold text-lg">Tu lista está vacía</h2>
                        <p className="text-sm opacity-60 font-medium">
                            Explora el mercado y haz clic en el icono de la estrella en cualquier criptomoneda para añadirla a tus favoritos y seguirla de cerca.
                        </p>
                    </div>
                </div>
            )}

            {data && data.length > 0 && (
                <CoinsTable data={data} searchable={data.length > 10} />
            )}
        </div>
    );
}

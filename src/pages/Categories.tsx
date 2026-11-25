import { HiSquares2X2 } from 'react-icons/hi2';
import { getCategories } from '../api/categories';
import { useQuery } from '@tanstack/react-query';
import Loading from '../components/Loading';
import CategoriesTable from '../components/Categories/CategoriesTable';
import PageHeader from '../components/PageHeader';

export default function Categories() {

    const { data, isError, isLoading } = useQuery({
        queryKey: ['categories'],
        queryFn: () => getCategories(),
        staleTime: 1000 * 60 * 60
    });

    return (
        <div className='page-stack'>
            <PageHeader
                icon={<HiSquares2X2 />}
                eyebrow="Sectores del mercado"
                title="Categorías"
                actions={data && (
                    <span className='hidden rounded-full bg-secondary/40 px-3 py-1.5 text-xs font-medium tabular-nums text-text/60 sm:inline-block'>
                        {data.length} categorías
                    </span>
                )}
            />

            {isError && (
                <div className='rounded-xl border border-secondary bg-secondary/10 p-4 font-medium text-negative'>
                    Error al cargar los datos.
                </div>
            )}

            {isLoading && (
                <Loading label="Cargando categorías…" />
            )}

            {data && <CategoriesTable categories={data} />}
        </div>
    )
}

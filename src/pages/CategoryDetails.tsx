import { useMemo } from 'react';
import { HiArrowLeft, HiArrowsUpDown, HiChartBar, HiCircleStack, HiInformationCircle, HiSquares2X2 } from 'react-icons/hi2';
import { useQuery } from '@tanstack/react-query';
import { useNavigate, useParams } from 'react-router-dom';
import { getCategoryDetails } from '../api/categories';
import Loading from '../components/Loading';
import CoinsTable from '../components/CoinsTable';
import Highlights from '../components/Categories/Highlights';
import PageHeader from '../components/PageHeader';
import SectionNav, { SectionNavItem } from '../components/SectionNav';
import { CATEGORY_SECTIONS, SECTION_SCROLL_MARGIN, getAboutText } from '../components/Categories/categorySections';

export default function CategoryDetails() {

    const { id } = useParams<{ id: string }>();
    const { data, isError, isLoading } = useQuery({
        // Clave propia: antes compartía «details-<id>» con el detalle de moneda y podían pisarse
        queryKey: ['category-details', id],
        queryFn: () => getCategoryDetails(id!),
        enabled: !!id,
        staleTime: 1000 * 60 * 60
    });

    const navigate = useNavigate();

    // Navegación interna: «Acerca de» solo si la categoría tiene descripción propia
    const hasAbout = !!data && !!getAboutText(data.data);
    const sections = useMemo<SectionNavItem[]>(() => [
        { id: CATEGORY_SECTIONS.overview, label: 'Resumen', icon: <HiChartBar /> },
        ...(hasAbout ? [{ id: CATEGORY_SECTIONS.about, label: 'Acerca de', icon: <HiInformationCircle /> }] : []),
        { id: CATEGORY_SECTIONS.movers, label: 'Movimientos', icon: <HiArrowsUpDown /> },
        { id: CATEGORY_SECTIONS.coins, label: 'Monedas', icon: <HiCircleStack /> },
    ], [hasAbout]);

    return (
        <div className='space-y-6 md:space-y-8'>
            <PageHeader
                icon={<HiSquares2X2 />}
                eyebrow="Categoría"
                title={data?.data.name ?? 'Cargando…'}
                description={data?.data.title !== data?.data.name ? data?.data.title : undefined}
                leading={
                    <button
                        type="button"
                        onClick={() => navigate('/categories')}
                        aria-label="Volver a categorías"
                        className='-ml-1.5 grid h-8 w-8 shrink-0 place-items-center rounded-full text-text/60 transition-colors hover:bg-secondary/60 hover:text-text md:h-9 md:w-9'
                    >
                        <HiArrowLeft className="h-4 w-4" />
                    </button>
                }
            />

            {isError && (
                <div className='rounded-xl border border-secondary bg-secondary/10 p-4 font-medium text-negative'>
                    Error al cargar los datos.
                </div>
            )}

            {isLoading && (
                <Loading label="Cargando monedas de la categoría…" />
            )}

            {data && (
                <>
                    {/* Fija arriba al hacer scroll; resalta la sección visible */}
                    <SectionNav items={sections} label="Secciones de la categoría" />

                    <Highlights data={data} />

                    <section id={CATEGORY_SECTIONS.coins} aria-labelledby="category-coins-title" className={`space-y-3 ${SECTION_SCROLL_MARGIN}`}>
                        <h2 id="category-coins-title" className="text-lg font-bold tracking-tight">
                            Monedas de la categoría
                        </h2>
                        <CoinsTable data={data.data.coins} />
                    </section>
                </>
            )}
        </div>
    )
}

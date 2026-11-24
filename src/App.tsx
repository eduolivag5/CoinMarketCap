import { useLayoutEffect } from 'react';
import { BrowserRouter, useLocation } from 'react-router-dom';
import AppRoutes from './Routes';
import Navbar from './components/Navbar/Navbar';
import NavMobile from './components/Navbar/NavMobile';

function AnimatedRoutes() {
    const { pathname } = useLocation();

    // Al cambiar de página, empezar arriba sin animar el scroll
    useLayoutEffect(() => {
        window.scrollTo({ top: 0, behavior: 'instant' });
    }, [pathname]);

    return (
        <div key={pathname} className="animate-fade-in">
            <AppRoutes />
        </div>
    );
}

export default function App() {
    return (
        <BrowserRouter>
            <div className="min-h-[100dvh] bg-background text-text">
                <Navbar />

                {/* Móvil: sin cabecera, así que arriba se respeta el área segura; abajo, hueco para la barra inferior */}
                <main className="page-container pb-[calc(5.5rem+env(safe-area-inset-bottom))] pt-[calc(1rem+env(safe-area-inset-top))] md:pb-16 md:pt-8">
                    <AnimatedRoutes />
                </main>

                <NavMobile />
            </div>
        </BrowserRouter>
    );
}

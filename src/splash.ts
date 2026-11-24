/** Tiempo mínimo que se ve la bienvenida, aunque la app cargue antes (para que no sea un parpadeo). */
const MIN_VISIBLE_MS = 1400;

/**
 * Retira la pantalla de bienvenida de index.html con un fundido.
 * Si no se mostró (escritorio, o ya se vio en esta sesión), no hace nada.
 */
export function hideSplash() {
    const splash = document.getElementById('splash');
    if (!splash) return;

    const start = Number(splash.dataset.start) || Date.now();
    const wait = Math.max(0, MIN_VISIBLE_MS - (Date.now() - start));

    window.setTimeout(() => {
        splash.classList.add('splash--hide');

        // Devolver a la barra del navegador el color de fondo de la web (solo modo oscuro)
        document.querySelector('meta[name="theme-color"]')?.setAttribute('content', '#0d0e10');

        const remove = () => splash.remove();
        splash.addEventListener('transitionend', remove, { once: true });
        window.setTimeout(remove, 700); // por si transitionend no llega (movimiento reducido, etc.)
    }, wait);
}

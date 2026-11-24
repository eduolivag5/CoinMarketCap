/** @type {import('tailwindcss').Config} */

// Los colores se definen como canales RGB en index.css para que los
// modificadores de opacidad de Tailwind (bg-secondary/20, ring-primary/50...) funcionen.
const withOpacity = (variable) => `rgb(var(${variable}) / <alpha-value>)`;

export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: withOpacity('--color-primary'),
        secondary: withOpacity('--color-secondary'),
        background: withOpacity('--color-background'),
        text: withOpacity('--color-text'),
        positive: '#15c783',
        negative: '#cc4a51'
      },
      transitionTimingFunction: {
        smooth: 'cubic-bezier(0.22, 1, 0.36, 1)',
      },
      keyframes: {
        'fade-in': {
          from: { opacity: '0', transform: 'translateY(6px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        // Solo opacidad: para elementos dentro de contenedores con overflow (filas de tabla), donde
        // un desplazamiento haría aparecer momentáneamente una barra de scroll
        fade: {
          from: { opacity: '0' },
          to: { opacity: '1' },
        },
        // Confirmación de «copiado»: pequeño salto, ✓ que se dibuja, aviso flotante y destello de la fila
        pop: {
          '0%': { transform: 'scale(1)' },
          '40%': { transform: 'scale(1.12)' },
          '100%': { transform: 'scale(1)' },
        },
        draw: {
          from: { strokeDashoffset: '24' },
          to: { strokeDashoffset: '0' },
        },
        toast: {
          '0%': { opacity: '0', transform: 'translate(-50%, 6px) scale(0.95)' },
          '15%': { opacity: '1', transform: 'translate(-50%, 0) scale(1)' },
          '80%': { opacity: '1', transform: 'translate(-50%, 0) scale(1)' },
          '100%': { opacity: '0', transform: 'translate(-50%, -4px) scale(1)' },
        },
        'row-flash': {
          '0%': { backgroundColor: 'rgba(21, 199, 131, 0.14)' },
          '100%': { backgroundColor: 'rgba(21, 199, 131, 0)' },
        },
        // Ventanas (Modal): panel que sube desde abajo (móvil) o entra desde la derecha (escritorio).
        // Son animaciones (no transiciones): se reproducen siempre al montarse, sin depender del pintado previo.
        'sheet-in': { from: { transform: 'translateY(100%)' }, to: { transform: 'translateY(0)' } },
        'sheet-out': { from: { transform: 'translateY(0)' }, to: { transform: 'translateY(100%)' } },
        'drawer-in': { from: { transform: 'translateX(100%)' }, to: { transform: 'translateX(0)' } },
        'drawer-out': { from: { transform: 'translateX(0)' }, to: { transform: 'translateX(100%)' } },
        'fade-out': { from: { opacity: '1' }, to: { opacity: '0' } },
      },
      animation: {
        'fade-in': 'fade-in 0.35s cubic-bezier(0.22, 1, 0.36, 1) both',
        fade: 'fade 0.3s ease-out both',
        pop: 'pop 0.35s cubic-bezier(0.22, 1, 0.36, 1)',
        draw: 'draw 0.4s 0.1s ease-out both',
        toast: 'toast 1.8s cubic-bezier(0.22, 1, 0.36, 1) both',
        'row-flash': 'row-flash 1.2s ease-out',
        'sheet-in': 'sheet-in 0.32s cubic-bezier(0.22, 1, 0.36, 1) both',
        'sheet-out': 'sheet-out 0.25s cubic-bezier(0.4, 0, 1, 1) both',
        'drawer-in': 'drawer-in 0.32s cubic-bezier(0.22, 1, 0.36, 1) both',
        'drawer-out': 'drawer-out 0.25s cubic-bezier(0.4, 0, 1, 1) both',
        'fade-out': 'fade-out 0.25s ease-in both',
      },
    },
  },
  plugins: [],
  // Solo modo oscuro: los colores salen de las variables de index.css (no hace falta darkMode)
}

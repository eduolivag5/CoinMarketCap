import { CategoryDetailsType } from "../../types";

/** ids de las secciones del detalle de categoría (usados por la navegación interna). */
export const CATEGORY_SECTIONS = {
    overview: "resumen",
    about: "acerca-de",
    movers: "movimientos",
    coins: "monedas",
} as const;

// Compartido con otras páginas que usan SectionNav
export { SECTION_SCROLL_MARGIN } from "../sectionScroll";

/** La descripción solo se muestra si existe y aporta algo distinto al subtítulo. */
export function getAboutText(category: CategoryDetailsType["data"]) {
    const description = category.description?.trim();
    return description && description !== category.title?.trim() ? description : null;
}

import { ReactNode, useState } from "react";
import {
    HiArrowTopRightOnSquare, HiChatBubbleLeftRight, HiCodeBracket, HiDocumentText, HiExclamationTriangle, HiGlobeAlt,
    HiMagnifyingGlassCircle, HiUserGroup,
} from "react-icons/hi2";
import { FaRedditAlien, FaXTwitter } from "react-icons/fa6";
import type { CoinInfoType } from "../../types";

const formatDate = (value: string | null) => {
    if (!value) return null;
    const date = new Date(value);
    return isNaN(date.getTime()) ? null : date.toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "numeric" });
};

/** Nº de etiquetas visibles antes de «+N más». */
const TAGS_VISIBLE = 8;

function LinkChip({ href, icon, label }: { href: string; icon: ReactNode; label: string }) {
    return (
        <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-full bg-secondary/50 px-3.5 py-2 text-xs font-semibold transition-colors hover:bg-secondary hover:text-primary"
        >
            <span className="text-sm">{icon}</span>
            {label}
            <HiArrowTopRightOnSquare className="h-3 w-3 opacity-50" />
        </a>
    );
}

/** Descripción, avisos, enlaces oficiales, etiquetas y datos básicos de la moneda. */
export default function AboutCoin({ info, network }: { info: CoinInfoType; /** Red principal del token (null en monedas nativas). */ network: string | null }) {
    const [expanded, setExpanded] = useState(false);
    const [allTags, setAllTags] = useState(false);
    const description = info.description?.trim();
    const long = (description?.length ?? 0) > 320;
    const notice = info.notice?.trim();
    const tags = info["tag-names"];

    const links = [
        info.urls.website[0] && { href: info.urls.website[0], icon: <HiGlobeAlt />, label: "Sitio web" },
        info.urls.technical_doc[0] && { href: info.urls.technical_doc[0], icon: <HiDocumentText />, label: "Whitepaper" },
        info.urls.twitter[0] && { href: info.urls.twitter[0], icon: <FaXTwitter />, label: "X / Twitter" },
        info.urls.reddit[0] && { href: info.urls.reddit[0], icon: <FaRedditAlien />, label: "Reddit" },
        info.urls.message_board[0] && { href: info.urls.message_board[0], icon: <HiUserGroup />, label: "Foro" },
        info.urls.chat[0] && { href: info.urls.chat[0], icon: <HiChatBubbleLeftRight />, label: "Chat" },
        info.urls.source_code[0] && { href: info.urls.source_code[0], icon: <HiCodeBracket />, label: "Código fuente" },
        info.urls.explorer[0] && { href: info.urls.explorer[0], icon: <HiMagnifyingGlassCircle />, label: "Explorador" },
    ].filter(Boolean) as { href: string; icon: ReactNode; label: string }[];

    const facts = [
        { label: "Tipo", value: info.category === "token" ? "Token" : info.category === "coin" ? "Moneda" : info.category },
        { label: "Red", value: network },
        { label: "Lanzamiento", value: formatDate(info.date_launched) },
        { label: "Añadida a CoinMarketCap", value: formatDate(info.date_added) },
    ].filter((f) => f.value);

    return (
        <div className="space-y-6">
            {/* Aviso de CoinMarketCap (migraciones, cambios de contrato…), solo si existe */}
            {notice && (
                <div className="flex gap-3 rounded-2xl bg-yellow-400/10 p-4 text-sm text-yellow-100/90">
                    <HiExclamationTriangle className="mt-0.5 h-5 w-5 shrink-0 text-yellow-400" />
                    <p className="leading-relaxed">{notice}</p>
                </div>
            )}

            {description ? (
                <div>
                    <p className={`whitespace-pre-line text-[15px] leading-relaxed text-text/75 ${!expanded && long ? "line-clamp-4" : ""}`}>
                        {description}
                    </p>
                    {long && (
                        <button
                            type="button"
                            onClick={() => setExpanded((e) => !e)}
                            className="mt-2 text-xs font-semibold text-primary transition-opacity hover:opacity-80"
                        >
                            {expanded ? "Ver menos" : "Ver más"}
                        </button>
                    )}
                </div>
            ) : (
                <p className="text-sm text-text/50">No hay descripción disponible para {info.name}.</p>
            )}

            {links.length > 0 && (
                <div className="flex flex-wrap gap-2">
                    {links.map((link) => <LinkChip key={link.label} {...link} />)}
                </div>
            )}

            {facts.length > 0 && (
                <dl className="grid grid-cols-2 gap-4 border-t border-secondary/70 pt-4 text-xs sm:grid-cols-4">
                    {facts.map((f) => (
                        <div key={f.label}>
                            <dt className="text-text/50">{f.label}</dt>
                            <dd className="mt-0.5 font-semibold">{f.value}</dd>
                        </div>
                    ))}
                </dl>
            )}

            {/* Etiquetas (sector, algoritmo, ecosistemas…) */}
            {tags.length > 0 && (
                <div className="border-t border-secondary/70 pt-4">
                    <p className="mb-2.5 text-xs text-text/50">Etiquetas</p>
                    <div className="flex flex-wrap gap-1.5">
                        {(allTags ? tags : tags.slice(0, TAGS_VISIBLE)).map((tag) => (
                            <span key={tag} className="rounded-lg bg-secondary/40 px-2.5 py-1 text-xs font-medium text-text/70">
                                {tag}
                            </span>
                        ))}
                        {tags.length > TAGS_VISIBLE && (
                            <button
                                type="button"
                                onClick={() => setAllTags((v) => !v)}
                                className="rounded-lg px-2.5 py-1 text-xs font-semibold text-primary transition-colors hover:bg-primary/10"
                            >
                                {allTags ? "Ver menos" : `+${tags.length - TAGS_VISIBLE} más`}
                            </button>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}

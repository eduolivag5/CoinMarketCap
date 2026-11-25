import Top100ByMCAP from "../components/HomePage/Top100ByMCAP";
import Highlights from "../components/HomeHighlights/Highlights";

export default function Home() {
    return (
        <div className="page-stack">
            <Highlights />
            <Top100ByMCAP />
        </div>
    );
}

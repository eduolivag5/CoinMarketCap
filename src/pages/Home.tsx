import Top100ByMCAP from "../components/HomePage/Top100ByMCAP";
import Highlights from "../components/HomeHighlights/Highlights";

export default function Home() {
    return (
        <div className="space-y-6 md:space-y-8">
            <Highlights />
            <Top100ByMCAP />
        </div>
    );
}

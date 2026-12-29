// Awards beside a name: Player of the Match (with how often), Player of the Series and Player of the Month.
import { monthLabel } from "@/lib/monthAward";
import "./standings.css";

/** The Player of the Match of a result card, in full on its own line (a shared award lists both names). */
export function PomName({ name, className = "" }: { name: string; className?: string }) {
  return <span className={`aw aw-full ${className}`}><span aria-hidden="true">★ </span>Player of the Match: {name}</span>;
}

export function AwardTags({ pom, series, months = [], nowKey = "" }: { pom: number; series: number; /** Finished months won, newest first. */ months?: string[]; nowKey?: string }) {
  if (!pom && !series && !months.length) return null;
  return (
    <span className="aw-row">
      {pom > 0 && <span className="aw" title="Player of the Match">★ PoM{pom > 1 ? ` ×${pom}` : ""}<span className="ld-sr"> Player of the Match {pom} time{pom === 1 ? "" : "s"}</span></span>}
      {series > 0 && <span className="aw series" title="Player of the Series">PoS{series > 1 ? ` ×${series}` : ""}<span className="ld-sr"> Player of the Series {series} time{series === 1 ? "" : "s"}</span></span>}
      {months.length > 0 && <span className="aw month" title="Player of the Month">{months.length === 1 ? `Month: ${monthLabel(months[0]!, nowKey, true)}` : `Month ×${months.length}`}<span className="ld-sr"> Player of the Month: {months.map((m) => monthLabel(m, nowKey)).join(", ")}</span></span>}
    </span>
  );
}

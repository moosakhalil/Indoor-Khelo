// Awards beside a name inside a table: the trophy cabinet's own trophies, with a number only when won more than once.
import { Trophy } from "@/components/Trophy";
import { monthLabel } from "@/lib/monthAward";
import { TROPHY_KINDS, TROPHY_NAMES, type TrophyKind } from "@/lib/trophies";
import "./glass-table.css";

export function AwardIcon({ kind, count, detail }: { kind: TrophyKind; count: number; /** Extra words for the screen reader and the tooltip. */ detail?: string }) {
  const words = `${TROPHY_NAMES[kind]} ${detail ?? `${count} time${count === 1 ? "" : "s"}`}`;
  return (
    <span className={`gt-aw ${kind}`} title={words}>
      <Trophy kind={kind} />
      {count > 1 && <b aria-hidden="true">{count}</b>}
      <span className="gt-sr"> {words}</span>
    </span>
  );
}

export function AwardIcons({ pom, series, months = [], nowKey = "" }: { pom: number; series: number; /** Finished months won, newest first. */ months?: string[]; nowKey?: string }) {
  if (!pom && !series && !months.length) return null;
  return (
    <span className="gt-awards">
      {pom > 0 && <AwardIcon kind="match" count={pom} />}
      {months.length > 0 && <AwardIcon kind="month" count={months.length} detail={`for ${months.map((m) => monthLabel(m, nowKey)).join(", ")}`} />}
      {series > 0 && <AwardIcon kind="series" count={series} />}
    </span>
  );
}

/** What the three trophies mean, under a table that shows them. */
export function AwardKey() {
  return (
    <span className="gt-key">
      {TROPHY_KINDS.map((k) => <span key={k}><span className={`gt-aw ${k}`}><Trophy kind={k} /></span>{TROPHY_NAMES[k].replace("Player of the ", "")}</span>)}
    </span>
  );
}

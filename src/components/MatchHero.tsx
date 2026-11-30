// The top card of the Match page, as drawn: a status tag, when and how long, the three-dots menu, and both teams on one line
// (the viewer's own team gets the gold ring and "your team"). MatchFacts is the "Rules for this match" list on the Details tab.
// Server-rendered, no state.
import Link from "next/link";
import { Kv, Sec } from "@/components/Dk";
import { MdTrophy } from "@/components/MdIcons";
import TeamBadge from "@/components/TeamBadge";
import { statusBadge } from "@/lib/md";
import { formatWhen, type MatchStatus } from "@/lib/matchRules";
import "./md.css";
import "./m6.css";

export type HeroMatch = {
  status: MatchStatus; scheduled_at: Date | null; venue: string; overs: number; players_per_side: number; umpire: string; notes: string;
  side1_name: string; side2_name: string; created_by_name: string | null; changed_by_name: string | null; updated_at: Date; rematch_of: string | null;
};

function HeroTeam({ name, own, end }: { name: string; own: boolean; end?: boolean }) {
  const badge = <span className={own ? "md-own" : undefined}><TeamBadge name={name} size="md" /></span>;
  const words = <span className="md-tname"><b>{name}</b>{own && <small className="md-yours">Your team</small>}</span>;
  return <span className="md-team">{end ? <>{words}{badge}</> : <>{badge}{words}</>}</span>;
}

export function SeriesLink({ communityId, series }: { communityId: string; series: { id: string; name: string } }) {
  return (
    <Link href={`/c/${communityId}/series/${series.id}`} className="btn small md-series"><MdTrophy size={16} /><span>Series: {series.name} ›</span></Link>
  );
}

export default function MatchHero({ communityId, matchId, m, tz, series, mine, compact, menu }: {
  communityId: string; matchId: string; m: HeroMatch; tz: string; series: { id: string; name: string } | null; mine: [boolean, boolean];
  /** Once play has started the score card shows both teams, so they are not repeated here. */
  compact?: boolean;
  /** The three-dots menu on the right of the top line. */
  menu?: React.ReactNode;
}) {
  const badge = statusBadge(m.status);
  const noDate = !m.scheduled_at;
  const canSet = m.status === "draft" || m.status === "scheduled" || m.status === "postponed";
  return (
    <section className="md-hero" aria-label="Match">
      <div className="md-herotop">
        <span className={`md-badge ${badge.tone}`}>{badge.label}</span>
        <small className="md-line">
          {noDate ? <>No date yet{canSet && <> <Link href={`/c/${communityId}/matches/${matchId}/edit`} className="md-setdate">Set date</Link></>}</> : formatWhen(m.scheduled_at, tz)}
          {" · "}{m.overs} overs
        </small>
        {menu}
      </div>
      {!compact && (
        <div className="md-teams">
          <HeroTeam name={m.side1_name} own={mine[0]} />
          <span aria-hidden="true" className="md-v">v</span>
          <HeroTeam name={m.side2_name} own={mine[1]} end />
        </div>
      )}
      {series && <SeriesLink communityId={communityId} series={series} />}
    </section>
  );
}

/** Everything about the match, on the Details tab. */
export function MatchFacts({ communityId, m, tz, rulesText, limitText }: { communityId: string; m: HeroMatch; tz: string; rulesText?: string; limitText?: string }) {
  const rows: [React.ReactNode, React.ReactNode][] = [
    ...(rulesText ? [["Rules", rulesText] as [string, string]] : []),
    ["Overs", String(m.overs)],
    ["Players per side", String(m.players_per_side)],
    ...(limitText ? [["Bowler limit", limitText] as [string, string]] : []),
    ["When", m.scheduled_at ? formatWhen(m.scheduled_at, tz) : "No date yet"],
    ["Venue", m.venue || "Not set"],
    ["Umpire", m.umpire || "–"],
    ["Notes", m.notes || "–"],
    ["Created by", m.created_by_name ?? "—"],
    ["Changed by", `${m.changed_by_name ?? "—"}, ${formatWhen(m.updated_at, tz)}`],
  ];
  return (
    <section className="md-facts" aria-label="Match facts">
      <Sec title="Rules for this match" />
      <Kv rows={rows} />
      {m.rematch_of && <p className="md-made muted small"><Link href={`/c/${communityId}/matches/${m.rematch_of}`} className="md-under">Rematch of an earlier match</Link></p>}
    </section>
  );
}

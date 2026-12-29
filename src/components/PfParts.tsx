// Phase F5: shared pieces of My profile, Edit my profile and the Player page. Plain markup (no hooks), so a server page can use them
// and the edit form can use the same card as a live preview.
import Link from "next/link";
import { AwardTags } from "@/components/Awards";
import PfIcon from "@/components/PfIcons";
import Shirt from "@/components/Shirt";
import TeamBadge from "@/components/TeamBadge";
import type { MatchLine } from "@/lib/career";
import { oversText } from "@/lib/engine/engine";
import "./pf.css";

export const pfDate = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "");

/* ---------- the player card ---------- */
export type PfTeam = { id: string; name: string; mine?: boolean };

/** Role, hand, position and bowling as chips. */
function PfChipRow({ role, hand, position, bowling }: { role: string | null; hand: string | null; position: string | null; bowling: string | null }) {
  return (
    <div className="pf-chips">
      {role ? <span className="pf-chip role">{role}</span> : <span className="pf-chip quiet">Role not set</span>}
      {hand && <span className="pf-chip">{hand}</span>}
      {position && <span className="pf-chip">{position}</span>}
      {bowling && <span className="pf-chip">{bowling}</span>}
    </div>
  );
}

function PfTeamList({ communityId, teams }: { communityId: string; teams: PfTeam[] }) {
  if (teams.length === 0) return <p className="pf-noteam">Not in a team yet</p>;
  return (
    <ul className="pf-teams" aria-label="Teams">
      {teams.map((t) => (
        <li key={t.id}>
          <Link href={`/c/${communityId}/teams/${t.id}`} className={`pf-team${t.mine ? " mine" : ""}`}>
            <TeamBadge name={t.name} size="sm" />
            <span>{t.name}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/**
 * The player card, as drawn: a small gold shirt (number and initials), the name, one line under it, the award tags and the
 * three-dots menu. Without `compact` (the preview on Edit profile) the chips and teams sit inside the card.
 */
export function PfPlayerCard({
  communityId, name, number, subtitle, role, hand, position, bowling, teams, label = "Player", awards, menu, compact,
}: {
  communityId: string; name: string; number: number | null; subtitle?: string;
  role: string | null; hand: string | null; position: string | null; bowling: string | null;
  teams: PfTeam[]; label?: string;
  /** Player of the Match and Player of the Series tags under the name. */
  awards?: { pom: number; series: number; months?: string[]; nowKey?: string };
  /** The three-dots menu on the right. */
  menu?: React.ReactNode;
  /** Chips and teams are drawn by PfAbout instead, so the tabs are higher up. */
  compact?: boolean;
}) {
  return (
    <section className="pf-card" aria-label={label}>
      <div className="pf-card-top">
        <Shirt number={number} size="big" name={name} />
        <div className="pf-card-id">
          <h2><span className="pl">{name}</span></h2>
          {subtitle && <p className="pf-sub">{subtitle}</p>}
          {awards && <AwardTags {...awards} />}
        </div>
        {menu}
      </div>
      {!compact && <div className="pf-card-more"><PfChipRow role={role} hand={hand} position={position} bowling={bowling} /><PfTeamList communityId={communityId} teams={teams} /></div>}
    </section>
  );
}

/** "About and filters": the chips, the teams and whatever else belongs to the player, behind one row. */
export function PfAbout({ communityId, title = "About and filters", open, role, hand, position, bowling, teams, children }: {
  communityId: string; title?: string; open?: boolean; role: string | null; hand: string | null; position: string | null; bowling: string | null; teams: PfTeam[]; children?: React.ReactNode;
}) {
  return (
    <details className="pf-about" open={open || undefined}>
      <summary>{title}</summary>
      <div><PfChipRow role={role} hand={hand} position={position} bowling={bowling} /><PfTeamList communityId={communityId} teams={teams} />{children}</div>
    </details>
  );
}

/** The empty state: a dashed card with a chart icon and the same promise as today. */
export function PfStatsStart({ title = "Stats start here", text, action }: { title?: string; text: string; action?: React.ReactNode }) {
  return (
    <section className="pf-empty" aria-label={title}>
      <span className="pf-empty-ic" aria-hidden="true"><PfIcon name="chart" size={24} /></span>
      <b>{title}</b>
      <p>{text}</p>
      {action}
    </section>
  );
}

export const STATS_START_TEXT = "Records build only from matches scored in Indoor Khelo. Nothing is added by hand. Runs, wickets, catches and awards appear here after this player’s first finished match.";

/* ---------- details with Add buttons (my own profile) ---------- */
export function PfDetails({ rows, editHref }: { rows: [string, string | null][]; editHref: string }) {
  return (
    <section className="pf-box" aria-label="Player details">
      <div className="pf-box-head">
        <h2>Player details</h2>
        <Link href={editHref} className="pf-pencil" aria-label="Edit player details"><PfIcon name="pencil" size={18} /></Link>
      </div>
      <ul className="pf-rows">
        {rows.map(([label, value]) => (
          <li key={label}>
            <span className="muted">{label}</span>
            {value ? <b>{value}</b> : <Link href={editHref} className="pf-add" aria-label={`Add ${label.toLowerCase()}`}><PfIcon name="plus" size={16} />Add</Link>}
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ---------- "In this match": the gold card when opened from a scorecard ---------- */
const batText = (l: MatchLine) => l.bat.map((x) => `${x.runs}${x.out ? "" : "*"}`).join(", ");
const batSub = (l: MatchLine) => l.bat.map((x) => `${x.balls} balls · ${x.fours}×4 ${x.sixes}×6`).join("; ");
const bowlText = (l: MatchLine) => l.bowl.map((x) => `${x.wickets}/${x.runs}`).join(", ");
const bowlSub = (l: MatchLine) => l.bowl.map((x) => `${oversText(x.balls, l.ballsPerOver)} ov`).join(", ");

export function PfInThisMatch({ communityId, line }: { communityId: string; line: MatchLine }) {
  const f = line.field;
  const when = pfDate(line.when);
  return (
    <section className="pf-hero" aria-label="This match">
      <div className="pf-hero-top">
        <div className="pf-hero-id">
          <span className="pf-tag">In this match</span>
          <b>{line.teamName} v {line.opponent}</b>
          <small className="muted">{[when, line.numberUsed !== null ? `wore #${line.numberUsed}` : "joined the community after this match"].filter(Boolean).join(" · ")}</small>
        </div>
        <Link href={`/c/${communityId}/matches/${line.matchId}/report`} className="pf-open">Open the match <PfIcon name="chevron" size={16} /></Link>
      </div>
      <div className="pf-tiles two">
        <div className="pf-tile"><span className="pf-tl">Batting</span><b>{line.bat.length ? batText(line) : "–"}</b><small>{line.bat.length ? batSub(line) : "did not bat"}</small></div>
        <div className="pf-tile"><span className="pf-tl">Bowling</span><b>{line.bowl.length ? bowlText(line) : "–"}</b><small>{line.bowl.length ? bowlSub(line) : "did not bowl"}</small></div>
        <div className="pf-tile"><span className="pf-tl">Fielding</span><b>{f.catches + f.caughtBowled}</b><small>{f.catches + f.caughtBowled} catches, {f.runOuts} run-outs, {f.stumpings} stumpings</small></div>
        <div className={`pf-tile${line.pom ? " hi" : ""}`}><span className="pf-tl">Player of the Match points</span><b>{line.points}</b><small>{line.pom ? "Player of the Match" : "points in this match"}</small></div>
      </div>
      <p className="muted small" style={{ margin: "8px 0 0" }}>Career figures are below.</p>
    </section>
  );
}

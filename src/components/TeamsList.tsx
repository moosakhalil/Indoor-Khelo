"use client";
// The Teams screen as drawn: search, order chips, a card per team (badge, captain, players, last five, menu) and one table.
import "./b4.css";
import "./ts6.css";
import Link from "next/link";
import { useMemo, useState } from "react";
import ActionMenu, { type ActionItem } from "@/components/ActionMenu";
import { IconPlus, IconSearch, IconUsers } from "@/components/B4Icons";
import { Fold, Sec } from "@/components/Dk";
import TeamBadge from "@/components/TeamBadge";
import TeamDeleteDialog from "@/components/TeamDeleteDialog";
import WideTable from "@/components/WideTable";
import {
  MIN_PLAYERS, RESULT_LETTER, RESULT_WORD, filterTeams, leadersText, matchesText, playersText, sortTeams,
  type TableRow, type TeamItem,
} from "@/lib/teamList";

export function FormGuide({ form, big }: { form: TeamItem["form"]; big?: boolean }) {
  if (!form.length) return null;
  return (
    <div className={`tm-form${big ? " big" : ""}`} role="list" aria-label={`Last ${form.length} results, oldest first: ${form.map((f) => RESULT_WORD[f.result]).join(", ")}`}>
      {form.map((f, i) => (
        <span key={i} role="listitem" className={`tm-f ${f.result}`} title={`${RESULT_WORD[f.result]} v ${f.opponent}`} aria-label={`${RESULT_WORD[f.result]} v ${f.opponent}`}>{RESULT_LETTER[f.result]}</span>
      ))}
    </div>
  );
}

export function TeamBadgeMine({ name, mine, size = "md" }: { name: string; mine: boolean; size?: "sm" | "md" | "lg" }) {
  return (
    <span className={mine ? "tm-mine" : undefined}>
      <TeamBadge name={name} size={size} label={mine ? `Team ${name}, your team` : undefined} />
    </span>
  );
}

function TeamCard({ communityId, t }: { communityId: string; t: TeamItem }) {
  const [askDelete, setAskDelete] = useState(false);
  const base = `/c/${communityId}/teams/${t.id}`;
  const items: ActionItem[] = [
    { label: "Edit team", href: `${base}/edit` },
    { label: "Edit squad", href: `${base}/squad` },
    // Delete stays red and can be tapped: with matches it explains why it is not allowed instead of failing later.
    // Only the person who added the team, or an Admin, is offered it (lib/ownerRule.ts).
    ...(t.canDelete === false ? [] : [{ label: t.matches > 0 ? `Delete team (has ${matchesText(t.matches)}, not allowed)` : "Delete team…", danger: true, onSelect: () => setAskDelete(true) }]),
  ];
  return (
    <article className="card ts-card">
      <TeamBadgeMine name={t.name} mine={t.mine} />
      <div className="ts-main">
        <Link href={base} className="ts-name"><b>{t.name}</b></Link>
        {t.mine && <i className="ts-you">Your team</i>}
        <small>{[leadersText(t), playersText(t.squad), t.squad < MIN_PLAYERS ? `needs ${MIN_PLAYERS}+` : ""].filter(Boolean).join(" · ")}</small>
        {t.form.length > 0 ? (
          <small role="img" aria-label={`Last ${t.form.length} results, oldest first: ${t.form.map((f) => RESULT_WORD[f.result]).join(", ")}`}>Last {t.form.length}: {t.form.map((f) => RESULT_LETTER[f.result]).join(" ")}</small>
        ) : <small>No matches yet</small>}
      </div>
      <ActionMenu items={items} label={`Actions for ${t.name}`} />
      <TeamDeleteDialog open={askDelete} onClose={() => setAskDelete(false)} communityId={communityId} teamId={t.id} name={t.name} matchCount={t.matches} />
    </article>
  );
}

export function TeamTable({ communityId, rows, placeholder }: { communityId: string; rows: TableRow[]; placeholder?: boolean }) {
  if (rows.length === 0) {
    return placeholder ? (
      <section className="card" aria-label="Team table">
        <b>Team table</b>
        <p className="muted small" style={{ margin: "6px 0 0" }}>The table appears after the first finished match, ranked by wins, then win percentage, then runs.</p>
      </section>
    ) : null;
  }
  return (
    <>
      <WideTable className="ts-table" keep={2} bar={<Sec title="Table" />}>
        <table aria-label="Team table">
          <thead><tr><th scope="col">#</th><th scope="col">Team</th><th scope="col">P</th><th scope="col">W</th><th scope="col">L</th><th scope="col">T</th><th scope="col">Win%</th><th scope="col">Runs</th></tr></thead>
          <tbody>
            {rows.map((t) => (
              <tr key={t.id} className={t.mine ? "me" : undefined}>
                <td>{t.rank}</td>
                <td><span className="gt-nm"><Link href={`/c/${communityId}/teams/${t.id}`}>{t.name}</Link></span>{t.mine && <span className="ld-sr"> (your team)</span>}</td>
                <td>{t.played}</td><td><b>{t.won}</b></td><td>{t.lost}</td><td>{t.tied}</td>
                <td>{t.winPercent === null ? "–" : `${t.winPercent.toFixed(0)}%`}</td><td>{t.totalRuns}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </WideTable>
    </>
  );
}

export default function TeamsList({ communityId, teams, table }: { communityId: string; teams: TeamItem[]; table: TableRow[] }) {
  const [query, setQuery] = useState("");
  const [by, setBy] = useState<"az" | "record">("az");
  const shown = useMemo(() => sortTeams(filterTeams(teams, query), by), [teams, query, by]);
  const newTeam = `/c/${communityId}/teams/new`;

  if (teams.length === 0) {
    return (
      <div className="dk-empty">
        <span className="ml-empty-icon"><IconUsers size={30} /></span>
        <h2>Make your first team</h2>
        <p>Teams save your regular players. Each match picks its own lineup.</p>
        <Link href={newTeam} className="btn gold small"><IconPlus size={16} /> New team</Link>
      </div>
    );
  }

  return (
    <div className="stack tm-list-pad">
      <div className="ml-search">
        <IconSearch />
        <input type="search" className="field" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search teams" aria-label="Search teams" autoComplete="off" />
        {query && <button type="button" className="ml-clear" onClick={() => setQuery("")} aria-label="Clear what you typed">Clear</button>}
      </div>
      <div className="dk-chips" role="group" aria-label="Order of teams">
        <button type="button" className="dk-chip" aria-pressed={by === "az"} onClick={() => setBy("az")}>A to Z</button>
        <button type="button" className="dk-chip" aria-pressed={by === "record"} onClick={() => setBy("record")}>By record</button>
      </div>
      {shown.length === 0 ? (
        <div className="dk-empty" role="status">
          <h2>No team for “{query.trim()}”</h2>
          <button type="button" className="btn small" onClick={() => setQuery("")}>Clear the search</button>
        </div>
      ) : shown.map((t) => <TeamCard key={t.id} communityId={communityId} t={t} />)}
      <TeamTable communityId={communityId} rows={table} placeholder />
      <Fold title="How the table works">
        <p className="muted small">Ranked by wins, then win percentage, then runs. T is tied. Teams with no matches show as cards only. Any member can create or edit teams; each team shows who added it and who changed it last, on its page.</p>
      </Fold>
      <Link href={newTeam} className="btn gold small tm-fab"><IconPlus size={16} /> New team</Link>
    </div>
  );
}

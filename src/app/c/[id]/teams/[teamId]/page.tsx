import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { TeamScoresChart } from "@/components/AnalyticsParts";
import { IconPlus } from "@/components/B4Icons";
import { Fold, Sec, Strip } from "@/components/Dk";
import Frame from "@/components/Frame";
import { MatchRows } from "@/components/HomeParts";
import PanelTabs from "@/components/PanelTabs";
import Shirt from "@/components/Shirt";
import { SquadCard, TeamTopActions } from "@/components/TeamPageBits";
import { TeamBadgeMine } from "@/components/TeamsList";
import { scoresSeries, teamForm } from "@/lib/analytics";
import { listApprovedMembers, requireMember } from "@/lib/community";
import { teamMatchCounts } from "@/lib/listB4";
import { mayManage } from "@/lib/ownerRule";
import { recentResults, teamContributors, teamRecord, teamTable } from "@/lib/reports";
import { loadScoreLines } from "@/lib/scoreLine";
import { requireAcceptedUser } from "@/lib/session";
import { getTeam, listSquad, listTeams, teamsOfPlayer } from "@/lib/teams";
import { RESULT_LETTER, RESULT_WORD } from "@/lib/teamList";
import { getZone } from "@/lib/zone";
import { PLAYING_ROLES, labelOf, ordinal } from "@/lib/validation";
import WideTable from "@/components/WideTable";
import "@/components/b4.css";
import "@/components/home.css";
import "@/components/ts6.css";

export const metadata: Metadata = { title: "Team" };

export default async function TeamPage({ params }: { params: Promise<{ id: string; teamId: string }> }) {
  const { id, teamId } = await params;
  const user = await requireAcceptedUser();
  const { membership } = await requireMember(id, user.id);
  const team = await getTeam(id, teamId);
  if (!team) notFound();
  const canDelete = mayManage({ id: user.id, admin: membership.role === "admin" }, team.created_by);   // who added the team, or an Admin
  const [squad, rec, who, members, teams, counts, squads] = await Promise.all([
    listSquad(teamId), teamRecord(id, teamId), teamContributors(id, teamId), listApprovedMembers(id), listTeams(id), teamMatchCounts(id), teamsOfPlayer(id, user.id),
  ]);
  const table = (await teamTable(id, teams.map((t) => ({ id: t.id, name: t.name })))).filter((t) => t.played > 0);
  const position = table.findIndex((t) => t.id === teamId);
  const numberOf = new Map(members.map((m) => [m.user_id, m.player_number]));
  const mine = squads.some((s) => s.id === teamId) || team.captain_id === user.id || team.vice_captain_id === user.id;
  const matchCount = counts.get(teamId) ?? 0;
  const formStrip = teamForm(rec.history).strip.map((h) => ({ result: h.result, opponent: h.opponent }));
  const [results, tz] = await Promise.all([recentResults(id, 100, teamId), getZone()]);
  const lines = await loadScoreLines(results.map((r) => r.id));
  const newMatch = `/c/${id}/matches/new?team=${teamId}`;
  const person = (uid: string | null, name: string | null) => (uid && name ? <Link href={`/c/${id}/players/${uid}`}>{name}</Link> : null);

  const matchesTab = results.length === 0 ? (
    <div className="dk-empty">
      <b>No finished matches yet</b>
      <p>The record fills in after the first match.</p>
      <Link href={newMatch} className="btn gold small"><IconPlus size={16} /> New match</Link>
    </div>
  ) : <MatchRows id={id} tz={tz} results={results.map((r) => ({ ...r, line: lines.get(r.id) ?? null }))} />;

  const squadTab = (
    <SquadCard
      communityId={id}
      teamId={teamId}
      teamName={team.name}
      rows={squad.map((m) => ({ user_id: m.user_id, name: m.name, player_number: m.player_number, role: labelOf(PLAYING_ROLES, m.playing_role) || null }))}
      captainId={team.captain_id}
      viceId={team.vice_captain_id}
      me={user.id}
    />
  );

  const statsTab = rec.played === 0 ? <div className="dk-empty"><b>No figures yet</b><p>They appear after the first finished match.</p></div> : (
    <div className="stack">
      <Strip label="Runs" items={[[rec.totalRuns, "Total runs"], [rec.highest ?? "–", "Highest"], [rec.lowest ?? "–", "Lowest"]]} />
      {formStrip.length > 0 && (
        <section className="card">
          <b>Form, last {formStrip.length} (oldest first)</b>
          <div className="ts-balls" role="list" style={{ marginTop: 6 }}>
            {formStrip.map((f, i) => <span key={i} role="listitem" className={`ts-ball ${f.result}`} aria-label={`${RESULT_WORD[f.result]} v ${f.opponent}`} title={`${RESULT_WORD[f.result]} v ${f.opponent}`}>{RESULT_LETTER[f.result]}</span>)}
          </div>
        </section>
      )}
      <section className="card">
        <b>Scores over time</b>
        <small className="muted" style={{ display: "block" }}>Each bar is this team&rsquo;s score. Green won, red lost, gold tied; the letter and the number say the same.</small>
        <TeamScoresChart series={scoresSeries(rec.history)} />
      </section>
      {rec.headToHead.length > 0 && (
        <>
          <WideTable className="ts-table one" keep={1} bar={<Sec title="Head to head" />}>
            <table aria-label="Head to head">
              <thead><tr><th scope="col">Against</th><th scope="col">P</th><th scope="col">W</th><th scope="col">L</th><th scope="col">T</th></tr></thead>
              <tbody>
                {rec.headToHead.map((h) => <tr key={h.opponent}><td>{h.opponent}</td><td>{h.played}</td><td><b>{h.won}</b></td><td>{h.lost}</td><td>{h.tied}</td></tr>)}
              </tbody>
            </table>
          </WideTable>
          <Fold title="Highest and lowest against each team">
            {rec.headToHead.filter((h) => h.highestFor !== null).map((h) => (
              <p key={h.opponent} className="muted small"><b>v {h.opponent}:</b> this team scored: highest {h.highestFor}, lowest {h.lowestFor}. {h.opponent} scored: highest {h.highestAgainst}, lowest {h.lowestAgainst}.</p>
            ))}
          </Fold>
        </>
      )}
      {who.length > 0 && (
        <>
          <WideTable className="ts-table" keep={2} bar={<Sec title="Player contributions" />}>
            <table aria-label="Player contributions">
              <thead><tr><th scope="col">#</th><th scope="col">Player</th><th scope="col">M</th><th scope="col">Runs</th><th scope="col">Wkts</th></tr></thead>
              <tbody>
                {who.slice(0, 8).map((w) => (
                  <tr key={`${w.userId ?? w.name}`}>
                    <td><Shirt number={w.userId ? numberOf.get(w.userId) ?? null : null} size="small" /></td>
                    <td><span className="gt-nm">{w.userId ? <Link href={`/c/${id}/players/${w.userId}`}>{w.name}</Link> : <>{w.name} <small className="muted">(guest)</small></>}</span></td>
                    <td>{w.matches}</td><td>{w.runs}</td><td>{w.wickets}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </WideTable>
        </>
      )}
    </div>
  );

  return (
    <Frame communityId={id} title={team.name} back={`/c/${id}/teams`}>
      <div className="stack">
        <section className="card ts-hero" aria-label="Team">
          <TeamBadgeMine name={team.name} mine={mine} />
          <div className="grow">
            <h2>{team.name}</h2>
            <p>
              {team.captain_id ? <>Captain {person(team.captain_id, team.captain_name)}</> : "No captain yet"}
              {" · Vice-captain: "}{person(team.vice_captain_id, team.vice_name) ?? "not chosen"}
              {mine ? " · your team" : ""}
            </p>
            {team.description && <p>{team.description}</p>}
          </div>
          <TeamTopActions communityId={id} teamId={teamId} name={team.name} matchCount={matchCount} canDelete={canDelete} />
        </section>
        <Strip label="Team record" items={[[rec.played, "Played"], [rec.won, "Won"], [rec.lost, "Lost"], [rec.tied, "Tied"], [rec.winPercent === null ? "–" : `${rec.winPercent.toFixed(0)}%`, "Win"]]} />
        <div className="ts-pills">
          {position >= 0 && <span className="ts-pill">{ordinal(position + 1)} of {table.length} in the table</span>}
          <span className="ts-pill">{squad.length} player{squad.length === 1 ? "" : "s"}</span>
        </div>
        <PanelTabs label="Team sections" tabs={[{ key: "matches", label: "Matches", content: matchesTab }, { key: "squad", label: "Squad", content: squadTab }, { key: "stats", label: "Stats", content: statsTab }]} />
        <p className="ts-by">Added by <b>{team.added_by ?? "—"}</b> · Changed by <b>{team.changed_by ?? "—"}</b></p>
      </div>
    </Frame>
  );
}

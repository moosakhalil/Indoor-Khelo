// Phase B (UI redesign), Builder 4: read-only queries for the matches list and the teams list. Nothing is written here.
import { nameNow, retitle } from "@/lib/teamNames";
import { query } from "@/lib/db";
import { buildState } from "@/lib/engine/engine";
import type { ScoreEvent } from "@/lib/engine/types";
import { NO_SUMMARY, liveSummary, pastSummary, type CardSummary } from "@/lib/matchSummary";
import type { MatchStatus } from "@/lib/matchRules";

/** Score or result for every live, paused, completed and abandoned match in the list. A match that cannot be read just has no summary. */
export async function matchSummaries(matches: { id: string; status: MatchStatus }[]): Promise<Map<string, CardSummary>> {
  const out = new Map<string, CardSummary>();
  const liveIds = matches.filter((m) => m.status === "live" || m.status === "paused").map((m) => m.id);
  const pastIds = matches.filter((m) => m.status === "completed" || m.status === "abandoned").map((m) => m.id);
  if (liveIds.length) {
    const rows = await query<{ id: string; match_id: string; seq: number; type: string; payload: unknown; reason: string | null; actor_name: string | null }>(
      "select id, match_id, seq, type, payload, reason, actor_name from match_event where match_id = any($1::uuid[]) order by match_id, seq", [liveIds]);
    const by = new Map<string, ScoreEvent[]>();
    for (const r of rows) {
      const list = by.get(r.match_id) ?? [];
      list.push({ id: r.id, seq: r.seq, type: r.type, payload: r.payload, reason: r.reason ?? undefined, by: r.actor_name ?? undefined } as unknown as ScoreEvent);
      by.set(r.match_id, list);
    }
    for (const id of liveIds) {
      try {
        const built = buildState(by.get(id) ?? []);
        out.set(id, built.ok ? liveSummary(built.state) : NO_SUMMARY);
      } catch {
        out.set(id, NO_SUMMARY);
      }
    }
  }
  if (pastIds.length) {
    const rows = await query<{ id: string; text: string | null; scores: Parameters<typeof pastSummary>[0]; saved1: string; saved2: string; n1: string; n2: string; winner: number | null; pom: string | null; bpo: number | null; matchNo: number | null }>(
      `select m.id, m.result->>'text' as text, (m.result->>'winner')::int as winner, (select string_agg(p.name, ', ' order by p.name) from match_stat p where p.match_id = m.id and p.pom) as pom, m.scores, s1.name as saved1, s2.name as saved2, ${nameNow("s1")} as n1, ${nameNow("s2")} as n2,
              (m.rules->>'ballsPerOver')::int as bpo,
              case when m.status = 'completed' then (select count(*)::int from cricket_match x where x.community_id = m.community_id and x.status = 'completed' and coalesce(x.started_at, x.scheduled_at) <= coalesce(m.started_at, m.scheduled_at)) end as "matchNo"
         from cricket_match m join match_side s1 on s1.match_id = m.id and s1.position = 1 join match_side s2 on s2.match_id = m.id and s2.position = 2
        where m.id = any($1::uuid[])`, [pastIds]);
    for (const r of rows) {
      const card = pastSummary(r.scores, r.text === null ? null : retitle(r.text, [[r.saved1, r.n1], [r.saved2, r.n2]]), r.bpo || 6);
      out.set(r.id, { ...card, ...(r.winner === 1 || r.winner === 2 ? { winner: r.winner } : {}), ...(r.pom ? { pom: r.pom } : {}), ...(r.matchNo ? { matchNo: r.matchNo } : {}) });
    }
  }
  return out;
}

/** How many matches use each team of the community. A team with matches cannot be deleted. */
export async function teamMatchCounts(communityId: string): Promise<Map<string, number>> {
  const rows = await query<{ team_id: string; n: number }>(
    "select s.team_id, count(*)::int as n from match_side s join team t on t.id = s.team_id where t.community_id = $1 group by s.team_id", [communityId]);
  return new Map(rows.map((r) => [r.team_id, r.n]));
}

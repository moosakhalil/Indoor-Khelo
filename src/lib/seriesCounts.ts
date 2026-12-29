// How many Player of the Series awards each member holds: worked out from finished series, nothing is stored.
import { playerOfSeries } from "@/lib/seriesAward";
import { seriesAwardLines } from "@/lib/seriesAwardDb";
import { listSeries } from "@/lib/seriesDb";

/** A series is finished when it was closed, or its result can no longer change. */
const finished = (s: { status: string; status_view?: { clinched: boolean } }) => s.status === "closed" || !!s.status_view?.clinched;

/** Each finished series with its Player of the Series award. */
export async function seriesAwardsOf(communityId: string, onlySeries?: string | null, known?: Awaited<ReturnType<typeof listSeries>>) {
  const all = (known ?? (await listSeries(communityId))).filter((s) => finished(s) && (!onlySeries || s.id === onlySeries));
  return Promise.all(all.map(async (s) => ({ id: s.id, name: s.name, award: playerOfSeries(await seriesAwardLines(communityId, s.id)) })));
}

export async function seriesAwardCounts(communityId: string, onlySeries?: string | null, known?: Awaited<ReturnType<typeof listSeries>>): Promise<Map<string, number>> {
  const counts = new Map<string, number>();
  for (const s of await seriesAwardsOf(communityId, onlySeries, known)) for (const w of s.award?.winners ?? []) counts.set(w.userId, (counts.get(w.userId) ?? 0) + 1);
  return counts;
}

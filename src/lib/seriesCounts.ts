// How many Player of the Series awards each member holds: worked out from finished series, nothing is stored.
import { playerOfSeries } from "@/lib/seriesAward";
import { seriesAwardLines } from "@/lib/seriesAwardDb";
import { listSeries } from "@/lib/seriesDb";

/** A series is finished when it was closed, or its result can no longer change. */
const finished = (s: { status: string; status_view?: { clinched: boolean } }) => s.status === "closed" || !!s.status_view?.clinched;

export async function seriesAwardCounts(communityId: string, onlySeries?: string | null, known?: Awaited<ReturnType<typeof listSeries>>): Promise<Map<string, number>> {
  const all = (known ?? (await listSeries(communityId))).filter((s) => finished(s) && (!onlySeries || s.id === onlySeries));
  const counts = new Map<string, number>();
  const awards = await Promise.all(all.map(async (s) => playerOfSeries(await seriesAwardLines(communityId, s.id))));
  for (const a of awards) for (const w of a?.winners ?? []) counts.set(w.userId, (counts.get(w.userId) ?? 0) + 1);
  return counts;
}

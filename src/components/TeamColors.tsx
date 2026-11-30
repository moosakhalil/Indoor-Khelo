// Puts the community's team colours on the page (see lib/teamColors.ts).
import { isUuid } from "@/lib/community";
import { query } from "@/lib/db";
import { teamColorCss } from "@/lib/teamColors";

export default async function TeamColors({ communityId }: { communityId: string }) {
  if (!isUuid(communityId)) return null;
  const rows = await query<{ name: string }>("select name from team where community_id = $1 order by created_at, id", [communityId]);
  return rows.length ? <style>{teamColorCss(rows.map((r) => r.name))}</style> : null;
}

import { DkRow, Sec } from "@/components/Dk";

export type EnMine = { id: string; name: string; role: "admin" | "member"; status: string; player_number: number | null };

/** "Admin · number 7", "Member · number 12", or "Request sent, waiting for the Admin" for a pending one. */
export function mineMeta(c: EnMine): string {
  if (c.status === "pending") return "Request sent, waiting for the Admin";
  return `${c.role === "admin" ? "Admin" : "Member"} · number ${c.player_number ?? "–"}`;
}

/** The "Your communities" rows on /choose: the name and one line. A pending one says Pending in words, never colour only. */
export default function EnCommunityList({ mine }: { mine: EnMine[] }) {
  return (
    <>
      <Sec title="Your communities" />
      <ul className="dk-list ft6-ul" aria-label={`${mine.length} communities`}>
        {mine.map((c) => (
          <li key={c.id}>
            <DkRow
              href={c.status === "pending" ? `/c/${c.id}/waiting` : `/c/${c.id}`}
              title={c.name}
              sub={c.status === "pending" ? <><span>Pending</span> · {mineMeta(c)}</> : mineMeta(c)}
            />
          </li>
        ))}
      </ul>
    </>
  );
}

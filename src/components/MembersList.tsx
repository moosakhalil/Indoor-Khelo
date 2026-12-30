"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import Ic from "@/components/B3Icons";
import { Fold } from "@/components/Dk";
import ManageMember from "@/components/ManageMember";
import Shirt from "@/components/Shirt";
import WideTable from "@/components/WideTable";
import { COMMUNITY_MEMBER_CAP } from "@/lib/validation";
import { FILTER_CHIPS, SORTS, countFor, playingRoleLabel, visibleMembers, type MemberFilter, type MemberItem, type MemberSort } from "@/lib/b3";
import type { MemberFigures } from "@/lib/b3Data";
import "./b3.css";
import "./cm6.css";

/** A member whose pop-up is open on arrival (the /members/[userId] address), with what that address carried. */
export type MemberOpen = { userId: string; wants?: "role" | "number" | "remove"; error?: string; done?: boolean };

const NONE: MemberFigures = { matches: 0, runs: 0, wickets: 0 };

/**
 * Search by name (any part) or by exact player number, filter by role, sort. A table of everyone with matches, runs and
 * wickets. The name always opens the player page. For an Admin the shirt, or the rest of the row, opens the pop-up with
 * the Admin actions; for everyone else the rest of the row opens the player page too.
 */
export default function MembersList({
  members, meId, isAdmin, communityId, communityName = "this community", figures = {}, pending = 0, open,
}: {
  members: MemberItem[];
  meId: string;
  isAdmin: boolean;
  communityId: string;
  communityName?: string;
  figures?: Record<string, MemberFigures>;
  /** Join requests waiting (Admin only). */
  pending?: number;
  open?: MemberOpen;
}) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<MemberFilter>("all");
  const [sort, setSort] = useState<MemberSort>("name");
  const [picked, setPicked] = useState<string | null>(open?.userId ?? null);
  const shown = visibleMembers(members, q, filter, sort);
  const places = Math.max(0, COMMUNITY_MEMBER_CAP - members.length);
  const searching = q.trim() !== "";
  const clearAll = () => { setQ(""); setFilter("all"); };
  const selected = isAdmin ? members.find((m) => m.user_id === picked) : undefined;
  const close = () => {
    setPicked(null);
    if (open) router.replace(`/c/${communityId}/members`, { scroll: false });
  };

  return (
    <div className="stack">
      <div className="cm6-top">
        <Link href={`/c/${communityId}/invite`} className="btn gold small">Invite</Link>
        {isAdmin && <Link href={`/c/${communityId}/requests`} className="btn small">{pending ? `Requests ${pending}` : "Requests"}</Link>}
      </div>

      <div className="mb-search">
        <span className="mb-lens" aria-hidden="true"><Ic name="search" /></span>
        <input className="field" type="search" placeholder="Search by name or number" aria-label="Search members by name or exact player number" value={q} onChange={(e) => setQ(e.target.value)} />
        {q !== "" && <button type="button" className="mb-clear" aria-label="Clear search" onClick={() => setQ("")}><Ic name="close" /></button>}
      </div>

      <div className="dk-chips one" role="group" aria-label="Filter by role">
        {FILTER_CHIPS.map((c) => (
          <button key={c.value} type="button" className={`dk-chip${filter === c.value ? " on" : ""}`} aria-pressed={filter === c.value} onClick={() => setFilter(c.value)}>
            {c.label} {countFor(members, c.value)}
          </button>
        ))}
      </div>

      <Fold title={`Sort: ${SORTS.find((s) => s.value === sort)!.label}`}>
        <div className="dk-chips" role="group" aria-label="Sort members">
          {SORTS.map((s) => (
            <button key={s.value} type="button" className={`dk-chip${sort === s.value ? " on" : ""}`} aria-pressed={sort === s.value} onClick={() => setSort(s.value)}>{s.label}</button>
          ))}
        </div>
      </Fold>

      <p className="cm6-hint" role="status" aria-live="polite">
        {shown.length === members.length ? "" : `Showing ${shown.length} · `}{members.length} of {COMMUNITY_MEMBER_CAP} members, {places} {places === 1 ? "place" : "places"} left
      </p>

      {shown.length === 0 ? (
        <section className="card mb-empty" aria-live="polite">
          <span className="mb-eic" aria-hidden="true"><Ic name="search" /></span>
          <h2>No one matches</h2>
          <p className="muted small" style={{ margin: 0 }}>
            {searching ? <>Nothing found for “{q.trim()}”. Search works on the name or an exact player number.</> : "Nobody has this role yet. Try another filter."}
          </p>
          <button type="button" className="btn ghost" onClick={clearAll}>{searching ? "Clear search" : "Show everyone"}</button>
        </section>
      ) : (
        <WideTable className="cm6-members" keep={2} bar={<><h2>Members</h2><small>{shown.length} shown</small></>}>
          <table aria-label="Members">
            <thead>
              <tr>
                <th scope="col"><span className="cm6-sr">Shirt</span></th>
                <th scope="col">Name</th>
                <th scope="col">Role</th>
                <th scope="col"><abbr title="Matches">M</abbr></th>
                <th scope="col"><abbr title="Runs">R</abbr></th>
                <th scope="col"><abbr title="Wickets">W</abbr></th>
              </tr>
            </thead>
            {/* A tap anywhere on a row is a shortcut for a finger or mouse only. The keyboard has the same two ways in as
                real controls in the row: the name link, and for an Admin the shirt button. */}
            <tbody
              onClick={(e) => {
                const at = e.target as Element;
                const userId = at.closest("tr")?.getAttribute("data-member");
                if (!userId || at.closest("a, button")) return;
                if (isAdmin) setPicked(userId);
                else router.push(`/c/${communityId}/players/${userId}`);
              }}
            >
              {shown.map((m) => {
                const me = m.user_id === meId;
                const player = `/c/${communityId}/players/${m.user_id}`;
                const f = figures[m.user_id] ?? NONE;
                const shirt = <Shirt number={m.player_number} size="small" />;
                return (
                  <tr key={m.user_id} data-member={m.user_id} className={me ? "me" : undefined}>
                    <td>
                      {isAdmin ? (
                        <button type="button" className="cm6-open" aria-haspopup="dialog" aria-label={`Actions for ${m.name}`} onClick={() => setPicked(m.user_id)}>{shirt}</button>
                      ) : shirt}
                    </td>
                    <td>
                      <Link href={player} className="cm6-link cm6-name" aria-label={`Open ${m.name}${me ? " (you)" : ""}`}><span className="gt-nm">{m.name}</span></Link>
                      {m.role === "admin" && <span className="cm6-admin">Admin</span>}
                      {m.player_number === null && <small className="cm6-under">Choosing a new number</small>}
                    </td>
                    <td>{playingRoleLabel(m.playing_role) || "–"}</td>
                    <td>{f.matches}</td>
                    <td>{f.runs}</td>
                    <td>{f.wickets}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </WideTable>
      )}
      <p className="cm6-hint">{isAdmin ? "Tap a name to see the profile. Tap the shirt or the rest of a row to manage someone." : "Tap a player to see their profile."}</p>

      {selected && (
        <ManageMember
          key={selected.user_id}
          communityId={communityId}
          communityName={communityName}
          userId={selected.user_id}
          name={selected.name}
          role={selected.role}
          number={selected.player_number}
          isSelf={selected.user_id === meId}
          adminCount={countFor(members, "admin")}
          initialError={open?.userId === selected.user_id ? open.error : undefined}
          initialDone={open?.userId === selected.user_id ? open.done : undefined}
          autoOpen={open?.userId === selected.user_id ? open.wants : undefined}
          onClose={close}
        />
      )}
    </div>
  );
}

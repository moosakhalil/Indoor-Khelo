"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { leaveAction, setRoleAction } from "@/app/actions2";
import CnIc from "@/components/CnIcons";
import CnSubmit from "@/components/CnSubmit";
import { DkList, Empty, Kv, Note } from "@/components/Dk";
import LdSheet from "@/components/LdSheet";
import Shirt from "@/components/Shirt";
import { matchesSuccessor } from "@/lib/cn";
import "./cn.css";
import "./cm6.css";

export type Successor = { user_id: string; name: string; player_number: number | null };

/** Member (or an Admin with another Admin): a pop-up with what happens in plain rows, then Stay and the red Leave button. */
export function LeaveCard({
  communityId, communityName, role, number, justUnblocked,
}: {
  communityId: string;
  communityName: string;
  role: "admin" | "member";
  number: number | null;
  /** Arrived after making someone else Admin (`?blocked=1`). */
  justUnblocked?: boolean;
}) {
  const router = useRouter();
  const back = `/c/${communityId}/community`;
  return (
    <LdSheet open title={`Leave ${communityName}?`} onClose={() => router.push(back)}>
      <div className="cm6-sheet">
        {justUnblocked && (
          <div className="cn-banner green" role="status">
            <CnIc name="check" />
            <div><b>You can leave now</b><span>You are no longer the only Admin.</span></div>
          </div>
        )}
        <Kv
          label="What happens when you leave"
          rows={[
            ["Your stats", "Stay with you"],
            ["Old scorecards", "Keep your name and number"],
            [`Your number ${number}`, "Free at once"],
            ["Later", "You can ask to join again"],
          ]}
        />
        <p className="cm6-hint">You are leaving as {role === "admin" ? "an Admin" : "a Member"}. Others can pick your number straight away.</p>
        <form action={leaveAction} className="cm6-two">
          <input type="hidden" name="communityId" value={communityId} />
          <Link href={back} className="btn" data-autofocus>Stay</Link>
          <CnSubmit className="btn cn-leavebtn" pendingLabel="Leaving…">Leave</CnSubmit>
        </form>
      </div>
    </LdSheet>
  );
}

/** The only Admin: must hand over the role first (or delete the community). Search the members and make one of them Admin. */
export function OnlyAdminCard({ communityId, candidates }: { communityId: string; candidates: Successor[] }) {
  const [q, setQ] = useState("");
  const shown = candidates.filter((c) => matchesSuccessor(c.name, c.player_number, q));
  return (
    <div className="stack">
      <Note tone="gold" role="status">You are the only Admin. Choose another before leaving.</Note>

      {candidates.length > 0 ? (
        <>
          <div className="cn-search">
            <CnIc name="search" />
            <label className="cn-sr" htmlFor="cn-ssearch">Search members</label>
            <input id="cn-ssearch" type="search" className="field" placeholder="Search members" value={q} autoComplete="off" onChange={(e) => setQ(e.target.value)} />
            {q && <button type="button" className="cn-x" aria-label="Clear search" onClick={() => setQ("")}><CnIc name="close" /></button>}
          </div>
          {shown.length === 0 ? (
            <p className="cn-none" role="status">No one matches that search.</p>
          ) : (
            <DkList>
              {shown.map((m) => (
                <form key={m.user_id} action={setRoleAction} className="dk-row cm6-succ">
                  <input type="hidden" name="communityId" value={communityId} />
                  <input type="hidden" name="userId" value={m.user_id} />
                  <input type="hidden" name="role" value="admin" />
                  <input type="hidden" name="next" value={`/c/${communityId}/leave`} />
                  <Shirt number={m.player_number} size="small" />
                  <span><Link href={`/c/${communityId}/players/${m.user_id}`} className="cm6-link cm6-name">{m.name}</Link></span>
                  <CnSubmit className="btn small" pendingLabel="Saving…">Make Admin<span className="cn-sr"> {m.name}</span></CnSubmit>
                </form>
              ))}
            </DkList>
          )}
          <p className="cm6-hint">{candidates.length} {candidates.length === 1 ? "member" : "members"} to choose from.</p>
        </>
      ) : (
        <Empty title="No other members yet">
          <p>Invite someone and make them Admin, or delete the community.</p>
        </Empty>
      )}

      <Link href={`/c/${communityId}/delete`} className="btn red">Delete community instead</Link>
      <Link href={`/c/${communityId}/community`} className="cm6-gold-link">Stay</Link>
    </div>
  );
}

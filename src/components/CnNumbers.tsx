"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { resetNumberB3 } from "@/app/actionsB3";
import CnIc from "@/components/CnIcons";
import ConfirmDialog from "@/components/ConfirmDialog";
import { Fold } from "@/components/Dk";
import Shirt from "@/components/Shirt";
import { useSnackbar } from "@/components/Snackbar";
import WideTable from "@/components/WideTable";
import { ALL_NUMBERS, matchesPerson, sortByNumber, type NumberMember } from "@/lib/cn";
import { manageNotice } from "@/lib/b3";
import "./cn.css";
import "./cm6.css";

/** The number map: 1 to 99, the ones in use are gold. Plain markup, used in the side panel (wide screens) and in a fold under the table. */
export function NumberMap({ used, className }: { used: number[]; className?: string }) {
  const set = new Set(used);
  return (
    <section className={`cn-map ${className ?? ""}`} aria-label="Number map">
      <h2>Number map</h2>
      <div className="cn-mapgrid" role="list">
        {ALL_NUMBERS.map((n) => (
          <span key={n} role="listitem" className={`cn-cell${set.has(n) ? " used" : ""}`} aria-label={`${n}, ${set.has(n) ? "in use" : "free"}`}>{n}</span>
        ))}
      </div>
      <ul className="cn-legend" aria-label="Legend">
        <li><i className="sw sel" aria-hidden="true" />In use ({set.size})</li>
        <li><i className="sw free" aria-hidden="true" />Free ({ALL_NUMBERS.length - set.size})</li>
      </ul>
    </section>
  );
}

/**
 * Player numbers for the Admin: search by name or number, then a table with "Reset" and "Manage" on every row. People
 * without a number come first and are marked. The reset asks first and names the number and the person.
 */
export default function CnNumbers({ communityId, communityName, members, meId }: { communityId: string; communityName: string; members: NumberMember[]; meId?: string }) {
  const router = useRouter();
  const { show } = useSnackbar();
  const [q, setQ] = useState("");
  const [target, setTarget] = useState<NumberMember | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [errorName, setErrorName] = useState("This member");
  const rows = sortByNumber(members).filter((m) => matchesPerson(m.name, m.player_number, q));
  const withNumber = members.filter((m) => m.player_number !== null).length;
  const failure = errorCode ? manageNotice(errorCode, errorName) : null;

  async function reset() {
    const t = target;
    if (!t) return;
    const out = await resetNumberB3(communityId, t.user_id).catch(() => "error" as const);
    setTarget(null);
    if (out !== "ok") {
      setErrorName(t.name);
      setErrorCode(out);
      return;
    }
    setErrorCode(null);
    show({ message: `Number ${t.player_number} freed. ${t.name} must choose a new number.`, tone: "success" });
    router.refresh();
  }

  return (
    <div className="stack">
      {failure && (
        <div className="cn-banner red" role="alert">
          <CnIc name="warn" />
          <div><b>{failure.headline}</b><span>{failure.body}</span></div>
        </div>
      )}

      <div className="cn-search">
        <CnIc name="search" />
        <label className="cn-sr" htmlFor="cn-nsearch">Search by name or number</label>
        <input id="cn-nsearch" type="search" className="field" placeholder="Search by name or number" value={q} autoComplete="off" onChange={(e) => setQ(e.target.value)} />
        {q && <button type="button" className="cn-x" aria-label="Clear search" onClick={() => setQ("")}><CnIc name="close" /></button>}
      </div>

      <p className={q.trim() ? "cm6-hint" : "cm6-sr"} role="status">{q.trim() ? `${rows.length} of ${members.length} members` : ""}</p>

      {rows.length === 0 ? (
        <p className="cn-none">No one matches. Search a name, or an exact number.</p>
      ) : (
        <WideTable className="cm6-nums" keep={2} bar={<><h2>All members</h2><small>{members.length} of 99</small></>}>
          <table aria-label={`All members (${members.length} of 99)`}>
            <thead><tr><th scope="col">No</th><th scope="col">Name</th><th scope="col">Actions</th></tr></thead>
            <tbody>
              {rows.map((m) => {
                const none = m.player_number === null;
                return (
                  <tr key={m.user_id} className={m.user_id === meId ? "me" : undefined}>
                    <td><Shirt number={m.player_number} size="small" /></td>
                    <td>
                      <Link href={`/c/${communityId}/players/${m.user_id}`} className="cm6-link cm6-name" aria-label={`Open ${m.name}`}><span className="gt-nm">{m.name}</span></Link>
                      {m.user_id === meId && <span className="cm6-sr"> (you)</span>}
                      {none && <span className="cm6-under"><span className="cn-badge orange">No number</span> Has not picked a number yet</span>}
                    </td>
                    <td>
                      <span className="cm6-acts">
                        <button type="button" disabled={none} onClick={() => setTarget(m)} aria-label={none ? `Reset number for ${m.name}: no number yet` : `Reset number ${m.player_number} for ${m.name}`}>Reset</button>
                        <span aria-hidden="true">·</span>
                        <Link href={`/c/${communityId}/members/${m.user_id}`} aria-label={`Manage ${m.name}`}>Manage</Link>
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </WideTable>
      )}

      <Fold title="Number map 1 to 99" className="cm6-numfold cn-map-inline">
        <NumberMap used={members.flatMap((m) => (m.player_number === null ? [] : [m.player_number]))} />
      </Fold>

      <p className="cm6-hint"><b>No conflicts</b>. Every number belongs to one person, because numbers are first come, first served.</p>
      <p className="cm6-hint">{members.length} of 99 members, {withNumber} with a number. If two people ever argue about a number, reset it and they pick a new one. Past matches keep the number used at the time.</p>

      <ConfirmDialog
        open={target !== null}
        danger
        title={`Free number ${target?.player_number}?`}
        body={target && <>{target.name} will have to pick a new number before using {communityName} again. Number {target.player_number} becomes free for everyone at once. Past matches keep the number used at the time.</>}
        confirmLabel={`Yes, free number ${target?.player_number}`}
        onConfirm={reset}
        onClose={() => setTarget(null)}
      />
    </div>
  );
}

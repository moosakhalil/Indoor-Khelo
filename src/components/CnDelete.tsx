"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useRef, useState } from "react";
import { deleteCommunityAction } from "@/app/actions2";
import type { FormState } from "@/app/actions";
import CnIc from "@/components/CnIcons";
import { Kv, Note } from "@/components/Dk";
import LdSheet from "@/components/LdSheet";
import { sameName } from "@/lib/cn";
import type { DeleteCounts } from "@/lib/cnData";
import "./cn.css";
import "./cm6.css";

const initial: FormState = {};
const MISMATCH = "The name you typed does not match. Type the community name exactly.";

/**
 * Delete a community (Admin), in a pop-up: what will be lost, then the typed-name field. The red button stays off until
 * the name matches (the same rule the server uses); a green tick says so. The server still checks the name and the Admin
 * role, and its message is shown if it ever disagrees. "Keep {name}" is the safe way out.
 */
export default function CnDelete({ communityId, name, counts }: { communityId: string; name: string; counts: DeleteCounts }) {
  const router = useRouter();
  const [state, action, pending] = useActionState(deleteCommunityAction, initial);
  const [typed, setTyped] = useState("");
  const [touched, setTouched] = useState(false);
  const lastSent = useRef<string | null>(null);
  const ok = sameName(typed, name);
  const serverError = state.error && lastSent.current === typed ? state.error : null;
  const clientError = !ok && touched && typed.trim().length > 0 ? MISMATCH : null;
  const error = serverError ?? clientError;
  const back = `/c/${communityId}/settings`;

  return (
    <LdSheet open title={`Delete ${name}?`} onClose={() => { if (!pending) router.push(back); }}>
      <div className="cm6-sheet">
        <Note tone="red">This cannot be undone.</Note>
        <Kv
          label="What is deleted"
          rows={[
            ["Members who leave", counts.members],
            ["Teams and series", `${counts.teams} and ${counts.series}`],
            ["Matches", counts.matches],
            ["Bookings and payments", counts.bookings],
            ["Career stats", "Stay with each player"],
          ]}
        />
        <p className="cm6-hint">This deletes {name} for everyone: its members, teams, series, scorecards, records, bookings and payment records.</p>

        <form action={action} className="cm6-sheet" onSubmit={() => { lastSent.current = typed; }}>
          <input type="hidden" name="communityId" value={communityId} />
          <div className="dk-field">
            <label htmlFor="cn-typed">Type {name}</label>
            <div className={`cn-typed${error ? " bad" : ok ? " ok" : ""}`}>
              <input
                id="cn-typed"
                name="typedName"
                className="field"
                value={typed}
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
                aria-invalid={!!error}
                aria-describedby="cn-typed-msg"
                onChange={(e) => setTyped(e.target.value)}
                onBlur={() => setTouched(true)}
              />
              {ok && <span className="cn-tick" aria-hidden="true"><CnIc name="check" /></span>}
            </div>
            <p id="cn-typed-msg" className={`cn-hint${error ? " err" : ok ? " ok" : ""}`} role={error ? "alert" : "status"}>
              {error ? <><CnIc name="warn" />{error}</> : ok ? "The name matches." : "Delete stays off until the name matches."}
            </p>
          </div>
          <Link href={`/c/${communityId}/leave`} className="cm6-gold-link">Make someone else Admin and leave</Link>
          <div className="cm6-two">
            <Link href={back} className="btn" data-autofocus>Keep {name}</Link>
            <button className="btn cn-delbtn" disabled={!ok || pending} aria-busy={pending}>
              {pending ? <><span className="cn-spin" aria-hidden="true" />Deleting…</> : <>Delete<span className="cn-sr"> this community for everyone</span></>}
            </button>
          </div>
        </form>
      </div>
    </LdSheet>
  );
}

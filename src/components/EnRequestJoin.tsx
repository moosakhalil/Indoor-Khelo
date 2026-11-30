"use client";

import { useActionState } from "react";
import { requestJoinAction, type FormState } from "@/app/actions";
import { Foot } from "@/components/Dk";
import { EnSpinner } from "@/components/EnIcons";
import { EnAlert } from "@/components/EnParts";

const initial: FormState = {};

/** The signed-in action on the invite page. Same action (`requestJoinAction`) and field (`code`) as before, same words
 *  ("Request to join" / "Join community", "Sending…"). The server's error is a banner above the button.
 *  `children` is what the page shows above it. */
export default function EnRequestJoin({ code, approval, children }: { code: string; approval: boolean; children?: React.ReactNode }) {
  const [state, action, pending] = useActionState(requestJoinAction, initial);
  return (
    <form action={action} className="dk-form">
      <input type="hidden" name="code" value={code} />
      {children}
      <p className="ft6-small">You will choose your player number {approval ? "after you are approved" : "next"}.</p>
      {state.error && <EnAlert>{state.error}</EnAlert>}
      <Foot>
        <button className="btn gold" disabled={pending} aria-busy={pending}>
          {pending && <EnSpinner />}
          {pending ? "Sending…" : approval ? "Request to join" : "Join community"}
        </button>
      </Foot>
    </form>
  );
}

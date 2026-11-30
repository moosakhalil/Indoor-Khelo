"use client";

import { useActionState, useState } from "react";
import { acceptTermsAction, type FormState } from "@/app/actions";
import { Foot } from "@/components/Dk";
import EnIcon, { EnSpinner } from "@/components/EnIcons";
import { EnFieldError } from "@/components/EnParts";

const initial: FormState = {};

/** Terms acceptance. Same action, same field names as before. The whole row is the checkbox, it turns gold when ticked and
 *  red (with the message and an icon) when Continue was pressed without ticking. `children` is the text above the tick. */
export default function EnTermsForm({ next, children }: { next: string; children?: React.ReactNode }) {
  const [state, action, pending] = useActionState(acceptTermsAction, initial);
  const [ticked, setTicked] = useState(false);
  const bad = !!state.error && !ticked;
  return (
    <form action={action} className="dk-form" noValidate>
      <input type="hidden" name="next" value={next} />
      {children}
      <label className={`en-tick${ticked ? " on" : ""}${bad ? " bad" : ""}`}>
        <input
          type="checkbox"
          name="accept"
          checked={ticked}
          onChange={(e) => setTicked(e.target.checked)}
          aria-invalid={bad}
          aria-describedby={bad ? "terms-err" : undefined}
        />
        <span className="en-tick-box" aria-hidden="true">{ticked && <EnIcon name="check" size={16} />}</span>
        <span className="en-tick-t">I accept the terms and privacy</span>
      </label>
      <EnFieldError id="terms-err" text={bad ? state.error : undefined} />
      <Foot>
        <button className="btn gold" disabled={pending} aria-busy={pending}>
          {pending && <EnSpinner />}
          {pending ? "Saving…" : "Continue"}
        </button>
      </Foot>
    </form>
  );
}

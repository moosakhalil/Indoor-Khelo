"use client";

import { useActionState, useState } from "react";
import { findCommunityAction, type FormState } from "@/app/actions";
import { Fold, Foot } from "@/components/Dk";
import { EnSpinner } from "@/components/EnIcons";
import { EnFieldError } from "@/components/EnParts";

const initial: FormState = {};

/** Find a community by invite link or code. Same action (`findCommunityAction`) and field name (`code`) as before.
 *  A Paste button (invites arrive in WhatsApp), the error under the field with an icon, a spinner. */
export default function EnJoinForm() {
  const [state, action, pending] = useActionState(findCommunityAction, initial);
  const [code, setCode] = useState("");
  const [pasteNote, setPasteNote] = useState<string | null>(null);
  const bad = !!state.error;

  async function paste() {
    setPasteNote(null);
    try {
      const text = await navigator.clipboard.readText();
      if (text.trim()) setCode(text.trim());
      else setPasteNote("The clipboard is empty. Copy the invite link or code first.");
    } catch {
      setPasteNote("Could not read the clipboard. Long-press the box and choose Paste.");
    }
  }

  return (
    <form action={action} noValidate className="dk-form">
      <div className="dk-field">
        <label htmlFor="code">Invite link or code</label>
        <input
          id="code" name="code" autoComplete="off" autoCapitalize="characters" placeholder="KH-••••"
          className={`field${bad ? " bad" : ""}`} value={code} onChange={(e) => setCode(e.target.value)}
          aria-invalid={bad} aria-describedby={bad ? "code-err" : "code-hint"}
        />
        <EnFieldError id="code-err" text={state.error} />
        {!bad && <small id="code-hint">A link like …/join/KH-7Q4M, or the code KH-7Q4M</small>}
      </div>
      <button type="button" className="btn" onClick={paste} aria-label="Paste from clipboard">Paste</button>
      {pasteNote && <p className="ft6-small" role="status">{pasteNote}</p>}
      <Fold title="Where do I find it?">
        <p>Paste the invite link or type the code your Admin gave you. A link or a code both work.</p>
      </Fold>
      <Foot>
        <button className="btn gold" disabled={pending} aria-busy={pending}>
          {pending && <EnSpinner />}
          {pending ? "Finding…" : "Find community"}
        </button>
      </Foot>
    </form>
  );
}

"use client";

// "How you play": shown once, right after a player picks their number for the first time. Every choice is optional,
// "Not set" is always available, and Skip goes straight on. Same four choices, same validation and same save as Edit profile.
import Link from "next/link";
import { useActionState, useId, useState } from "react";
import { saveProfileSetupAction } from "@/app/actions3";
import type { FormState } from "@/app/actions";
import { Fold, Foot, Note } from "@/components/Dk";
import { BATTING_HANDS, BATTING_POSITIONS, BOWLING_STYLES, PLAYING_ROLES } from "@/lib/validation";
import "./ft6.css";

const initial: FormState = {};
type Opt = { value: string; label: string };

/** Single-choice chips: real radio buttons, so the form posts the same values as Edit profile. */
function Choice({ name, label, options, value, onChange }: { name: string; label: string; options: readonly Opt[]; value: string; onChange: (v: string) => void }) {
  const gid = useId();
  const all: Opt[] = [...options, { value: "", label: "Not set" }];
  return (
    <fieldset className="ft6-choice">
      <legend>{label}</legend>
      <div className="dk-chips" role="radiogroup" aria-label={label}>
        {all.map((o) => {
          const on = value === o.value;
          const id = `${gid}-${o.value || "unset"}`;
          return (
            <label key={o.value || "unset"} className={`dk-chip${on ? " on" : ""}`} htmlFor={id}>
              <input id={id} type="radio" name={name} value={o.value} checked={on} onChange={() => onChange(o.value)} />
              <span>{o.label}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

export default function ProfileSetupForm({ communityId, isNew, skipHref, communityName }: { communityId: string; isNew: boolean; skipHref: string; communityName?: string }) {
  const [state, action, pending] = useActionState(saveProfileSetupAction, initial);
  const [role, setRole] = useState("");
  const [hand, setHand] = useState("");
  const [pos, setPos] = useState("");
  const [bowl, setBowl] = useState("");
  return (
    <form action={action} noValidate className="dk-form">
      <input type="hidden" name="communityId" value={communityId} />
      <input type="hidden" name="isNew" value={isNew ? "1" : "0"} />
      <Note>Optional. It shows next to your name when you are picked.</Note>
      <Choice name="playingRole" label="Playing role" options={PLAYING_ROLES} value={role} onChange={setRole} />
      <Choice name="battingHand" label="Batting hand" options={BATTING_HANDS} value={hand} onChange={setHand} />
      <Choice name="battingPosition" label="Batting position" options={BATTING_POSITIONS} value={pos} onChange={setPos} />
      <Choice name="bowlingStyle" label="Bowling style" options={BOWLING_STYLES} value={bowl} onChange={setBowl} />
      <Fold title="About these choices">
        <p>Takes about 10 seconds. It shows next to your name when you are picked for a match{communityName ? ` in ${communityName}` : ""}. Everything here is optional.</p>
        <p>Fill in as much or as little as you like. Only you can change this, and you can do it any time from your Profile.</p>
      </Fold>
      {state.error && (
        <div className="ft6-need" role="alert">
          <b>{state.error}</b>
          <span>Tap one of the options, or Not set, then try again. You can also skip.</span>
        </div>
      )}
      <Foot>
        <Link href={skipHref} className="btn">Skip</Link>
        <button className="btn gold" disabled={pending}>{pending ? "Saving…" : "Save"}</button>
      </Foot>
    </form>
  );
}

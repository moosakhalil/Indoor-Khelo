"use client";
// New team and Edit team: the same fields, limits and messages as before (name, description, captain, vice-captain),
// with a live badge preview, character counters, member pickers with shirts, and the saved message as a snackbar.
import "./b4.css";
import "./ts6.css";
import { useActionState, useEffect, useId, useState } from "react";
import { createTeamAction, updateTeamAction } from "@/app/actions3";
import type { FormState } from "@/app/actions";
import { IconWarn } from "@/components/B4Icons";
import { Fold, Foot, Steps } from "@/components/Dk";
import MemberPicker, { type PickPerson } from "@/components/MemberPicker";
import { useSnackbar } from "@/components/Snackbar";
import TeamBadge from "@/components/TeamBadge";
import { TEAM_DESCRIPTION_MAX, TEAM_NAME_MAX } from "@/lib/validation";

const initial: FormState = {};

function FieldError({ text, id }: { text?: string; id?: string }) {
  return text ? <p className="err tm-err" role="alert" id={id}><IconWarn size={16} /> <span>{text}</span></p> : null;
}

export default function TeamEditor({ mode, communityId, teamId, members, team, aside }: {
  mode: "create" | "edit";
  communityId: string;
  teamId?: string;
  members: PickPerson[];
  team?: { name: string; description: string; captain_id: string | null; vice_captain_id: string | null };
  /** Shown under the form (the delete fold on the edit page). */
  aside?: React.ReactNode;
}) {
  const [state, action, pending] = useActionState(mode === "create" ? createTeamAction : updateTeamAction, initial);
  const snack = useSnackbar();
  const formId = useId();
  const [name, setName] = useState(team?.name ?? "");
  const [description, setDescription] = useState(team?.description ?? "");
  const [captainId, setCaptainId] = useState(team?.captain_id ?? "");
  const [viceId, setViceId] = useState(team?.vice_captain_id ?? "");
  const fe = state.fieldErrors ?? {};
  const same = !!captainId && captainId === viceId;
  const captainError = fe.captain ?? (same ? "The captain and vice-captain must be two different people." : undefined);
  const cap = members.find((m) => m.user_id === captainId);
  const vice = members.find((m) => m.user_id === viceId);
  const shownName = name.trim() || (team?.name ?? "");

  // "Saved." appears where the person is looking, not as a green banner under the button.
  useEffect(() => {
    if (state.message) snack.show({ message: state.message, tone: "success" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  return (
    <div className="dk-form">
      {mode === "create" && <Steps steps={["Name", "Players"]} at={0} />}
      <form id={formId} action={action} noValidate className="stack">
        <input type="hidden" name="communityId" value={communityId} />
        {teamId && <input type="hidden" name="teamId" value={teamId} />}

        <div>
          <div className="ts-lbl"><label htmlFor="t-name">Team name</label><small aria-hidden="true">·</small><small aria-live="polite">{name.length}/{TEAM_NAME_MAX}</small></div>
          <input id="t-name" name="name" className={`field${fe.name ? " bad" : ""}`} value={name} onChange={(e) => setName(e.target.value)} maxLength={TEAM_NAME_MAX} autoComplete="off" placeholder="Type a name" aria-invalid={!!fe.name} aria-describedby={fe.name ? "t-name-err" : "t-name-hint"} />
          <small id="t-name-hint" className="ts-hint">{mode === "edit" ? "Shows everywhere, including old matches" : "Must be unique in this community"}</small>
          <FieldError text={fe.name} id="t-name-err" />
        </div>

        <MemberPicker label="Captain" name="captainId" value={captainId} onChange={setCaptainId} members={members} />
        <div>
          <MemberPicker label="Vice-captain" name="viceCaptainId" value={viceId} onChange={setViceId} members={members} error={captainError} />
          <small className="ts-hint">Captain and vice-captain must differ. Both join the squad automatically.</small>
          <FieldError text={captainError} />
        </div>

        <Fold title="Description (optional)" open={!!fe.description}>
          <div>
            <div className="ts-lbl"><label htmlFor="t-desc">Description (optional)</label><small aria-hidden="true">·</small><small>{description.length}/{TEAM_DESCRIPTION_MAX}</small></div>
            <input id="t-desc" name="description" className={`field${fe.description ? " bad" : ""}`} value={description} onChange={(e) => setDescription(e.target.value)} maxLength={TEAM_DESCRIPTION_MAX} placeholder="Friday night regulars" aria-invalid={!!fe.description} />
            <FieldError text={fe.description} />
          </div>
        </Fold>

        <section className="card ts-preview" aria-label="Preview of the team">
          <small>Preview</small>
          <div className="row">
            {shownName ? <TeamBadge name={shownName} size="md" /> : <span className="team-badge md tm-blank" aria-label="No name yet">?</span>}
            <span className="grow"><b>{shownName || "Your team name"}</b>{description && <small className="muted" style={{ display: "block" }}>{description}</small>}{!cap && !vice && <small className="muted" style={{ display: "block" }}>No captain chosen yet</small>}
              {cap && <small className="muted" style={{ display: "block" }}>Captain <span>{cap.name}</span><span className="ts-sr">C</span></small>}
              {vice && <small className="muted" style={{ display: "block" }}>Vice-captain <span>{vice.name}</span><span className="ts-sr">VC</span></small>}</span>
          </div>
        </section>
        {state.error && !state.fieldErrors && <FieldError text={state.error} />}
      </form>
      {aside}
      <Foot><button form={formId} className="btn gold" disabled={pending}>{pending ? "Saving…" : mode === "create" ? "Next: players" : "Save"}</button></Foot>
    </div>
  );
}

"use client";

import { useActionState, useState } from "react";
import { createCommunityAction, type FormState } from "@/app/actions";
import CommunityLogo from "@/components/CommunityLogo";
import { Fold, Foot } from "@/components/Dk";
import { EnSpinner } from "@/components/EnIcons";
import { EnFieldError } from "@/components/EnParts";

const initial: FormState = {};
const NAME_MAX = 60;
const DESC_MAX = 300;
const LOC_MAX = 80;

/** Create a community. Same action (`createCommunityAction`) and same field names as before
 *  (name, description, location, approvalRequired). The fields are controlled, so what the person typed is kept when
 *  the server sends back an error. Only the name is needed; the rest sits in a fold that opens by itself when one of its
 *  fields has an error. */
export default function EnCreateForm() {
  const [state, action, pending] = useActionState(createCommunityAction, initial);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("");
  const [approval, setApproval] = useState(true);
  const fe = state.fieldErrors ?? {};

  return (
    <form action={action} noValidate className="dk-form">
      <div className="dk-field">
        <div className="ft6-lb"><label htmlFor="name">Community name</label> <span id="name-count">· {name.length}/{NAME_MAX}</span></div>
        <input
          id="name" name="name" autoComplete="off" placeholder="Type a name" maxLength={NAME_MAX}
          className={`field${fe.name ? " bad" : ""}`} value={name} onChange={(e) => setName(e.target.value)}
          aria-invalid={!!fe.name} aria-describedby={fe.name ? "name-err name-count" : "name-count"}
        />
        <EnFieldError id="name-err" text={fe.name} />
      </div>

      <Fold title="Description, location, approval" open={!!(fe.description || fe.location) || undefined}>
        <div className="dk-field">
          <div className="ft6-lb"><label htmlFor="description">Short description (optional)</label> <span id="desc-count">· {description.length}/{DESC_MAX}</span></div>
          <textarea
            id="description" name="description" placeholder="A friendly group that plays 4-over indoor cricket." maxLength={DESC_MAX}
            className={`field${fe.description ? " bad" : ""}`} value={description} onChange={(e) => setDescription(e.target.value)}
            aria-invalid={!!fe.description} aria-describedby={fe.description ? "desc-err desc-count" : "desc-count desc-hint"}
          />
          <EnFieldError id="desc-err" text={fe.description} />
          <small id="desc-hint">One or two lines about your group.</small>
        </div>

        <div className="dk-field">
          <div className="ft6-lb"><label htmlFor="location">Location (optional)</label> <span id="loc-count">· {location.length}/{LOC_MAX}</span></div>
          <input
            id="location" name="location" autoComplete="off" placeholder="Lahore" maxLength={LOC_MAX}
            className={`field${fe.location ? " bad" : ""}`} value={location} onChange={(e) => setLocation(e.target.value)}
            aria-invalid={!!fe.location} aria-describedby={fe.location ? "loc-err loc-count" : "loc-count loc-hint"}
          />
          <EnFieldError id="loc-err" text={fe.location} />
          <small id="loc-hint">Town or area.</small>
        </div>

        <div className="dk-list">
          <div className="dk-row">
            <label className="switch ft6-switch">
              <span>
                Admin approves new members
                <small id="approval-help">{approval ? "People who use your link wait until you approve them" : "Anyone with the link joins straight away"}</small>
              </span>
              <input type="checkbox" name="approvalRequired" checked={approval} onChange={(e) => setApproval(e.target.checked)} aria-describedby="approval-help" />
              <span className="ft6-sw" aria-hidden="true">{approval ? "On" : "Off"}</span>
            </label>
          </div>
        </div>

        <p className="ft6-small">For your club, friends or office team. The name is shown to everyone you invite. Next you choose your player number, then you get an invite link and a code to share.</p>
        <p className="ft6-small">Communities are shown by initials. No logo upload is needed.</p>
      </Fold>

      <aside className="card ft6-preview" aria-label="Preview of your community">
        <span className="ft6-prev-t">
          <small>Preview</small>
          <b>{name.trim() || "Your community"}</b>
          {location.trim() && <small>{location.trim()}</small>}
          {description.trim() && <small>{description.trim()}</small>}
        </span>
        {name.trim() && <CommunityLogo name={name} />}
      </aside>

      <p className="ft6-small">You become the Admin.</p>
      {state.error && !state.fieldErrors && <EnFieldError id="create-err" text={state.error} />}
      <Foot>
        <button className="btn gold" disabled={pending} aria-busy={pending}>
          {pending && <EnSpinner />}
          {pending ? "Creating…" : "Create"}
        </button>
      </Foot>
    </form>
  );
}

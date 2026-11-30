"use client";
// Phase F3: the venue form for Add a venue and Edit venue. Same server actions, field names (name, address, contact) and validation as VenueForm
// in Forms7.tsx. Adding succeeds by redirecting to the list (Next rejects the action with a redirect, which remounts this form: it comes back empty and
// the sheet is closed). A summary banner on top and a red ring plus an alert icon on failing fields. As drawn (page 91) the edit screen is the
// three fields, then whatever the page puts under them, then "Save" at the bottom.
import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { createVenueAction, updateVenueAction } from "@/app/actions7";
import type { FormState } from "@/app/actions";
import { Foot } from "@/components/Dk";
import { AlertBanner, FieldError, OkBanner } from "@/components/PvParts";
import { useSnackbar } from "@/components/Snackbar";
import "./pv.css";
import "./pay6.css";

const initial: FormState = {};

export default function PvVenueForm({ mode, communityId, venueId, venue, idp = "pv-v", children }: {
  mode: "create" | "edit"; communityId: string; venueId?: string; venue?: { name: string; address: string; contact: string }; idp?: string;
  /** Edit only: what sits between the fields and the Save button. */
  children?: React.ReactNode;
}) {
  const snack = useSnackbar();
  const [state, action, pending] = useActionState(mode === "create" ? createVenueAction : updateVenueAction, initial);
  const [name, setName] = useState(venue?.name ?? "");
  const [address, setAddress] = useState(venue?.address ?? "");
  const [contact, setContact] = useState(venue?.contact ?? "");
  const root = useRef<HTMLFormElement>(null);
  const fe = state.fieldErrors ?? {};
  const bad = Object.keys(fe).length > 0;
  const edit = mode === "edit";
  const formId = `${idp}-form`;

  useEffect(() => {
    if (state.message) snack.show({ message: state.message === "Saved." ? "Venue saved." : state.message, tone: "success" });
  }, [state]); // eslint-disable-line react-hooks/exhaustive-deps

  // After a refusal, move to the summary banner.
  const seen = useRef(state);
  useEffect(() => {
    if (state === seen.current) return;
    seen.current = state;
    if (state.error || bad) root.current?.querySelector<HTMLElement>("[data-pv-summary]")?.focus();
  }, [state]); // eslint-disable-line react-hooks/exhaustive-deps

  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (pending) return;
    const fd = new FormData(e.currentTarget);
    startTransition(() => action(fd));
  };

  const form = (
    <form id={formId} ref={root} onSubmit={submit} noValidate className="pv-vform pay-fields">
      <input type="hidden" name="communityId" value={communityId} />
      {venueId && <input type="hidden" name="venueId" value={venueId} />}
      {(bad || state.error) && <AlertBanner><b>{bad ? "Please fix the highlighted fields." : state.error}</b></AlertBanner>}
      {state.message && !bad && <OkBanner>{state.message}</OkBanner>}

      <div className="dk-field">
        <label htmlFor={`${idp}-name`}>{edit ? "Name" : "Venue name"}</label>
        <input id={`${idp}-name`} name="name" className={`field${fe.name ? " bad" : ""}`} value={name} onChange={(e) => setName(e.target.value)} maxLength={60} placeholder="Arena One" autoComplete="off"
          aria-invalid={!!fe.name || undefined} aria-describedby={`${idp}-name-d`} />
        {fe.name ? <FieldError id={`${idp}-name-d`} text={fe.name} /> : <small className={edit ? "pv-sr" : undefined} id={`${idp}-name-d`}>2 to 60 characters. Each name can be used once.</small>}
      </div>

      <div className="dk-field">
        <label htmlFor={`${idp}-addr`}>{edit ? "Address" : "Address (optional)"}</label>
        <input id={`${idp}-addr`} name="address" className={`field${fe.address ? " bad" : ""}`} value={address} onChange={(e) => setAddress(e.target.value)} maxLength={120} placeholder={edit ? "Optional" : "Street, area, city"} autoComplete="off" aria-invalid={!!fe.address || undefined} aria-describedby={fe.address ? `${idp}-addr-d` : undefined} />
        <FieldError id={`${idp}-addr-d`} text={fe.address} />
      </div>

      <div className="dk-field">
        <label htmlFor={`${idp}-contact`}>{edit ? "Contact" : "Contact (optional)"}</label>
        <input id={`${idp}-contact`} name="contact" className={`field${fe.contact ? " bad" : ""}`} value={contact} onChange={(e) => setContact(e.target.value)} maxLength={60} placeholder={edit ? "Optional" : "Phone or name of the person to call"} autoComplete="off" aria-invalid={!!fe.contact || undefined} aria-describedby={fe.contact ? `${idp}-contact-d` : undefined} />
        <FieldError id={`${idp}-contact-d`} text={fe.contact} />
      </div>

      {!edit && <button className="btn gold pv-vsave" disabled={pending}>{pending ? "Saving…" : "Add venue"}</button>}
    </form>
  );

  if (!edit) return form;
  return (
    <div className="dk-form pay-narrow">
      {form}
      {children}
      <Foot><button type="submit" form={formId} className="btn gold" disabled={pending}>{pending ? "Saving…" : "Save"}</button></Foot>
    </div>
  );
}

"use client";
// Phase F4 (UI redesign, payments): "Who shares the cost". It posts to the SAME action as before (sharingAction): `member` once per ticked
// member and `guests` as one name per line. The page only decides the suggested equal share, rounded up; nobody is forced to pay.
import { useId, useMemo, useState } from "react";
import { sharingAction } from "@/app/actions7";
import { Fold, Foot, Note, Steps } from "@/components/Dk";
import PbIcon from "@/components/PbIcons";
import Shirt from "@/components/Shirt";
import { money } from "@/lib/payments";
import { amountText, checkGuestName, splitPreview } from "@/lib/pbBooking";
import "./pb.css";
import "./pay6.css";

export type ShareMember = { user_id: string; name: string; number: number | null };
export type LastBooking = { label: string; members: string[]; guests: string[] };

export default function ShareForm({ communityId, bookingId, total, members, selected, guests: startGuests, last, error, created }: {
  communityId: string; bookingId: string; total: number; members: ShareMember[]; selected: string[]; guests: string[]; last: LastBooking | null; error: string | null;
  /** Straight after "New booking": the steps and a "Booking created" line are shown. */
  created?: boolean;
}) {
  const searchId = useId();
  const guestId = useId();
  const known = useMemo(() => new Set(members.map((m) => m.user_id)), [members]);
  // someone who left the community cannot be shown or kept: saving simply leaves them out
  const [picked, setPicked] = useState<Set<string>>(() => new Set(selected.filter((id) => known.has(id))));
  const [guests, setGuests] = useState<string[]>(startGuests);
  const [query, setQuery] = useState("");
  const [guestText, setGuestText] = useState("");
  const [guestError, setGuestError] = useState<string | null>(error === "guest" ? "A guest name must be 1 to 60 characters." : null);
  const [guestsOpen] = useState(startGuests.length > 0 || error === "guest");

  const q = query.trim().toLowerCase();
  const shown = q ? members.filter((m) => m.name.toLowerCase().includes(q) || String(m.number ?? "") === q) : members;
  const count = picked.size + guests.length;
  const split = splitPreview(total, count);

  const toggle = (id: string) => setPicked((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const selectAll = () => setPicked((s) => { const n = new Set(s); shown.forEach((m) => n.add(m.user_id)); return n; });
  const sameAsLast = () => {
    if (!last) return;
    setPicked(new Set(last.members.filter((id) => known.has(id))));
    setGuests(last.guests.slice());
  };
  function addGuest() {
    if (guestText.includes(",")) { setGuestError("A guest name cannot contain a comma. Add one name at a time."); return; }
    const r = checkGuestName(guestText, guests);
    if (!r.ok) { setGuestError(r.error); return; }
    setGuests((g) => [...g, r.name]); setGuestText(""); setGuestError(null);
  }

  return (
    <form action={sharingAction} className="dk-form pay-narrow">
      <input type="hidden" name="communityId" value={communityId} /><input type="hidden" name="bookingId" value={bookingId} />
      <input type="hidden" name="guests" value={guests.join("\n")} />
      {Array.from(picked).map((id) => <input key={id} type="hidden" name="member" value={id} />)}

      {created && (
        <>
          <Steps steps={["Details", "Who shares", "Pay"]} at={1} />
          <Note tone="green" role="status">Booking created. Next: choose who shares the cost.</Note>
        </>
      )}
      {error === "bad_person" && <div className="pb-banner red" role="alert"><PbIcon name="alert" size={18} /><span className="grow">Someone in the list is not a member of this community any more. Untick them, then save again.</span></div>}
      {error === "forbidden" && <div className="pb-banner red" role="alert"><PbIcon name="alert" size={18} /><span className="grow">Only members of this community can do that.</span></div>}
      {error === "not_found" && <div className="pb-banner red" role="alert"><PbIcon name="alert" size={18} /><span className="grow">That could not be found.</span></div>}

      <div className="dk-note gold" aria-live="polite">
        {count === 0 ? (
          <>
            <b>Choose at least one person to see a suggested share.</b>
            <small className="muted" style={{ display: "block" }}>0 of {members.length} chosen.</small>
          </>
        ) : (
          <>
            <b>{money(total)} ÷ {count} = {amountText(split.share)} each</b>
            <small className="muted" style={{ display: "block" }}>
              {picked.size} of {members.length} chosen{guests.length > 0 ? `, plus ${guests.length} ${guests.length === 1 ? "guest" : "guests"}` : ""}. Rounded up to a whole rupee{split.extra > 0 ? `, so ${money(split.extra)} extra is collected` : ""}.
            </small>
          </>
        )}
      </div>

      <div className="pb-search">
        <label className="pb-sr" htmlFor={searchId}>Search members</label>
        <PbIcon name="search" size={18} />
        <input id={searchId} type="search" className="field" placeholder="Search members" value={query} onChange={(e) => setQuery(e.target.value)} autoComplete="off" />
      </div>
      <div className={`pay-three${last ? "" : " two-up"}`}>
        <button type="button" className="btn small" onClick={selectAll}>Select all{q ? ` (${shown.length})` : ""}</button>
        <button type="button" className="btn small" onClick={() => setPicked(new Set())}>Clear</button>
        {last && <button type="button" className="btn small" title={`Copy the people from ${last.label}`} onClick={sameAsLast}>Same as last booking</button>}
      </div>

      {shown.length === 0 ? <small className="muted">Nobody matches “{query}”.</small> : (
        <div className="dk-list" role="group" aria-label="Members">
          {shown.map((m) => (
            <label key={m.user_id} className={`dk-row pay-pick${picked.has(m.user_id) ? " on" : ""}`}>
              <input type="checkbox" checked={picked.has(m.user_id)} onChange={() => toggle(m.user_id)} />
              <Shirt number={m.number} size="small" />
              <span className="dk-grow"><b>{m.name}</b></span>
              <span className="dk-tick" aria-hidden="true"><PbIcon name="check" size={15} /></span>
            </label>
          ))}
        </div>
      )}

      <Fold title={guests.length > 0 ? `Guests (${guests.length})` : "Guests"} open={guestsOpen}>
        <div className="dk-field">
          <label htmlFor={guestId}>Guest name</label>
          <input id={guestId} className={`field${guestError ? " bad" : ""}`} value={guestText} maxLength={80} autoComplete="off" aria-invalid={guestError ? true : undefined}
            onChange={(e) => { setGuestText(e.target.value); setGuestError(null); }}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addGuest(); } }} />
          {guestError && <p className="err pb-err" role="alert"><PbIcon name="alert" size={15} />{guestError}</p>}
        </div>
        <button type="button" className="btn small" onClick={addGuest}>Add</button>
        {guests.length > 0 && (
          <ul className="pb-guests">
            {guests.map((g) => (
              <li key={g}><Shirt number={null} size="small" label="Guest, no player number" /><span>{g}</span>
                <button type="button" className="pb-gx" aria-label={`Remove guest ${g}`} onClick={() => setGuests((x) => x.filter((n) => n !== g))}><PbIcon name="x" size={16} /></button></li>
            ))}
          </ul>
        )}
        <small className="muted">A guest has no account. They are counted in the split and their payments are tracked by name.</small>
      </Fold>

      <Fold title="About the suggested share">
        <small className="muted">Nobody is forced to pay it: the group decides who pays what.</small>
        <small className="muted">Everyone newly added is told their suggested share. If the number of people changes, the people already in the list are told the new amount.</small>
        {last && <small className="muted">“Same as last booking” copies the people from {last.label}.</small>}
      </Fold>

      <Foot><button className="btn gold">{count === 0 ? "Save" : `Save · ${money(split.share)} each`}</button></Foot>
    </form>
  );
}

"use client";
// Phase F3: the piece of the Venue page that needs the browser: the folded delete section with its confirm dialog.
// A venue that has bookings cannot be deleted (the server refuses too): the button is locked and the reason is written next to it.
import { useRef, useState } from "react";
import { deleteVenueAction } from "@/app/actions7";
import { IconLock } from "@/components/B4Icons";
import ConfirmDialog from "@/components/ConfirmDialog";
import { Fold, Note } from "@/components/Dk";
import { ownerReason } from "@/lib/ownerRule";
import "./pv.css";
import "./pay6.css";

export function PvVenueDelete({ communityId, venueId, name, bookingCount, canDelete = true, addedBy = null, open: startOpen = false }: {
  communityId: string; venueId: string; name: string; bookingCount: number; canDelete?: boolean; addedBy?: string | null; open?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const used = bookingCount > 0;
  return (
    <section aria-label="Delete this venue">
      <Fold title="Delete venue" open={startOpen}>
        {!canDelete ? (
          <p className="pv-lockline"><IconLock size={16} /><span>{ownerReason("delete", addedBy)}</span></p>
        ) : used ? (
          <>
            <Note>This venue has {bookingCount === 1 ? "a booking" : `${bookingCount} bookings`}, so it cannot be deleted. Delete or cancel {bookingCount === 1 ? "that booking" : "those bookings"} first.</Note>
            <button type="button" className="btn red pv-delbtn" disabled aria-disabled="true">Delete venue (not available)</button>
          </>
        ) : (
          <>
            <small className="muted">No bookings use this venue, so it can be deleted.</small>
            <button type="button" className="btn red pv-delbtn" onClick={() => setOpen(true)}>Delete {name}</button>
          </>
        )}
      </Fold>
      {canDelete && (
        <>
          <form ref={form} action={deleteVenueAction} hidden>
            <input type="hidden" name="communityId" value={communityId} />
            <input type="hidden" name="venueId" value={venueId} />
          </form>
          <ConfirmDialog
            open={open}
            title={`Delete ${name}?`}
            body={<>This venue has no bookings. Its name, address and contact are removed for everyone in the community. This cannot be undone.</>}
            confirmLabel="Delete venue"
            cancelLabel="Keep venue"
            danger
            typeToConfirm={name}
            onConfirm={() => { form.current?.requestSubmit(); }}
            onClose={() => setOpen(false)}
          />
        </>
      )}
    </section>
  );
}

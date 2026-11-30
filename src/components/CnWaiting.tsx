"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { leaveAction } from "@/app/actions2";
import CnIc from "@/components/CnIcons";
import CommunityLogo from "@/components/CommunityLogo";
import ConfirmDialog from "@/components/ConfirmDialog";
import { Fold, Foot, Steps } from "@/components/Dk";
import Shirt from "@/components/Shirt";
import "./ft6.css";

/**
 * Waiting for approval. "Request sent", where the request is (Sent, Approval, Number), Cancel (which asks first) and Back,
 * one big primary button (Check again) at the bottom. The Admin who will decide is in the fold. Cancel still uses `leaveAction`.
 * The community's name is the title of the page (the top bar).
 */
export function WaitingCard({
  communityId, communityName, adminName, adminNumber,
}: {
  communityId: string;
  communityName: string;
  adminName: string | null;
  /** The Admin's player number when known, otherwise a grey shirt. */
  adminNumber: number | null;
}) {
  const [asking, setAsking] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const who = adminName ?? "The Admin";
  return (
    <div className="dk-form">
      <section className="ft6-brand" aria-labelledby="cn-wait-h">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/icons/icon-192.png" alt="" width={70} height={70} />
        <h2 id="cn-wait-h">Request sent</h2>
        <p>{who} will approve you.</p>
      </section>
      <Steps steps={["Sent", "Approval", "Number"]} at={1} />
      <div className="ft6-two">
        <button type="button" className="btn red small" onClick={() => setAsking(true)}>Cancel my request</button>
        <Link className="btn small" href="/choose">Back to Create or Join</Link>
      </div>

      <Fold title="About your request">
        <div className="ft6-req">
          <CommunityLogo name={communityName} />
          <span className="ft6-prev-t"><small>Request sent to</small><b>{communityName}</b></span>
          <span className="chip gold">Pending</span>
        </div>
        <p>{who} will approve you soon. Come back and check, or we will show it here as soon as you are in.</p>
        <ol className="ft6-timeline" aria-label="Where your request is">
          <li className="done"><b>Request sent</b><small>Your name was sent to the Admin.</small></li>
          <li className="now" aria-current="step"><b>Admin approves</b><small>Waiting for {who}</small></li>
          <li className="later"><b>Pick your player number</b><small>From 1 to 99, after you are approved.</small></li>
        </ol>
        <div className="ft6-req">
          <Shirt number={adminNumber} size="small" />
          <span className="ft6-prev-t"><b>{adminName ?? "Admin"}</b><small>Admin</small></span>
          <span className="chip gold">Waiting</span>
        </div>
      </Fold>

      <form ref={form} action={leaveAction} hidden>
        <input type="hidden" name="communityId" value={communityId} />
      </form>
      <ConfirmDialog
        open={asking}
        danger
        title="Cancel your request?"
        body={<>{who} will no longer see it. You can ask again any time with the invite link or code.</>}
        cancelLabel="Keep request"
        confirmLabel="Cancel request"
        onConfirm={() => { form.current?.requestSubmit(); }}
        onClose={() => setAsking(false)}
      />

      <Foot><Link className="btn gold" href={`/c/${communityId}/waiting`}>Check again</Link></Foot>
    </div>
  );
}

/** The request was not approved: a clear red outcome, with Ask again as the main action (it links back to the invite). */
export function RejectedCard({ communityName, inviteCode }: { communityName: string; inviteCode: string }) {
  return (
    <div className="dk-form">
      <section className="dk-empty" aria-labelledby="cn-rej-h">
        <span className="ft6-rejx cn-rej-x" aria-hidden="true"><CnIc name="close" /></span>
        <CommunityLogo name={communityName} big />
        <h2 id="cn-rej-h">Your request was not approved</h2>
        <p>The Admin of {communityName} did not approve this request. You can ask again later.</p>
      </section>
      <Foot>
        <Link className="btn" href="/choose">Back</Link>
        <Link className="btn gold" href={`/join/${inviteCode}`}>Ask again</Link>
      </Foot>
    </div>
  );
}

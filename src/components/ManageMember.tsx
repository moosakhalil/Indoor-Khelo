"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { removeMemberB3, resetNumberB3, setRoleB3 } from "@/app/actionsB3";
import Ic from "@/components/B3Icons";
import ConfirmDialog from "@/components/ConfirmDialog";
import { Chevron, DkList, DkRow } from "@/components/Dk";
import LdSheet from "@/components/LdSheet";
import Shirt from "@/components/Shirt";
import { useSnackbar } from "@/components/Snackbar";
import { firstName, manageNotice, type ManageNotice } from "@/lib/b3";
import "./b3.css";
import "./cm6.css";

type Dialog = null | "number" | "remove" | "self_demote";
type Local = undefined | null | { code: string } | { done: true };

/**
 * Admin tools for one member, in a pop-up over the Members table: who it is, then one row per action.
 * Actions that cannot work are switched off up front with the reason. Remove and a new number ask first, in a box that
 * names the person; Make Admin and Take Admin away happen at once and can be undone from the message in the pop-up.
 */
export default function ManageMember({
  communityId, communityName, userId, name, role, number, isSelf, adminCount, initialError, initialDone, autoOpen, onClose,
}: {
  communityId: string;
  communityName: string;
  userId: string;
  name: string;
  role: "admin" | "member";
  number: number | null;
  isSelf: boolean;
  adminCount: number;
  initialError?: string;
  initialDone?: boolean;
  autoOpen?: "role" | "number" | "remove";
  onClose?: () => void;
}) {
  const router = useRouter();
  const { show } = useSnackbar();
  const first = firstName(name);
  const isAdmin = role === "admin";
  const lastAdmin = isAdmin && adminCount <= 1;
  const list = `/c/${communityId}/members`;
  const close = onClose ?? (() => router.replace(list));
  const [busy, setBusy] = useState(false);
  const [local, setLocal] = useState<Local>(undefined);
  /** The role that was just given, while Undo is still on offer. */
  const [changed, setChanged] = useState<"admin" | "member" | null>(null);
  const canRemove = !isSelf && !isAdmin;
  const canReset = number !== null;
  const [dialog, setDialog] = useState<Dialog>(autoOpen === "remove" && canRemove ? "remove" : autoOpen === "number" && canReset ? "number" : null);
  const roleRow = useRef<HTMLButtonElement>(null);
  const ids = { role: useId(), roleWhy: useId(), num: useId(), numWhy: useId(), rem: useId(), remWhy: useId() };

  useEffect(() => {
    if (autoOpen === "role") roleRow.current?.scrollIntoView?.({ block: "center" });
  }, [autoOpen]);

  const freed: ManageNotice = { tone: "green", headline: "Number freed", body: `${name} must choose a new number before using the community again.` };
  const notice: ManageNotice | null = local === undefined
    ? initialError ? manageNotice(initialError, name) : initialDone ? freed : null
    : local === null ? null
    : "done" in local ? freed
    : manageNotice(local.code, name);

  async function changeRole(to: "admin" | "member") {
    setBusy(true);
    setChanged(null);
    const out = await setRoleB3(communityId, userId, to).catch(() => "error" as const);
    setBusy(false);
    if (out !== "ok") {
      setLocal({ code: out });
      return;
    }
    setLocal(null);
    if (isSelf) {
      // Your own Admin tools are gone now, so there is nothing here to undo from.
      show({ message: "You are no longer an Admin", tone: "success" });
      router.push(list);
      return;
    }
    setChanged(to);
    router.refresh();
  }

  async function undo() {
    const to = changed;
    if (!to) return;
    setChanged(null);
    setBusy(true);
    const back = await setRoleB3(communityId, userId, to === "admin" ? "member" : "admin").catch(() => "error" as const);
    setBusy(false);
    if (back === "ok") show({ message: to === "admin" ? `${name} is a member again` : `${name} is an Admin again`, tone: "success" });
    else setLocal({ code: back });
    router.refresh();
  }

  async function remove() {
    const out = await removeMemberB3(communityId, userId).catch(() => "error" as const);
    setDialog(null);
    if (out !== "ok") {
      setLocal({ code: out });
      return;
    }
    show({ message: `${name} was removed from ${communityName}`, tone: "success" });
    router.push(list);
  }

  async function reset() {
    const out = await resetNumberB3(communityId, userId).catch(() => "error" as const);
    setDialog(null);
    if (out !== "ok") {
      setLocal({ code: out });
      return;
    }
    setChanged(null);
    setLocal({ done: true });
    router.refresh();
  }

  const banner = notice && (
    <div className={`mb-banner ${notice.tone}${notice.action ? " has-btn" : ""}`} role={notice.tone === "red" ? "alert" : "status"}>
      <Ic name={notice.tone === "green" ? "check" : notice.tone === "mute" ? "info" : "warn"} />
      <div className="mb-bt"><b>{notice.headline}</b><span>{notice.body}</span></div>
      {notice.action === "take_admin" && isAdmin && (
        <button type="button" className="btn ghost small" disabled={busy} onClick={() => void changeRole("member")}>Take Admin away</button>
      )}
      {notice.action === "choose_admin" && (
        <Link href={list} className="btn ghost small" onClick={() => onClose?.()}>Choose an Admin</Link>
      )}
    </div>
  );

  const roleWhy = lastAdmin
    ? isSelf ? "You are the only Admin. Make someone else Admin first." : `${first} is the only Admin. Make someone else Admin first.`
    : "Admins can approve people, change settings and manage members. There must always be one.";

  return (
    <>
      <LdSheet open title={name} onClose={close}>
        <div className="cm6-sheet">
          {banner}
          {changed && (
            <div className="mb-banner done has-btn" role="status">
              <div className="mb-bt"><b>Admin role changed</b><span>{changed === "admin" ? `${name} is now an Admin` : `Admin taken away from ${name}`}</span></div>
              <button type="button" className="btn small" disabled={busy} onClick={() => void undo()}>Undo</button>
            </div>
          )}

          <div className="cm6-who">
            {number === null ? <span className="mb-shirt-none"><Shirt number={null} size="small" /></span> : <Shirt number={number} size="small" />}
            <p>
              <Link href={`/c/${communityId}/players/${userId}`} className="cm6-link">{name}</Link>
              {" · "}{isAdmin ? "Admin" : "Member"}{" · "}{number === null ? "Choosing a new number" : `number ${number}`}
              {isSelf && <span className="mb-tag you">YOU</span>}
            </p>
          </div>

          <DkList label="Actions">
            <DkRow href={`/c/${communityId}/players/${userId}`} title="View player profile" />

            <button
              type="button" ref={roleRow} className={`dk-row dk-link cm6-act${autoOpen === "role" ? " on" : ""}`}
              disabled={lastAdmin || busy} aria-labelledby={ids.role} aria-describedby={ids.roleWhy}
              onClick={() => (!isAdmin ? void changeRole("admin") : isSelf ? setDialog("self_demote") : void changeRole("member"))}
            >
              <span className="dk-grow"><b id={ids.role}>{isAdmin ? "Take Admin away" : "Make Admin"}</b><small id={ids.roleWhy}>{roleWhy}</small></span>
              <Chevron />
            </button>

            <button type="button" className="dk-row dk-link cm6-act" disabled={!canReset || busy} aria-labelledby={ids.num} aria-describedby={ids.numWhy} onClick={() => setDialog("number")}>
              <span className="dk-grow">
                <b id={ids.num}>{canReset ? `Reset number ${number}` : "Reset number"}</b>
                <small id={ids.numWhy}>{canReset ? "Asks first" : `${first} has not chosen a number yet. Nothing to reset.`}</small>
              </span>
              <Chevron />
            </button>

            {isSelf ? (
              <>
                <DkRow title="Leaving" sub="You cannot remove yourself here. Use Leave community on the Community page." />
                <DkRow href={`/c/${communityId}/community`} title="Go to Community" />
              </>
            ) : (
              <button type="button" className="dk-row dk-link cm6-act" disabled={!canRemove || busy} aria-labelledby={ids.rem} aria-describedby={ids.remWhy} onClick={() => setDialog("remove")}>
                <span className="dk-grow">
                  <b id={ids.rem}>Remove from community</b>
                  <small id={ids.remWhy}>{canRemove ? "Asks first" : `${first} is an Admin. Take Admin away first.`}</small>
                </span>
                <Chevron />
              </button>
            )}
          </DkList>
        </div>
      </LdSheet>

      <ConfirmDialog
        open={dialog === "remove"}
        danger
        title={`Remove ${first} from the community?`}
        body={<>{name} is removed from {communityName}.{number !== null && <> Their number <b>{number}</b> is freed.</>} Their career stats stay with them and past scorecards keep their name. They can ask to join again.</>}
        cancelLabel="Keep"
        confirmLabel="Remove"
        onConfirm={remove}
        onClose={() => setDialog(null)}
      />
      <ConfirmDialog
        open={dialog === "number"}
        title={`Reset number ${number}?`}
        body={<>{first} must pick a new one. Use this to settle a dispute: number <b>{number}</b> is freed straight away, and {first} is blocked from {communityName} until they choose a new number.</>}
        cancelLabel="Keep"
        confirmLabel="Reset"
        onConfirm={reset}
        onClose={() => setDialog(null)}
      />
      <ConfirmDialog
        open={dialog === "self_demote"}
        danger
        title="Give up your own Admin role?"
        body={<>You will no longer be able to approve people, change settings or manage members in {communityName}. Another Admin has to give it back.</>}
        cancelLabel="Keep"
        confirmLabel="Give up"
        onConfirm={async () => { setDialog(null); await changeRole("member"); }}
        onClose={() => setDialog(null)}
      />
    </>
  );
}

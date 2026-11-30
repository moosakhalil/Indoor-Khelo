"use client";
// Pick lineups, as drawn: a strip of counts, search and reply chips, one compact list with a two-box team switch per
// person (tap a box to pick, tap it again to take the person out), then "Quick tools" and "Add a guest" folded, and
// "Save lineups" at the foot. Everything picked stays on this screen until saved: the quick tools, the switches and the
// counters all work on the same draft, so nothing is lost and the limit shows before saving.
// Adding a guest is the one thing that saves straight away (a guest is a new person, not a change to the list).
import "./lu.css";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { addGuestAction, fillInAction, setLineupAction } from "@/app/actions4";
import { addGuestC3, removeGuestC3, saveLineupC3 } from "@/app/actionsC3";
import ConfirmDialog from "@/components/ConfirmDialog";
import { Fold, Foot, Strip } from "@/components/Dk";
import LuIcon from "@/components/LuIcons";
import { InPanel } from "@/components/LuPanel";
import Shirt from "@/components/Shirt";
import { useSnackbar } from "@/components/Snackbar";
import TeamBadge from "@/components/TeamBadge";
import { GUEST_NAME_MAX } from "@/lib/matchRules";
import { teamColor, teamKey } from "@/lib/teamColors";
import { initials } from "@/lib/validation";
import {
  type Draft, type Filter, type PickGuest, type PickMember, type PickSide, type Row,
  buildRows, changeCount, changesOf, countsOf, fillWithIn, groupMembers, guestKey, memberKey, overLimit, plural, replyCounts,
  sameGuestName, sideOfKey, withSide,
} from "@/lib/lineupPick";
import { noticeFor } from "@/lib/notices";

const BACK = "history:back"; // not a web address, so it can never clash with a link
type Tone = "ok" | "gold" | "red" | "info";
type Note = { tone: Tone; text: string; sub?: string; link?: { href: string; label: string }; icon?: "check" | "alert" | "lock" | "info" };
const toneOf = (t: "green" | "red" | "mute"): Tone => (t === "green" ? "ok" : t === "red" ? "red" : "info");

function NoteBox({ note, onClose }: { note: Note; onClose?: () => void }) {
  const icon = note.icon ?? (note.tone === "ok" ? "check" : note.tone === "red" ? "alert" : "info");
  return (
    <div className={`lu-note ${note.tone}`} role={note.tone === "red" ? "alert" : "status"}>
      <LuIcon name={icon} />
      <div className="grow">
        {note.text}
        {note.sub && <small>{note.sub}</small>}
        {note.link && <> <Link href={note.link.href} className="lu-link">{note.link.label}</Link></>}
      </div>
      {onClose && <button type="button" className="lu-x" aria-label="Dismiss this message" onClick={onClose}><LuIcon name="x" /></button>}
    </div>
  );
}

/** The two boxes beside a name: tap one to put the person on that side, tap it again to take them out. Real checkboxes. */
function Pick({ who, value, sides, onPick }: { who: string; value: PickSide; sides: [string, string]; onPick: (s: PickSide) => void }) {
  return (
    <span className="lu-ab" role="group" aria-label={`${who}: which side`}>
      {([1, 2] as const).map((v) => {
        const name = sides[v - 1]!;
        const c = teamColor(name), k = teamKey(name);
        const on = value === v;
        return (
          <label key={v} className={on ? "on" : undefined} style={on ? { background: `var(--tc-${k}, ${c.bg})`, color: `var(--tf-${k}, ${c.fg})` } : undefined}>
            <input type="checkbox" className="lu-sr" checked={on} aria-label={`${who}: play for ${name}`} onChange={() => onPick(on ? 0 : v)} />
            <span aria-hidden="true">{initials(name)}</span>
          </label>
        );
      })}
    </span>
  );
}

function Roster({ sides, max, counts, members, guests, rows, draft, unsaved, over, editHref, saving, variant }: {
  sides: [string, string]; max: number; counts: [number, number]; members: PickMember[]; guests: PickGuest[]; rows: Row[]; draft: Draft;
  unsaved: number; over: 0 | 1 | 2; editHref: string; saving: boolean; variant: "inline" | "panel";
}) {
  const on = (side: 1 | 2) => {
    const list: { key: string; name: string; number: number | null; guest: boolean }[] = [];
    for (const m of [...members].sort((a, b) => (a.number ?? 999) - (b.number ?? 999) || a.name.localeCompare(b.name))) {
      if (sideOfKey(rows, memberKey(m.id), draft) === side) list.push({ key: m.id, name: m.name, number: m.number, guest: false });
    }
    for (const g of guests) {
      if (g.userId && members.some((m) => m.id === g.userId)) continue; // already listed as that member
      if (sideOfKey(rows, guestKey(g.id), draft) === side) list.push({ key: `g${g.id}`, name: g.name, number: null, guest: true });
    }
    return list;
  };
  return (
    <section className={`card ${variant === "panel" ? "lu-roster-panel" : "lu-roster-inline"}`} aria-label="Lineups picked so far">
      <h2 style={{ fontSize: "1rem" }}>Lineups</h2>
      {([1, 2] as const).map((side) => {
        const list = on(side);
        const n = counts[side - 1];
        return (
          <div key={side} className="lu-roster-side">
            <div className="lu-side">
              <TeamBadge name={sides[side - 1]} size="sm" />
              <b>{sides[side - 1]}</b>
              <span className={`lu-count${n > max ? " over" : ""}`}>{n} / {max}</span>
            </div>
            {list.length === 0 ? <p className="lu-empty">No players picked yet.</p> : (
              <ul className="lu-picked">
                {list.map((p) => (
                  <li key={p.key}>
                    <Shirt number={p.number} size="small" label={p.guest ? "Guest, no player number" : undefined} />
                    <span>{p.name}{p.guest && <small> (guest)</small>}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        );
      })}
      {variant === "panel" && over !== 0 && (
        <NoteBox note={{ tone: "red", text: noticeFor("too_many", { side: sides[over - 1], max: String(max) })!.text, link: { href: editHref, label: "Open Edit match" } }} />
      )}
      {variant === "panel" && unsaved > 0 && <NoteBox note={{ tone: "gold", text: `${unsaved} ${plural(unsaved, "change", "changes")} not saved yet.` }} />}
      {variant === "panel" && <button type="submit" form="lu-form" className="btn gold" disabled={over !== 0 || saving}>{saving ? "Saving…" : "Save lineups"}</button>}
      <p className="muted small" style={{ margin: 0, lineHeight: 1.5 }}>A player can be on one side per match. The permanent squads are never changed by a lineup.</p>
    </section>
  );
}

export default function LineupPicker({ communityId, matchId, sides, max, members, guests, fixed, notice, editHref }: {
  communityId: string; matchId: string; sides: [string, string]; max: number;
  members: PickMember[]; guests: PickGuest[]; fixed: [number, number];
  /** A message the address carried (for example after an old link). */
  notice: { tone: "green" | "red" | "mute"; text: string } | null;
  editHref: string;
}) {
  const router = useRouter();
  const snack = useSnackbar();
  const [draft, setDraft] = useState<Draft>({});
  const [filter, setFilter] = useState<Filter>("all");
  const [q, setQ] = useState("");
  const [banner, setBanner] = useState<Note | null>(notice ? { tone: toneOf(notice.tone), text: notice.text } : null);
  const [saveErr, setSaveErr] = useState<Note | null>(null);
  const [guestName, setGuestName] = useState("");
  const [guestErr, setGuestErr] = useState<string | null>(null);
  const [guestSide, setGuestSide] = useState<1 | 2>(1);
  // The guest added last in this visit, so "Undo" can take them out again.
  const [lastGuest, setLastGuest] = useState<string | null>(null);
  // A web address (a link inside the app) or BACK (the browser Back button).
  const [leaveTo, setLeaveTo] = useState<string | null>(null);
  const [saving, startSave] = useTransition();
  const [adding, startAdd] = useTransition();

  const rows = useMemo(() => buildRows(members, guests), [members, guests]);
  const counts = countsOf(rows, draft, fixed);
  const unsaved = changeCount(rows, draft);
  const over = overLimit(counts, max);
  const reply = useMemo(() => replyCounts(members), [members]);
  const groups = useMemo(() => groupMembers(members, filter, q), [members, filter, q]);
  // People in the list who are on neither side.
  const notPicked = members.filter((m) => sideOfKey(rows, memberKey(m.id), draft) === 0).length;
  /** Takes everyone off both sides on this screen (saved lineups change only with Save). */
  const clearPicks = () => { setDraft(rows.reduce<Draft>((d, r) => withSide(rows, d, r.keys[0]!, 0), draft)); setSaveErr(null); setBanner(null); };

  const pick = (key: string, side: PickSide) => { setDraft((d) => withSide(rows, d, key, side)); setSaveErr(null); };

  /* ---- unsaved changes: closing the tab, and leaving through any link of the app ---- */
  const dirty = useRef(false);
  const guardPushed = useRef(false);
  useEffect(() => {
    dirty.current = unsaved > 0 && !saving;
    // Browser Back: while there are unsaved changes, one extra history entry sits in front of this page, so Back lands on this same page
    // and the popstate handler below can ask first. The current history state is copied so Next.js still recognises the entry.
    if (dirty.current && !guardPushed.current) {
      guardPushed.current = true;
      try { window.history.pushState({ ...(window.history.state ?? {}), luGuard: true }, "", window.location.href); } catch { /* no history access: the tab-close and link guards still work */ }
    }
  }, [unsaved, saving]);
  useEffect(() => {
    const beforeUnload = (e: BeforeUnloadEvent) => { if (dirty.current) { e.preventDefault(); e.returnValue = ""; } };
    const onClick = (e: MouseEvent) => {
      if (!dirty.current || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as HTMLElement | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      const url = new URL(a.href, window.location.href);
      if (url.origin !== window.location.origin || (url.pathname === window.location.pathname && url.search === window.location.search)) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      setLeaveTo(url.pathname + url.search + url.hash);
    };
    const onPop = () => {
      if (!dirty.current) return;
      // Back was pressed: stay on this page (put the guard entry back) and ask.
      try { window.history.pushState({ ...(window.history.state ?? {}), luGuard: true }, "", window.location.href); } catch { /* ignore */ }
      setLeaveTo(BACK);
    };
    window.addEventListener("beforeunload", beforeUnload);
    window.addEventListener("popstate", onPop);
    document.addEventListener("click", onClick, true);
    return () => { window.removeEventListener("beforeunload", beforeUnload); window.removeEventListener("popstate", onPop); document.removeEventListener("click", onClick, true); };
  }, []);

  /* ---- quick tool: fills the list on screen, saves nothing ---- */
  const fill = (side: 1 | 2) => {
    const r = fillWithIn(members, rows, draft, side, max, fixed);
    setDraft(r.draft);
    setSaveErr(null);
    const n = noticeFor("filled", { n: String(r.added), skip: String(r.skipped) })!;
    if (r.skipped > 0) {
      setBanner({ tone: "gold", text: `Added ${r.added} ${plural(r.added, "player", "players")} who replied “I’m in”.`, sub: `${r.skipped} more did not fit: this side is full.`, icon: "info" });
    } else {
      setBanner(null);
      snack.show({ message: n.text, tone: r.added > 0 ? "success" : "info" });
    }
  };

  /* ---- guests ---- */
  const addGuest = (side: 1 | 2) => {
    const name = guestName.trim();
    if (!name || name.length > GUEST_NAME_MAX) { setGuestErr(noticeFor("guest_name")!.text); return; }
    if (guests.some((g) => sameGuestName(g.name, name))) { setGuestErr(noticeFor("duplicate_guest")!.text); return; }
    if (counts[side - 1]! >= max) { setGuestErr(noticeFor("too_many", { side: sides[side - 1], max: String(max) })!.text); return; }
    setGuestErr(null);
    startAdd(async () => {
      const r = await addGuestC3(communityId, matchId, side, name);
      if (r.ok) {
        setGuestName("");
        setBanner(null);
        const entry = r.guestId;
        setLastGuest(entry ?? null);
        snack.undoable({
          message: noticeFor("guest_added")!.text,
          commit: () => {},
          onUndo: () => { if (entry) undoGuest(entry); },
        });
      } else if (r.field === "guest") setGuestErr(r.text);
      else setBanner({ tone: "red", text: r.text, icon: r.code === "locked" || r.code === "forbidden" ? "lock" : "alert", link: r.code === "too_many" ? { href: editHref, label: "Open Edit match" } : undefined });
    });
  };
  const undoGuest = (entry: string) => {
    setLastGuest(null);
    void removeGuestC3(communityId, matchId, entry).then(() => router.refresh());
  };

  /* ---- save ---- */
  const changes = changesOf(rows, draft);
  const save = () => {
    if (over !== 0) return;
    startSave(async () => {
      const r = await saveLineupC3(communityId, matchId, Object.fromEntries(Object.entries(changes).map(([k, v]) => [k, String(v)])));
      if (r && !r.ok) setSaveErr({ tone: "red", text: r.text, icon: r.code === "locked" || r.code === "forbidden" ? "lock" : "alert", link: r.code === "too_many" ? { href: editHref, label: "Open Edit match" } : undefined });
    });
  };

  const hidden = Object.entries(changes);
  const overNote: Note | null = over !== 0 ? { tone: "red", text: noticeFor("too_many", { side: sides[over - 1], max: String(max) })!.text, link: { href: editHref, label: "Open Edit match" } } : null;
  const needle = q.trim().toLowerCase();
  const shownMembers = groups.flatMap((g) => g.items);
  // Guests have no reply, so they are listed (after the members) only while every reply is shown.
  const shownGuests = filter === "all" ? guests.filter((g) => !needle || g.name.toLowerCase().includes(needle)) : [];
  const none = shownMembers.length === 0;
  const unsavedText = `${unsaved} ${plural(unsaved, "change", "changes")} not saved yet.`;

  return (
    <div className="dk-form">
      {banner && <NoteBox note={banner} onClose={() => setBanner(null)} />}
      {saveErr && <NoteBox note={saveErr} />}

      <Strip label="Lineup counts" items={[
        ...([1, 2] as const).map((side): [React.ReactNode, string] => [
          <span key={side} className={`lu-count${counts[side - 1]! > max ? " over" : ""}`} role="img" aria-label={`${sides[side - 1]}: ${counts[side - 1]} of ${max}`}>{counts[side - 1]}/{max}</span>,
          sides[side - 1]!,
        ]),
        [notPicked, "Not picked"],
      ]} />
      {overNote && <NoteBox note={overNote} />}

      <div className="lu-search">
        <LuIcon name="search" />
        <input type="search" className="field" placeholder="Search members" aria-label="Search members" value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off" />
        {q && <button type="button" className="lu-clear" onClick={() => setQ("")} aria-label="Clear the search">Clear</button>}
      </div>
      <div className="dk-chips" role="group" aria-label="Show members by reply">
        {([["all", "All", reply.all], ["in", "In", reply.in], ["none", "No reply", reply.none], ["out", "Can’t", reply.out]] as const).map(([f, label, n]) => (
          <button key={f} type="button" className={`dk-chip${filter === f ? " on" : ""}`} aria-pressed={filter === f} onClick={() => setFilter(f)}>
            {label} {n}
          </button>
        ))}
      </div>

      {none && <p className="lu-none">{members.length === 0 ? "No members yet." : "No members match."}</p>}
      {(!none || shownGuests.length > 0) && (
        <ul className="dk-list lu-list" aria-label="Players">
          {shownMembers.map((m) => {
            const key = memberKey(m.id);
            return (
              <li key={m.id} className="dk-row lu-row">
                <Shirt number={m.number} size="small" />
                <span className="dk-grow"><b>{m.name}</b><small>{m.role || "Player"} · {m.answer === "in" ? "In" : m.answer === "out" ? "Can’t make it" : "No reply"}</small></span>
                <Pick who={m.name} value={sideOfKey(rows, key, draft)} sides={sides} onPick={(s) => pick(key, s)} />
              </li>
            );
          })}
          {shownGuests.map((g) => {
            const key = guestKey(g.id);
            return (
              <li key={g.id} className="dk-row lu-row">
                <Shirt number={null} size="small" label="Guest, no player number" />
                <span className="dk-grow"><b>{g.name}</b><small>{g.kind === "linked" ? `Guest, linked to a member${g.linkedBy ? ` by ${g.linkedBy}` : ""}` : "Guest, no player number"}</small></span>
                <Pick who={g.name} value={sideOfKey(rows, key, draft)} sides={sides} onPick={(s) => pick(key, s)} />
              </li>
            );
          })}
        </ul>
      )}
      <p className="muted small lu-explain">A player can be on one side per match. Replies only order the list: anyone can be picked, even someone who said “Can’t make it”.</p>

      <Fold title="Quick tools">
        <div className="lu-tools">
          {([1, 2] as const).map((side) => (
            <form key={side} action={fillInAction}>
              <input type="hidden" name="communityId" value={communityId} />
              <input type="hidden" name="matchId" value={matchId} />
              <input type="hidden" name="side" value={side} />
              <button type="submit" className="btn small" onClick={(e) => { e.preventDefault(); fill(side); }}>
                Add everyone in <span aria-hidden="true">→ {initials(sides[side - 1]!)}</span><span className="lu-sr"> to {sides[side - 1]}</span>
              </button>
            </form>
          ))}
        </div>
        <button type="button" className="btn small lu-clearall" onClick={clearPicks} disabled={counts[0] + counts[1] === fixed[0] + fixed[1]}>Clear</button>
        <p className="muted small">These fill the list above. Nothing is saved until you press Save lineups.</p>
      </Fold>

      <Fold title="Add a guest" open={!!guestErr || undefined}>
        <form className="lu-guestform" action={addGuestAction} onSubmit={(e) => { e.preventDefault(); addGuest(guestSide); }}>
          <input type="hidden" name="communityId" value={communityId} />
          <input type="hidden" name="matchId" value={matchId} />
          <div className="dk-field">
            <label htmlFor="lu-guest">Guest name · {guestName.length}/{GUEST_NAME_MAX}</label>
            <input id="lu-guest" name="guestName" className={`field${guestErr ? " bad" : ""}`} maxLength={GUEST_NAME_MAX} autoComplete="off"
              value={guestName} aria-invalid={!!guestErr} aria-describedby={guestErr ? "lu-guest-err" : undefined}
              onChange={(e) => { setGuestName(e.target.value); setGuestErr(null); }} />
          </div>
          {guestErr && <p id="lu-guest-err" className="lu-err" role="alert"><LuIcon name="alert" size={16} /><span>{guestErr}</span></p>}
          <div className="dk-chips" role="radiogroup" aria-label="Which side">
            {([1, 2] as const).map((side) => (
              <label key={side} className={`dk-chip lu-sidechip${guestSide === side ? " on" : ""}`}>
                <input type="radio" className="lu-sr" name="side" value={side} checked={guestSide === side} onChange={() => { setGuestSide(side); setGuestErr(null); }} />
                {sides[side - 1]}
              </label>
            ))}
          </div>
          <div className="dk-two">
            <button type="submit" className="btn small" disabled={!guestName.trim() || adding}>{adding ? "Adding…" : "Add guest"}</button>
            <button type="button" className="btn small" disabled={!lastGuest} aria-label="Undo the last guest" onClick={() => lastGuest && undoGuest(lastGuest)}>Undo</button>
          </div>
          <p className="muted small">A guest has no account and no player number. Their figures stay on this match’s scorecard. A guest is added straight away.</p>
          <p className="muted small">A guest can be linked to a member from the match page; their figures then count toward that member.</p>
        </form>
      </Fold>

      <Fold title="Lineups picked so far" className="lu-picks">
        <Roster sides={sides} max={max} counts={counts} members={members} guests={guests} rows={rows} draft={draft} unsaved={unsaved} over={over} editHref={editHref} saving={saving} variant="inline" />
      </Fold>
      <InPanel>
        <Roster sides={sides} max={max} counts={counts} members={members} guests={guests} rows={rows} draft={draft} unsaved={unsaved} over={over} editHref={editHref} saving={saving} variant="panel" />
      </InPanel>

      <form id="lu-form" action={setLineupAction} onSubmit={(e) => { e.preventDefault(); save(); }} hidden>
        <input type="hidden" name="communityId" value={communityId} />
        <input type="hidden" name="matchId" value={matchId} />
        {hidden.map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      </form>

      <Foot>
        <div className="lu-foot">
          {unsaved > 0 && <NoteBox note={{ tone: "gold", text: unsavedText }} />}
          <button type="submit" form="lu-form" className="btn gold" disabled={over !== 0 || saving}>{saving ? "Saving…" : "Save lineups"}</button>
        </div>
      </Foot>

      <ConfirmDialog
        open={leaveTo !== null}
        title="Leave without saving?"
        body={`You have ${unsaved} ${plural(unsaved, "change", "changes")} that ${plural(unsaved, "is", "are")} not saved yet. If you leave now they are lost.`}
        confirmLabel={leaveTo === BACK ? "Leave" : "Discard and leave"}
        cancelLabel="Keep editing"
        danger
        onConfirm={() => { const to = leaveTo; dirty.current = false; setLeaveTo(null); if (to === BACK) window.history.go(-2); else if (to) router.push(to); }}
        onClose={() => setLeaveTo(null)}
      />
    </div>
  );
}

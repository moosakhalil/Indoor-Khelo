"use client";
// Plan several matches, as drawn: the teams once (tap two chips), players per side, then one short fold per match with its date,
// venue and overs, Duplicate and Remove, "Add match" and "Repeat last, +7 days", and "Create N matches" at the foot.
// It posts to the SAME server action with the SAME field names as before (createSeveralAction).
import "./sv.css";
import { startTransition, useActionState, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { createSeveralAction } from "@/app/actions4";
import type { FormState } from "@/app/actions";
import TeamBadge from "@/components/TeamBadge";
import { Fold, Foot, Sec } from "@/components/Dk";
import { SvBell, SvInfo, SvPlus, SvRepeat, SvSwap, SvWarn, SvMinus } from "@/components/C2Icons";
import { SvBanner, SvErr, TzField } from "@/components/SvBits";
import { OVERS_PRESETS, PLAYERS_DEFAULT, PLAYERS_MAX, PLAYERS_MIN, SEVERAL_MAX, VENUE_MAX } from "@/lib/matchRules";
import {
  ALERT_NOTE, LIMIT_HINT, attentionText, createLabel, duplicateAt, fmtLocal, matchesWord, newRow, playersError, removeAt, repeatLast, severalBanner, stepPlayers,
  type SevRow,
} from "@/lib/c2";
import type { PickTeam } from "@/lib/c2Data";

const initial: FormState = {};

export type Side = { teamId: string; own: boolean; name: string };
const EMPTY: Side = { teamId: "", own: false, name: "" };

const teamLine = (t: PickTeam) => `${t.squad} player${t.squad === 1 ? "" : "s"} · ${t.captain ? `Captain ${t.captain}` : "No captain yet"}`;

/** Runs a media query in the browser (false while rendering on the server and in tests without matchMedia). */
function useMedia(query: string) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia(query);
    const f = () => setOn(mq.matches);
    f();
    mq.addEventListener("change", f);
    return () => mq.removeEventListener("change", f);
  }, [query]);
  return on;
}

/* ---------- the teams: tap two chips; the first is Team 1, the second Team 2 ---------- */
function Teams({ a, b, setA, setB, teams, errors, disabled }: {
  a: Side; b: Side; setA: (s: Side) => void; setB: (s: Side) => void; teams: PickTeam[]; errors: { sideA?: string; sideB?: string }; disabled: boolean;
}) {
  const uid = useId();
  const taken = (s: Side) => !!s.teamId || s.own;
  const tap = (id: string) => {
    if (a.teamId === id) setA(EMPTY);
    else if (b.teamId === id) setB(EMPTY);
    else if (!taken(a)) setA({ teamId: id, own: false, name: "" });
    else setB({ teamId: id, own: false, name: "" });
  };
  const addOwn = () => { const s = { teamId: "", own: true, name: "" }; if (!taken(a)) setA(s); else setB(s); };
  const swap = () => { setA(b); setB(a); };
  const slot = (n: 1 | 2, side: Side, set: (s: Side) => void, error?: string) => {
    const team = teams.find((t) => t.id === side.teamId);
    return (
      <>
        {side.own && (
          <div className="dk-field">
            <label htmlFor={`${uid}-own${n}`}>Team {n}: match-only team name</label>
            <div className="sv-ownrow">
              <input id={`${uid}-own${n}`} className={`field${error ? " bad" : ""}`} value={side.name} onChange={(e) => set({ ...side, name: e.target.value })} maxLength={40} autoComplete="off"
                placeholder="Match-only team name" aria-invalid={!!error} aria-describedby={error ? `${uid}-e${n}` : undefined} disabled={disabled} />
              <button type="button" className="btn small" onClick={() => set(EMPTY)} aria-label={`Remove the match-only team ${n}`}>Remove</button>
            </div>
            <small>Match-only team. Not saved as a team.</small>
          </div>
        )}
        {team && (
          <p className="sv-chosen">
            <span className={team.mine ? "sv-mine" : undefined}><TeamBadge name={team.name} size="sm" /></span>
            <span><b>Team {n}: {team.name}</b><small>{teamLine(team)}</small></span>
          </p>
        )}
        <SvErr text={error} id={`${uid}-e${n}`} />
      </>
    );
  };
  return (
    <>
      <Sec title="Teams" />
      <div className="dk-chips" role="group" aria-label="Teams">
        {teams.map((t) => {
          const on = a.teamId === t.id || b.teamId === t.id;
          return <button key={t.id} type="button" className={`dk-chip sv-teamchip${on ? " on" : ""}${t.mine ? " mine" : ""}`} aria-pressed={on} disabled={disabled} onClick={() => tap(t.id)}>{t.name}</button>;
        })}
      </div>
      {!taken(a) && !taken(b) && <p className="sv-help">Tap two teams: the first is Team 1.</p>}
      {slot(1, a, setA, errors.sideA)}
      {slot(2, b, setB, errors.sideB)}
      <div className="dk-two">
        <button type="button" className="btn small sv-swap" onClick={swap} disabled={disabled || (!taken(a) && !taken(b))}><SvSwap size={14} /> Swap<span className="sv-sr"> teams</span></button>
        <button type="button" className="btn small" onClick={addOwn} disabled={disabled}>Match-only team</button>
      </div>
      {teams.length > 0 && (
        <Fold title="Team details">
          {teams.map((t) => (
            <p key={t.id} className={`sv-chosen sv-detail${t.mine ? " mine" : ""}`}>
              <span className={t.mine ? "sv-mine" : undefined}><TeamBadge name={t.name} size="sm" label={t.mine ? `Team ${t.name}, your team` : undefined} /></span>
              <span><b>{t.name}</b><small>{teamLine(t)}</small></span>
            </p>
          ))}
        </Fold>
      )}
    </>
  );
}

/* ---------- one match: a fold on a phone, a table row on a desktop ---------- */
const MAIN_OVERS = [2, 4, 6, 8];
const MORE_OVERS = OVERS_PRESETS.filter((o) => !MAIN_OVERS.includes(o));

function MatchRow({ row, index, total, errors, onChange, onDuplicate, onRemove, canAdd, disabled }: {
  row: SevRow; index: number; total: number; errors: { when?: string; venue?: string; overs?: string };
  onChange: (patch: Partial<SevRow>, clear: "when" | "venue" | "overs") => void; onDuplicate: () => void; onRemove: () => void; canAdd: boolean; disabled: boolean;
}) {
  const n = index + 1;
  const i = index;
  // the first match and any added one start open; a match with a mistake is always open
  const [open, setOpen] = useState(index === 0 || !/^r[0-2]$/.test(row.id));
  const bad = !!(errors.when || errors.venue || errors.overs);
  const shown = open || bad;
  const [wantMore, setWantMore] = useState(false);
  const other = wantMore || !MAIN_OVERS.map(String).includes(row.preset);
  const chip = (value: string, text: string, checked: boolean, pick: () => void) => (
    <label key={value} className={`dk-chip sv-overchip${checked ? " on" : ""}`}>
      <input type="radio" className="sv-sr" name={`oversPreset_${i}`} value={value} checked={row.preset === value} onChange={pick} />
      {text}
    </label>
  );
  return (
    <article className={`sv-row${shown ? "" : " folded"}`} aria-label={`Match ${n}`}>
      <h3 className="sv-sr">Match {n}</h3>
      <span className="sv-num" aria-hidden="true">{n}</span>
      <button type="button" className="sv-fold" aria-expanded={shown} onClick={() => setOpen(!shown)}>
        <span>Match {n} · {fmtLocal(row.when) || "Set date and time"} · {row.preset === "custom" ? row.custom || "?" : row.preset} overs</span><span aria-hidden="true">{shown ? "▴" : "▾"}</span>
      </button>
      <div className="sv-cell sv-c-when">
        <label className="sv-fl" htmlFor={`when_${i}`}>Date and time <span className="sv-req">required</span></label>
        <input id={`when_${i}`} type="datetime-local" name={`when_${i}`} className={`field${errors.when ? " bad" : ""}`} value={row.when} aria-invalid={!!errors.when}
          onChange={(e) => onChange({ when: e.target.value }, "when")} />
        <SvErr text={errors.when} />
      </div>
      <div className="sv-cell sv-c-venue">
        <label className="sv-fl" htmlFor={`venue_${i}`}>Venue (optional)</label>
        <input id={`venue_${i}`} name={`venue_${i}`} className={`field${errors.venue ? " bad" : ""}`} value={row.venue} maxLength={VENUE_MAX + 40} placeholder="Hall name or place" aria-invalid={!!errors.venue}
          onChange={(e) => onChange({ venue: e.target.value }, "venue")} />
        <SvErr text={errors.venue} />
      </div>
      <div className="sv-cell sv-c-overs">
        <div className="dk-chips" role="radiogroup" aria-label={`Overs for match ${n}`}>
          {MAIN_OVERS.map((o) => chip(String(o), String(o), row.preset === String(o), () => { setWantMore(false); onChange({ preset: String(o) }, "overs"); }))}
          {other
            ? <>{MORE_OVERS.map((o) => chip(String(o), String(o), row.preset === String(o), () => onChange({ preset: String(o) }, "overs")))}{chip("custom", "Custom", row.preset === "custom", () => onChange({ preset: "custom" }, "overs"))}</>
            : <button type="button" className="dk-chip" aria-label={`Other overs for match ${n}`} onClick={() => setWantMore(true)}>Other</button>}
        </div>
        {row.preset === "custom" && (
          <input name={`oversCustom_${i}`} inputMode="numeric" maxLength={2} className={`field${errors.overs ? " bad" : ""}`} value={row.custom} placeholder="Overs"
            aria-label={`Custom overs for match ${n}`} onChange={(e) => onChange({ custom: e.target.value }, "overs")} />
        )}
        <SvErr text={errors.overs} />
      </div>
      <div className="sv-rowact">
        <button type="button" className="btn small" onClick={onDuplicate} disabled={!canAdd || disabled} aria-label={`Duplicate match ${n}`}>Duplicate</button>
        <button type="button" className="btn small red" onClick={onRemove} disabled={total <= 1 || disabled} aria-label={`Remove match ${n}`}>Remove</button>
      </div>
    </article>
  );
}

/* ---------- the recap ---------- */
function Summary({ a, b, teams, rows, pp, pending, formId, button }: {
  a: Side; b: Side; teams: PickTeam[]; rows: SevRow[]; pp: string; pending: boolean; formId: string; button?: boolean;
}) {
  const nameOf = (s: Side, fallback: string) => (s.teamId ? teams.find((t) => t.id === s.teamId)?.name : s.own ? s.name.trim() : "") || fallback;
  const mineOf = (s: Side) => !!s.teamId && !!teams.find((t) => t.id === s.teamId)?.mine;
  const n1 = nameOf(a, "Team 1");
  const n2 = nameOf(b, "Team 2");
  const badge = (nm: string, mine: boolean) => (
    <span className={mine ? "sv-mine" : undefined}>{nm === "Team 1" || nm === "Team 2" ? <span className="sv-qbadge lg" aria-hidden="true">?</span> : <TeamBadge name={nm} size="lg" />}</span>
  );
  return (
    <section className="sv-sum" aria-label="Summary">
      <div className="sv-vs">
        {badge(n1, mineOf(a))}<span className="sv-v" aria-hidden="true">v</span>{badge(n2, mineOf(b))}
      </div>
      <h3 className="sv-sumtitle">{n1} v {n2}</h3>
      <p className="sv-sumsub">{rows.length} separate match{rows.length === 1 ? "" : "es"}, {pp.trim() || "?"} players a side</p>
      <ul className="sv-sumlist">
        {rows.map((r, i) => (
          <li key={r.id}><span>Match {i + 1}</span><b>{fmtLocal(r.when) || "No date yet"}</b></li>
        ))}
      </ul>
      <p className="sv-note green"><SvBell size={16} /><span>{ALERT_NOTE}</span></p>
      {button && <button type="submit" form={formId} className="btn gold sv-go" disabled={pending}>{pending ? "Creating…" : createLabel(rows.length)}</button>}
    </section>
  );
}

export default function SeveralPlan({ communityId, teams, panelId = "sv-panel" }: { communityId: string; teams: PickTeam[]; panelId?: string }) {
  const [state, action, pending] = useActionState(createSeveralAction, initial);
  const [a, setA] = useState<Side>(EMPTY);
  const [b, setB] = useState<Side>(EMPTY);
  const [pp, setPp] = useState(String(PLAYERS_DEFAULT));
  const [rows, setRows] = useState<SevRow[]>(() => [0, 1, 2].map((i) => newRow(`r${i}`)));
  const idSeq = useRef(3);
  const [sent, setSent] = useState<string[]>([]);
  const [cleared, setCleared] = useState<{ state: FormState; keys: string[] }>({ state: initial, keys: [] });
  const formId = useId();
  const root = useRef<HTMLDivElement>(null);
  const wide = useMedia("(min-width: 1360px)");
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  useEffect(() => { setSlot(wide ? document.getElementById(panelId) : null); }, [wide, panelId]);

  const fe = state.fieldErrors ?? {};
  const isCleared = (k: string) => cleared.state === state && cleared.keys.includes(k);
  const clear = (k: string) => setCleared((c) => ({ state, keys: c.state === state ? [...c.keys, k] : [k] }));

  // What is still wrong, as the person sees it: the server numbers rows by the order they were sent.
  const vis: Record<string, string> = {};
  for (const k of ["sideA", "sideB"] as const) if (fe[k] && !isCleared(k)) vis[k] = fe[k]!;
  const pe = playersError(fe);
  if (pe && !isCleared("pp")) vis.pp = pe;
  const rowErr = (r: SevRow) => {
    const i = sent.indexOf(r.id);
    const out: { when?: string; venue?: string; overs?: string } = {};
    if (i < 0) return out;
    for (const f of ["when", "venue", "overs"] as const) {
      const m = fe[`${f}_${i}`];
      if (m && !isCleared(`${r.id}.${f}`)) { out[f] = m; vis[`${r.id}.${f}`] = m; }
    }
    return out;
  };
  const rowErrors = rows.map(rowErr);
  const errCount = Object.keys(vis).length;
  const serverFlag = state.error === "Please fix the highlighted fields.";
  const banner = severalBanner(state.error);

  useEffect(() => {
    if (!state.error) return;
    const t = requestAnimationFrame(() => {
      const el = root.current?.querySelector<HTMLElement>("[data-sv-err]");
      if (el && typeof el.scrollIntoView === "function") el.scrollIntoView({ block: "center" });
    });
    return () => cancelAnimationFrame(t);
  }, [state]);

  const nextId = () => `r${idSeq.current++}`;
  const canAdd = rows.length < SEVERAL_MAX;
  const patchRow = (id: string, patch: Partial<SevRow>, field: "when" | "venue" | "overs") => {
    setRows((rs) => rs.map((r) => (r.id === id ? { ...r, ...patch } : r)));
    clear(`${id}.${field}`);
  };
  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (pending) return;
    setSent(rows.map((r) => r.id));
    const fd = new FormData(e.currentTarget);
    startTransition(() => action(fd));
  };

  const sum = (button: boolean) => <Summary a={a} b={b} teams={teams} rows={rows} pp={pp} pending={pending} formId={formId} button={button} />;
  const atMax = rows.length >= SEVERAL_MAX;

  return (
    <div className="sv" ref={root}>
      <form id={formId} className="dk-form" onSubmit={submit} noValidate>
        <input type="hidden" name="communityId" value={communityId} />
        <input type="hidden" name="count" value={rows.length} />
        <input type="hidden" name="sideATeam" value={a.teamId} />
        <input type="hidden" name="sideAName" value={a.own ? a.name : ""} />
        <input type="hidden" name="sideBTeam" value={b.teamId} />
        <input type="hidden" name="sideBName" value={b.own ? b.name : ""} />
        <TzField />
        <fieldset className="sv-fs" disabled={pending}>
          {banner && <SvBanner banner={banner} />}

          <Teams a={a} b={b} setA={(s) => { setA(s); clear("sideA"); }} setB={(s) => { setB(s); clear("sideB"); }} teams={teams} errors={{ sideA: vis.sideA, sideB: vis.sideB }} disabled={pending} />

          <div className="dk-field">
            <label htmlFor={`${formId}-pp`}>Players per side ({PLAYERS_MIN} to {PLAYERS_MAX})</label>
            <div className={`sv-step${vis.pp ? " bad" : ""}`}>
              <button type="button" className="sv-stepbtn" onClick={() => { setPp((v) => stepPlayers(v, -1)); clear("pp"); }} aria-label="Fewer players per side"><SvMinus /></button>
              <input id={`${formId}-pp`} name="playersPerSide" inputMode="numeric" maxLength={2} value={pp} className="sv-ppin" aria-invalid={!!vis.pp}
                aria-describedby={`${formId}-pph`} onChange={(e) => { setPp(e.target.value); clear("pp"); }} />
              <button type="button" className="sv-stepbtn" onClick={() => { setPp((v) => stepPlayers(v, 1)); clear("pp"); }} aria-label="More players per side"><SvPlus /></button>
            </div>
            <small id={`${formId}-pph`}>Applies to every match below. Lineups are picked per match.</small>
            <SvErr text={vis.pp} />
          </div>

          <div className="dk-sec"><h2>Matches · <span className={`sv-count${atMax ? " max" : ""}`}>{rows.length} of {SEVERAL_MAX}</span></h2></div>
          <div className="sv-thead" aria-hidden="true"><span /><span>Date and time</span><span>Venue</span><span>Overs</span><span /></div>
          <div className="sv-rows">
            {rows.map((r, i) => (
              <MatchRow key={r.id} row={r} index={i} total={rows.length} errors={rowErrors[i]!} canAdd={canAdd} disabled={pending}
                onChange={(patch, field) => patchRow(r.id, patch, field)}
                onDuplicate={() => setRows((rs) => duplicateAt(rs, i, nextId()))}
                onRemove={() => setRows((rs) => removeAt(rs, i))} />
            ))}
          </div>
          <div className="dk-two">
            <button type="button" className="btn small" disabled={atMax} onClick={() => setRows((rs) => (rs.length >= SEVERAL_MAX ? rs : [...rs, newRow(nextId())]))}><SvPlus size={16} /> Add match</button>
            <button type="button" className="btn small" disabled={atMax} onClick={() => setRows((rs) => repeatLast(rs, nextId()))}><SvRepeat size={16} /> Repeat last, +7 days</button>
          </div>
          {atMax && <p className="sv-limit"><SvInfo size={16} /><span>{LIMIT_HINT}</span></p>}
          <p className="sv-help">Each match is separate, with its own date, time, venue and overs. Rules start as traditional and can be changed per match afterwards.</p>

          {!(wide && slot) && <Fold title="Check before creating">{sum(false)}</Fold>}

          {errCount > 0 && serverFlag && (
            <div className="sv-banner red" role="alert"><SvWarn size={18} /><div><b>Please fix the highlighted fields.</b><span>{attentionText(errCount)}</span></div></div>
          )}
        </fieldset>
        <Foot>
          <button type="submit" className="btn gold" disabled={pending}>{pending ? "Creating…" : createLabel(rows.length)}</button>
        </Foot>
      </form>
      {wide && slot && createPortal(<div className="sv-panelbox">{sum(true)}</div>, slot)}
      <span className="sv-sr" aria-live="polite">{matchesWord(rows.length)} in the plan.</span>
    </div>
  );
}

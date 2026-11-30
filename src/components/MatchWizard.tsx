"use client";
// Create match as a 4-step wizard on a phone (Teams, Format, Rules, Check), as drawn, and one page with a live summary on a
// desktop. It posts to the SAME server action (createMatchAction) with the SAME field names and the SAME validation as before;
// the steps are only a client-side way of asking. Every step stays mounted, so what was typed is kept when going back and
// forth, and after a server error.
import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { createMatchAction } from "@/app/actions4";
import type { FormState } from "@/app/actions";
import ConfirmDialog from "@/components/ConfirmDialog";
import { IconLock, IconWarn } from "@/components/B4Icons";
import { Fold, Foot, Kv, Note } from "@/components/Dk";
import { FormatSection, RulesSection, TeamsSection, type Errs, type TeamOpt } from "@/components/MatchSetup";
import TeamBadge from "@/components/TeamBadge";
import "./cr.css";
import {
  SERVER_TEXT, changeCount, changesText, defaultValues, entriesOf, fieldLabel, fmtLocal, limitSummary, oversOf, resetRules, setupWarning,
  sideName, sortedErrors, stepOf, thingsText, validateSetup, type SetupValues,
  valuesFromMatch, quickDates,
} from "@/lib/crSetup";
import type { Rules } from "@/lib/matchRules";

const initial: FormState = {};

/** The words under the four bars. */
const STEP_LABELS = ["Teams", "Format", "Rules", "Check"] as const;

/** The community's latest match, for "Same as last match". */
export type LastMatch = { title: string; sideA: { teamId: string | null; name: string }; sideB: { teamId: string | null; name: string }; venue: string; overs: number; playersPerSide: number; rules: Rules };

/** The same teams, venue, overs, players and rules, on the first suggested date. A team that has gone becomes a match-only name. */
export function sameAsLast(last: LastMatch, teams: TeamOpt[], when: string): SetupValues {
  const side = (s: LastMatch["sideA"]) => (s.teamId && teams.some((t) => t.id === s.teamId) ? { mode: "team" as const, team: s.teamId, name: "" } : { mode: "own" as const, team: "", name: s.name });
  const a = side(last.sideA), b = side(last.sideB);
  return {
    ...valuesFromMatch({ when, venue: last.venue, overs: last.overs, playersPerSide: last.playersPerSide, rules: last.rules, umpire: "", notes: "" }),
    modeA: a.mode, teamA: a.team, nameA: a.name, modeB: b.mode, teamB: b.team, nameB: b.name,
  };
}

type Props = { communityId: string; teams: TeamOpt[]; preselect?: string | null; recentVenues: string[]; lastWhen: string | null; last?: LastMatch | null };

export function initialValues(teams: TeamOpt[], preselect?: string | null): SetupValues {
  const v = defaultValues();
  if (preselect && teams.some((t) => t.id === preselect)) return { ...v, modeA: "team", teamA: preselect };
  return v;
}

/* ---------- the summary (Check step on a phone, the right-hand column on a desktop) ---------- */
export function Summary({ v, teams, errors, serverError, onFix, onGoRules }: {
  v: SetupValues; teams: TeamOpt[]; errors: Errs; serverError?: string | null; onFix?: (key: string) => void; onGoRules?: () => void;
}) {
  const a = sideName(v, "A", teams) || "Team 1";
  const b = sideName(v, "B", teams) || "Team 2";
  const title = `${a} v ${b}`;
  const draft = !v.when.trim();
  const overs = oversOf(v);
  const warn = setupWarning(v);
  const list = sortedErrors(Object.fromEntries(Object.entries(errors).filter((e): e is [string, string] => !!e[1])));
  const n = changeCount(v);
  const rows: [string, string][] = [
    ["Status", draft ? "Draft" : "Scheduled"],
    ["When", draft ? "No date yet" : fmtLocal(v.when)],
    ["Venue", v.venue.trim() || "Not set"],
    ["Overs", overs === null ? "Not set" : String(overs)],
    ["Players per side", v.playersPerSide.trim() || "Not set"],
    ["Rules", changesText(n)],
    ["Bowler limit", limitSummary(v)],
  ];
  const extra: [string, string][] = [
    ["Umpire", v.umpire.trim() || "–"],
    ["Notes", v.notes.trim() ? (v.notes.trim().length > 60 ? `${v.notes.trim().slice(0, 60)}…` : v.notes.trim()) : "–"],
  ];
  return (
    <>
      {serverError && !list.length && (
        <div className="cr-errsum" role="alert">
          {serverError.startsWith("Only members") ? <IconLock size={18} /> : <IconWarn size={18} />}
          <div><b>{serverError}</b>{serverError.startsWith("Only members") && <small>Ask an admin to approve you again.</small>}</div>
        </div>
      )}
      {list.length > 0 && (
        <div className="cr-errsum" role="alert" id="cr-errsum" tabIndex={-1}>
          <IconWarn size={18} />
          <div><b>{SERVER_TEXT.fix}</b><small>{thingsText(list.length)}</small></div>
          <ul>
            {list.map(([k, msg]) => (
              <li key={k}>
                <span><b>{fieldLabel(k)}</b><small>{msg}</small></span>
                <button type="button" className="cr-fix" onClick={() => onFix?.(k)} aria-label={`Fix ${fieldLabel(k)}`}>{stepOf(k) === 1 ? "Go to the Teams step" : "Fix"}</button>
              </li>
            ))}
          </ul>
        </div>
      )}
      <h3 className="cr-sr">{title}</h3>
      <div className="card cr-vs" aria-hidden="true">
        <TeamBadge name={a} size="md" /><b>{a}</b><span>v</span><b>{b}</b><TeamBadge name={b} size="md" />
      </div>
      <Kv rows={rows} />
      <Fold title="Umpire and notes" open={!!(v.umpire.trim() || v.notes.trim()) || undefined}><Kv rows={extra} /></Fold>
      {warn && (
        <div className="cr-alert gold" role="status"><IconWarn size={18} /><span>{warn}{onGoRules && <> <button type="button" className="cr-link" onClick={onGoRules}>Check the bowler limit</button></>}</span></div>
      )}
      <Note>{draft ? "No date: it is saved as a draft and nobody is told yet." : `Everyone gets an alert: “New match: ${title}. Are you coming?”`}</Note>
    </>
  );
}

/* ---------- the wizard ---------- */
export default function MatchWizard({ communityId, teams, preselect, recentVenues, lastWhen, last }: Props) {
  const [state, action, pending] = useActionState(createMatchAction, initial);
  const [v, setV] = useState<SetupValues>(() => initialValues(teams, preselect));
  const [step, setStep] = useState(1);
  const [attempted, setAttempted] = useState<number[]>([]);
  const [tried, setTried] = useState(false);
  const [tz, setTz] = useState("");
  const [server, setServer] = useState<{ v: SetupValues; state: FormState } | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const vRef = useRef(v);
  vRef.current = v;
  const moved = useRef(false);

  useEffect(() => { try { setTz(Intl.DateTimeFormat().resolvedOptions().timeZone); } catch { setTz(""); } }, []);

  const teamNames = new Map(teams.map((t) => [t.id, t.name]));
  const clientErrors = validateSetup(v, "create", teamNames, tz || "UTC", new Date());
  const serverActive = server !== null && server.v === v;
  const serverFields = serverActive ? server.state.fieldErrors ?? {} : {};
  const serverMsg = serverActive ? server.state.error ?? null : null;
  const visible: Errs = { ...serverFields };
  for (const [k, msg] of Object.entries(clientErrors)) if (attempted.includes(stepOf(k))) visible[k] = msg;
  const allErrors: Errs = { ...serverFields, ...(tried ? clientErrors : {}) };

  const set = (patch: Partial<SetupValues>) => setV((cur) => ({ ...cur, ...patch }));

  // A server failure (it should be rare, the same checks ran here first): back to the Review step with every value kept.
  useEffect(() => {
    if (!state.error && !state.fieldErrors) return;
    setServer({ v: vRef.current, state });
    setTried(true);
    setStep(4);
  }, [state]);

  // After a step change: move focus to the step heading (or to the first faulty control).
  const focusTarget = useRef<string | null>(null);
  useEffect(() => {
    if (!moved.current) { moved.current = true; return; }
    const want = focusTarget.current;
    focusTarget.current = null;
    const el = (want ? root.current?.querySelector<HTMLElement>(`#cr-step-${step} ${want}`) : null) ?? root.current?.querySelector<HTMLElement>(`#cr-step-${step}-h`) ?? null;
    el?.focus({ preventScroll: false });
    try { el?.scrollIntoView?.({ block: "center" }); } catch { /* old browsers */ }
  }, [step]);

  const invalidSel = '[aria-invalid="true"], .cr-side.bad';
  const stepKeys = (s: number) => Object.keys(clientErrors).filter((k) => stepOf(k) === s);
  const isWide = () => typeof window !== "undefined" && !!window.matchMedia?.("(min-width: 1024px)").matches;

  const focusFirst = (s: number) => setTimeout(() => {
    const el = root.current?.querySelector<HTMLElement>(`#cr-step-${s} ${invalidSel}`);
    el?.focus?.();
    try { el?.scrollIntoView?.({ block: "center" }); } catch { /* old browsers */ }
  }, 20);

  const next = () => {
    const keys = stepKeys(step);
    if (keys.length) {
      setAttempted((a) => (a.includes(step) ? a : [...a, step]));
      focusFirst(step);
      return;
    }
    setStep((s) => Math.min(4, s + 1));
  };
  const back = () => setStep((s) => Math.max(1, s - 1));

  const fix = (key: string) => {
    const s = stepOf(key);
    focusTarget.current = invalidSel;
    setAttempted((a) => (a.includes(s) ? a : [...a, s]));
    if (step === s) focusFirst(s); else setStep(s);
  };

  const submit = (asDraft = false) => {
    const values = asDraft ? { ...v, when: "" } : v;
    if (asDraft) setV(values);
    const errs = validateSetup(values, "create", teamNames, tz || "UTC", new Date());
    if (Object.keys(errs).length) {
      setTried(true);
      setAttempted([1, 2, 3]);
      const first = Math.min(...Object.keys(errs).map(stepOf));
      if (!isWide()) { setStep(4); }
      focusFirst(first);
      return;
    }
    const fd = new FormData();
    fd.set("communityId", communityId);
    fd.set("tz", tz);
    for (const [k, val] of entriesOf(values, "create")) fd.append(k, val);
    startTransition(() => action(fd));
  };

  const onFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pending) return;
    if (step === 4 || isWide()) submit(); else next();
  };

  const [askDraft, setAskDraft] = useState(false);
  const stepInvalid = stepKeys(step).length > 0;
  const draft = !v.when.trim();
  const createLabel = pending ? "Saving…" : draft ? "Save as draft" : "Create match";
  const warnRules = () => { setStep(3); };

  return (
    <div className="cr-root cr-wizard" ref={root} data-step={step}>
      <form className="dk-form" onSubmit={onFormSubmit} noValidate aria-busy={pending}>
        <p className="cr-sr" aria-live="polite">Step {step} of 4: {STEP_LABELS[step - 1]}</p>
        <ol className="dk-steps cr-prog" aria-label="Progress">
          {STEP_LABELS.map((nm, i) => {
            const s = i + 1;
            const cls = s < step ? "done" : s === step ? "on" : "";
            return (
              <li key={nm} className={cls} aria-current={s === step ? "step" : undefined}>
                {s < step ? <button type="button" onClick={() => setStep(s)} disabled={pending} aria-label={`Go back to step ${s}, ${nm}`}>{nm}</button> : <span>{nm}</span>}
              </li>
            );
          })}
        </ol>

        <fieldset className="cr-fs" disabled={pending}>
          <div className="cr-grid">
            <div className="cr-main">
              <section id="cr-step-1" className="cr-step" hidden={step !== 1} aria-labelledby="cr-step-1-h">
                <h2 id="cr-step-1-h" className="cr-steph" tabIndex={-1}>Teams</h2>
                {last && !preselect && (
                  <div className="card cr-same">
                    <span className="dk-grow"><b>Same as last match</b><small>{last.title} · {last.overs} overs · {last.playersPerSide} a side</small></span>
                    <button type="button" className="btn gold small" onClick={() => { setV(sameAsLast(last, teams, quickDates(new Date(), lastWhen)[0]?.value ?? "")); setStep(4); }}>Use</button>
                  </div>
                )}
                <TeamsSection v={v} set={set} teams={teams} errors={visible} />
              </section>
              <section id="cr-step-2" className="cr-step" hidden={step !== 2} aria-labelledby="cr-step-2-h">
                <h2 id="cr-step-2-h" className="cr-steph" tabIndex={-1}>Format</h2>
                <FormatSection v={v} set={set} errors={visible} mode="create" recentVenues={recentVenues} lastWhen={lastWhen} />
              </section>
              <section id="cr-step-3" className="cr-step" hidden={step !== 3} aria-labelledby="cr-step-3-h">
                <h2 id="cr-step-3-h" className="cr-steph" tabIndex={-1}>Rules</h2>
                <RulesSection v={v} set={set} errors={visible} onReset={() => setV(resetRules(v))} />
              </section>
            </div>

            <div className="cr-sidecol">
            <section id="cr-step-4" className="cr-step cr-summary" hidden={step !== 4} aria-labelledby="cr-step-4-h">
              <h2 id="cr-step-4-h" className="cr-steph" tabIndex={-1}>Check</h2>
              <Summary v={v} teams={teams} errors={allErrors} serverError={serverMsg} onFix={fix} onGoRules={warnRules} />
              {!draft && <button type="button" className="btn small cr-wide cr-draft" onClick={() => setAskDraft(true)} disabled={pending}>Save as draft instead</button>}
            </section>
            </div>
          </div>
        </fieldset>
        <Foot>
          <button type="button" className="btn cr-back" onClick={back} hidden={step === 1} disabled={pending}>Back</button>
          <button type="button" className={`btn gold cr-next${stepInvalid ? " dim" : ""}`} onClick={next} hidden={step === 4} aria-disabled={stepInvalid || undefined}>
            Next: {(STEP_LABELS[step] ?? "").toLowerCase()}
          </button>
          <button type="button" className="btn gold cr-create" onClick={() => submit()} hidden={step !== 4} disabled={pending}>{createLabel}</button>
        </Foot>
      </form>
      <ConfirmDialog
        open={askDraft}
        title="Save as a draft?"
        body={<>A draft has no date, so nobody is asked if they are coming. The date you typed{v.when.trim() ? ` (${fmtLocal(v.when)})` : ""} will be removed from this match.</>}
        confirmLabel="Save as draft"
        onClose={() => setAskDraft(false)}
        onConfirm={() => { setAskDraft(false); submit(true); }}
      />
    </div>
  );
}

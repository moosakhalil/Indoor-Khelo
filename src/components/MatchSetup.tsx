"use client";
// The controls shared by the Create match wizard and the Edit match page, laid out as drawn.
// Every control is a plain, controlled field; the parent holds the values (see lib/crSetup.ts) and posts them under the
// same field names the old form used.
import { useEffect, useState } from "react";
import { IconBell, IconMinus, IconSwap } from "@/components/CrIcons";
import { IconLock, IconPlus, IconWarn } from "@/components/B4Icons";
import DateTimeFields from "@/components/DateTimeFields";
import { Fold, Sec } from "@/components/Dk";
import TeamBadge from "@/components/TeamBadge";
import {
  DISMISSALS, OVERS_PRESETS, PLAYERS_MAX, PLAYERS_MIN, SIDE_NAME_MAX, SUPER_OVER_MODES, UMPIRE_MAX, NOTES_MAX, VENUE_MAX,
  OVERS_MAX,
} from "@/lib/matchRules";
import {
  FLAGS, changeCount, limitFloor, oversOf, patternBowlers, playersOf, quickDates, setupWarning, type LimitMode, type SetupValues,
} from "@/lib/crSetup";
import { leadersText } from "@/lib/teamList";

export type Errs = Record<string, string | undefined>;
export type SetFn = (patch: Partial<SetupValues>) => void;
export type TeamOpt = { id: string; name: string; captain: string | null; vice: string | null; squad: number; mine: boolean };

/* ---------- small pieces ---------- */

export function ErrLine({ text, id }: { text?: string; id?: string }) {
  if (!text) return null;
  return <p className="cr-err" role="alert" id={id}><IconWarn size={16} /><span>{text}</span></p>;
}

export function Count({ n, max }: { n: number; max: number }) {
  return <span className={`cr-count${n > max ? " over" : ""}`} aria-label={`${n} of ${max} characters`}>{n}/{max}</span>;
}

/** A group of real radio buttons drawn as chips. `aria` gives a fuller spoken name than the words on the chip. */
export function Choice<T extends string>({ name, label, value, options, onChange }: {
  name: string; label: string; value: T; options: { value: T; label: string; aria?: string }[]; onChange: (v: T) => void;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="cr-choice chips">
      {options.map((o) => (
        <label key={o.value} className={value === o.value ? "on" : ""}>
          <input type="radio" className="cr-sr" name={name} value={o.value} aria-label={o.aria} checked={value === o.value} onChange={() => onChange(o.value)} />
          <span className="cr-ctl">{o.label}</span>
        </label>
      ))}
    </div>
  );
}

/** A number with minus and plus buttons. The number can still be typed, so a wrong one shows the real message. */
export function Stepper({ id, label, value, onChange, min, max, unit, error, hint, placeholder }: {
  id: string; label: string; value: string; onChange: (v: string) => void; min: number; max: number; unit?: string; error?: string; hint?: React.ReactNode; placeholder?: string;
}) {
  const n = /^\d{1,3}$/.test(value.trim()) ? Number(value.trim()) : null;
  const clamp = (x: number) => Math.min(max, Math.max(min, x));
  return (
    <div className="cr-stepper-wrap">
      <div className={`cr-stepper${error ? " bad" : ""}`}>
        <button type="button" className="cr-sb" aria-label={`Fewer: ${label}`} onClick={() => onChange(String(n === null ? min : clamp(n - 1)))} disabled={n !== null && n <= min}><IconMinus /></button>
        <span className="cr-numbox">
          <input id={id} className="cr-num" inputMode="numeric" value={value} placeholder={placeholder ?? "–"} maxLength={3} autoComplete="off" aria-label={label} aria-invalid={!!error} onChange={(e) => onChange(e.target.value)} />
          {unit && <span className="cr-unit">{unit}</span>}
        </span>
        <button type="button" className="cr-sb" aria-label={`More: ${label}`} onClick={() => onChange(String(n === null ? min : clamp(n + 1)))} disabled={n !== null && n >= max}><IconPlus size={20} /></button>
      </div>
      {hint && <p className="cr-hint">{hint}</p>}
      <ErrLine text={error} />
    </div>
  );
}

/** "Venue · 0/80" above the box. */
function TextField({ id, title, name, value, onChange, max, placeholder, error, hintId, area }: {
  id: string; title: string; name: string; value: string; onChange: (v: string) => void; max: number; placeholder: string; error?: string; hintId?: string; area?: boolean;
}) {
  const shared = { id, className: `field${error ? " bad" : ""}`, value, placeholder, autoComplete: "off", "aria-label": name, "aria-invalid": !!error, "aria-describedby": hintId, onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => onChange(e.target.value) };
  return (
    <div className="dk-field">
      <label htmlFor={id}>{title} · <Count n={value.length} max={max} /></label>
      {area ? <textarea {...shared} rows={3} /> : <input {...shared} />}
      <ErrLine text={error} />
    </div>
  );
}

/* ---------- step 1: the two sides ---------- */

type SideKey = "A" | "B";
const teamLine = (t: TeamOpt) => `${t.squad} player${t.squad === 1 ? "" : "s"} · ${leadersText(t).replace(/^Captain/, "captain")}${t.mine ? " · your team" : ""}`;

/** One list of teams: the first tap is Team 1, the second Team 2; a tap on a picked team takes it out again. */
export function TeamsSection({ v, set, teams, errors }: { v: SetupValues; set: SetFn; teams: TeamOpt[]; errors: Errs }) {
  const side = (s: SideKey) => (s === "A" ? { mode: v.modeA, team: v.teamA, name: v.nameA } : { mode: v.modeB, team: v.teamB, name: v.nameB });
  const patch = (s: SideKey, mode: SetupValues["modeA"], team: string, name: string): Partial<SetupValues> => (s === "A" ? { modeA: mode, teamA: team, nameA: name } : { modeB: mode, teamB: team, nameB: name });
  const clear = (s: SideKey) => set(patch(s, "none", "", ""));
  const slotOf = (id: string): SideKey | null => (v.modeA === "team" && v.teamA === id ? "A" : v.modeB === "team" && v.teamB === id ? "B" : null);
  const pick = (id: string) => {
    const s = slotOf(id);
    if (s) clear(s);
    else set(patch(v.modeA === "none" ? "A" : "B", "team", id, ""));
  };
  const swap = () => set({ modeA: v.modeB, teamA: v.teamB, nameA: v.nameB, modeB: v.modeA, teamB: v.teamA, nameB: v.nameA });
  const firstEmpty: SideKey | null = v.modeA === "none" ? "A" : v.modeB === "none" ? "B" : null;
  const ownBoxes = (["A", "B"] as const).filter((s) => side(s).mode === "own" || s === firstEmpty);
  const bad = !!(errors.sideA || errors.sideB);
  const tag = (s: SideKey) => <span className="cr-slot">Team {s === "A" ? 1 : 2}</span>;
  return (
    <>
      <Sec title="Pick two teams" />
      <div className={`cr-side${bad ? " bad" : ""}`} tabIndex={bad ? -1 : undefined}>
        <div className="dk-list" role="group" aria-label="Pick two teams">
          {teams.map((t) => {
            const s = slotOf(t.id);
            return (
              <button key={t.id} type="button" className={`dk-row cr-team${s ? " on" : ""}`} aria-pressed={!!s} onClick={() => pick(t.id)}>
                <span className={t.mine ? "cr-mine" : undefined}><TeamBadge name={t.name} size="sm" label={t.mine ? `Team ${t.name}, your team` : undefined} /></span>
                <span className="dk-grow"><b>{t.name}</b><small>{teamLine(t)}</small></span>
                {s && tag(s)}
              </button>
            );
          })}
          {(["A", "B"] as const).filter((s) => side(s).mode === "own").map((s) => (
            <button key={s} type="button" className="dk-row cr-team own on" aria-pressed onClick={() => clear(s)}>
              <TeamBadge name={side(s).name.trim() || "?"} size="sm" label="Badge preview" />
              <span className="dk-grow"><b>{side(s).name.trim() || "Match-only team"}</b><small>Match-only team. Tap to take it out.</small></span>
              {tag(s)}
            </button>
          ))}
          {teams.length === 0 && v.modeA !== "own" && v.modeB !== "own" && <div className="dk-row"><span className="muted small">No community teams yet. Type a name under “Team for this match only”.</span></div>}
        </div>
      </div>
      <ErrLine text={errors.sideA} />
      <ErrLine text={errors.sideB} />
      <button type="button" className="btn small cr-wide" onClick={swap} disabled={v.modeA === "none" && v.modeB === "none"}><IconSwap size={16} /> Swap teams</button>
      <Fold title="Team for this match only" open={teams.length === 0 || v.modeA === "own" || v.modeB === "own" || undefined}>
        {ownBoxes.length === 0 && <p className="cr-hint">Take a team out above first, then type a name here.</p>}
        {ownBoxes.map((s) => {
          const n = s === "A" ? 1 : 2;
          const name = side(s).mode === "own" ? side(s).name : "";
          const error = s === "A" ? errors.sideA : errors.sideB;
          return (
            <div key={s} className="dk-field">
              <label htmlFor={`cr-name-${s}`}>Team {n} name · <Count n={name.length} max={SIDE_NAME_MAX} /></label>
              <input id={`cr-name-${s}`} className={`field${error && side(s).mode === "own" ? " bad" : ""}`} value={name} placeholder="Team name" autoComplete="off" aria-label={`Team ${n}: match-only team name`} aria-invalid={!!error && side(s).mode === "own"}
                onChange={(e) => set(e.target.value ? patch(s, "own", "", e.target.value) : patch(s, "none", "", ""))} />
            </div>
          );
        })}
        <p className="cr-hint">Match-only team. Not saved as a community team. Stats still count for the players.</p>
      </Fold>
    </>
  );
}

/* ---------- step 2: the format ---------- */

const MAIN_OVERS = { create: [2, 4, 6, 8, 10], edit: [2, 4, 6, 8] } as const;
const MAIN_PLAYERS = ["3", "4", "5", "6"];
const WEEKDAY = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** The word on a quick-date chip: Tonight, Tomorrow or the weekday. The full day and time is the chip's spoken name. */
function shortDay(label: string, value: string): string {
  const word = label.split(" ")[0]!;
  if (word === "Tonight" || word === "Tomorrow") return word;
  const [y, mo, d] = value.slice(0, 10).split("-").map(Number) as [number, number, number];
  return WEEKDAY[new Date(Date.UTC(y, mo - 1, d)).getUTCDay()]!;
}

export function FormatSection({ v, set, errors, mode, status, recentVenues, lastWhen, minPlayers, minPlayersWhy, extra, extraOpen }: {
  v: SetupValues; set: SetFn; errors: Errs; mode: "create" | "edit"; status?: string; recentVenues: string[]; lastWhen: string | null; minPlayers?: number; minPlayersWhy?: React.ReactNode;
  /** More things at the end of "More options" (the edit page puts the locked teams and the rules there). */
  extra?: React.ReactNode; extraOpen?: boolean;
}) {
  const [quick, setQuick] = useState<{ label: string; value: string }[]>([]);
  useEffect(() => { setQuick(quickDates(new Date(), lastWhen)); }, [lastWhen]);
  const [startPreset] = useState(v.oversPreset);
  const [otherPlayers, setOtherPlayers] = useState(false);
  const create = mode === "create";
  const dateHint = status === "scheduled" ? "Clearing the date turns a scheduled match back into a draft."
    : status === "postponed" ? "Choose a date to schedule it again. Leave empty to keep it postponed."
    : "Leave empty to keep it as a draft. Nobody is told until the match has a date.";
  const floor = Math.max(PLAYERS_MIN, minPlayers ?? PLAYERS_MIN);

  const main: number[] = [...MAIN_OVERS[mode]];
  if (!create && OVERS_PRESETS.map(String).includes(startPreset) && !main.includes(Number(startPreset))) main.push(Number(startPreset));
  const rest: number[] = OVERS_PRESETS.filter((o) => !main.includes(o));
  const overChip = (o: number) => ({ value: String(o), label: String(o) });
  const showRest = create && (v.oversPreset === "custom" || rest.includes(Number(v.oversPreset)));
  const playersOther = otherPlayers || !MAIN_PLAYERS.includes(v.playersPerSide);

  const quickChips = quick.length > 0 && (
    <div className="dk-chips" role="group" aria-label="Quick dates">
      {quick.map((q) => <button key={q.value} type="button" className={`dk-chip${v.when === q.value ? " on" : ""}`} aria-pressed={v.when === q.value} aria-label={q.label} onClick={() => set({ when: q.value })}>{shortDay(q.label, q.value)}</button>)}
    </div>
  );
  const dateFields = (
    <>
      <DateTimeFields id="cr-when" value={v.when} onChange={(when) => set({ when })} bad={!!errors.when} hintId={create ? undefined : "cr-when-h"} fallbackTime={lastWhen?.slice(11, 16) || "20:00"} />
      <ErrLine text={errors.when} />
    </>
  );
  const venue = <TextField id="cr-venue" title="Venue" name="Venue (optional)" value={v.venue} max={VENUE_MAX} placeholder="Hall name or place" error={errors.venue} onChange={(x) => set({ venue: x })} />;
  const overs = (
    <>
      <Sec title="Overs" />
      <Choice name="cr-overs" label="Overs per innings" value={v.oversPreset}
        options={[...main.sort((a, b) => a - b).map(overChip), { value: "custom", label: create ? "Other" : "Custom" }]}
        onChange={(x) => set({ oversPreset: x })} />
      {showRest && <Choice name="cr-overs" label="Other overs" value={v.oversPreset} options={rest.map(overChip)} onChange={(x) => set({ oversPreset: x })} />}
      {v.oversPreset === "custom" && (
        <input id="cr-overs-custom" className={`field${errors.overs ? " bad" : ""}`} inputMode="numeric" maxLength={2} value={v.oversCustom} placeholder="Custom overs" autoComplete="off" aria-label="Custom overs" aria-invalid={!!errors.overs}
          onChange={(e) => set({ oversCustom: e.target.value })} />
      )}
      <ErrLine text={errors.overs} />
    </>
  );
  const stepper = (
    <Stepper id="cr-pp" label="Players per side" value={v.playersPerSide} onChange={(x) => set({ playersPerSide: x })} min={floor} max={PLAYERS_MAX} unit="players" error={errors.playersPerSide}
      hint={<>From {PLAYERS_MIN} to {PLAYERS_MAX}. Six by default.{minPlayers && minPlayers > PLAYERS_MIN ? <> {minPlayersWhy}</> : null}</>} />
  );
  const players = create ? (
    <>
      <Sec title="Players per side" />
      <Choice name="cr-pp-chip" label="Usual players per side" value={playersOther ? "other" : v.playersPerSide}
        options={[...MAIN_PLAYERS.map((p) => ({ value: p, label: p })), { value: "other", label: "Other", aria: "Other number of players" }]}
        onChange={(x) => { if (x === "other") setOtherPlayers(true); else { setOtherPlayers(false); set({ playersPerSide: x }); } }} />
      {playersOther && stepper}
    </>
  ) : (
    <div className="dk-field">
      <label htmlFor="cr-pp">Players per side</label>
      {stepper}
    </div>
  );
  const others = recentVenues.filter((x) => x !== v.venue.trim());
  const more = (
    <Fold title="More options" open={!!(v.umpire.trim() || v.notes.trim() || errors.umpire || errors.notes || extraOpen) || undefined}>
      {!create && <p className="cr-hint" id="cr-when-h">{dateHint}</p>}
      {!create && rest.length > 0 && <Choice name="cr-overs" label="Other overs" value={v.oversPreset} options={rest.map(overChip)} onChange={(x) => set({ oversPreset: x })} />}
      {others.length > 0 && (
        <>
          <Sec title="Recent venues" />
          <div className="dk-chips" role="group" aria-label="Recent venues">
            {others.map((x) => <button key={x} type="button" className="dk-chip cr-venuechip" onClick={() => set({ venue: x })}>{x}</button>)}
          </div>
        </>
      )}
      <TextField id="cr-ump" title="Umpire (optional)" name="Umpire (optional)" value={v.umpire} max={UMPIRE_MAX} placeholder="A name, for the scorecard only" error={errors.umpire} hintId="cr-ump-h" onChange={(x) => set({ umpire: x })} />
      <p className="cr-hint" id="cr-ump-h">A label only. Any member of the community can score the match.</p>
      <TextField id="cr-notes" title="Notes (optional)" name="Notes (optional)" value={v.notes} max={NOTES_MAX} placeholder="Anything people should know" error={errors.notes} area onChange={(x) => set({ notes: x })} />
      {create && <p className="cr-hint">Leave the date empty to save a draft. Nobody is told.</p>}
      {create && <p className="cr-hint">You can pick the lineups now, later, or on match day. A match can exist with no lineup at all.</p>}
      {extra}
    </Fold>
  );

  return create ? (
    <>
      <Sec title="When" />
      {quickChips}
      {dateFields}
      {overs}
      {players}
      {venue}
      {more}
    </>
  ) : (
    <>
      {dateFields}
      {quickChips}
      {venue}
      {overs}
      {players}
      {more}
    </>
  );
}

/* ---------- step 3: the rules ---------- */

function SwitchRow({ f, on, onChange }: { f: (typeof FLAGS)[number]; on: boolean; onChange: (b: boolean) => void }) {
  return (
    <label className="dk-row cr-sw">
      <span className="dk-grow">{f.label}{f.hint && <small>{f.hint}</small>}</span>
      <input type="checkbox" className="cr-sr" checked={on} onChange={(e) => onChange(e.target.checked)} />
      <span className="cr-onoff" aria-hidden="true">{on ? "On" : "Off"}</span>
    </label>
  );
}

const LIMIT_OPTIONS: { value: LimitMode; label: string }[] = [
  { value: "none", label: "No limit" }, { value: "max", label: "Maximum each" }, { value: "pattern", label: "Pattern" },
];
const SUPER_SHORT: Record<string, string> = { ask: "Ask", always: "Always", never: "Never" };

export function RulesSection({ v, set, errors, onReset }: { v: SetupValues; set: SetFn; errors: Errs; onReset: () => void }) {
  const n = changeCount(v);
  const overs = oversOf(v);
  const players = playersOf(v);
  const warn = setupWarning(v);
  const bowlers = patternBowlers(v);
  const flags = (keys: (typeof FLAGS)[number][]) => (
    <div className="dk-list">
      {keys.map((f) => <SwitchRow key={f.key} f={f} on={v.flags[f.key]} onChange={(b) => set({ flags: { ...v.flags, [f.key]: b } })} />)}
    </div>
  );
  const toggleDismissal = (d: string) => set({ dismissals: v.dismissals.includes(d) ? v.dismissals.filter((x) => x !== d) : [...v.dismissals, d] });
  return (
    <>
      <div className="card cr-ruleshead">
        <span className="dk-grow"><b>{n === 0 ? "Traditional rules" : "Changed rules"}</b><small>{n} change{n === 1 ? "" : "s"} from traditional</small></span>
        <button type="button" className="btn small" onClick={onReset} disabled={n === 0}>Reset to traditional</button>
      </div>

      <Fold title="Runs and extras" open={!!(errors.innings || errors.ballsPerOver || errors.wideRuns || errors.noBallRuns) || undefined}>
        <Sec title="Innings per team" />
        <Choice name="cr-innings" label="Innings per team" value={v.innings} onChange={(x) => set({ innings: x })}
          options={[{ value: "2", label: "Each team bats once" }, { value: "1", label: "One innings" }]} />
        <ErrLine text={errors.innings} />
        <div className="dk-field">
          <label htmlFor="cr-bpo">Balls per over (1 to 12)</label>
          <Stepper id="cr-bpo" label="Balls per over" value={v.ballsPerOver} onChange={(x) => set({ ballsPerOver: x })} min={1} max={12} unit="balls" error={errors.ballsPerOver} hint="Six is traditional." />
        </div>
        <div className="dk-field">
          <label htmlFor="cr-wide">Wide runs</label>
          <Stepper id="cr-wide" label="Wide runs" value={v.wideRuns} onChange={(x) => set({ wideRuns: x })} min={0} max={5} unit="run" error={errors.wideRuns} hint="0 to 5." />
        </div>
        <div className="dk-field">
          <label htmlFor="cr-nb">No-ball runs</label>
          <Stepper id="cr-nb" label="No-ball runs" value={v.noBallRuns} onChange={(x) => set({ noBallRuns: x })} min={0} max={5} unit="run" error={errors.noBallRuns} hint="0 to 5." />
        </div>
        {flags(FLAGS.filter((f) => f.group === "extras"))}
      </Fold>

      <Fold title="Batting and wickets" open={!!errors.dismissals || undefined}>
        {flags(FLAGS.filter((f) => f.group === "batbowl" && f.key !== "sameBowlerTwoInARow"))}
        <Sec title="Ways of getting out (at least one)" />
        <div className="dk-chips" role="group" aria-label="Ways of getting out">
          {DISMISSALS.map((d) => {
            const on = v.dismissals.includes(d.value);
            return (
              <label key={d.value} className={`dk-chip cr-d${on ? " on" : " off"}`}>
                <input type="checkbox" className="cr-sr" checked={on} onChange={() => toggleDismissal(d.value)} />
                <span className="w">{d.label}</span><span className="cr-sr">{on ? " (on)" : " (off)"}</span>
              </label>
            );
          })}
        </div>
        <ErrLine text={errors.dismissals} />
      </Fold>

      <Fold title="Bowling and super over" open={!!(errors.limitMode || errors.limitMax || errors.limitPattern || errors.superOver || warn) || undefined}>
        <Sec title="Bowler limit" />
        <Choice name="cr-limit" label="Bowler over limit" value={v.limitMode} onChange={(x) => set({ limitMode: x })} options={LIMIT_OPTIONS} />
        {v.limitMode === "max" && (
          <div className="dk-field">
            <label htmlFor="cr-lmax">Maximum overs per bowler</label>
            <Stepper id="cr-lmax" label="Maximum overs per bowler" value={v.limitMax} onChange={(x) => set({ limitMax: x })} min={1} max={overs ?? OVERS_MAX} unit="overs" error={errors.limitMax}
              hint={overs !== null && players !== null ? `At least ${limitFloor(overs, players)} over${limitFloor(overs, players) === 1 ? "" : "s"} each, so ${players} players can finish a ${overs}-over innings. Never more than ${overs}.` : undefined} />
          </div>
        )}
        {v.limitMode === "pattern" && (
          <div className="dk-field">
            <label htmlFor="cr-lpat">Over pattern</label>
            <input id="cr-lpat" className={`field cr-pat${errors.limitPattern ? " bad" : ""}`} value={v.limitPattern} placeholder="2-1-1" maxLength={40} autoComplete="off" aria-invalid={!!errors.limitPattern} aria-describedby="cr-lpat-h" onChange={(e) => set({ limitPattern: e.target.value })} />
            <p className="cr-hint" id="cr-lpat-h">Type 2-1-1, 2 1 1, 2,1,1 or 2/1/1. They all mean the same.</p>
            <ErrLine text={errors.limitPattern} />
            {bowlers && (
              <p className="cr-preview" aria-live="polite"><b>{bowlers.text}.</b> <span>Total {bowlers.sum}{overs !== null ? ` of ${overs} overs` : ""}.</span></p>
            )}
            {warn && <p className="cr-warn" role="status"><IconWarn size={16} /><span>{warn}</span></p>}
          </div>
        )}
        <ErrLine text={errors.limitMode} />
        <p className="cr-lock"><IconLock size={14} /><span>Once chosen, the limit is locked: a bowler who used their overs cannot be picked.</span></p>
        {flags(FLAGS.filter((f) => f.key === "sameBowlerTwoInARow"))}

        <Sec title="Super over" />
        <Choice name="cr-so" label="If the match ends level" value={v.superOver} onChange={(x) => set({ superOver: x })}
          options={SUPER_OVER_MODES.map((m) => ({ value: m.value, label: SUPER_SHORT[m.value] ?? m.label, aria: m.label }))} />
        <p className="cr-hint">{SUPER_OVER_MODES.find((m) => m.value === v.superOver)?.label}</p>
        <ErrLine text={errors.superOver} />
      </Fold>
      <p className="cr-hint">Traditional indoor rules. Saved with this match only; changing them later never changes old matches.</p>
    </>
  );
}

/* ---------- what is posted, as one small bell box ---------- */
export function AlertBox({ tone, children }: { tone: "info" | "green" | "red" | "gold"; children: React.ReactNode }) {
  return <div className={`cr-alert ${tone}`}>{tone === "red" ? <IconWarn size={18} /> : tone === "gold" ? <IconWarn size={18} /> : <IconBell size={18} />}<span>{children}</span></div>;
}

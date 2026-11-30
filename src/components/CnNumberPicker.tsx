"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useRef, useState } from "react";
import { chooseNumberAction, type FormState } from "@/app/actions";
import { Foot, Note } from "@/components/Dk";
import Shirt from "@/components/Shirt";
import { ALL_NUMBERS, NEARLY_FULL_AT, freeNumbers, listNumbers, matchesJump, nearestFree } from "@/lib/cn";
import "./ft6.css";

const initial: FormState = {};

/**
 * The number board. Same rules and the same server action (`chooseNumberAction`) as before: 1 to 99, first come first served,
 * locked while you are in a live match. A preview shirt, jump to a number, All / Free only, a legend, taken numbers crossed,
 * your own marked YOU, a "nearly full" note, the lock said before the tap, and a board that updates after "just taken".
 */
export default function CnNumberPicker({
  communityId, taken, mine, isNew, liveMatch, keepHref, name, note,
}: {
  communityId: string;
  /** Every number in use in the community (it may include the person's own). */
  taken: number[];
  mine: number | null;
  isNew: boolean;
  /** The live or paused match that locks this person's number, if any. */
  liveMatch?: { title: string } | null;
  /** Where "Keep number N" goes (the profile) when changing. */
  keepHref?: string;
  /** The person's name, for the initials on the preview shirt. */
  name?: string;
  /** The explanation under the board. */
  note?: string;
}) {
  const router = useRouter();
  const [state, action, pending] = useActionState(chooseNumberAction, initial);
  const [picked, setPicked] = useState<number | null>(null);
  const [typed, setTyped] = useState("");
  const [extraTaken, setExtraTaken] = useState<number[]>([]);
  const [suggest, setSuggest] = useState<number[]>([]);
  const [errVisible, setErrVisible] = useState(false);
  const submitted = useRef<number | null>(null);

  const takenSet = new Set([...taken, ...extraTaken].filter((n) => n !== mine));
  const free = freeNumbers(takenSet).filter((n) => n !== mine);
  const nearlyFull = free.length <= NEARLY_FULL_AT;
  const [freeOnlyChoice, setFreeOnly] = useState<boolean | null>(null);
  const freeOnly = freeOnlyChoice ?? nearlyFull;
  const freeCount = ALL_NUMBERS.length - takenSet.size;
  const changing = mine !== null;
  const locked = !!liveMatch;

  // A new answer from the server. "Just taken": mark that number as taken at once, clear the choice, offer the closest
  // free numbers, then reload the real list from the server.
  const seen = useRef<FormState | null>(null);
  useEffect(() => {
    if (state === seen.current) return;
    seen.current = state;
    if (!state.error) return;
    setErrVisible(true);
    if (!/was just taken/i.test(state.error)) return;
    const n = submitted.current;
    if (n === null) return;
    const next = new Set([...taken, ...extraTaken, n].filter((x) => x !== mine));
    setExtraTaken((e) => (e.includes(n) ? e : [...e, n]));
    setPicked(null);
    setSuggest(nearestFree(n, next, 3, mine));
    router.refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  const shown = ALL_NUMBERS.filter((n) => matchesJump(n, typed) && (!freeOnly || !takenSet.has(n)));
  const exact = /^\d+$/.test(typed.trim()) ? Number(typed.trim()) : null;

  function pick(n: number) {
    if (takenSet.has(n)) return;
    setPicked(n);
    setSuggest([]);
    setErrVisible(false);
  }

  const confirmLabel = locked ? "Locked until your match ends"
    : pending ? "Saving…"
    : picked === null ? "Choose a number"
    : `Take number ${picked}`;

  const shirtNumber = picked ?? mine;

  return (
    <form action={action} className="dk-form ft6-pick" onSubmit={() => { submitted.current = picked; }}>
      <input type="hidden" name="communityId" value={communityId} />
      <input type="hidden" name="isNew" value={isNew ? "1" : "0"} />
      <input type="hidden" name="number" value={picked ?? ""} />

      {nearlyFull && (
        <Note tone="gold" role="status">
          <b>{free.length === 0 ? "No numbers are left" : free.length === 1 ? "Only 1 number left" : `Only ${free.length} numbers left`}</b>{" "}
          {free.length > 0 && <span>{listNumbers(free)} {free.length === 1 ? "is" : "are"} free.</span>}
        </Note>
      )}

      <section className="card ft6-me" aria-label="Your number">
        <Shirt number={shirtNumber} size="big" name={shirtNumber === null ? undefined : name} />
        <span className="ft6-prev-t">
          <b>{picked !== null ? `Number ${picked}` : mine !== null ? `Number ${mine}` : "No number yet"}</b>
          {picked !== null ? (
            <><small>Preview of your shirt</small><small>This number is free</small></>
          ) : (
            <small>{mine !== null ? "Your current number. Tap a free number to change it." : "Tap a free number"}</small>
          )}
        </span>
      </section>

      <label className="dk-field">
        <span>Jump to a number</span>
        <input
          className="field"
          type="search"
          inputMode="numeric"
          value={typed}
          maxLength={2}
          autoComplete="off"
          onChange={(e) => setTyped(e.target.value.replace(/D/g, ""))}
          onKeyDown={(e) => {
            if (e.key !== "Enter") return;
            e.preventDefault(); // Enter must not send the form from the search box
            if (exact !== null && ALL_NUMBERS.includes(exact)) pick(exact);
          }}
        />
      </label>
      <div className="dk-chips" role="group" aria-label="Show numbers">
        <button type="button" className="dk-chip" aria-pressed={!freeOnly} onClick={() => setFreeOnly(false)}>All</button>
        <button type="button" className="dk-chip" aria-pressed={freeOnly} onClick={() => setFreeOnly(!freeOnly)}>Free only ({freeCount})</button>
      </div>

      <ul className="ft6-legend" aria-label="Legend">
        <li>Free</li>
        <li>Taken (crossed)</li>
        <li>Yours: YOU</li>
        <li>Selected (gold)</li>
      </ul>

      {shown.length === 0 ? (
        <p className="cn-none" role="status">
          {exact !== null && (exact < 1 || exact > 99) ? "Numbers go from 1 to 99." : freeOnly ? "No free number matches. Switch off Free only to see all numbers." : "No number matches."}
        </p>
      ) : (
        <div className="cn-grid" role="group" aria-label="Player numbers 1 to 99">
          {shown.map((n) => {
            const isTaken = takenSet.has(n);
            const isMine = n === mine;
            const isSel = picked === n;
            return (
              <button
                key={n}
                type="button"
                className={`cn-num${isTaken ? " taken" : ""}${isMine ? " mine" : ""}${isSel ? " sel" : ""}`}
                disabled={isTaken}
                aria-pressed={isSel}
                aria-label={isTaken ? `${n}, already taken` : isMine ? `${n}, your current number` : `${n}`}
                onClick={() => pick(n)}
              >
                <span className={`cn-n${isMine ? " ft6-sr" : ""}`}>{n}</span>
                {isMine && !isSel && <small>YOU</small>}
              </button>
            );
          })}
        </div>
      )}

      {note && <Note>{note}</Note>}

      <Foot>
        <div className="ft6-footcol">
          {locked && (
            <Note tone="gold" role="status">
              <span className="ft6-note">
                <span>You are in a match that is being played, so your number is locked until it ends.</span>
                <em><i className="ft6-live" aria-hidden="true">LIVE</i>{liveMatch!.title}</em>
              </span>
            </Note>
          )}

          {state.error && errVisible && (
            <Note tone="red" role="alert">
              <div className="ft6-note">
                <span>{state.error}</span>
                {suggest.length > 0 && (
                  <div className="cn-sugg">
                    <small>Closest free numbers</small>
                    <div>
                      {suggest.map((n) => (
                        <button key={n} type="button" className="cn-pill" onClick={() => pick(n)}>{n}</button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </Note>
          )}

          <div className="ft6-btns">
            {changing && keepHref && <Link href={keepHref} className="btn">Keep number {mine}</Link>}
            <button className="btn gold cn-save" disabled={pending || picked === null || locked}>
              {pending && <span className="cn-spin" aria-hidden="true" />}{confirmLabel}
            </button>
          </div>
        </div>
      </Foot>
    </form>
  );
}

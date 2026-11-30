"use client";
// "Date" and "Time" side by side, as drawn, holding the same single value the forms always used ("2026-11-28T20:00" or "").
// Choosing a date without a time fills the usual time, so a chosen date can never turn into a draft by accident.
// A date with the time rubbed out stays a half value, and the server's own check says it is not a real date and time.
import { useState } from "react";
import "./dk.css";
import "./m6.css";

export default function DateTimeFields({ id, value, onChange, bad, hintId, fallbackTime = "20:00", label = "" }: {
  id: string; value: string; onChange: (v: string) => void; bad?: boolean; hintId?: string;
  /** The time used when a date is chosen first. */
  fallbackTime?: string;
  /** Added to the two labels for screen readers when a page has more than one pair ("of the rematch"). */
  label?: string;
}) {
  const [date = "", time = ""] = value.split("T");
  const [typed, setTyped] = useState("");   // a time chosen before any date
  const shownTime = date ? time : typed;
  return (
    <div className="dk-two m6-when">
      <label className="dk-field" htmlFor={id}>
        <span>Date{label && <span className="m6-sr"> {label}</span>}</span>
        <input id={id} type="date" className={`field${bad ? " bad" : ""}`} value={date} aria-invalid={!!bad} aria-describedby={hintId}
          onChange={(e) => { const d = e.target.value; if (!d && time) setTyped(time); onChange(d ? `${d}T${shownTime || fallbackTime}` : ""); }} />
      </label>
      <label className="dk-field" htmlFor={`${id}-time`}>
        <span>Time{label && <span className="m6-sr"> {label}</span>}</span>
        <input id={`${id}-time`} type="time" className={`field${bad ? " bad" : ""}`} value={shownTime} aria-invalid={!!bad}
          onChange={(e) => { const t = e.target.value; setTyped(t); if (date) onChange(`${date}T${t}`); }} />
      </label>
    </div>
  );
}

"use client";
// Account: Follow phone, Light or Dark. "Follow phone" is the default and forgets any choice.
import { useEffect, useState } from "react";
import { Sec } from "@/components/Dk";
import { applyTheme, storedChoice, THEME_EVENT, type ThemeChoice as Choice } from "@/lib/theme";
import "./ft6.css";

const OPTIONS: [Choice, string][] = [["system", "Follow phone"], ["light", "Light"], ["dark", "Dark"]];

export default function ThemeChoice() {
  const [choice, setChoice] = useState<Choice>("system");
  useEffect(() => {
    const read = () => setChoice(storedChoice());
    read();
    window.addEventListener(THEME_EVENT, read);
    return () => window.removeEventListener(THEME_EVENT, read);
  }, []);
  return (
    <section className="ft6-theme" aria-label="Theme">
      <Sec title="Theme"><small>Saved on this phone only.</small></Sec>
      <div className="dk-chips" role="radiogroup" aria-label="Theme">
        {OPTIONS.map(([key, label]) => (
          <button key={key} type="button" role="radio" aria-checked={choice === key} className="dk-chip" onClick={() => { applyTheme(key); setChoice(key); }}>{label}</button>
        ))}
      </div>
    </section>
  );
}

"use client";
// The form chart of the Form tab, with the Runs / Wickets switch (no page reload). Both charts are drawn by the server.
// The chosen chart is written to the address (?metric=) so a link or a reload keeps it.
import "./ld.css";
import "./r6.css";
import { useState } from "react";

export type Metric = "runs" | "wickets";
export type FormView = { title: string; badge: React.ReactNode; note: React.ReactNode; figures: React.ReactNode; body: React.ReactNode };

const remember = (metric: Metric) => {
  try {
    const u = new URL(window.location.href);
    u.searchParams.set("metric", metric);
    window.history.replaceState(null, "", u.toString());
  } catch { /* the address is only a convenience */ }
};

export default function FormCard({ initialMetric = "runs", form }: { initialMetric?: Metric; form: Record<Metric, FormView> }) {
  const [metric, setMetric] = useState<Metric>(initialMetric);
  const pick = (m: Metric) => { setMetric(m); remember(m); };
  const f = form[metric];
  return (
    <section className="ld-form">
      <div className="ld-segmini" role="group" aria-label="Chart of">
        <button type="button" className={metric === "runs" ? "on" : undefined} aria-pressed={metric === "runs"} onClick={() => pick("runs")}>Runs</button>
        <button type="button" className={metric === "wickets" ? "on" : undefined} aria-pressed={metric === "wickets"} onClick={() => pick("wickets")}>Wickets</button>
      </div>
      {f.note && <div className="r6-trend">{f.badge}{f.note}</div>}
      {f.figures}
      <div className="card r6-chart">
        <h2>{f.title}</h2>
        {f.body}
      </div>
    </section>
  );
}

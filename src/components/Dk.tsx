// The drawing's shared building blocks (Indoor_Khelo_Redesign): rows, folds, number strips, steps, tags and the bar
// of buttons at the foot of a form. No state, so server and client pages can both use them.
import Link from "next/link";
import "./dk.css";

/** The back arrow and other chevrons, drawn (not a text character). */
export function Chevron({ dir = "right", size = 18 }: { dir?: "left" | "right"; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="dk-chev">
      <path d={dir === "left" ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7"} />
    </svg>
  );
}

/** A bordered list of label and value rows ("Members now ... 9 of 99"). */
export function Kv({ rows, label }: { rows: [React.ReactNode, React.ReactNode][]; label?: string }) {
  return (
    <dl className="dk-list dk-kv" aria-label={label}>
      {rows.map(([k, v], i) => <div key={i} className="dk-row"><dt>{k}</dt><dd>{v}</dd></div>)}
    </dl>
  );
}

/** A bordered list of rows. Put DkRow inside. */
export function DkList({ children, label }: { children: React.ReactNode; label?: string }) {
  return <div className="dk-list" aria-label={label}>{children}</div>;
}

/** One tappable row with a title, an optional second line and a chevron. */
export function DkRow({ href, title, sub, lead, end }: { href?: string; title: React.ReactNode; sub?: React.ReactNode; lead?: React.ReactNode; end?: React.ReactNode }) {
  const body = (
    <>
      {lead}
      <span className="dk-grow"><b>{title}</b>{sub ? <small>{sub}</small> : null}</span>
      {end !== undefined ? end : href ? <Chevron /> : null}
    </>
  );
  return href ? <Link href={href} className="dk-row dk-link">{body}</Link> : <div className="dk-row">{body}</div>;
}

/** A folded section: gold words with a small triangle. */
export function Fold({ title, children, open, className }: { title: React.ReactNode; children: React.ReactNode; open?: boolean; className?: string }) {
  return (
    <details className={`dk-more${className ? ` ${className}` : ""}`} open={open}>
      <summary>{title}</summary>
      <div>{children}</div>
    </details>
  );
}

/** Big numbers side by side with a small word under each. */
export function Strip({ items, label }: { items: [React.ReactNode, string][]; label?: string }) {
  return (
    <dl className="dk-strip" aria-label={label}>
      {items.map(([v, k]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
    </dl>
  );
}

/** A small grey capital heading, with an optional gold link on the right. */
export function Sec({ title, children }: { title: string; children?: React.ReactNode }) {
  return <div className="dk-sec"><h2>{title}</h2>{children}</div>;
}

/** Progress through a short form: done (green), current (gold), still to come (grey). `at` counts from 0. */
export function Steps({ steps, at }: { steps: string[]; at: number }) {
  return (
    <ol className="dk-steps" aria-label={`Step ${at + 1} of ${steps.length}`}>
      {steps.map((s, i) => <li key={s} className={i < at ? "done" : i === at ? "on" : undefined} aria-current={i === at ? "step" : undefined}>{s}</li>)}
    </ol>
  );
}

/** The buttons pinned to the bottom of a form screen. Put it last inside an element with class "dk-form". */
export function Foot({ children }: { children: React.ReactNode }) {
  return <div className="dk-foot">{children}</div>;
}

/** A short note with a coloured bar on the left. */
export function Note({ tone = "blue", children, role }: { tone?: "blue" | "gold" | "green" | "red"; children: React.ReactNode; role?: string }) {
  return <div className={`dk-note ${tone}`} role={role}>{children}</div>;
}

/** The centred message of an empty or one-message screen. */
export function Empty({ title, children }: { title: string; children?: React.ReactNode }) {
  return <div className="dk-empty"><h2>{title}</h2>{children}</div>;
}

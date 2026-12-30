// Figures as the drawing's small tables: a border all round, a shaded line of small capital headings, a line under every row.
import "./r6.css";
import "./glass-table.css";

export type Figure = { label: React.ReactNode; value: React.ReactNode; hi?: boolean };

/** A short column heading that still says the whole word. */
export const Abbr = ({ short, full }: { short: string; full: string }) => <abbr title={full}>{short}</abbr>;

/** A few headline figures side by side: one line of headings, one line of values. */
export function FigRow({ items, label, className, bar }: { items: Figure[]; label: string; className?: string; /** The title bar above the headings. */ bar?: React.ReactNode }) {
  return (
    <div className={`r6-fig across${bar ? " gt-framed" : ""}${className ? ` ${className}` : ""}`}>
      {bar && <div className="gt-bar">{bar}</div>}
      <table aria-label={label}>
        <thead><tr>{items.map((i, k) => <th key={k} scope="col">{i.label}</th>)}</tr></thead>
        <tbody><tr>{items.map((i, k) => <td key={k} className={i.hi ? "hi" : undefined}>{i.value}</td>)}</tr></tbody>
      </table>
    </div>
  );
}

/** Two columns: what is measured, and its value. */
export function FigList({ items, label, head = ["Measure", "Value"], className, bar }: { items: Figure[]; label: string; head?: [string, string]; className?: string; bar?: React.ReactNode }) {
  return (
    <div className={`r6-fig${bar ? " gt-framed" : ""}${className ? ` ${className}` : ""}`}>
      {bar && <div className="gt-bar">{bar}</div>}
      <table aria-label={label}>
        <thead><tr><th scope="col">{head[0]}</th><th scope="col">{head[1]}</th></tr></thead>
        <tbody>{items.map((i, k) => <tr key={k}><th scope="row">{i.label}</th><td className={i.hi ? "hi" : undefined}>{i.value}</td></tr>)}</tbody>
      </table>
    </div>
  );
}

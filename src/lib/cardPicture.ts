// The player card as one picture (decided 2026-12-29: style A, simple glass). It is drawn on a canvas, and that same canvas is
// what the screen shows and what gets shared, so the two can never differ. Everything is still: no animation.
import { SHIRT_PATHS, shirtLayout } from "@/components/Shirt";
import type { CardFigure, TrophyCounts, TrophyKind } from "@/lib/trophies";
import { TROPHY_BASE, TROPHY_HANDLES, TROPHY_INK, TROPHY_OFF, TROPHY_SHAPES, TROPHY_STAR } from "@/lib/trophyArt";
import { initials } from "@/lib/validation";

export type CardData = {
  community: string; name: string; role: string; number: number | null;
  /** The gold ribbon: "Player of the Month · December 2026". */
  award?: string;
  figures: CardFigure[]; trophies: TrophyCounts; badges: { earned: number; total: number };
};
export type CardFonts = { body: string; score: string };

/** The card's size in drawing units, and how many pixels each unit gets in the picture (960 x 1332). */
export const CARD_W = 320, CARD_H = 444, CARD_SCALE = 3;

const GOLD = "#F5C84B", NAVY = "#0B1020", WHITE = "#f6f6f4";
const white = (a: number) => `rgba(255,255,255,${a})`;
const rgba = (hex: string, a: number) => `rgba(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(",")},${a})`;
const numberShown = (d: CardData, showNumber: boolean) => showNumber && d.number !== null;

/** What the picture says, for a screen reader. A hidden number is left out here too. */
export function cardLabel(d: CardData, showNumber: boolean): string {
  return [
    `Player card: ${d.name}, ${d.role}${numberShown(d, showNumber) ? `, number ${d.number}` : ""}`,
    ...(d.award ? [d.award] : []),
    d.figures.map(([v, l]) => `${l} ${v}`).join(", "),
    `Player of the Match ${d.trophies.match}, Month ${d.trophies.month}, Series ${d.trophies.series}`,
    `${d.badges.earned} of ${d.badges.total} badges`,
  ].join(". ");
}

function box(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** A gradient that runs at a CSS angle over a rectangle. */
function angled(ctx: CanvasRenderingContext2D, deg: number, w: number, h: number, stops: [number, string][]) {
  const a = (deg * Math.PI) / 180, dx = Math.sin(a), dy = -Math.cos(a);
  const half = (Math.abs(w * dx) + Math.abs(h * dy)) / 2;
  const g = ctx.createLinearGradient(w / 2 - dx * half, h / 2 - dy * half, w / 2 + dx * half, h / 2 + dy * half);
  for (const [at, colour] of stops) g.addColorStop(at, colour);
  return g;
}

/** A soft oval of light centred on (x, y). */
function glow(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, alpha: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(rx, ry);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  g.addColorStop(0, `rgba(245,197,66,${alpha})`);
  g.addColorStop(0.7, "rgba(245,197,66,0)");
  ctx.fillStyle = g;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();
}

/** Text that shrinks to fit, and is cut with … only when even the smallest size is too wide. */
function fitted(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, weight: number, size: number, min: number, family: string, max: number) {
  let s = size;
  ctx.font = `${weight} ${s}px ${family}`;
  while (s > min && ctx.measureText(text).width > max) ctx.font = `${weight} ${--s}px ${family}`;
  let out = Array.from(text);
  while (out.length > 1 && ctx.measureText(out.join("")).width > max) out = [...out.slice(0, -2), "…"];
  ctx.fillText(out.join(""), x, y);
}

/** Spaced capitals. Other scripts are drawn whole, so their letters stay joined. */
function spaced(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, align: "left" | "center" | "right", gap: number, max: number) {
  const plain = /^[\x20-\x7e]*$/.test(text);
  let letters = Array.from(text);
  const widthOf = () => (plain ? letters.reduce((a, c) => a + ctx.measureText(c).width, 0) + gap * (letters.length - 1) : ctx.measureText(letters.join("")).width);
  while (letters.length > 1 && widthOf() > max) letters = [...letters.slice(0, -2), "…"];
  const width = widthOf();
  let at = align === "left" ? x : align === "right" ? x - width : x - width / 2;
  ctx.textAlign = "left";
  if (!plain) ctx.fillText(letters.join(""), at, y);
  else for (const c of letters) { ctx.fillText(c, at, y); at += ctx.measureText(c).width + gap; }
}

type MakePath = (d: string) => Path2D;

function shirt(ctx: CanvasRenderingContext2D, path: MakePath, d: CardData, showNumber: boolean, fonts: CardFonts) {
  ctx.save();
  ctx.translate(85, 52);
  ctx.scale(150 / 48, 150 / 48);
  // the shadow is measured in picture pixels, not drawing units
  ctx.shadowColor = "rgba(0,0,0,0.45)"; ctx.shadowBlur = 16 * CARD_SCALE; ctx.shadowOffsetY = 10 * CARD_SCALE;
  ctx.fillStyle = GOLD;
  ctx.fill(path(SHIRT_PATHS.body));
  ctx.shadowColor = "transparent"; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.fillStyle = NAVY; ctx.strokeStyle = GOLD; ctx.lineWidth = 1.4; ctx.lineJoin = "round";
  for (const sleeve of [SHIRT_PATHS.left, SHIRT_PATHS.right]) { const p = path(sleeve); ctx.fill(p); ctx.stroke(p); }
  ctx.fill(path(SHIRT_PATHS.collar));
  ctx.textAlign = "center";
  const letters = initials(d.name);
  if (numberShown(d, showNumber)) {
    const text = String(d.number), lay = shirtLayout("big", text.length, true);
    ctx.font = `700 ${lay.numberSize}px ${fonts.score}`;
    ctx.fillText(text, 24, lay.numberY);
    ctx.font = `700 ${lay.initialsSize}px ${fonts.score}`;
    ctx.fillText(letters, 24, lay.initialsY);
  } else {
    ctx.font = `700 13px ${fonts.score}`;
    ctx.fillText(letters, 24, 32);
  }
  ctx.restore();
}

/** A small trophy, 20 x 25, with its top left corner at (x, y). */
function trophy(ctx: CanvasRenderingContext2D, path: MakePath, kind: TrophyKind, off: boolean, x: number, y: number) {
  const shape = TROPHY_SHAPES[kind], [light, deep] = TROPHY_INK[kind];
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(0.25, 0.26);
  ctx.lineJoin = "round"; ctx.lineCap = "round";
  const solid = [shape.foot, shape.body, TROPHY_BASE].map(path);
  if (off) {
    ctx.strokeStyle = TROPHY_OFF; ctx.lineWidth = 3.2;
    for (const p of solid) ctx.stroke(p);
    if (kind === "series") ctx.stroke(path(TROPHY_HANDLES));
  } else {
    const g = ctx.createLinearGradient(20, 8, 52, 88);
    g.addColorStop(0, rgba(light, 0.9)); g.addColorStop(1, rgba(deep, 1));
    if (kind === "series") { ctx.strokeStyle = g; ctx.lineWidth = 5; ctx.stroke(path(TROPHY_HANDLES)); }
    ctx.fillStyle = g; ctx.strokeStyle = white(0.8); ctx.lineWidth = 1.6;
    for (const p of solid) { ctx.fill(p); ctx.stroke(p); }
    ctx.fillStyle = white(0.26); ctx.fill(path(shape.shine));
    if (kind === "month") { ctx.fillStyle = white(0.9); ctx.fill(path(TROPHY_STAR)); }
  }
  ctx.restore();
}

/** The trophies and badge count on the last line, centred together. Month and Series appear once they have been won. */
function honours(ctx: CanvasRenderingContext2D, path: MakePath, d: CardData, fonts: CardFonts) {
  ctx.font = `700 12px ${fonts.body}`;
  const won = (["match", "month", "series"] as const).filter((k) => k === "match" || d.trophies[k] > 0)
    .map((k) => ({ k, text: `×${d.trophies[k]}` }));
  const badges = `${d.badges.earned}/${d.badges.total} badges`;
  const widths = won.map((w) => 24 + ctx.measureText(w.text).width);
  const total = widths.reduce((a, w) => a + w + 12, 0) + 8 + ctx.measureText(badges).width;
  let x = (CARD_W - total) / 2;
  won.forEach((w, i) => {
    trophy(ctx, path, w.k, !d.trophies[w.k], x, 396);
    ctx.fillStyle = WHITE; ctx.textAlign = "left"; ctx.font = `700 12px ${fonts.body}`;
    ctx.fillText(w.text, x + 24, 413);
    x += widths[i]! + 12;
  });
  ctx.fillStyle = WHITE; ctx.textAlign = "left";
  ctx.fillText(badges, x + 8, 413);
}

const rule = (ctx: CanvasRenderingContext2D, y: number) => { ctx.fillStyle = white(0.12); ctx.fillRect(16, y, CARD_W - 32, 1); };

export function drawCard(ctx: CanvasRenderingContext2D, d: CardData, showNumber: boolean, fonts: CardFonts, path: MakePath = (s) => new Path2D(s)) {
  ctx.setTransform(CARD_SCALE, 0, 0, CARD_SCALE, 0, 0);
  ctx.textBaseline = "alphabetic";
  // the corners of the picture are filled too, so no app shows them white
  ctx.fillStyle = "#0b0c10";
  ctx.fillRect(0, 0, CARD_W, CARD_H);

  ctx.save();
  box(ctx, 0, 0, CARD_W, CARD_H, 26);
  ctx.clip();
  ctx.fillStyle = angled(ctx, 165, CARD_W, CARD_H, [[0, "#1d1f27"], [0.6, "#0b0c10"], [1, "#0b0c10"]]);
  ctx.fillRect(0, 0, CARD_W, CARD_H);
  glow(ctx, CARD_W * 0.88, CARD_H * 0.06, CARD_W * 0.8, CARD_H * 0.45, 0.42);
  glow(ctx, CARD_W * 0.04, CARD_H * 0.52, CARD_W * 0.75, CARD_H * 0.4, 0.2);

  ctx.fillStyle = white(0.72);
  ctx.font = `700 10px ${fonts.body}`;
  spaced(ctx, d.community.toUpperCase(), 18, 24, "left", 1.6, 188);
  spaced(ctx, "INDOOR KHELO", CARD_W - 18, 24, "right", 1.6, 100);

  if (d.award) {
    const text = d.award.toUpperCase();
    ctx.font = `800 10.5px ${fonts.body}`;
    const width = Math.min(292, ctx.measureText(text).width + 26);
    box(ctx, (CARD_W - width) / 2, 36, width, 22, 11);
    ctx.fillStyle = GOLD; ctx.fill();
    ctx.fillStyle = "#14120a"; ctx.textAlign = "center";
    fitted(ctx, text, CARD_W / 2, 50.5, 800, 10.5, 8, fonts.body, width - 20);
  }

  // one glass diamond behind the shirt
  ctx.save();
  ctx.translate(CARD_W / 2, 131);
  ctx.rotate(Math.PI / 4);
  box(ctx, -67, -67, 134, 134, 22);
  const glass = ctx.createLinearGradient(-67, -67, 67, 67);
  glass.addColorStop(0, white(0.1)); glass.addColorStop(1, white(0.015));
  ctx.fillStyle = glass; ctx.fill();
  ctx.strokeStyle = white(0.14); ctx.lineWidth = 1; ctx.stroke();
  ctx.restore();
  shirt(ctx, path, d, showNumber, fonts);

  // the frosted panel
  box(ctx, 10.5, 220.5, CARD_W - 21, 213, 18);
  const panel = ctx.createLinearGradient(0, 220, 0, 434);
  panel.addColorStop(0, white(0.12)); panel.addColorStop(1, white(0.045));
  ctx.fillStyle = panel; ctx.fill();
  ctx.lineWidth = 1;
  const edge = ctx.createLinearGradient(0, 220, 0, 260);
  edge.addColorStop(0, white(0.34)); edge.addColorStop(1, white(0.14));
  ctx.strokeStyle = edge; ctx.stroke();

  ctx.textAlign = "center";
  ctx.fillStyle = WHITE;
  fitted(ctx, d.name, CARD_W / 2, 254, 700, 28, 18, fonts.score, 276);
  ctx.fillStyle = "#f5c542";
  ctx.font = `700 11px ${fonts.body}`;
  spaced(ctx, d.role.toUpperCase(), CARD_W / 2, 272, "center", 1.8, 276);
  rule(ctx, 284);
  d.figures.slice(0, 6).forEach(([value, label], i) => {
    const x = 16 + 96 * ((i % 3) + 0.5), y = 312 + 44 * Math.floor(i / 3);
    ctx.textAlign = "center";
    ctx.fillStyle = WHITE;
    fitted(ctx, value, x, y, 700, 25, 14, fonts.score, 90);
    ctx.fillStyle = white(0.62);
    fitted(ctx, label, x, y + 15, 600, 10, 8, fonts.body, 90);
  });
  rule(ctx, 384);
  honours(ctx, path, d, fonts);

  // one still diagonal reflection over everything, and the card's edge
  ctx.fillStyle = angled(ctx, 118, CARD_W, CARD_H, [[0, white(0.11)], [0.32, white(0.035)], [0.323, white(0)], [1, white(0)]]);
  ctx.fillRect(0, 0, CARD_W, CARD_H);
  ctx.restore();
  box(ctx, 0.75, 0.75, CARD_W - 1.5, CARD_H - 1.5, 26);
  // an award card has a gold edge
  ctx.strokeStyle = d.award ? "rgba(245,200,75,0.75)" : white(0.16); ctx.lineWidth = d.award ? 1.5 : 1; ctx.stroke();
}

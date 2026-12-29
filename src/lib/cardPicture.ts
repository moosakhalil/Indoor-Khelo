// The player card as one picture (decided 2026-12-29: style A, simple glass). It is drawn on a canvas, and that same canvas is
// what the screen shows and what gets shared, so the two can never differ. Everything is still: no animation.
import { CARD_SCALE, CARD_W, INK, begin, box, diamond, finish, fitted, header, panel, ribbon, rgba, rule, shirt, spaced, white, GOLD_TEXT, type CardFonts, type MakePath } from "@/lib/pictureKit";
import type { CardFigure, TrophyCounts, TrophyKind } from "@/lib/trophies";
import { TROPHY_BASE, TROPHY_HANDLES, TROPHY_INK, TROPHY_OFF, TROPHY_SHAPES, TROPHY_STAR } from "@/lib/trophyArt";

export { CARD_SCALE, CARD_W, type CardFonts };
export type CardData = {
  community: string; name: string; role: string; number: number | null;
  /** The gold ribbon: "Player of the Month · December 2026". */
  award?: string;
  figures: CardFigure[]; trophies: TrophyCounts; badges: { earned: number; total: number };
};

/** The player card is this tall in drawing units (960 x 1332 pixels). */
export const CARD_H = 444;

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
    ctx.fillStyle = INK; ctx.textAlign = "left"; ctx.font = `700 12px ${fonts.body}`;
    ctx.fillText(w.text, x + 24, 413);
    x += widths[i]! + 12;
  });
  ctx.fillStyle = INK; ctx.textAlign = "left";
  ctx.fillText(badges, x + 8, 413);
}

export function drawCard(ctx: CanvasRenderingContext2D, d: CardData, showNumber: boolean, fonts: CardFonts, path: MakePath = (s) => new Path2D(s)) {
  begin(ctx, CARD_H);
  header(ctx, d.community, fonts);
  const down = d.award && ribbon(ctx, d.award, fonts) ? 8 : 0;

  diamond(ctx, CARD_W / 2, 131 + down, 134);
  shirt(ctx, path, d, showNumber, fonts, 85, 52 + down, 150);
  panel(ctx, 220, 214);

  ctx.textAlign = "center";
  ctx.fillStyle = INK;
  fitted(ctx, d.name, CARD_W / 2, 254, 700, 28, 18, fonts.score, 276);
  ctx.fillStyle = GOLD_TEXT;
  ctx.font = `700 11px ${fonts.body}`;
  spaced(ctx, d.role.toUpperCase(), CARD_W / 2, 272, "center", 1.8, 276);
  rule(ctx, 284);
  d.figures.slice(0, 6).forEach(([value, label], i) => {
    const x = 16 + 96 * ((i % 3) + 0.5), y = 312 + 44 * Math.floor(i / 3);
    ctx.textAlign = "center";
    ctx.fillStyle = INK;
    fitted(ctx, value, x, y, 700, 25, 14, fonts.score, 90);
    ctx.fillStyle = white(0.62);
    fitted(ctx, label, x, y + 15, 600, 10, 8, fonts.body, 90);
  });
  rule(ctx, 384);
  honours(ctx, path, d, fonts);

  finish(ctx, CARD_H, !!d.award);
}

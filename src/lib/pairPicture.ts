// One pair's partnership as a picture (decided 2026-12-29): two shirts on joined diamonds.
// "best" is the biggest stand in one match; "all" is every stand they have had.
import type { PairCardData, SharePlayer } from "@/lib/shareCardData";
import { CARD_W, GOLD, GOLD_TEXT, INK, ON_GOLD, begin, box, finish, fitted, header, panel, ribbon, shirt, spaced, text, white, type CardFonts, type Ctx, type MakePath } from "@/lib/pictureKit";

export type PairView = "best" | "all";
export const PAIR_STANDS_SHOWN = 8;

export const pairHeight = (view: PairView) => (view === "best" ? 378 : 374);

const share = (part: number, whole: number) => (whole > 0 ? Math.round((part * 100) / whole) : 0);
const many = (n: number, one: string) => `${n} ${n === 1 ? one : `${one}s`}`;

export function pairLabel(d: PairCardData, view: PairView, showNumber: boolean): string {
  const who = (p: SharePlayer) => `${p.name}${showNumber && p.number !== null ? `, number ${p.number}` : ""}`;
  const pair = `${who(d.a)} and ${who(d.b)}`;
  if (view === "all") {
    return `Partners, all matches: ${pair}. ${many(d.all.runs, "run")} together off ${many(d.all.balls, "ball")} in ${many(d.all.stands.length, "stand")}. ${d.a.name} ${d.all.aRuns} runs, ${d.b.name} ${d.all.bRuns} runs.`;
  }
  const b = d.best;
  return `Best partnership: ${pair}. ${many(b.runs, "run")} together off ${many(b.balls, "ball")}, ${[b.match, b.date].filter(Boolean).join(", ")}. ${d.a.name} ${b.aRuns} off ${b.aBalls}, ${d.b.name} ${b.bRuns} off ${b.bBalls}, extras ${b.runs - b.aRuns - b.bRuns}.`;
}

/** A diamond with a gold edge, centred on (x, y). */
function goldDiamond(ctx: Ctx, x: number, y: number, side: number) {
  const h = side / 2;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.PI / 4);
  box(ctx, -h, -h, side, side, side / 6);
  const glass = ctx.createLinearGradient(-h, -h, h, h);
  glass.addColorStop(0, white(0.11)); glass.addColorStop(1, white(0.015));
  ctx.fillStyle = glass; ctx.fill();
  ctx.strokeStyle = "rgba(245,200,75,0.6)"; ctx.lineWidth = 1; ctx.stroke();
  ctx.restore();
}

/** The two shirts, the small "&" between them, the names and the line under each name. */
function mates(ctx: Ctx, path: MakePath, d: PairCardData, lines: [[string, string], [string, string]], showNumber: boolean, fonts: CardFonts) {
  goldDiamond(ctx, 115, 127, 80);
  goldDiamond(ctx, 205, 127, 80);
  shirt(ctx, path, d.a, showNumber, fonts, 56, 78, 92);
  shirt(ctx, path, d.b, showNumber, fonts, 172, 78, 92);
  ctx.save();
  ctx.translate(CARD_W / 2, 161);
  ctx.rotate(Math.PI / 4);
  box(ctx, -15, -15, 30, 30, 6);
  ctx.fillStyle = GOLD; ctx.fill();
  ctx.restore();
  text(ctx, "&", CARD_W / 2, 167, "center", ON_GOLD, `800 17px ${fonts.score}`);

  [d.a, d.b].forEach((p, i) => {
    const x = i ? 237 : 83, [gold, rest] = lines[i]!;
    ctx.textAlign = "center"; ctx.fillStyle = INK;
    fitted(ctx, p.name, x, 207, 700, 18, 11, fonts.score, 142);
    const font = `600 12px ${fonts.body}`;
    ctx.font = font;
    const first = ctx.measureText(gold).width, start = x - (first + ctx.measureText(rest).width) / 2;
    text(ctx, gold, start, 223, "left", GOLD_TEXT, `700 12px ${fonts.body}`);
    text(ctx, rest, start + first, 223, "left", white(0.75), font);
  });
}

/** Gold for the first batter, grey for extras, white for the second. */
function splitBar(ctx: Ctx, runs: number, a: number, b: number, y: number) {
  const parts = ([[a, GOLD], [Math.max(0, runs - a - b), white(0.28)], [b, INK]] as const).filter(([n]) => n > 0);
  const total = parts.reduce((t, [n]) => t + n, 0);
  if (!total) return;
  ctx.save();
  box(ctx, 22, y, 276, 10, 5);
  ctx.clip();
  const room = 276 - 2 * (parts.length - 1);
  let x = 22;
  for (const [n, colour] of parts) {
    const w = (room * n) / total;
    ctx.fillStyle = colour;
    ctx.fillRect(x, y, w, 10);
    x += w + 2;
  }
  ctx.restore();
}

function hero(ctx: Ctx, figure: number, under: string, y: number, size: number, fonts: CardFonts) {
  text(ctx, String(figure), CARD_W / 2, y, "center", INK, `800 ${size}px ${fonts.score}`);
  text(ctx, under, CARD_W / 2, y + 18, "center", white(0.75), `700 13px ${fonts.body}`);
}

function bestStand(ctx: Ctx, path: MakePath, d: PairCardData, showNumber: boolean, fonts: CardFonts) {
  const b = d.best;
  ribbon(ctx, "Best partnership", fonts);
  mates(ctx, path, d, [[String(b.aRuns), ` off ${b.aBalls}`], [String(b.bRuns), ` off ${b.bBalls}`]], showNumber, fonts);
  hero(ctx, b.runs, `runs together · ${many(b.balls, "ball")}`, 275, 56, fonts);
  panel(ctx, 302, 47);
  splitBar(ctx, b.runs, b.aRuns, b.bRuns, 312);
  const font = `700 11px ${fonts.body}`, extras = b.runs - b.aRuns - b.bRuns;
  text(ctx, `${share(b.aRuns, b.runs)}%`, 22, 339, "left", white(0.75), font);
  if (extras > 0) text(ctx, `Extras ${extras}`, CARD_W / 2, 339, "center", white(0.75), font);
  text(ctx, `${share(b.bRuns, b.runs)}%`, 298, 339, "right", white(0.75), font);
  ctx.textAlign = "center"; ctx.fillStyle = white(0.65);
  fitted(ctx, [b.match, b.date].filter(Boolean).join(" · "), CARD_W / 2, 366, 600, 11.5, 8, fonts.body, 290);
}

function allMatches(ctx: Ctx, path: MakePath, d: PairCardData, showNumber: boolean, fonts: CardFonts) {
  const all = d.all;
  ribbon(ctx, "Partners, all matches", fonts);
  mates(ctx, path, d, [[String(all.aRuns), all.aRuns === 1 ? " run" : " runs"], [String(all.bRuns), all.bRuns === 1 ? " run" : " runs"]], showNumber, fonts);
  hero(ctx, all.runs, `runs together · ${many(all.balls, "ball")}`, 262, 42, fonts);
  panel(ctx, 290, 74);
  const shown = all.stands.slice(0, PAIR_STANDS_SHOWN), more = all.stands.length > shown.length;
  const title = more ? `Biggest ${shown.length} of ${all.stands.length} stands` : all.stands.length === 1 ? "1 stand" : `All ${all.stands.length} stands`;
  ctx.fillStyle = white(0.62); ctx.font = `700 10px ${fonts.body}`;
  spaced(ctx, title.toUpperCase(), CARD_W / 2, 306, "center", 1.3, 280);
  const [w, gap] = shown.length > 6 ? [22, 10] : [26, 12];
  const top = Math.max(1, shown[0] ?? 1);
  let x = (CARD_W - (shown.length * w + (shown.length - 1) * gap)) / 2;
  shown.forEach((runs, i) => {
    const h = Math.max(2, Math.round((runs / top) * 28));
    box(ctx, x, 355 - h, w, h, Math.min(5, h / 2));
    ctx.fillStyle = i ? white(0.26) : GOLD; ctx.fill();
    text(ctx, String(runs), x + w / 2, 355 - h - 4, "center", INK, `700 12px ${fonts.score}`);
    x += w + gap;
  });
}

export function drawPairCard(ctx: CanvasRenderingContext2D, d: PairCardData, view: PairView, showNumber: boolean, fonts: CardFonts, path: MakePath = (s) => new Path2D(s)) {
  const height = pairHeight(view);
  begin(ctx, height);
  header(ctx, d.community, fonts);
  (view === "best" ? bestStand : allMatches)(ctx, path, d, showNumber, fonts);
  finish(ctx, height, false);
}

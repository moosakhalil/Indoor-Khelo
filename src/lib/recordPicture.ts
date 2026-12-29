// One community record as a picture (decided 2026-12-29). Every record sits on the same two hexagons; the batting records
// carry a cricket bat, best bowling has stumps and the ball, and the unbeaten run has the team's shield.
import { initials } from "@/lib/validation";
import type { RecordCardData } from "@/lib/shareCardData";
import { CARD_W, GOLD, GOLD_TEXT, INK, ON_GOLD, begin, box, finish, fitted, header, panel, ribbon, shirt, text, white, type CardFonts, type Ctx, type MakePath } from "@/lib/pictureKit";

export const RECORD_H = 376;

export function recordLabel(d: RecordCardData, showNumber: boolean): string {
  return [
    `${d.label}: ${d.name}${showNumber && d.number !== null ? `, number ${d.number}` : ""}`,
    `${d.figure} ${d.words.join(", ")}`,
    d.tiles?.map(([v, l]) => `${l} ${v}`).join(", "),
    d.balls ? `Ball by ball: ${d.balls.join(", ")}` : "",
    d.results ? `Results: ${d.results.map((r) => (r === "W" ? "win" : "tie")).join(", ")}` : "",
    d.foot,
  ].filter(Boolean).join(". ");
}

const DARK = "#14161d";
const gold = (a: number) => `rgba(245,200,75,${a})`;
const rad = (deg: number) => (deg * Math.PI) / 180;

function stroke(ctx: Ctx, path: MakePath, d: string, colour: string, width: number) {
  ctx.strokeStyle = colour; ctx.lineWidth = width; ctx.lineCap = "round"; ctx.lineJoin = "round";
  ctx.stroke(path(d));
}
function fill(ctx: Ctx, path: MakePath, d: string, colour: string | CanvasGradient) {
  ctx.fillStyle = colour;
  ctx.fill(path(d));
}

const around = (n: number, x: number, y: number, r: (i: number) => number) =>
  `M${Array.from({ length: n }, (_, i) => { const a = (2 * Math.PI * i) / n - Math.PI / 2; return `${(x + r(i) * Math.cos(a)).toFixed(1)} ${(y + r(i) * Math.sin(a)).toFixed(1)}`; }).join("L")}Z`;
const hexagon = (x: number, y: number, r: number) => around(6, x, y, () => r);

/** The geometry every record shares, drawn on a 300 x 150 board: two hexagons and side lines ending in small diamonds. */
function frame(ctx: Ctx, path: MakePath) {
  const glass = ctx.createLinearGradient(0, 2, 0, 148);
  glass.addColorStop(0, white(0.13)); glass.addColorStop(1, white(0.015));
  fill(ctx, path, hexagon(150, 75, 73), glass);
  stroke(ctx, path, hexagon(150, 75, 73), gold(0.65), 1.2);
  ctx.setLineDash([3, 4]);
  stroke(ctx, path, hexagon(150, 75, 63), gold(0.28), 1);
  ctx.setLineDash([]);
  stroke(ctx, path, "M8 75H62M238 75H292M24 63H62M238 63H276M24 87H62M238 87H276", gold(0.45), 1);
  fill(ctx, path, "M8 71L12 75L8 79L4 75ZM292 71L296 75L292 79L288 75Z", GOLD);
}

/** A cricket bat 30 wide and 160 long, its middle at (x, y). */
function bat(ctx: Ctx, path: MakePath, x: number, y: number, deg: number, scale: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rad(deg));
  ctx.scale(scale, scale);
  const handle = "M-4.5 -80H4.5Q6 -80 6 -78V-28H-6V-78Q-6 -80 -4.5 -80Z";
  fill(ctx, path, handle, DARK);
  stroke(ctx, path, handle, GOLD, 1);
  stroke(ctx, path, "M-6 -72L6 -67M-6 -63L6 -58M-6 -54L6 -49M-6 -45L6 -40M-6 -36L6 -31", gold(0.85), 1.6);
  const blade = "M-6 -30H6L14 -19Q15 -17 15 -14V70Q15 80 5 80H-5Q-15 80 -15 70V-14Q-15 -17 -14 -19Z";
  const wood = ctx.createLinearGradient(-15, 0, 15, 0);
  wood.addColorStop(0, "#a97b3c"); wood.addColorStop(0.3, "#f0d296"); wood.addColorStop(0.52, "#fbe8bd"); wood.addColorStop(1, "#bd8f4c");
  fill(ctx, path, blade, wood);
  stroke(ctx, path, blade, "#7a5524", 1);
  fill(ctx, path, "M-5 -30H5L0 14Z", DARK);
  stroke(ctx, path, "M0 16V76", white(0.55), 1.4);
  stroke(ctx, path, "M-10 -10V66M10 -10V66", "rgba(138,97,40,0.55)", 0.7);
  fill(ctx, path, "M-15 46L15 34V42L-15 54Z", "rgba(20,22,29,0.85)");
  fill(ctx, path, "M-15 56L15 44V47L-15 59Z", "rgba(20,22,29,0.55)");
  ctx.restore();
}

function ball(ctx: Ctx, path: MakePath, x: number, y: number, r: number) {
  const skin = ctx.createRadialGradient(x - r * 0.3, y - r * 0.4, 0, x - r * 0.3, y - r * 0.4, r * 1.6);
  skin.addColorStop(0, "#ff7b72"); skin.addColorStop(0.55, "#d93832"); skin.addColorStop(1, "#7d1410");
  fill(ctx, path, around(36, x, y, () => r), skin);
  ctx.setLineDash([2, 1.6]);
  stroke(ctx, path, `M${x - r * 0.75} ${y + r * 0.6}Q${x} ${y} ${x + r * 0.75} ${y - r * 0.6}`, white(0.85), 1.3);
  ctx.setLineDash([]);
}

/** A rounded wooden bar turned about a point. The shading runs across a stump and along a bail. */
function turned(ctx: Ctx, x: number, y: number, w: number, h: number, deg: number, px: number, py: number) {
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(rad(deg));
  box(ctx, x - px, y - py, w, h, Math.min(w, h) / 2);
  // made after the move, so it lands on the bar itself
  const wood = ctx.createLinearGradient(x - px, 0, x - px + w, 0);
  wood.addColorStop(0, "#a97b3c"); wood.addColorStop(0.5, "#fbe8bd"); wood.addColorStop(1, "#bd8f4c");
  ctx.fillStyle = wood; ctx.fill();
  ctx.strokeStyle = "#7a5524"; ctx.lineWidth = 0.8; ctx.stroke();
  ctx.restore();
}

function art(ctx: Ctx, path: MakePath, d: RecordCardData, showNumber: boolean, fonts: CardFonts) {
  const player = { name: d.name, number: d.number };
  const front = (size: number) => shirt(ctx, path, player, showNumber, fonts, 150 - size / 2, 77 - size / 2, size);
  frame(ctx, path);
  if (d.key === "high") {                       // two bats crossed behind the shirt
    bat(ctx, path, 150, 73, 50, 1.02);
    bat(ctx, path, 150, 73, -50, 1.02);
    front(72);
    ball(ctx, path, 150, 131, 11);
  } else if (d.key === "fifty") {               // a bat mid swing, the ball leaving fast
    fill(ctx, path, "M46 96Q100 168 214 112Q112 148 46 96Z", gold(0.5));
    bat(ctx, path, 92, 76, -30, 0.92);
    front(84);
    stroke(ctx, path, "M204 46L232 32M208 58L228 49M198 36L216 26", GOLD, 2.4);
    ball(ctx, path, 246, 27, 11);
    stroke(ctx, path, "M252 96L263 107L252 118M264 96L275 107L264 118", gold(0.7), 2.4);
  } else if (d.key === "sixes") {               // the bat, and a hexagon for each six (six at most)
    bat(ctx, path, 88, 78, 34, 0.92);
    front(84);
    const spots = ([[196, 122], [218, 106], [236, 87], [248, 65], [252, 42], [248, 19]] as const).slice(0, Math.max(1, d.sixes ?? 1));
    spots.forEach(([x, y], i) => {
      const last = i === spots.length - 1;
      fill(ctx, path, hexagon(x, y, 11.5), last ? GOLD : DARK);
      stroke(ctx, path, hexagon(x, y, 11.5), GOLD, 1.4);
      text(ctx, "6", x, y + 4.5, "center", last ? ON_GOLD : GOLD, `800 13px ${fonts.score}`);
    });
  } else if (d.key === "bowl") {                // stumps behind the shirt, bails flying, the ball
    for (const x of [96, 109, 122]) turned(ctx, x - 3, 34, 6, 96, -9, x, 130);
    turned(ctx, 66, 24, 24, 5, -34, 78, 26);
    turned(ctx, 108, 12, 24, 5, 22, 120, 14);
    box(ctx, 68, 128, 80, 4, 2);
    ctx.fillStyle = gold(0.6); ctx.fill();
    front(92);
    stroke(ctx, path, "M252 36L232 52M262 50L240 66M240 26L226 40", "rgba(232,96,90,0.75)", 2.4);
    ball(ctx, path, 216, 70, 15);
  } else {                                      // the team's shield under three stars
    const team = d.team ?? { bg: "#2f6fdb", fg: "#fff" };
    const shield = "M150 22L196 37V76Q196 112 150 134Q104 112 104 76V37Z";
    fill(ctx, path, shield, team.bg);
    stroke(ctx, path, shield, GOLD, 3);
    stroke(ctx, path, "M150 32L187 44V76Q187 105 150 123Q113 105 113 76V44Z", white(0.45), 1);
    text(ctx, initials(d.name), 150, 90, "center", team.fg, `800 40px ${fonts.score}`);
    for (const [x, y, r] of [[126, 14, 5], [150, 8, 7], [174, 14, 5]] as const) fill(ctx, path, around(10, x, y, (i) => (i % 2 ? r * 0.45 : r)), GOLD);
  }
}

/** The big gold figure with its words beside it, the two centred together. */
function figureRow(ctx: Ctx, d: RecordCardData, fonts: CardFonts) {
  const big = `800 52px ${fonts.score}`, small = `700 13px ${fonts.body}`;
  ctx.font = big;
  const figure = ctx.measureText(d.figure).width;
  ctx.font = small;
  const words = Math.min(280 - figure - 9, Math.max(...d.words.map((w) => ctx.measureText(w).width)));
  const x = (CARD_W - figure - 9 - words) / 2;
  text(ctx, d.figure, x, 283, "left", GOLD_TEXT, big);
  ctx.fillStyle = white(0.78);
  d.words.forEach((w, i) => fitted(ctx, w, x + figure + 9, 283 - (d.words.length - 1 - i) * 16, 700, 13, 9, fonts.body, words + 1));
}

/** Every ball of the fifty as a small diamond. Fours are dim gold, sixes solid gold. */
function ballStrip(ctx: Ctx, balls: number[], fonts: CardFonts) {
  const cols = balls.length <= 18 ? 9 : balls.length <= 36 ? 12 : 18;
  const rows = Math.ceil(balls.length / cols);
  const stepX = 279 / cols, stepY = Math.min(23, 46 / rows);
  const side = Math.min(13, stepY / 1.42);
  const top = 320 - (stepY * rows) / 2;
  balls.forEach((runs, i) => {
    const x = (CARD_W - stepX * cols) / 2 + stepX * ((i % cols) + 0.5), y = top + stepY * (Math.floor(i / cols) + 0.5);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.PI / 4);
    box(ctx, -side / 2, -side / 2, side, side, side / 4);
    ctx.fillStyle = runs === 6 ? GOLD : runs === 4 ? "rgba(245,197,66,0.45)" : white(0.12);
    ctx.fill();
    ctx.restore();
    const size = Math.max(6, Math.round(side * 0.9));
    text(ctx, runs ? String(runs) : "·", x, y + size * 0.36, "center", runs === 6 ? ON_GOLD : INK, `700 ${size}px ${fonts.score}`);
  });
}

/** The unbeaten run, a hexagon for each result; only the latest nine, with a count of the ones before. */
function resultStrip(ctx: Ctx, path: MakePath, results: ("W" | "T")[], fonts: CardFonts) {
  const shown = results.slice(-(results.length > 8 ? 7 : 8));
  const more = results.length - shown.length;
  const cells = [...(more ? [`+${more}`] : []), ...shown];
  let x = (CARD_W - cells.length * 34) / 2 + 17;
  for (const cell of cells) {
    const win = cell === "W";
    fill(ctx, path, hexagon(x, 320, 17), win ? GOLD : white(0.22));
    text(ctx, cell, x, 325, "center", win ? ON_GOLD : INK, `800 ${cell.length > 2 ? 12 : 15}px ${fonts.score}`);
    x += 34;
  }
}

export function drawRecordCard(ctx: CanvasRenderingContext2D, d: RecordCardData, showNumber: boolean, fonts: CardFonts, path: MakePath = (s) => new Path2D(s)) {
  begin(ctx, RECORD_H);
  header(ctx, d.community, fonts);
  ribbon(ctx, d.label, fonts);
  ctx.save();
  ctx.translate(CARD_W / 2 - 150 * 0.97, 62);
  ctx.scale(0.97, 0.97);
  art(ctx, path, d, showNumber, fonts);
  ctx.restore();

  ctx.textAlign = "center"; ctx.fillStyle = INK;
  fitted(ctx, d.name, CARD_W / 2, 232, 700, 25, 15, fonts.score, 280);
  figureRow(ctx, d, fonts);
  panel(ctx, 294, 52);
  if (d.balls) ballStrip(ctx, d.balls, fonts);
  else if (d.results) resultStrip(ctx, path, d.results, fonts);
  else {
    d.tiles?.forEach(([value, label], i) => {
      const x = 16 + (288 / d.tiles!.length) * (i + 0.5);
      text(ctx, value, x, 319, "center", INK, `700 21px ${fonts.score}`);
      text(ctx, label.toUpperCase(), x, 336, "center", white(0.62), `700 10px ${fonts.body}`);
    });
  }
  ctx.textAlign = "center"; ctx.fillStyle = white(0.65);
  fitted(ctx, d.foot, CARD_W / 2, 363, 600, 11.5, 8, fonts.body, 290);
  finish(ctx, RECORD_H, true);
}

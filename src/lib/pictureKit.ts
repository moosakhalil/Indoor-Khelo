// The parts every shared picture is made of (decided 2026-12-29: simple glass, all still). A picture is drawn on a canvas, and
// that same canvas is what the screen shows and what gets shared.
import { SHIRT_PATHS, shirtLayout } from "@/components/Shirt";
import { initials } from "@/lib/validation";

export type CardFonts = { body: string; score: string };
export type MakePath = (d: string) => Path2D;
export type Ctx = CanvasRenderingContext2D;

/** Every picture is this wide in drawing units, and each unit is this many pixels (960 pixels wide). */
export const CARD_W = 320, CARD_SCALE = 3;

export const GOLD = "#F5C84B", GOLD_TEXT = "#f5c542", NAVY = "#0B1020", INK = "#f6f6f4", ON_GOLD = "#14120a";
export const white = (a: number) => `rgba(255,255,255,${a})`;
export const rgba = (hex: string, a: number) => `rgba(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(",")},${a})`;

export function box(ctx: Ctx, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** A gradient that runs at a CSS angle over a rectangle. */
function angled(ctx: Ctx, deg: number, w: number, h: number, stops: [number, string][]) {
  const a = (deg * Math.PI) / 180, dx = Math.sin(a), dy = -Math.cos(a);
  const half = (Math.abs(w * dx) + Math.abs(h * dy)) / 2;
  const g = ctx.createLinearGradient(w / 2 - dx * half, h / 2 - dy * half, w / 2 + dx * half, h / 2 + dy * half);
  for (const [at, colour] of stops) g.addColorStop(at, colour);
  return g;
}

/** A soft oval of light centred on (x, y). */
function glow(ctx: Ctx, x: number, y: number, rx: number, ry: number, alpha: number) {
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
export function fitted(ctx: Ctx, text: string, x: number, y: number, weight: number, size: number, min: number, family: string, max: number) {
  let s = size;
  ctx.font = `${weight} ${s}px ${family}`;
  while (s > min && ctx.measureText(text).width > max) ctx.font = `${weight} ${--s}px ${family}`;
  let out = Array.from(text);
  while (out.length > 1 && ctx.measureText(out.join("")).width > max) out = [...out.slice(0, -2), "…"];
  ctx.fillText(out.join(""), x, y);
}

/** Spaced capitals. Other scripts are drawn whole, so their letters stay joined. */
export function spaced(ctx: Ctx, text: string, x: number, y: number, align: "left" | "center" | "right", gap: number, max: number) {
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

/** One line in one colour and font, with no shrinking. */
export function text(ctx: Ctx, value: string, x: number, y: number, align: "left" | "center" | "right", colour: string, font: string) {
  ctx.textAlign = align; ctx.fillStyle = colour; ctx.font = font;
  ctx.fillText(value, x, y);
}

/** The team's initials on its colour, as everywhere in the app. */
export function badge(ctx: Ctx, team: { name: string; bg: string; fg: string }, x: number, y: number, size: number, fonts: CardFonts) {
  box(ctx, x, y, size, size, size * 0.3);
  ctx.fillStyle = team.bg; ctx.fill();
  ctx.fillStyle = team.fg; ctx.textAlign = "center";
  ctx.font = `700 ${Math.round(size * 0.4)}px ${fonts.score}`;
  ctx.fillText(initials(team.name), x + size / 2, y + size * 0.64);
}

/** The background: dark, two soft lights. Call `finish` after everything else. */
export function begin(ctx: Ctx, height: number) {
  ctx.setTransform(CARD_SCALE, 0, 0, CARD_SCALE, 0, 0);
  ctx.textBaseline = "alphabetic";
  // the corners of the picture are filled too, so no app shows them white
  ctx.fillStyle = "#0b0c10";
  ctx.fillRect(0, 0, CARD_W, height);
  ctx.save();
  box(ctx, 0, 0, CARD_W, height, 26);
  ctx.clip();
  ctx.fillStyle = angled(ctx, 165, CARD_W, height, [[0, "#1d1f27"], [0.6, "#0b0c10"], [1, "#0b0c10"]]);
  ctx.fillRect(0, 0, CARD_W, height);
  glow(ctx, CARD_W * 0.88, height * 0.06, CARD_W * 0.8, height * 0.45, 0.42);
  glow(ctx, CARD_W * 0.04, height * 0.52, CARD_W * 0.75, height * 0.4, 0.2);
}

/** One still diagonal reflection over everything, and the card's edge (gold for an award). */
export function finish(ctx: Ctx, height: number, gold: boolean) {
  ctx.fillStyle = angled(ctx, 118, CARD_W, height, [[0, white(0.11)], [0.32, white(0.035)], [0.323, white(0)], [1, white(0)]]);
  ctx.fillRect(0, 0, CARD_W, height);
  ctx.restore();
  box(ctx, 0.75, 0.75, CARD_W - 1.5, height - 1.5, 26);
  ctx.strokeStyle = gold ? "rgba(245,200,75,0.75)" : white(0.16); ctx.lineWidth = gold ? 1.5 : 1; ctx.stroke();
}

/** The community on the left. The app's logo goes on the right, added to every picture by `logoMark`. */
export function header(ctx: Ctx, community: string, fonts: CardFonts) {
  ctx.fillStyle = white(0.72);
  ctx.font = `700 10px ${fonts.body}`;
  spaced(ctx, community.toUpperCase(), 18, 24, "left", 1.6, 188);
}

/** The app's icon and its place, top right of every shared picture (decided 2026-12-29). */
export const LOGO_SRC = "/icons/icon-192.png";
export const LOGO_X = 262, LOGO_Y = 10, LOGO_SIZE = 42;

/** Drawn last, over the finished picture. If the icon could not be loaded, the app's name is written there instead. */
export function logoMark(ctx: Ctx, logo: CanvasImageSource | null, fonts: CardFonts) {
  ctx.setTransform(CARD_SCALE, 0, 0, CARD_SCALE, 0, 0);
  if (!logo) {
    ctx.fillStyle = white(0.72);
    ctx.font = `700 10px ${fonts.body}`;
    spaced(ctx, "INDOOR KHELO", CARD_W - 18, 24, "right", 1.6, 100);
    return;
  }
  ctx.save();
  box(ctx, LOGO_X, LOGO_Y, LOGO_SIZE, LOGO_SIZE, 11);
  ctx.clip();
  ctx.drawImage(logo, LOGO_X, LOGO_Y, LOGO_SIZE, LOGO_SIZE);
  ctx.restore();
}

/** The gold label under the header. A label so long that it would reach the logo sits lower; returns how far down it moved. */
export function ribbon(ctx: Ctx, label: string, fonts: CardFonts): number {
  const text = label.toUpperCase();
  ctx.font = `800 10.5px ${fonts.body}`;
  const width = Math.min(292, ctx.measureText(text).width + 26);
  const down = (CARD_W + width) / 2 > LOGO_X - 4 ? 18 : 0;
  box(ctx, (CARD_W - width) / 2, 36 + down, width, 22, 11);
  ctx.fillStyle = GOLD; ctx.fill();
  ctx.fillStyle = ON_GOLD; ctx.textAlign = "center";
  fitted(ctx, text, CARD_W / 2, 50.5 + down, 800, 10.5, 8, fonts.body, width - 20);
  return down;
}

/** A frosted glass panel across the card. */
export function panel(ctx: Ctx, y: number, height: number) {
  box(ctx, 10.5, y + 0.5, CARD_W - 21, height - 1, 18);
  const fill = ctx.createLinearGradient(0, y, 0, y + height);
  fill.addColorStop(0, white(0.12)); fill.addColorStop(1, white(0.045));
  ctx.fillStyle = fill; ctx.fill();
  ctx.lineWidth = 1;
  const edge = ctx.createLinearGradient(0, y, 0, y + 40);
  edge.addColorStop(0, white(0.34)); edge.addColorStop(1, white(0.14));
  ctx.strokeStyle = edge; ctx.stroke();
}

/** A thin line inside a panel. */
export const rule = (ctx: Ctx, y: number) => { ctx.fillStyle = white(0.12); ctx.fillRect(16, y, CARD_W - 32, 1); };

/** One glass diamond behind a shirt, centred on (x, y) with sides this long. */
export function diamond(ctx: Ctx, x: number, y: number, side: number) {
  const h = side / 2;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.PI / 4);
  box(ctx, -h, -h, side, side, side / 6);
  const glass = ctx.createLinearGradient(-h, -h, h, h);
  glass.addColorStop(0, white(0.1)); glass.addColorStop(1, white(0.015));
  ctx.fillStyle = glass; ctx.fill();
  ctx.strokeStyle = white(0.14); ctx.lineWidth = 1; ctx.stroke();
  ctx.restore();
}

/** The gold shirt, `size` wide with its top left corner at (x, y): number and initials, or the initials alone. */
export function shirt(ctx: Ctx, path: MakePath, who: { name: string; number: number | null }, showNumber: boolean, fonts: CardFonts, x: number, y: number, size: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 48, size / 48);
  // the shadow is measured in picture pixels, not drawing units
  const shade = CARD_SCALE * (size / 150);
  ctx.shadowColor = "rgba(0,0,0,0.45)"; ctx.shadowBlur = 16 * shade; ctx.shadowOffsetY = 10 * shade;
  ctx.fillStyle = GOLD;
  ctx.fill(path(SHIRT_PATHS.body));
  ctx.shadowColor = "transparent"; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.fillStyle = NAVY; ctx.strokeStyle = GOLD; ctx.lineWidth = 1.4; ctx.lineJoin = "round";
  for (const sleeve of [SHIRT_PATHS.left, SHIRT_PATHS.right]) { const p = path(sleeve); ctx.fill(p); ctx.stroke(p); }
  ctx.fill(path(SHIRT_PATHS.collar));
  ctx.textAlign = "center";
  const letters = initials(who.name);
  if (showNumber && who.number !== null) {
    const text = String(who.number), lay = shirtLayout("big", text.length, true);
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

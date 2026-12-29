// The series invite as one picture, in flat geometric shapes (design accepted 2026-12-29): hexagons, team stripes, a faceted cup,
// a cut-corner box for date, time and ground, and the app's icon. No glow and no reflection.
import { CARD_SCALE, CARD_W, GOLD_TEXT, INK, ON_GOLD, box, fitted, spaced, text, white, type CardFonts, type Ctx } from "@/lib/pictureKit";
import type { CardTeam } from "@/lib/seriesCard";
import type { SeriesInviteData } from "@/lib/seriesInvite";
import { initials } from "@/lib/validation";

/** The invite is this tall in drawing units (960 x 1200 pixels). */
export const INVITE_H = 400;

const GOLD = GOLD_TEXT, GOLD_LIGHT = "#ffd966", GOLD_DEEP = "#c9951a", DARK = "#101217";
type Pt = [number, number];

export function inviteLabel(d: SeriesInviteData): string {
  return [`New series: ${d.title}`, d.kind, d.teams.map((t) => t.name).join(" v "), d.details.map((x) => `${x.label} ${x.value}`).join(", "), d.footer].filter(Boolean).join(". ");
}

function trace(ctx: Ctx, pts: Pt[]) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
}
function fill(ctx: Ctx, pts: Pt[], colour: string) {
  trace(ctx, pts); ctx.closePath();
  ctx.fillStyle = colour; ctx.fill();
}
function line(ctx: Ctx, pts: Pt[], colour: string, width = 1, closed = false) {
  trace(ctx, pts);
  if (closed) ctx.closePath();
  ctx.strokeStyle = colour; ctx.lineWidth = width; ctx.stroke();
}
const hex = (x: number, y: number, r: number): Pt[] => { const w = r * 0.866; return [[x, y - r], [x + w, y - r / 2], [x + w, y + r / 2], [x, y + r], [x - w, y + r / 2], [x - w, y - r / 2]]; };
const diamond = (ctx: Ctx, x: number, y: number, r: number, colour = GOLD) => fill(ctx, [[x, y - r], [x + r, y], [x, y + r], [x - r, y]], colour);

/** Where each team's hexagon goes: the first, third… on the left, the others on the right. */
export function teamSpots(count: number): { x: number; y: number; r: number }[] {
  const most = Math.ceil(count / 2);
  const [r, gap] = most === 1 ? [34, 0] : most === 2 ? [24, 70] : most === 3 ? [17, 48] : [13, 36];
  return Array.from({ length: count }, (_, i) => {
    const side = i % 2, inColumn = side === 0 ? most : count - most;
    return { x: side === 0 ? 46 : CARD_W - 46, y: 134 + (Math.floor(i / 2) - (inColumn - 1) / 2) * gap, r };
  });
}

/** Slanted bands in a team's colour, coming in from one side. */
function stripes(ctx: Ctx, colour: string, right: boolean) {
  const f = (x: number) => (right ? CARD_W - x : x);
  ctx.save();
  for (const [x, w, alpha] of [[0, 46, 0.16], [54, 14, 0.12], [74, 4, 0.5]] as const) {
    ctx.globalAlpha = alpha;
    fill(ctx, [[f(x), 66], [f(x + w), 66], [f(x + w - 40), 216], [f(x - 40), 216]], colour);
  }
  ctx.restore();
}

function team(ctx: Ctx, t: CardTeam, at: { x: number; y: number; r: number }, fonts: CardFonts) {
  const { x, y, r } = at;
  fill(ctx, hex(x, y, r), "#0e1015");
  line(ctx, hex(x, y, r), t.bg, 1.5, true);
  fill(ctx, hex(x, y, r - Math.max(2.5, r * 0.15)), t.bg);
  text(ctx, initials(t.name), x, y + r * 0.22, "center", t.fg, `700 ${Math.round(r * 0.66)}px ${fonts.score}`);
  const big = r > 30;
  ctx.fillStyle = INK; ctx.textAlign = "center";
  fitted(ctx, t.name.toUpperCase(), x, y + r + (big ? 19 : r > 15 ? 12 : 9), 700, big ? 14 : r > 15 ? 11 : 8, 7, fonts.score, 86);
}

/** A cup with straight edges, the left half lighter than the right so it reads as solid. */
function cup(ctx: Ctx) {
  ctx.save();
  ctx.translate(0, -12);
  line(ctx, [[130, 119], [117, 119], [117, 134], [136, 149]], GOLD, 5);
  line(ctx, [[190, 119], [203, 119], [203, 134], [184, 149]], GOLD, 5);
  fill(ctx, [[128, 112], [160, 112], [160, 164], [152, 164], [142, 146]], GOLD_LIGHT);
  fill(ctx, [[160, 112], [192, 112], [178, 146], [168, 164], [160, 164]], GOLD_DEEP);
  fill(ctx, [[128, 112], [192, 112], [190.5, 118], [129.5, 118]], "#fff0b8");
  // the stem, then the two steps of the base: half widths at the top and bottom of each
  for (const [top, bottom, y, h] of [[5, 9, 164, 13], [14, 14, 177, 7], [21, 26, 184, 12]] as const) {
    fill(ctx, [[160 - top, y], [160, y], [160, y + h], [160 - bottom, y + h]], GOLD_LIGHT);
    fill(ctx, [[160, y], [160 + top, y], [160 + bottom, y + h], [160, y + h]], GOLD_DEEP);
  }
  diamond(ctx, 160, 133, 9, ON_GOLD);
  ctx.restore();
}

export function drawInvite(ctx: CanvasRenderingContext2D, d: SeriesInviteData, fonts: CardFonts, logo: CanvasImageSource | null) {
  ctx.setTransform(CARD_SCALE, 0, 0, CARD_SCALE, 0, 0);
  ctx.textBaseline = "alphabetic";
  // the corners are filled too, so no app shows them white
  ctx.fillStyle = DARK;
  ctx.fillRect(0, 0, CARD_W, INVITE_H);
  ctx.save();
  box(ctx, 0, 0, CARD_W, INVITE_H, 20);
  ctx.clip();

  if (d.teams[0]) stripes(ctx, d.teams[0].bg, false);
  if (d.teams[1]) stripes(ctx, d.teams[1].bg, true);
  line(ctx, hex(160, 140, 74), white(0.14), 1, true);
  fill(ctx, hex(160, 140, 65), "#171a22");
  line(ctx, hex(160, 140, 65), GOLD, 1.5, true);
  diamond(ctx, 160, 66, 4);
  diamond(ctx, 160, 214, 4);
  cup(ctx);
  teamSpots(d.teams.length).forEach((at, i) => team(ctx, d.teams[i]!, at, fonts));

  ctx.fillStyle = white(0.72); ctx.font = `700 10px ${fonts.body}`;
  spaced(ctx, d.community.toUpperCase(), 18, 34, "left", 1.6, 168);
  if (logo) {
    ctx.save();
    box(ctx, 262, 10, 42, 42, 11);
    ctx.clip();
    ctx.drawImage(logo, 262, 10, 42, 42);
    ctx.restore();
  }
  fill(ctx, [[116, 40], [204, 40], [212, 51], [204, 62], [116, 62], [108, 51]], GOLD);
  text(ctx, "NEW SERIES", CARD_W / 2, 55, "center", ON_GOLD, `800 10.5px ${fonts.body}`);

  ctx.fillStyle = INK; ctx.textAlign = "center";
  fitted(ctx, d.title.toUpperCase(), CARD_W / 2, 243, 700, 31, 16, fonts.score, 292);
  ctx.fillStyle = GOLD; ctx.font = `700 10.5px ${fonts.body}`;
  spaced(ctx, d.kind.toUpperCase(), CARD_W / 2, 264, "center", 2, 150);
  line(ctx, [[34, 260], [72, 260]], GOLD);
  line(ctx, [[248, 260], [286, 260]], GOLD);
  diamond(ctx, 78, 260, 3);
  diamond(ctx, 242, 260, 3);

  const panel: Pt[] = [[26, 280], [294, 280], [308, 294], [308, 332], [294, 346], [26, 346], [12, 332], [12, 294]];
  fill(ctx, panel, white(0.05));
  line(ctx, panel, white(0.16), 1, true);
  const cells = d.details.length ? d.details : [{ label: "Date", value: "To be decided" }];
  const width = 296 / cells.length;
  cells.forEach((c, i) => {
    const x = 12 + width * (i + 0.5);
    if (i > 0) line(ctx, [[12 + width * i + 4, 291], [12 + width * i - 4, 335]], white(0.18));
    ctx.fillStyle = GOLD; ctx.font = `700 9.5px ${fonts.body}`;
    spaced(ctx, c.label.toUpperCase(), x, 301, "center", 2, width - 10);
    ctx.fillStyle = INK; ctx.textAlign = "center";
    fitted(ctx, c.value, x, 329, 700, 22, 11, fonts.score, width - 12);
  });

  ctx.fillStyle = INK; ctx.font = `700 10px ${fonts.body}`;
  spaced(ctx, d.footer.toUpperCase(), CARD_W / 2, 377, "center", 2, 170);
  line(ctx, [[48, 373], [68, 373]], GOLD);
  line(ctx, [[252, 373], [272, 373]], GOLD);
  fill(ctx, [[0, INVITE_H], [0, INVITE_H - 34], [34, INVITE_H]], GOLD);
  fill(ctx, [[CARD_W, INVITE_H], [CARD_W, INVITE_H - 34], [CARD_W - 34, INVITE_H]], GOLD);
  ctx.restore();
  box(ctx, 0.75, 0.75, CARD_W - 1.5, INVITE_H - 1.5, 19.5);
  ctx.strokeStyle = white(0.18); ctx.lineWidth = 1; ctx.stroke();
}

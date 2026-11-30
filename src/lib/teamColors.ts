// The colour of a team badge. Saved teams of a community take different colours in the order they were created, so no two
// look alike (twelve colours; after that they start again). A match-only team gets a colour from its name. No database column.

// Bright or soft backgrounds with dark text, easy to read on both the dark and the light theme (contrast of at least 4.5 : 1).
// `ink` is the stronger shade of the same colour, for lines and bars drawn on white paper.
export const TEAM_COLORS: ReadonlyArray<{ bg: string; fg: string; ink: string }> = [
  { bg: "#FFDD85", fg: "#3D2B00", ink: "#B98900" }, // gold
  { bg: "#2FC472", fg: "#07160E", ink: "#1F8F4E" }, // green (the redesign drawing)
  { bg: "#AFD6FF", fg: "#0B2E54", ink: "#2A72C4" }, // blue
  { bg: "#FFCBA4", fg: "#4A2200", ink: "#C4661F" }, // orange
  { bg: "#FFBAB5", fg: "#560F0B", ink: "#C8453F" }, // coral
  { bg: "#D0C0FF", fg: "#24125C", ink: "#6F52C9" }, // violet
  { bg: "#33D6C5", fg: "#07160E", ink: "#128577" }, // teal (the redesign drawing)
  { bg: "#FFC0DF", fg: "#540C33", ink: "#BE3F81" }, // pink
  { bg: "#D6F294", fg: "#243600", ink: "#668A0E" }, // lime
  { bg: "#D8E0EA", fg: "#1B2737", ink: "#5E6E83" }, // silver
  { bg: "#E8CEAC", fg: "#3F2608", ink: "#92683A" }, // sand
  { bg: "#EEBCF6", fg: "#430A4D", ink: "#9C3DAE" }, // orchid
];

/** The turn in which saved teams take colours: teal and green first, as in the redesign drawing, then clearly different ones. */
const TURN = [6, 1, 2, 4, 5, 0, 7, 3, 9, 8, 10, 11];

function hash(name: string): number {
  const key = name.trim().toLowerCase().replace(/\s+/g, " ");
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
  return h;
}

/** A safe name for the style variables of one team (case and spacing do not matter). */
export const teamKey = (name: string) => hash(name).toString(36);

/** The colour from the name alone: used where the community's teams are not known, and for match-only teams. */
export const teamColor = (name: string) => TEAM_COLORS[hash(name) % TEAM_COLORS.length]!;

/** The colour of the saved team at this place, counting from the oldest. */
export const savedTeamColor = (index: number) => TEAM_COLORS[TURN[index % TURN.length]!]!;

/** The colour of any team name, given the saved teams oldest first: saved teams keep their own, others get one by name. */
export function colourFinder(namesOldestFirst: readonly string[]) {
  const saved = new Map(namesOldestFirst.map((n, i) => [teamKey(n), savedTeamColor(i)] as const));
  return (name: string) => saved.get(teamKey(name)) ?? teamColor(name);
}

/** Style rules that give every saved team its colour. Only fixed colours and a number go into the text, never a name. */
export function teamColorCss(namesOldestFirst: readonly string[]): string {
  const rules = namesOldestFirst.map((n, i) => { const c = savedTeamColor(i), k = teamKey(n); return `--tc-${k}:${c.bg};--tf-${k}:${c.fg};`; });
  return `:root{${rules.join("")}}`;
}

// WCAG 2.2 AA contrast over every semantic text and UI pair, every theme (the core themes and
// every theme pack direction under themes/, design#143), both modes.
// Exits 1 if any pair falls below its minimum, or if a colour token is neither
// checked nor explicitly exempt (so a new token cannot slip past the check).
// Run: bun scripts/contrast.ts [--tokens <dir>]
import { allThemes, MODES, type ResolvedToken, resolveTokens } from "./resolve";

/**
 * 1.4.3 text: 4.5:1. 1.4.11 non-text UI (borders, focus, status shapes): 3:1.
 * placeholder is not a WCAG minimum: a loading skeleton carries no information (the container's
 * aria-busy does), but it must still read as a shape on every surface, so it gets a floor.
 * divider is not a WCAG minimum either: a decorative line is never a control's only boundary, but
 * it must still divide, so it gets a floor too.
 */
export const AA = { text: 4.5, ui: 3, placeholder: 1.2, divider: 1.3 } as const;

const SURFACES = ["surface.page", "surface.band", "surface.card", "surface.raised"];

const ANSI = ["black", "red", "green", "yellow", "blue", "magenta", "cyan", "white"];
/** The 16 ANSI colours, normal then bright: terminal.black ... terminal.bright-white. */
export const TERMINAL = [...ANSI, ...ANSI.map((c) => `bright-${c}`)].map((c) => `terminal.${c}`);

/** The six chart series colours in drawing order: chart.series-1 ... chart.series-6. */
export const CHART_SERIES = [1, 2, 3, 4, 5, 6].map((n) => `chart.series-${n}`);

type Rule = { kind: keyof typeof AA; fg: string[]; bg: string[] };

export const RULES: Rule[] = [
  {
    kind: "text",
    fg: [
      "ink.primary",
      "ink.body",
      "ink.muted",
      "action.text",
      "action.text-hover",
      "status.ok",
      "status.busy",
      "status.warn",
      "status.crit",
    ],
    bg: SURFACES,
  },
  { kind: "text", fg: ["ink.primary", "action.text"], bg: ["surface.tint"] },
  { kind: "text", fg: ["action.primary-ink"], bg: ["action.primary", "action.primary-hover"] },
  { kind: "text", fg: ["action.danger-ink"], bg: ["action.danger"] },
  // The second brand action and a selected option button (design#253): each ink on its fills.
  { kind: "text", fg: ["action.accent-ink"], bg: ["action.accent", "action.accent-hover"] },
  { kind: "text", fg: ["action.selected-ink"], bg: ["action.selected", "action.selected-hover"] },
  // The shell's main panel (design#152) carries every page's text.
  { kind: "text", fg: ["ink.primary", "ink.body", "ink.muted", "action.text"], bg: ["panel.main"] },
  // The shell's active nav cells (design#152): each ink on its own fill.
  { kind: "text", fg: ["nav.active-ink", "nav.active-meta"], bg: ["nav.active"] },
  { kind: "ui", fg: ["nav.active-icon"], bg: ["nav.active"] },
  { kind: "text", fg: ["nav.tab-ink"], bg: ["nav.tab"] },
  {
    kind: "ui",
    fg: [
      "line.strong",
      "focus.ring",
      "status.ok",
      "status.busy",
      "status.warn",
      "status.crit",
      "status.off",
      "status.unknown",
    ],
    bg: SURFACES,
  },
  { kind: "placeholder", fg: ["skeleton.base", "skeleton.highlight"], bg: SURFACES },
  // Scrollbars (design#163): the track is clear, so the thumb sits on whatever surface scrolls.
  { kind: "ui", fg: ["scrollbar.thumb", "scrollbar.thumb-hover"], bg: SURFACES },
  // Cards divide rows with line.subtle; the rail carries its own ink set in both modes.
  { kind: "divider", fg: ["line.subtle"], bg: ["surface.card"] },
  { kind: "text", fg: ["rail.ink", "rail.muted"], bg: ["surface.rail"] },
  { kind: "divider", fg: ["rail.line"], bg: ["surface.rail"] },
  {
    kind: "ui",
    fg: ["rail.status-ok", "rail.status-busy", "rail.status-warn", "rail.status-crit"],
    bg: ["surface.rail"],
  },
  // A terminal draws on surface.page or, inset in a panel, surface.card (kommandant's xterm);
  // every ANSI colour, black and white included, is text on both.
  { kind: "text", fg: TERMINAL, bg: ["surface.page", "surface.card"] },
  // Chart series (design#179) are marks and legend swatches: graphics, 3:1 on the card a chart
  // sits in, the page, and the raised tooltip card that repeats them.
  { kind: "ui", fg: CHART_SERIES, bg: ["surface.page", "surface.card", "surface.raised"] },
  // The mark is a graphic: 3:1 against the flat grounds it is allowed on (the app icon tile,
  // paper). Lime on paper is not a pair on purpose; on light the mark is lime-deep.
  { kind: "ui", fg: ["brand.lime", "brand.paper"], bg: ["brand.ink"] },
  { kind: "ui", fg: ["brand.ink", "brand.lime-deep"], bg: ["brand.paper"] },
];

/**
 * Colour tokens that are never checked as a foreground, with the reason. Every
 * other colour token must appear in RULES.
 */
export const EXEMPT: Record<string, string> = {
  "action.primary": "a fill; its label carries the contrast (action.primary-ink on it)",
  "action.primary-hover": "a fill; its label carries the contrast (action.primary-ink on it)",
  "action.danger": "a fill; its label carries the contrast (action.danger-ink on it)",
  "action.accent": "a fill; its label carries the contrast (action.accent-ink on it)",
  "action.accent-hover": "a fill; its label carries the contrast (action.accent-ink on it)",
  "action.selected": "a fill; its label carries the contrast (action.selected-ink on it)",
  "action.selected-hover": "a fill; its label carries the contrast (action.selected-ink on it)",
  "action.selected-line":
    "the edge of a filled state; the fill and its ink carry the state, as action.primary",
  "nav.active": "a fill; its label carries the contrast (nav.active-ink on it)",
  "nav.tab": "a fill; its label carries the contrast (nav.tab-ink on it)",
  "panel.main": "a ground; the text rule above checks every ink on it",
  "scrollbar.track": "clear; the thumb is checked on every surface it can sit on",
};

function luminance(hex: string): number {
  const m = /^#([0-9a-f]{6})([0-9a-f]{2})?$/i.exec(hex);
  if (!m?.[1]) throw new Error(`contrast: expected an opaque #rrggbb colour, got ${hex}`);
  if (m[2] && m[2].toLowerCase() !== "ff") throw new Error(`contrast: ${hex} is translucent`);
  const [r = 0, g = 0, b = 0] = [0, 2, 4].map((i) => {
    const c = Number.parseInt(m[1]?.slice(i, i + 2) ?? "0", 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function ratio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

export type PairResult = {
  theme: string;
  mode: string;
  kind: keyof typeof AA;
  fg: string;
  bg: string;
  ratio: number;
  min: number;
  pass: boolean;
};

export function checkSet(theme: string, mode: string, tokens: ResolvedToken[]) {
  const colors = new Map(tokens.filter((t) => t.type === "color").map((t) => [t.path, t.value]));
  const results: PairResult[] = [];
  const errors: string[] = [];
  const checked = new Set<string>();
  for (const rule of RULES) {
    for (const fg of rule.fg) {
      checked.add(fg);
      for (const bg of rule.bg) {
        const f = colors.get(fg);
        const b = colors.get(bg);
        if (!f || !b) {
          errors.push(`${theme}/${mode}: pair ${fg} on ${bg} names a missing token`);
          continue;
        }
        const r = ratio(f, b);
        const min = AA[rule.kind];
        results.push({ theme, mode, kind: rule.kind, fg, bg, ratio: r, min, pass: r >= min });
      }
    }
  }
  for (const path of colors.keys()) {
    if (path.startsWith("surface.") || checked.has(path) || path in EXEMPT) continue;
    errors.push(`${theme}/${mode}: colour token ${path} is not in any contrast rule nor EXEMPT`);
  }
  return { results, errors };
}

export async function checkAll(tokensDir?: string, packsDir?: string) {
  const results: PairResult[] = [];
  const errors: string[] = [];
  for (const theme of allThemes(packsDir)) {
    for (const mode of MODES) {
      const set = checkSet(theme, mode, await resolveTokens(theme, mode, tokensDir, packsDir));
      results.push(...set.results);
      errors.push(...set.errors);
    }
  }
  return { results, errors, failures: results.filter((r) => !r.pass) };
}

if (import.meta.main) {
  try {
    const i = process.argv.indexOf("--tokens");
    const dir = i > -1 ? process.argv[i + 1] : undefined;
    const { results, errors, failures } = await checkAll(dir);
    for (const f of failures) {
      console.error(
        `FAIL ${f.theme}/${f.mode} ${f.kind}: ${f.fg} on ${f.bg} = ${f.ratio.toFixed(2)}:1, needs ${f.min}:1`
      );
    }
    for (const e of errors) console.error(`ERROR ${e}`);
    const worst = [...results].sort((a, b) => a.ratio / a.min - b.ratio / b.min).slice(0, 5);
    console.log(`checked ${results.length} pairs; closest to the limit:`);
    for (const w of worst) {
      console.log(
        `  ${w.theme}/${w.mode} ${w.fg} on ${w.bg}: ${w.ratio.toFixed(2)}:1 (min ${w.min})`
      );
    }
    if (failures.length || errors.length) {
      console.error(`contrast: ${failures.length} pair(s) below AA, ${errors.length} error(s)`);
      process.exit(1);
    }
    console.log("contrast: every pair meets WCAG 2.2 AA");
  } catch (err) {
    console.error(err instanceof Error ? err.message : err);
    process.exit(1);
  }
}

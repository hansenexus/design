// hansenexus/design#274: under Tailwind 4, outline-none and outline-hidden set --tw-outline-style
// to none, and outline-<width> reads its outline-style back from that variable. A class list that
// pairs either with focus-visible:outline-2 draws no ring unless it also sets the style on
// focus-visible. The interaction check (screenshots/interaction.spec.ts) asserts the computed style.
import { describe, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import * as ui from "../src";

const ROOT = resolve(import.meta.dir, "..");

/** Utilities that zero --tw-outline-style for every later outline-<width> on the element. */
const ZEROES_STYLE = /(^|\s)(outline-none|outline-hidden)(?=\s|$)/;
/** An outline width on focus-visible, which takes its style from --tw-outline-style. */
const FOCUS_WIDTH = /(^|\s)focus-visible:outline-(\d+|\[[^\]]+\])(?=\s|$)/;
const FOCUS_STYLE = /(^|\s)focus-visible:outline-(solid|dashed|dotted|double)(?=\s|$)/;

/** True when the class list would compute outline-style none on keyboard focus. */
function ringCancelled(classes: string): boolean {
  return ZEROES_STYLE.test(classes) && FOCUS_WIDTH.test(classes) && !FOCUS_STYLE.test(classes);
}

/** Every class attribute in rendered markup. */
function classLists(html: string): string[] {
  return [...html.matchAll(/class="([^"]*)"/g)].map((m) => m[1] ?? "");
}

describe("focus ring (design#274)", () => {
  test("the rule catches the 0.8.0 class string", () => {
    expect(
      ringCancelled(
        "outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hn-focus-ring"
      )
    ).toBe(true);
  });

  test("focusRing sets a solid style on focus-visible and keeps forced-colors working", () => {
    expect(ringCancelled(ui.focusRing)).toBe(false);
    const cls = ui.focusRing.split(" ");
    for (const c of [
      "outline-hidden",
      "focus-visible:outline-solid",
      "focus-visible:outline-2",
      "focus-visible:outline-offset-2",
      "focus-visible:outline-hn-focus-ring",
    ])
      expect(cls).toContain(c);
    expect(cls).not.toContain("outline-none");
  });

  test("Button, Input, Textarea, Checkbox and Switch carry the working ring", () => {
    const html = renderToStaticMarkup(
      <>
        <ui.Button>Speichern</ui.Button>
        <ui.Input aria-label="Name" />
        <ui.Textarea aria-label="Notiz" />
        <ui.Checkbox aria-label="Ja" />
        <ui.Switch aria-label="An" />
      </>
    );
    const lists = classLists(html).filter((c) => c.includes("focus-visible:outline-hn-focus-ring"));
    expect(lists.length).toBeGreaterThanOrEqual(5);
    for (const c of lists) expect(ringCancelled(c)).toBe(false);
  });

  test("no class string in src pairs outline-none or outline-hidden with a bare focus outline", () => {
    const bad: string[] = [];
    const walk = (dir: string) => {
      for (const e of readdirSync(dir, { withFileTypes: true })) {
        const p = join(dir, e.name);
        if (e.isDirectory()) walk(p);
        else if (/\.tsx?$/.test(e.name)) {
          const src = readFileSync(p, "utf8");
          for (const m of src.matchAll(/"([^"\n]*)"|`([^`]*)`/g)) {
            const s = m[1] ?? m[2] ?? "";
            if (ringCancelled(s)) bad.push(`${p.slice(ROOT.length + 1)}: ${s}`);
          }
        }
      }
    };
    walk(resolve(ROOT, "src"));
    expect(bad).toEqual([]);
  });

  test("Tailwind compiles the ring to a solid style, and outline-hidden to forced-colors", () => {
    const cache = resolve(ROOT, "node_modules/.cache");
    mkdirSync(cache, { recursive: true });
    const dir = mkdtempSync(join(cache, "hn-focus-ring-"));
    writeFileSync(join(dir, "probe.html"), `<button class="${ui.focusRing}"></button>`);
    writeFileSync(
      join(dir, "in.css"),
      '@import "tailwindcss/utilities" source(none);\n@source "./probe.html";\n'
    );
    const run = Bun.spawnSync(
      ["bunx", "@tailwindcss/cli", "-i", join(dir, "in.css"), "-o", join(dir, "out.css")],
      { cwd: ROOT }
    );
    expect(run.exitCode).toBe(0);
    const css = readFileSync(join(dir, "out.css"), "utf8");
    expect(css).toMatch(
      /\.focus-visible\\:outline-solid:focus-visible \{\s*--tw-outline-style: solid;\s*outline-style: solid;/
    );
    expect(css).toMatch(
      /\.outline-hidden \{[^}]*@media \(forced-colors: active\) \{\s*outline: 2px solid transparent;/
    );
  });
});

import { describe, expect, test } from "bun:test";
import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, relative, resolve } from "node:path";

// design#288: consumers import "@hansenexus/ui/source.css" instead of hand-writing an @source path
// into node_modules. Tailwind v4 skips a missing @source silently, so a hand-written path that only
// held in one install layout shipped no kit utilities in a hoisted Docker build (hn-monorepo#4015).
// The probe builds both layouts on disk and lets the Tailwind CLI resolve the import through the
// package's exports from an app two levels below the workspace root.

const ROOT = resolve(import.meta.dir, "..");
const pkg = JSON.parse(readFileSync(resolve(ROOT, "package.json"), "utf8"));
const KIT_CLASS = "bg-hn-action-accent";

/** A copy of the package as a consumer sees it: package.json, source.css and a dist file. */
function writePackage(dir: string) {
  mkdirSync(join(dir, "dist"), { recursive: true });
  copyFileSync(resolve(ROOT, "package.json"), join(dir, "package.json"));
  copyFileSync(resolve(ROOT, "source.css"), join(dir, "source.css"));
  // The real Button source stands in for the compiled module: it carries the kit's class strings.
  copyFileSync(resolve(ROOT, "src/button.tsx"), join(dir, "dist/button.js"));
}

function compile(layout: "isolated" | "hoisted"): string {
  const cache = resolve(ROOT, "node_modules/.cache");
  mkdirSync(cache, { recursive: true });
  const root = mkdtempSync(join(cache, `hn-source-css-${layout}-`));
  try {
    const app = join(root, "apps/web");
    mkdirSync(join(app, "src"), { recursive: true });
    // Without these the nearest package.json above the probe is this package's own, and the
    // resolver's self-reference would answer the import from packages/ui instead of node_modules.
    writeFileSync(join(root, "package.json"), '{ "name": "probe-root", "private": true }\n');
    writeFileSync(join(app, "package.json"), '{ "name": "probe-web", "private": true }\n');
    if (layout === "hoisted") {
      // bun install --linker hoisted, npm: one copy in the workspace root, none under the app.
      writePackage(join(root, "node_modules/@hansenexus/ui"));
    } else {
      // bun isolated, pnpm: the app's node_modules holds a symlink into the store.
      const store = join(root, "node_modules/.bun/@hansenexus+ui@0/node_modules/@hansenexus/ui");
      writePackage(store);
      const link = join(app, "node_modules/@hansenexus/ui");
      mkdirSync(dirname(link), { recursive: true });
      symlinkSync(relative(dirname(link), store), link, "dir");
    }
    // The token itself comes from @hansenexus/tokens in an app; a stand-in keeps the probe on the
    // scan alone. source(none) turns off auto-detection, so only the kit's @source can find it.
    writeFileSync(
      join(app, "src/app.css"),
      [
        '@import "tailwindcss/utilities" source(none);',
        '@import "@hansenexus/ui/source.css";',
        "@theme { --color-hn-action-accent: currentColor; }",
        "",
      ].join("\n")
    );
    const out = join(app, "out.css");
    const run = Bun.spawnSync(
      ["bunx", "@tailwindcss/cli", "-i", join(app, "src/app.css"), "-o", out],
      { cwd: ROOT }
    );
    expect(run.exitCode).toBe(0);
    return readFileSync(out, "utf8");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

describe("source.css (design#288)", () => {
  test("the package ships and exports it, and it points at ./dist relative to itself", () => {
    expect(pkg.files).toContain("source.css");
    expect(pkg.exports["./source.css"]).toBe("./source.css");
    const css = readFileSync(resolve(ROOT, "source.css"), "utf8");
    expect(css).toMatch(/^@source "\.\/dist";$/m);
  });

  for (const layout of ["isolated", "hoisted"] as const) {
    test(`Tailwind scanning through the import emits ${KIT_CLASS} (${layout} node_modules)`, () => {
      const css = compile(layout);
      expect(css).toContain(`.${KIT_CLASS} {`);
    });
  }

  test("without the import the probe emits nothing, so the scan is what finds the class", () => {
    const cache = resolve(ROOT, "node_modules/.cache");
    mkdirSync(cache, { recursive: true });
    const dir = mkdtempSync(join(cache, "hn-source-css-none-"));
    try {
      writeFileSync(
        join(dir, "app.css"),
        '@import "tailwindcss/utilities" source(none);\n@theme { --color-hn-action-accent: currentColor; }\n'
      );
      const run = Bun.spawnSync(
        ["bunx", "@tailwindcss/cli", "-i", join(dir, "app.css"), "-o", join(dir, "out.css")],
        { cwd: ROOT }
      );
      expect(run.exitCode).toBe(0);
      expect(readFileSync(join(dir, "out.css"), "utf8")).not.toContain(`.${KIT_CLASS} {`);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

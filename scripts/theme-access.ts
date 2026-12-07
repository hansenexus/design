// Who may install a theme pack (design#265). Client theme packs are for our own development
// only: they publish as private npm packages under the @hansenexus user scope
// (`publishConfig.access: "restricted"`). Only the packs listed in PUBLIC_THEME_PACKS are
// hansenexus products that publish public. Every other pack under themes/ is a client pack,
// so a new pack is private until someone adds it here on purpose.
//
//   bun scripts/theme-access.ts          check every pack; exit 1 on a mismatch
//   bun scripts/theme-access.ts <app>    check one pack and print its access (public|restricted)
//
// scripts/npm-publish.sh runs the one-pack form before it publishes an @hansenexus/theme-*
// package, so neither the release workflow nor a hand run of the script can put a client pack
// on public npm.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

export const PUBLIC_THEME_PACKS: readonly string[] = ["fachwerk"];

export type Access = "public" | "restricted";

export interface PackManifest {
  name?: string;
  publishConfig?: { access?: string; registry?: string };
}

/** The access a pack must publish with: public only for the listed products. */
export const expectedAccess = (app: string): Access =>
  PUBLIC_THEME_PACKS.includes(app) ? "public" : "restricted";

/** Problems with one pack's manifest; empty when it publishes with the access it must. */
export function checkPack(app: string, manifest: PackManifest): string[] {
  const want = expectedAccess(app);
  const have = manifest.publishConfig?.access;
  const errors: string[] = [];
  if (manifest.name !== `@hansenexus/theme-${app}`)
    errors.push(`themes/${app}: package is ${manifest.name}, not @hansenexus/theme-${app}`);
  if (have !== want) {
    const why =
      want === "restricted"
        ? "a client theme pack must never publish public (design#265)"
        : "a public theme pack must say so explicitly";
    errors.push(
      `themes/${app}: publishConfig.access is ${have ?? "unset"}, must be "${want}": ${why}`
    );
  }
  const registry = manifest.publishConfig?.registry;
  if (registry !== undefined && registry.replace(/\/$/, "") !== "https://registry.npmjs.org")
    errors.push(`themes/${app}: publishConfig.registry ${registry} is not registry.npmjs.org`);
  return errors;
}

export const themeApps = (root: string): string[] =>
  readdirSync(resolve(root, "themes"), { withFileTypes: true })
    .filter((d) => d.isDirectory() && existsSync(resolve(root, "themes", d.name, "package.json")))
    .map((d) => d.name)
    .sort();

const readManifest = (root: string, app: string): PackManifest =>
  JSON.parse(readFileSync(resolve(root, "themes", app, "package.json"), "utf8")) as PackManifest;

/** Every pack's problems, plus a public-list entry with no pack behind it. */
export function checkAll(root: string): string[] {
  const apps = themeApps(root);
  const stale = PUBLIC_THEME_PACKS.filter((app) => !apps.includes(app)).map(
    (app) => `PUBLIC_THEME_PACKS lists ${app}, but themes/${app}/package.json does not exist`
  );
  return [...stale, ...apps.flatMap((app) => checkPack(app, readManifest(root, app)))];
}

if (import.meta.main) {
  const root = resolve(import.meta.dir, "..");
  const app = process.argv[2];
  if (app !== undefined) {
    if (!/^[a-z0-9-]+$/.test(app) || !existsSync(resolve(root, "themes", app, "package.json"))) {
      console.error(`theme-access: no theme pack themes/${app}/package.json`);
      process.exit(1);
    }
    const errors = checkPack(app, readManifest(root, app));
    if (errors.length > 0) {
      for (const e of errors) console.error(`theme-access: ${e}`);
      process.exit(1);
    }
    console.log(expectedAccess(app));
  } else {
    const errors = checkAll(root);
    for (const e of errors) console.error(`theme-access: ${e}`);
    if (errors.length > 0) process.exit(1);
    console.log(`theme-access: ${themeApps(root).length} theme packs publish with their access`);
  }
}

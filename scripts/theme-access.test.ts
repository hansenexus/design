import { describe, expect, test } from "bun:test";
import { resolve } from "node:path";
import { checkAll, checkPack, expectedAccess, PUBLIC_THEME_PACKS, themeApps } from "./theme-access";

const ROOT = resolve(import.meta.dir, "..");

describe("theme pack access (design#265)", () => {
  test("the committed packs publish with their access: client packs restricted", () => {
    expect(checkAll(ROOT)).toEqual([]);
  });

  test("bargsten, lexilink and elbe-akustik are client packs, fachwerk stays public", () => {
    expect(expectedAccess("bargsten")).toBe("restricted");
    expect(expectedAccess("lexilink")).toBe("restricted");
    expect(expectedAccess("elbe-akustik")).toBe("restricted");
    expect(expectedAccess("fachwerk")).toBe("public");
    expect(themeApps(ROOT)).toEqual(
      expect.arrayContaining(["bargsten", "elbe-akustik", "fachwerk", "lexilink"])
    );
  });

  test("a pack nobody listed as public is a client pack", () => {
    expect(PUBLIC_THEME_PACKS).toEqual(["fachwerk"]);
    expect(expectedAccess("some-new-client")).toBe("restricted");
  });

  test("a client pack with access public fails", () => {
    const errors = checkPack("bargsten", {
      name: "@hansenexus/theme-bargsten",
      publishConfig: { access: "public" },
    });
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain("must never publish public");
  });

  test("a client pack without publishConfig fails", () => {
    expect(checkPack("bargsten", { name: "@hansenexus/theme-bargsten" })).toHaveLength(1);
  });

  test("a public pack must say public explicitly", () => {
    expect(
      checkPack("fachwerk", { name: "@hansenexus/theme-fachwerk", publishConfig: {} })
    ).toHaveLength(1);
    expect(
      checkPack("fachwerk", {
        name: "@hansenexus/theme-fachwerk",
        publishConfig: { access: "public" },
      })
    ).toEqual([]);
  });

  test("a registry other than npmjs fails, the wrong package name fails", () => {
    expect(
      checkPack("bargsten", {
        name: "@hansenexus/theme-bargsten",
        publishConfig: { access: "restricted", registry: "https://npm.example.com" },
      })
    ).toHaveLength(1);
    expect(
      checkPack("bargsten", {
        name: "@hansenexus/theme-other",
        publishConfig: { access: "restricted" },
      })
    ).toHaveLength(1);
  });

  test("the CLI prints the access and refuses a public client pack", () => {
    const run = (app: string) =>
      Bun.spawnSync(["bun", resolve(ROOT, "scripts/theme-access.ts"), app], { cwd: ROOT });
    const client = run("bargsten");
    expect(client.exitCode).toBe(0);
    expect(client.stdout.toString().trim()).toBe("restricted");
    const product = run("fachwerk");
    expect(product.exitCode).toBe(0);
    expect(product.stdout.toString().trim()).toBe("public");
    expect(run("no-such-pack").exitCode).toBe(1);
  });
});

import { describe, expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { ITEM_SCENES } from "../gallery/levels";
import registry from "../registry.json";
import * as ui from "../src";
import { BETA_COPY, BetaBadge, BetaBanner } from "../src";

function parse(html: string): HTMLElement {
  const host = document.createElement("div");
  host.innerHTML = html;
  const el = host.firstElementChild;
  if (!(el instanceof HTMLElement)) throw new Error("nothing rendered");
  return el;
}

describe("beta-badge", () => {
  test("is exported, a molecule in the registry and shown in the layout scene", () => {
    expect(typeof ui.BetaBadge).toBe("function");
    expect(typeof ui.BetaBanner).toBe("function");
    const item = registry.items.find((i) => i.name === "beta-badge");
    expect(item?.meta).toEqual({ level: "molecule" });
    expect(item?.files?.map((f) => f.path)).toEqual(["src/beta-badge.tsx"]);
    expect(ITEM_SCENES["beta-badge"]).toBe("layout");
  });

  test("BetaBadge is an img named by its label, with the label as tooltip and sr-only text", () => {
    const badge = parse(renderToStaticMarkup(<BetaBadge />));
    expect(badge.getAttribute("role")).toBe("img");
    expect(badge.getAttribute("aria-label")).toBe("Beta");
    expect(badge.getAttribute("title")).toBe("Beta");
    expect(badge.querySelector(".sr-only")?.textContent).toBe("Beta");
    expect(badge.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true");
  });

  test("BetaBadge takes its label from the prop, and span props and classes pass through", () => {
    const badge = parse(
      renderToStaticMarkup(<BetaBadge label="Preview" id="b" className="ml-2" />)
    );
    expect(badge.getAttribute("aria-label")).toBe("Preview");
    expect(badge.getAttribute("title")).toBe("Preview");
    expect(badge.querySelector(".sr-only")?.textContent).toBe("Preview");
    expect(badge.id).toBe("b");
    expect(badge.className).toContain("ml-2");
  });

  test("BetaBadge sits on the status tokens, never on a raw palette colour", () => {
    const badge = parse(renderToStaticMarkup(<BetaBadge />));
    expect(badge.dataset.tone).toBe("warning");
    expect(badge.className).toContain("text-hn-status-warn");
    expect(badge.className).toContain("bg-hn-status-warn/15");
    expect(badge.className).not.toMatch(/amber|yellow|orange/);
  });

  test("BetaBanner is a polite status with the default title and description", () => {
    const banner = parse(renderToStaticMarkup(<BetaBanner />));
    expect(banner.getAttribute("role")).toBe("status");
    expect(banner.dataset.tone).toBe("warning");
    expect(banner.textContent).toContain(BETA_COPY.en.title);
    expect(banner.textContent).toContain(BETA_COPY.en.description);
    expect(banner.className).not.toMatch(/amber|yellow|orange/);
  });

  test("BetaBanner strings follow the locale and every one can be overridden", () => {
    const de = parse(renderToStaticMarkup(<BetaBanner locale="de" />));
    expect(de.textContent).toContain("Beta-Funktion");
    expect(de.textContent).toContain(BETA_COPY.de.description);
    const own = parse(
      renderToStaticMarkup(
        <BetaBanner title="Early access" description="Tell us what breaks." className="mb-4" />
      )
    );
    expect(own.textContent).toContain("Early access");
    expect(own.textContent).toContain("Tell us what breaks.");
    expect(own.textContent).not.toContain(BETA_COPY.en.title);
    expect(own.className).toContain("mb-4");
  });
});

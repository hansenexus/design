import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { ITEM_SCENES } from "../gallery/levels";
import pkg from "../package.json";
import registry from "../registry.json";
import * as ui from "../src";
import { focusRing } from "../src";
import { ChatMarkdown, chatLinkFocusRing, chatMarkdownClass } from "../src/markdown";

const ROOT = resolve(import.meta.dir, "..");

function render(markdown: string, className?: string): HTMLElement {
  const host = document.createElement("div");
  host.innerHTML = renderToStaticMarkup(
    <ChatMarkdown className={className}>{markdown}</ChatMarkdown>
  );
  const el = host.firstElementChild;
  if (!(el instanceof HTMLElement)) throw new Error("nothing rendered");
  return el;
}

const classes = (el: Element) => (el.getAttribute("class") ?? "").split(/\s+/);

describe("chat-markdown", () => {
  test("ships on its own entry, not the core, as an atom with react-markdown and remark-gfm", () => {
    expect(typeof ChatMarkdown).toBe("function");
    expect("ChatMarkdown" in ui).toBe(false);
    expect(pkg.exports["./markdown"]).toEqual({
      types: "./dist/markdown/index.d.ts",
      import: "./dist/markdown/index.js",
    });
    expect(pkg.peerDependenciesMeta["react-markdown"]).toEqual({ optional: true });
    expect(pkg.peerDependenciesMeta["remark-gfm"]).toEqual({ optional: true });
    const item = registry.items.find((i) => i.name === "chat-markdown");
    expect(item?.meta).toEqual({ level: "atom" });
    expect(item?.dependencies).toEqual(["react-markdown", "remark-gfm"]);
    expect(item?.files?.map((f) => f.path)).toEqual(["src/chat-markdown.tsx"]);
    expect(ITEM_SCENES["chat-markdown"]).toBe("chat-markdown");
  });

  test("the core entry never imports react-markdown or remark-gfm", () => {
    const index = readFileSync(resolve(ROOT, "src/index.ts"), "utf8");
    expect(index).not.toContain("chat-markdown");
    expect(index).not.toContain("./markdown");
  });

  test("inherits the bubble's text colour: text-inherit, no prose, no colour of its own", () => {
    const root = render("Hallo **Welt**");
    const cls = classes(root);
    expect(cls).toContain("text-inherit");
    expect(cls.some((c) => c.includes("prose"))).toBe(false);
    expect(cls.some((c) => /^text-hn-/.test(c))).toBe(false);
    expect(root.querySelector("strong")?.textContent).toBe("Welt");
  });

  test("sets the tight chat rhythm from the old kit", () => {
    const cls = classes(render("x"));
    for (const c of [
      "leading-snug",
      "[&_p]:my-1",
      "[&_ul]:my-1",
      "[&_ol]:my-1",
      "[&_li]:my-0.5",
      "[&_ul]:list-disc",
      "[&_ul]:pl-5",
      "[&_ol]:list-decimal",
      "[&_ol]:pl-5",
      "[&_h1]:text-base",
      "[&_h1]:font-semibold",
      "[&_h2]:text-sm",
      "[&_h2]:font-semibold",
      "[&_h3]:text-sm",
      "[&_h3]:font-semibold",
      "[&>*:first-child]:mt-0",
      "[&>*:last-child]:mb-0",
    ])
      expect(cls).toContain(c);
  });

  test("appends a caller's className", () => {
    expect(classes(render("x", "mt-2"))).toContain("mt-2");
    expect(chatMarkdownClass).not.toContain("mt-2");
  });

  test("renders bullet and numbered lists", () => {
    const root = render("- eins\n- zwei\n\n1. erst\n2. dann\n3. zuletzt");
    expect(root.querySelectorAll("ul > li")).toHaveLength(2);
    expect(root.querySelectorAll("ol > li")).toHaveLength(3);
    expect(root.querySelector("ol li")?.textContent).toBe("erst");
  });

  test("renders headings h1 to h3", () => {
    const root = render("# Eins\n\n## Zwei\n\n### Drei");
    expect(root.querySelector("h1")?.textContent).toBe("Eins");
    expect(root.querySelector("h2")?.textContent).toBe("Zwei");
    expect(root.querySelector("h3")?.textContent).toBe("Drei");
  });

  test("links open a new tab with rel noopener noreferrer and a ring in the text colour", () => {
    const root = render("[Anfahrt](https://example.com/anfahrt) und https://example.com/preise");
    const links = [...root.querySelectorAll("a")];
    expect(links).toHaveLength(2);
    for (const a of links) {
      expect(a.getAttribute("target")).toBe("_blank");
      expect(a.getAttribute("rel")).toBe("noopener noreferrer");
      for (const c of chatLinkFocusRing.split(" ")) expect(classes(a)).toContain(c);
      expect(a.hasAttribute("node")).toBe(false);
    }
    expect(links[0]?.getAttribute("href")).toBe("https://example.com/anfahrt");
    expect(links[1]?.getAttribute("href")).toBe("https://example.com/preise");
  });

  test("the link ring is the kit ring (design#274) with currentColor for the token", () => {
    // focus.ring matches the primary action fill, so a primary bubble would hide the kit ring.
    const kit = focusRing.split(" ");
    const chat = chatLinkFocusRing.split(" ");
    expect(chat.filter((c) => !kit.includes(c))).toEqual(["focus-visible:outline-current"]);
    expect(kit.filter((c) => !chat.includes(c))).toEqual(["focus-visible:outline-hn-focus-ring"]);
    expect(chat).toContain("focus-visible:outline-solid");
  });

  test("renders GFM tables with the old kit's cell borders", () => {
    const root = render("| A | B |\n| --- | --- |\n| 1 | 2 |");
    const table = root.querySelector("table");
    expect(table?.parentElement?.getAttribute("class")).toContain("overflow-x-auto");
    expect(classes(root.querySelector("th") as Element)).toContain("border-current/20");
    expect(root.querySelectorAll("td")).toHaveLength(2);
    expect(table?.hasAttribute("node")).toBe(false);
  });

  test("renders no raw HTML: tags stay text, no script, no inline handlers", () => {
    const root = render(
      '<script>alert("x")</script>\n\n<img src=x onerror="alert(1)"> <b>fett</b> <a href="https://evil.example">x</a>'
    );
    expect(root.querySelector("script")).toBeNull();
    expect(root.querySelector("img")).toBeNull();
    expect(root.querySelector("b")).toBeNull();
    expect(root.querySelector("a")).toBeNull();
    expect(root.querySelector("[onerror]")).toBeNull();
    expect(root.textContent).toContain('<script>alert("x")</script>');
  });

  test("drops javascript: and data: link targets", () => {
    const root = render("[a](javascript:alert(1)) [b](data:text/html,<b>x</b>)");
    for (const a of root.querySelectorAll("a")) {
      const href = a.getAttribute("href") ?? "";
      expect(href).not.toMatch(/^(javascript|data):/i);
    }
  });
});

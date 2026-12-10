// hansenexus/design#273: Avatar takes a custom fallback node and its own fallback classes. Static
// markup for the props, and happy-dom (tests/dom.ts, the bunfig.toml preload) with a stub Image
// for the load-failure path, since Radix probes the src with `new window.Image()`.
import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { Avatar, initials } from "../src";

const Icon = () => <svg data-testid="help-icon" aria-hidden="true" />;

describe("Avatar fallback (static)", () => {
  test("initials stay the default fallback, in the default ink", () => {
    const html = renderToStaticMarkup(<Avatar name="Ada Lovelace" />);
    expect(html).toMatch(/<span aria-hidden="true"[^>]*>AL<\/span>/);
    expect(html).toContain("text-hn-ink-body");
    expect(html).toContain('aria-label="Ada Lovelace"');
    expect(html).toContain("width:32px");
    expect(initials("grace hopper")).toBe("GH");
  });

  test("a fallback node replaces the initials; the name stays the accessible name", () => {
    const html = renderToStaticMarkup(<Avatar name="Frage" fallback={<Icon />} />);
    expect(html).toContain('data-testid="help-icon"');
    expect(html).not.toContain(">F</span>");
    expect(html).toContain('role="img"');
    expect(html).toContain('aria-label="Frage"');
    expect(html).toMatch(/<span aria-hidden="true"[^>]*><svg data-testid="help-icon"/);
  });

  test("fallbackClassName lands on the fallback layer and replaces the default ink", () => {
    const cls =
      "bg-hn-surface-tint group-hover:bg-hn-action-primary group-hover:text-hn-action-primary-ink";
    const html = renderToStaticMarkup(
      <Avatar name="Frage" fallback={<Icon />} fallbackClassName={cls} className="ml-2" />
    );
    const fallback = html.match(/<span aria-hidden="true" class="([^"]*)"/)?.[1] ?? "";
    expect(fallback).toContain(cls);
    expect(fallback).toContain("size-full");
    expect(fallback).not.toContain("text-hn-ink-body");
    const root = html.match(/<span role="img"[^>]*class="([^"]*)"/)?.[1] ?? "";
    expect(root).toContain("ml-2");
    expect(root).not.toContain("group-hover");
  });

  test("a px size sets the diameter and picks the nearest type step at or below", () => {
    const html = renderToStaticMarkup(<Avatar name="Ada Lovelace" size={36} />);
    expect(html).toContain("width:36px");
    expect(html).toContain("height:36px");
    expect(html).toContain('data-size="36"');
    expect(html).toContain("text-[12.5px]");
    expect(renderToStaticMarkup(<Avatar name="A" size={20} />)).toContain("text-[10px]");
    expect(renderToStaticMarkup(<Avatar name="A" size={56} />)).toContain("text-base");
  });
});

describe("Avatar fallback (dom)", () => {
  let container: HTMLElement;
  let root: Root;
  const RealImage = window.Image;

  /** An Image that fails (or loads) as soon as its src is set, like a 404 (or a hit). */
  function stubImage(outcome: "load" | "error") {
    class StubImage extends EventTarget {
      complete = false;
      naturalWidth = 0;
      crossOrigin: string | null = null;
      referrerPolicy = "";
      set src(_value: string) {
        queueMicrotask(() => {
          if (outcome === "load") this.naturalWidth = 64;
          this.complete = true;
          this.dispatchEvent(new Event(outcome));
        });
      }
    }
    (window as unknown as { Image: unknown }).Image = StubImage;
  }

  beforeEach(() => {
    container = document.createElement("div");
    document.body.append(container);
    root = createRoot(container);
  });
  afterEach(() => {
    act(() => root.unmount());
    container.remove();
    (window as unknown as { Image: unknown }).Image = RealImage;
  });

  test("an image that fails to load falls back to the custom node", async () => {
    stubImage("error");
    await act(async () => {
      root.render(<Avatar name="Hilfe" src="/missing.png" fallback={<Icon />} />);
    });
    await act(async () => {
      await Promise.resolve();
    });
    expect(container.querySelector("img")).toBeNull();
    expect(container.querySelector('[data-testid="help-icon"]')).not.toBeNull();
  });

  test("an image that fails to load falls back to the initials by default", async () => {
    stubImage("error");
    await act(async () => {
      root.render(<Avatar name="Ada Lovelace" src="/missing.png" />);
    });
    await act(async () => {
      await Promise.resolve();
    });
    expect(container.querySelector("img")).toBeNull();
    expect(container.textContent).toBe("AL");
  });

  test("an image that loads replaces the fallback", async () => {
    stubImage("load");
    await act(async () => {
      root.render(<Avatar name="Hilfe" src="/ok.png" fallback={<Icon />} />);
    });
    await act(async () => {
      await Promise.resolve();
    });
    expect(container.querySelector("img")?.getAttribute("src")).toBe("/ok.png");
    expect(container.querySelector('[data-testid="help-icon"]')).toBeNull();
  });
});

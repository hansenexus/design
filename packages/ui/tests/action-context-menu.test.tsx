// hansenexus/design#275: ActionContextMenu on the kit ContextMenu and AlertDialog, rendered for
// real in happy-dom (tests/dom.ts, the bunfig.toml preload), since Radix portals the menu and the
// dialog. A contextmenu event on the target opens the menu.
import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { ITEM_SCENES } from "../gallery/levels";
import { loadRegistry } from "../scripts/registry";
import {
  ACTION_CONTEXT_MENU_SLOTS,
  ActionContextMenu,
  type ActionContextMenuClassNames,
  type ActionContextMenuProps,
  type ActionEntry,
  type ActionGroup,
  type ActionItem,
  matchesShortcut,
  shortcutActions,
  useActionShortcuts,
} from "../src";

let container: HTMLElement;
let root: Root;

beforeEach(() => {
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

const target = () => document.querySelector<HTMLElement>("[data-testid=target]");
const row = (id: string) => document.querySelector<HTMLElement>(`[data-action="${id}"]`);
const button = (name: string) =>
  [...document.querySelectorAll("button")].find((b) => b.textContent === name);
const dialog = () => document.querySelector('[role="alertdialog"]');

async function openMenu() {
  await act(async () => {
    target()?.dispatchEvent(
      new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: 10, clientY: 10 })
    );
  });
}

async function select(el: HTMLElement | null) {
  await act(async () => {
    el?.click();
  });
}

function Menu({ actions }: { actions: ActionEntry[] }) {
  return (
    <ActionContextMenu actions={actions}>
      <div data-testid="target">kran-04</div>
    </ActionContextMenu>
  );
}

describe("ActionContextMenu", () => {
  test("opens on right-click with one row per visible action and the shortcut hint", async () => {
    act(() =>
      root.render(
        <Menu
          actions={[
            {
              id: "terminal",
              label: "Open terminal",
              shortcut: { key: "t", meta: true, display: "⌘T" },
              handler: () => {},
            },
            "separator",
            { id: "restart", label: "Restart", handler: () => {} },
          ]}
        />
      )
    );
    await openMenu();
    expect(document.querySelector('[role="menu"]')).not.toBeNull();
    expect(row("terminal")?.textContent).toBe("Open terminal⌘T");
    expect(document.querySelectorAll('[role="separator"]')).toHaveLength(1);
    expect(row("restart")).not.toBeNull();
  });

  test("a plain action runs its handler on select", async () => {
    let ran = 0;
    act(() =>
      root.render(
        <Menu
          actions={[
            {
              id: "restart",
              label: "Restart",
              handler: () => {
                ran++;
              },
            },
          ]}
        />
      )
    );
    await openMenu();
    await select(row("restart"));
    expect(ran).toBe(1);
    expect(dialog()).toBeNull();
  });

  test("hidden items, and hidden sub-menu items, are skipped", async () => {
    act(() =>
      root.render(
        <Menu
          actions={[
            { id: "shown", label: "Shown", handler: () => {} },
            { id: "secret", label: "Secret", hidden: true, handler: () => {} },
          ]}
        />
      )
    );
    await openMenu();
    expect(row("shown")).not.toBeNull();
    expect(row("secret")).toBeNull();
    expect(document.body.textContent).not.toContain("Secret");
  });

  test("destructive items take the danger row; disabled items are disabled", async () => {
    act(() =>
      root.render(
        <Menu
          actions={[
            { id: "delete", label: "Delete", destructive: true, handler: () => {} },
            { id: "rotate", label: "Rotate", disabled: true, handler: () => {} },
            { id: "open", label: "Open", handler: () => {} },
          ]}
        />
      )
    );
    await openMenu();
    expect(row("delete")?.getAttribute("data-variant")).toBe("danger");
    expect(row("delete")?.className).toContain("text-hn-status-crit");
    expect(row("open")?.getAttribute("data-variant")).toBe("default");
    expect(row("rotate")?.hasAttribute("data-disabled")).toBe(true);
  });

  test("children render as a sub-menu that opens and runs its items", async () => {
    const moved: string[] = [];
    const quays: ActionGroup = [3, 4].map((q) => ({
      id: `quay-${q}`,
      label: `Quay ${q}`,
      handler: () => {
        moved.push(`quay-${q}`);
      },
    }));
    quays.push({ id: "quay-9", label: "Quay 9", hidden: true, handler: () => {} });
    act(() =>
      root.render(
        <Menu
          actions={[{ id: "move", label: "Move to quay", children: quays, handler: () => {} }]}
        />
      )
    );
    await openMenu();
    const trigger = row("move");
    expect(trigger?.getAttribute("aria-haspopup")).toBe("menu");
    act(() => {
      trigger?.focus();
      trigger?.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    });
    expect(trigger?.getAttribute("data-state")).toBe("open");
    expect(row("quay-3")).not.toBeNull();
    expect(row("quay-9")).toBeNull();
    await select(row("quay-4"));
    expect(moved).toEqual(["quay-4"]);
  });

  describe("confirm", () => {
    async function render(destructive: boolean, onRun: () => void) {
      act(() =>
        root.render(
          <Menu
            actions={[
              {
                id: "remove",
                label: "Remove",
                destructive,
                handler: onRun,
                confirm: {
                  title: "Remove kran-04?",
                  description: "Its pods move.",
                  confirmLabel: "Remove kran-04",
                  cancelLabel: "Keep it",
                },
              },
            ]}
          />
        )
      );
      await openMenu();
      await select(row("remove"));
    }

    test("asks before the handler runs, and runs it on confirm", async () => {
      let ran = 0;
      await render(true, () => {
        ran++;
      });
      expect(ran).toBe(0);
      const el = dialog();
      expect(el?.querySelector("h2")?.textContent).toBe("Remove kran-04?");
      expect(el?.textContent).toContain("Its pods move.");
      act(() => button("Remove kran-04")?.click());
      expect(ran).toBe(1);
      expect(dialog()).toBeNull();
    });

    test("cancel closes without running the handler", async () => {
      let ran = 0;
      await render(true, () => {
        ran++;
      });
      act(() => button("Keep it")?.click());
      expect(ran).toBe(0);
      expect(dialog()).toBeNull();
    });

    test("a destructive item asks in the destructive tone with a danger action", async () => {
      await render(true, () => {});
      expect(dialog()?.getAttribute("data-tone")).toBe("destructive");
      expect(button("Remove kran-04")?.getAttribute("data-variant")).toBe("danger");
    });

    test("a plain item asks in the neutral tone with a primary action", async () => {
      await render(false, () => {});
      expect(dialog()?.getAttribute("data-tone")).toBe("neutral");
      expect(button("Remove kran-04")?.getAttribute("data-variant")).toBe("primary");
    });

    test("default labels and a visible focus outline on both buttons (design#274)", async () => {
      act(() =>
        root.render(
          <Menu
            actions={[
              {
                id: "x",
                label: "X",
                handler: () => {},
                confirm: { title: "Sure?", description: "Really." },
              },
            ]}
          />
        )
      );
      await openMenu();
      await select(row("x"));
      for (const name of ["Cancel", "Confirm"]) {
        const b = button(name);
        expect(b?.className).toContain("focus-visible:outline-solid");
        expect(b?.className).toContain("focus-visible:outline-hn-focus-ring");
      }
      expect(document.activeElement?.textContent).toBe("Cancel");
    });
  });
});

describe("styling hooks (design#281)", () => {
  const icon = ({ className }: { className?: string }) => (
    <svg data-testid="icon" className={className} />
  );
  const actions: ActionEntry[] = [
    {
      id: "terminal",
      label: "Open terminal",
      icon,
      shortcut: { key: "t", meta: true, display: "⌘T" },
      handler: () => {},
    },
    "separator",
    {
      id: "move",
      label: "Move to quay",
      icon,
      handler: () => {},
      children: [{ id: "quay-3", label: "Quay 3", handler: () => {} }],
    },
    {
      id: "remove",
      label: "Remove",
      destructive: true,
      handler: () => {},
      confirm: { title: "Remove kran-04?", description: "Its pods move." },
    },
  ];
  const classNames: Required<ActionContextMenuClassNames> = {
    content: "x-content",
    subContent: "x-sub-content",
    item: "x-item",
    subTrigger: "x-sub-trigger",
    icon: "x-icon",
    shortcut: "x-shortcut",
    separator: "x-separator",
    confirm: "x-confirm",
    confirmHeader: "x-confirm-header",
    confirmTitle: "x-confirm-title",
    confirmDescription: "x-confirm-description",
    confirmFooter: "x-confirm-footer",
    confirmCancel: "x-confirm-cancel",
    confirmAction: "x-confirm-action",
  };
  const slot = (name: string) => document.querySelectorAll(`[data-slot="${name}"]`);

  function Styled(props: Partial<ActionContextMenuProps>) {
    return (
      <ActionContextMenu actions={actions} {...props}>
        <div data-testid="target">kran-04</div>
      </ActionContextMenu>
    );
  }

  async function openSub() {
    const trigger = row("move");
    await act(async () => {
      trigger?.focus();
      trigger?.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
    });
  }

  test("every part carries its stable data-slot", async () => {
    act(() => root.render(<Styled />));
    await openMenu();
    await openSub();
    const S = ACTION_CONTEXT_MENU_SLOTS;
    expect(slot(S.content)).toHaveLength(1);
    expect(slot(S.content)[0]?.getAttribute("role")).toBe("menu");
    expect(slot(S.subContent)).toHaveLength(1);
    expect(slot(S.subContent)[0]?.getAttribute("role")).toBe("menu");
    expect(slot(S.subContent)[0]?.textContent).toBe("Quay 3");
    expect([...slot(S.item)].map((el) => el.getAttribute("data-action"))).toEqual([
      "terminal",
      "remove",
      "quay-3",
    ]);
    expect([...slot(S.subTrigger)].map((el) => el.getAttribute("data-action"))).toEqual(["move"]);
    expect(slot(S.shortcut)[0]?.textContent).toBe("⌘T");
    expect(slot(S.separator)).toHaveLength(1);

    await select(row("remove"));
    expect(slot(S.confirm)[0]?.getAttribute("role")).toBe("alertdialog");
    expect(slot(S.confirm)[0]?.getAttribute("data-tone")).toBe("destructive");
    expect(slot(S.confirmHeader)[0]?.querySelector("[data-mark]")).not.toBeNull();
    expect(slot(S.confirmTitle)[0]?.textContent).toBe("Remove kran-04?");
    expect(slot(S.confirmDescription)[0]?.textContent).toBe("Its pods move.");
    expect(slot(S.confirmFooter)).toHaveLength(1);
    expect(slot(S.confirmCancel)[0]?.textContent).toBe("Cancel");
    expect(slot(S.confirmAction)[0]?.textContent).toBe("Confirm");
  });

  test("classNames lands on each part, after the kit's own classes", async () => {
    act(() => root.render(<Styled classNames={classNames} />));
    await openMenu();
    await openSub();
    const S = ACTION_CONTEXT_MENU_SLOTS;
    const cls = (name: string) => slot(name)[0]?.className ?? "";
    expect(cls(S.content)).toContain("w-56");
    expect(cls(S.content).endsWith("x-content")).toBe(true);
    expect(cls(S.subContent)).toContain("x-sub-content");
    for (const el of slot(S.item)) expect(el.className).toContain("x-item");
    expect(row("remove")?.className).toContain("text-hn-status-crit");
    expect(cls(S.subTrigger)).toContain("x-sub-trigger");
    expect(cls(S.subTrigger)).not.toContain("x-item");
    expect(cls(S.shortcut)).toContain("x-shortcut");
    expect(cls(S.separator)).toContain("x-separator");
    const icons = [...document.querySelectorAll("[data-testid=icon]")];
    expect(icons).toHaveLength(2);
    for (const el of icons) expect(el.getAttribute("class")).toBe("shrink-0 x-icon");

    await select(row("remove"));
    for (const part of [
      "confirm",
      "confirmHeader",
      "confirmTitle",
      "confirmDescription",
      "confirmFooter",
      "confirmCancel",
      "confirmAction",
    ] as const) {
      expect(cls(S[part])).toContain(classNames[part]);
    }
    // A caller class on the buttons keeps the visible focus outline (design#274).
    for (const part of ["confirmCancel", "confirmAction"] as const) {
      expect(cls(S[part])).toContain("focus-visible:outline-solid");
      expect(cls(S[part])).toContain("focus-visible:outline-hn-focus-ring");
    }
  });

  test("without classNames the parts keep only the kit classes", async () => {
    act(() => root.render(<Styled />));
    await openMenu();
    for (const el of document.querySelectorAll("[class]")) {
      const tokens = (el.getAttribute("class") ?? "").split(" ");
      expect(tokens.filter((t) => t.startsWith("x-") || t === "undefined")).toEqual([]);
    }
    expect(slot(ACTION_CONTEXT_MENU_SLOTS.content)[0]?.className.endsWith(" w-56")).toBe(true);
    const icon = document.querySelector("[data-testid=icon]");
    expect(icon?.getAttribute("class")).toBe("shrink-0");
  });

  describe("sub-menu offsets", () => {
    // happy-dom lays nothing out: give the viewport a size and the trigger a box, then read the
    // sub-menu's position off the Radix popper wrapper's transform.
    beforeEach(() => {
      for (const [k, v] of [
        ["clientWidth", 1024],
        ["clientHeight", 768],
      ] as const) {
        Object.defineProperty(document.documentElement, k, { configurable: true, value: v });
      }
    });
    afterEach(() => {
      for (const k of ["clientWidth", "clientHeight"]) {
        Reflect.deleteProperty(document.documentElement, k);
      }
    });

    async function subTransform(props: Partial<ActionContextMenuProps>) {
      act(() => root.render(<Styled {...props} />));
      await openMenu();
      const trigger = row("move");
      if (!trigger) throw new Error("no sub-menu trigger");
      trigger.getBoundingClientRect = () =>
        DOMRect.fromRect({ x: 100, y: 100, width: 200, height: 30 });
      await openSub();
      const sub = slot(ACTION_CONTEXT_MENU_SLOTS.subContent)[0];
      return (sub?.parentElement as HTMLElement | null)?.style.transform;
    }

    test("default: 4 px off the parent, as the kit ContextMenuSubContent", async () => {
      expect(await subTransform({})).toMatch(/^translate\(304px, /);
    });

    test("subSideOffset and subAlignOffset reach the sub-menu", async () => {
      expect(await subTransform({ subSideOffset: 12, subAlignOffset: 7 })).toBe(
        "translate(312px, 107px)"
      );
    });
  });
});

describe("shortcuts", () => {
  const key = (init: KeyboardEventInit, on: EventTarget = window) => {
    const event = new KeyboardEvent("keydown", { bubbles: true, cancelable: true, ...init });
    act(() => {
      on.dispatchEvent(event);
    });
    return event;
  };

  function Bound({
    actions,
    enabled = true,
    onConfirmRequest,
  }: {
    actions: ActionEntry[];
    enabled?: boolean;
    onConfirmRequest?: (item: ActionItem) => void;
  }) {
    useActionShortcuts(actions, enabled, onConfirmRequest);
    return <input data-testid="field" />;
  }

  test("matchesShortcut wants the exact modifiers; meta matches ⌘ or Ctrl", async () => {
    const s = { key: "d", meta: true, display: "⌘D" };
    expect(matchesShortcut(new KeyboardEvent("keydown", { key: "d", metaKey: true }), s)).toBe(
      true
    );
    expect(matchesShortcut(new KeyboardEvent("keydown", { key: "D", ctrlKey: true }), s)).toBe(
      true
    );
    expect(matchesShortcut(new KeyboardEvent("keydown", { key: "d" }), s)).toBe(false);
    expect(
      matchesShortcut(new KeyboardEvent("keydown", { key: "d", metaKey: true, shiftKey: true }), s)
    ).toBe(false);
  });

  test("shortcutActions takes visible, enabled items with a shortcut, sub-menus included", async () => {
    const sc = (k: string) => ({ key: k, display: k });
    const list: ActionEntry[] = [
      { id: "a", label: "A", shortcut: sc("a"), handler: () => {} },
      "separator",
      { id: "b", label: "B", shortcut: sc("b"), hidden: true, handler: () => {} },
      { id: "c", label: "C", shortcut: sc("c"), disabled: true, handler: () => {} },
      {
        id: "sub",
        label: "Sub",
        handler: () => {},
        children: [{ id: "d", label: "D", shortcut: sc("d"), handler: () => {} }],
      },
    ];
    expect(shortcutActions(list).map((i) => i.id)).toEqual(["a", "d"]);
  });

  test("a bound key runs the handler while enabled, and not once disabled", async () => {
    let ran = 0;
    const actions: ActionEntry[] = [
      {
        id: "dup",
        label: "Duplicate",
        shortcut: { key: "d", meta: true, display: "⌘D" },
        handler: () => {
          ran++;
        },
      },
    ];
    act(() => root.render(<Bound actions={actions} />));
    const event = key({ key: "d", metaKey: true });
    expect(ran).toBe(1);
    expect(event.defaultPrevented).toBe(true);
    key({ key: "d" });
    expect(ran).toBe(1);
    act(() => root.render(<Bound actions={actions} enabled={false} />));
    key({ key: "d", metaKey: true });
    expect(ran).toBe(1);
  });

  test("keys typed into a field are left alone", async () => {
    let ran = 0;
    act(() =>
      root.render(
        <Bound
          actions={[
            {
              id: "del",
              label: "Delete",
              shortcut: { key: "Backspace", display: "⌫" },
              handler: () => {
                ran++;
              },
            },
          ]}
        />
      )
    );
    const field = document.querySelector("[data-testid=field]");
    if (!field) throw new Error("no field");
    key({ key: "Backspace" }, field);
    expect(ran).toBe(0);
    key({ key: "Backspace" });
    expect(ran).toBe(1);
  });

  test("a confirm item goes to onConfirmRequest, and is not bound without one", async () => {
    let ran = 0;
    const asked: string[] = [];
    const actions: ActionEntry[] = [
      {
        id: "remove",
        label: "Remove",
        shortcut: { key: "Backspace", meta: true, display: "⌘⌫" },
        confirm: { title: "Remove?", description: "Gone." },
        handler: () => {
          ran++;
        },
      },
    ];
    act(() => root.render(<Bound actions={actions} onConfirmRequest={(i) => asked.push(i.id)} />));
    key({ key: "Backspace", metaKey: true });
    expect(asked).toEqual(["remove"]);
    expect(ran).toBe(0);
    act(() => root.render(<Bound actions={actions} />));
    const event = key({ key: "Backspace", metaKey: true });
    expect(ran).toBe(0);
    expect(event.defaultPrevented).toBe(false);
  });
});

test("a registry organism with its own gallery scene", async () => {
  const item = loadRegistry().items.find((i) => i.name === "action-context-menu");
  expect(item?.meta?.level).toBe("organism");
  expect(item?.files?.map((f) => f.path)).toEqual(["src/action-context-menu.tsx"]);
  expect(ITEM_SCENES["action-context-menu"]).toBe("action-context-menu");
});

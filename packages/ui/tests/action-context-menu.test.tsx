// hansenexus/design#275: ActionContextMenu on the kit ContextMenu and AlertDialog, rendered for
// real in happy-dom (tests/dom.ts, the bunfig.toml preload), since Radix portals the menu and the
// dialog. A contextmenu event on the target opens the menu.
import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { ITEM_SCENES } from "../gallery/levels";
import { loadRegistry } from "../scripts/registry";
import {
  ACTION_FOCUS_STYLE,
  ActionContextMenu,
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
        expect(b?.className).toContain(ACTION_FOCUS_STYLE);
        expect(b?.className).toContain("focus-visible:outline-hn-focus-ring");
      }
      expect(document.activeElement?.textContent).toBe("Cancel");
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

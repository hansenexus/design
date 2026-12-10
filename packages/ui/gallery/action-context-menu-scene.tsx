// The action-context-menu scene (hansenexus/design#275): the kit ActionContextMenu over a machine
// card. Right-click, long-press, or focus the card and press Shift+F10: a row with an icon and a
// shortcut hint, a sub-menu, a disabled row, a separator, a danger row that asks before it acts,
// and a hidden row that never shows. The shortcuts are bound while the card holds focus
// (useActionShortcuts), the same list driving menu and keys. "Last action" logs what ran, so a
// cancelled confirmation visibly runs nothing.
// The second card shows the styling hooks (design#281): `classNames` per part, the stable
// `data-slot` names, and `subSideOffset` / `subAlignOffset` placing the sub-menu flush with its
// parent and level with its trigger.
// Names are an invented estate: no real hostnames, IPs or people in a public repo.
import { useState } from "react";
import {
  ACTION_CONTEXT_MENU_SLOTS,
  ActionConfirmDialog,
  ActionContextMenu,
  type ActionContextMenuClassNames,
  type ActionEntry,
  type ActionItem,
  focusRing,
  useActionShortcuts,
} from "../src";
import { Key, Restart, Server } from "./icons";
import { PreviewCard } from "./preview";

function machineActions(log: (what: string) => void): ActionEntry[] {
  return [
    {
      id: "terminal",
      label: "Open terminal",
      icon: Server,
      shortcut: { key: "t", meta: true, display: "⌘T" },
      handler: () => log("Open terminal"),
    },
    {
      id: "restart",
      label: "Restart",
      icon: Restart,
      shortcut: { key: "r", shift: true, display: "⇧R" },
      handler: () => log("Restart"),
    },
    {
      id: "move",
      label: "Move to quay",
      children: [3, 4, 5].map((quay) => ({
        id: `quay-${quay}`,
        label: `Quay ${quay}`,
        handler: () => log(`Move to quay ${quay}`),
      })),
      handler: () => {},
    },
    {
      id: "rotate",
      label: "Rotate key",
      icon: Key,
      disabled: true,
      handler: () => log("Rotate key"),
    },
    { id: "debug", label: "Attach debugger", hidden: true, handler: () => log("Attach debugger") },
    "separator",
    {
      id: "remove",
      label: "Remove from cluster",
      destructive: true,
      shortcut: { key: "Backspace", meta: true, display: "⌘⌫" },
      confirm: {
        title: "Remove kran-04 from the cluster?",
        description: "Its 3 pods move to kran-01 and kran-02. The machine keeps its disks.",
        confirmLabel: "Remove kran-04",
      },
      handler: () => log("Remove from cluster"),
    },
  ];
}

function LiveActionMenu() {
  const [last, setLast] = useState("none");
  const [focused, setFocused] = useState(false);
  const [asking, setAsking] = useState<ActionItem | null>(null);
  const actions = machineActions(setLast);
  useActionShortcuts(actions, focused, setAsking);
  return (
    <div className="flex flex-col gap-2">
      <ActionContextMenu actions={actions}>
        <button
          type="button"
          data-testid="action-target"
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          className={`flex h-28 w-full cursor-default items-center justify-center rounded-hn-lg border border-dashed border-hn-line-strong bg-hn-surface-card font-hn-mono text-sm text-hn-ink-body select-none ${focusRing}`}
        >
          kran-04 · right-click, long-press or Shift+F10
        </button>
      </ActionContextMenu>
      <ActionConfirmDialog item={asking} onCancel={() => setAsking(null)} />
      <span className="font-hn-mono text-[12.5px] text-hn-ink-muted">
        last action: <span data-testid="action-last">{last}</span>
      </span>
    </div>
  );
}

/** A wider menu, roomier rows, muted icons and a confirm sheet without the tone mark. */
const HOOKED: ActionContextMenuClassNames = {
  content: "w-64!",
  subContent: "min-w-56!",
  item: "px-3!",
  icon: "text-hn-ink-muted",
  shortcut: "tracking-widest",
  confirmHeader: "[&>[data-mark]]:hidden",
  confirmCancel: "min-w-24",
};

function HookedActionMenu() {
  const [last, setLast] = useState("none");
  return (
    <div className="flex flex-col gap-2">
      <ActionContextMenu
        actions={machineActions(setLast)}
        classNames={HOOKED}
        subSideOffset={0}
        subAlignOffset={0}
      >
        <button
          type="button"
          data-testid="action-target-hooked"
          className={`flex h-28 w-full cursor-default items-center justify-center rounded-hn-lg border border-dashed border-hn-line-strong bg-hn-surface-card font-hn-mono text-sm text-hn-ink-body select-none ${focusRing}`}
        >
          kran-05 · classNames, sub-menu offsets 0 / 0
        </button>
      </ActionContextMenu>
      <span className="font-hn-mono text-[12.5px] text-hn-ink-muted">
        last action: <span data-testid="action-last-hooked">{last}</span>
      </span>
      <ul className="m-0 flex list-none flex-wrap gap-x-3 gap-y-1 p-0 font-hn-mono text-[11.5px] text-hn-ink-muted">
        {Object.values(ACTION_CONTEXT_MENU_SLOTS).map((slot) => (
          <li key={slot}>[data-slot="{slot}"]</li>
        ))}
      </ul>
    </div>
  );
}

export function ActionContextMenuScene() {
  return (
    <main className="mx-auto flex max-w-[1280px] flex-col gap-10 px-4 py-10 sm:px-10">
      <header className="flex flex-col gap-2">
        <span className="text-sm font-semibold text-hn-ink-muted">@hansenexus/ui</span>
        <h1 className="m-0 font-hn-display text-[32px] leading-tight font-semibold tracking-[-0.02em] sm:text-[44px]">
          Action menu
        </h1>
        <p className="m-0 max-w-[65ch] text-hn-ink-body">
          A context menu built from a list of actions. A destructive action asks before it acts;
          hidden actions never show. With the card focused, ⌘T, ⇧R and ⌘⌫ run the same actions.
        </p>
      </header>
      <PreviewCard title="Icons, shortcuts, sub-menu, disabled, confirm" item="action-context-menu">
        <LiveActionMenu />
      </PreviewCard>
      <PreviewCard
        title="Styling hooks: classNames, data-slot, sub-menu offsets"
        item="action-context-menu"
      >
        <HookedActionMenu />
      </PreviewCard>
    </main>
  );
}

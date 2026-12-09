// ActionContextMenu (hansenexus/design#275): a right-click menu built from a list of actions, on
// the kit ContextMenu and AlertDialog. Ported from @hn-monorepo/ui's action-context-menu with the
// same props and the same ActionItem / ActionGroup types, so an app swaps it by changing the
// import. An item with `children` opens a sub-menu, `hidden` items are skipped, `destructive`
// items take the danger row, and an item with `confirm` asks in an AlertDialog before its handler
// runs. `shortcut.display` shows the hint; useActionShortcuts binds the keys.
import {
  type ComponentType,
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "./alert-dialog";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuShortcut,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
  ContextMenuTrigger,
} from "./context-menu";

/** An icon component: a lucide icon fits, as does any component that takes a className. */
export type ActionIcon = ComponentType<{ className?: string }>;

/** A key that runs the action. `meta` matches ⌘ on macOS and Ctrl elsewhere. */
export type ActionShortcut = {
  key: string;
  meta?: boolean;
  shift?: boolean;
  alt?: boolean;
  /** The hint at the right of the row, e.g. "⌘D" or "Del". */
  display: string;
};

/** Asked in an AlertDialog before the handler runs. */
export type ActionConfirm = {
  title: string;
  description: string;
  /** Defaults to "Confirm". Name the action ("Delete screen"), never "OK". */
  confirmLabel?: string;
  /** Defaults to "Cancel". */
  cancelLabel?: string;
};

export type ActionItem = {
  id: string;
  label: string;
  icon?: ActionIcon;
  shortcut?: ActionShortcut;
  handler: () => void | Promise<void>;
  /** The danger row, and a destructive confirmation. */
  destructive?: boolean;
  disabled?: boolean;
  /** Left out of the menu and of the shortcuts. */
  hidden?: boolean;
  confirm?: ActionConfirm;
  /** Items of a sub-menu; the item's own handler is then not run from the menu. */
  children?: ActionItem[];
};

export type ActionGroup = ActionItem[];

/** A menu entry: an action, or a separator line. */
export type ActionEntry = ActionItem | "separator";

export type ActionContextMenuProps = {
  actions: ActionEntry[];
  /** The target; it is rendered as the trigger (asChild), so pass one element. */
  children: ReactNode;
  onOpenChange?: (open: boolean) => void;
  /**
   * Radix's default (true) locks page scroll while the menu is open, which hides or re-adds a
   * scrollbar and can shift the layout. Pass `false` on pages with their own scroll container or
   * a forced scrollbar.
   */
  modal?: boolean;
};

/**
 * Draws the focus outline of the confirm buttons. Under Tailwind 4 the kit's focusRing pairs
 * outline-none with outline-2, which leaves outline-style at none (design#274); setting the style
 * on focus-visible draws the ring whether or not that fix has landed.
 */
export const ACTION_FOCUS_STYLE = "focus-visible:outline-solid";

/** Runs a handler and drops its promise; a rejection is the handler's to report. */
function run(item: ActionItem) {
  void item.handler();
}

function ActionRow({ item, onPick }: { item: ActionItem; onPick: (item: ActionItem) => void }) {
  const Icon = item.icon;
  return (
    <ContextMenuItem
      data-action={item.id}
      disabled={item.disabled}
      variant={item.destructive ? "danger" : "default"}
      onSelect={() => onPick(item)}
    >
      {Icon ? <Icon className="shrink-0" /> : null}
      {item.label}
      {item.shortcut ? <ContextMenuShortcut>{item.shortcut.display}</ContextMenuShortcut> : null}
    </ContextMenuItem>
  );
}

function ActionMenuItems({
  actions,
  onPick,
}: {
  actions: ActionEntry[];
  onPick: (item: ActionItem) => void;
}) {
  return (
    <>
      {actions.map((item, idx) => {
        if (item === "separator") {
          const prev = actions[idx - 1];
          const key = prev && prev !== "separator" ? `sep-${prev.id}` : `sep-${idx}`;
          return <ContextMenuSeparator key={key} />;
        }
        if (item.hidden) return null;
        if (item.children && item.children.length > 0) {
          const Icon = item.icon;
          return (
            <ContextMenuSub key={item.id}>
              <ContextMenuSubTrigger data-action={item.id} disabled={item.disabled}>
                {Icon ? <Icon className="shrink-0" /> : null}
                {item.label}
              </ContextMenuSubTrigger>
              <ContextMenuSubContent>
                {item.children
                  .filter((child) => !child.hidden)
                  .map((child) => (
                    <ActionRow key={child.id} item={child} onPick={onPick} />
                  ))}
              </ContextMenuSubContent>
            </ContextMenuSub>
          );
        }
        return <ActionRow key={item.id} item={item} onPick={onPick} />;
      })}
    </>
  );
}

export type ActionConfirmDialogProps = {
  /** The item asking; null keeps the dialog closed. */
  item: ActionItem | null;
  /** Closed without acting: Cancel, Escape or the overlay. */
  onCancel: () => void;
};

/**
 * The confirmation before an item's handler: destructive tone for a destructive item, neutral
 * otherwise. The handler runs only from the confirm button.
 */
export function ActionConfirmDialog({ item, onCancel }: ActionConfirmDialogProps) {
  const confirm = item?.confirm;
  return (
    <AlertDialog open={item !== null} onOpenChange={(open) => (open ? undefined : onCancel())}>
      <AlertDialogContent tone={item?.destructive ? "destructive" : "neutral"}>
        <AlertDialogHeader>
          <AlertDialogTitle>{confirm?.title}</AlertDialogTitle>
          <AlertDialogDescription>{confirm?.description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel className={ACTION_FOCUS_STYLE}>
            {confirm?.cancelLabel ?? "Cancel"}
          </AlertDialogCancel>
          <AlertDialogAction
            className={ACTION_FOCUS_STYLE}
            onClick={() => {
              if (item) run(item);
            }}
          >
            {confirm?.confirmLabel ?? "Confirm"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

/** A right-click, long-press or Shift+F10 menu of actions around `children`. */
export function ActionContextMenu({
  actions,
  children,
  onOpenChange,
  modal,
}: ActionContextMenuProps) {
  const [confirmItem, setConfirmItem] = useState<ActionItem | null>(null);

  const pick = useCallback((item: ActionItem) => {
    if (item.confirm) setConfirmItem(item);
    else run(item);
  }, []);

  return (
    <>
      <ContextMenu onOpenChange={onOpenChange} modal={modal}>
        <ContextMenuTrigger asChild>{children}</ContextMenuTrigger>
        <ContextMenuContent className="w-56">
          <ActionMenuItems actions={actions} onPick={pick} />
        </ContextMenuContent>
      </ContextMenu>
      <ActionConfirmDialog item={confirmItem} onCancel={() => setConfirmItem(null)} />
    </>
  );
}

/** The visible, enabled items that carry a shortcut, sub-menu items included. */
export function shortcutActions(actions: ActionEntry[]): ActionItem[] {
  const result: ActionItem[] = [];
  for (const item of actions) {
    if (item === "separator" || item.hidden) continue;
    if (item.shortcut && !item.disabled) result.push(item);
    if (item.children) result.push(...shortcutActions(item.children));
  }
  return result;
}

/** Whether a keydown matches a shortcut, modifiers exact: ⌘D does not fire a plain D. */
export function matchesShortcut(event: KeyboardEvent, shortcut: ActionShortcut): boolean {
  const meta = event.metaKey || event.ctrlKey;
  return (
    event.key.toLowerCase() === shortcut.key.toLowerCase() &&
    meta === Boolean(shortcut.meta) &&
    event.shiftKey === Boolean(shortcut.shift) &&
    event.altKey === Boolean(shortcut.alt)
  );
}

function isTyping(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return (
    target.isContentEditable ||
    target instanceof HTMLInputElement ||
    target instanceof HTMLTextAreaElement ||
    target instanceof HTMLSelectElement
  );
}

/**
 * Binds the actions' shortcuts on window while `enabled` (e.g. while an item is selected), so the
 * same list drives the menu and the keys. An item with `confirm` goes to `onConfirmRequest`; with
 * no `onConfirmRequest` it is not bound, so a key never skips its confirmation. Keys typed into an
 * input, a textarea, a select or an editable element are left alone.
 */
export function useActionShortcuts(
  actions: ActionEntry[],
  enabled: boolean,
  onConfirmRequest?: (item: ActionItem) => void
) {
  const latest = useRef({ actions, onConfirmRequest });
  latest.current = { actions, onConfirmRequest };

  useEffect(() => {
    if (!enabled) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.defaultPrevented || isTyping(event.target)) return;
      const { actions: list, onConfirmRequest: ask } = latest.current;
      for (const action of shortcutActions(list)) {
        if (!action.shortcut || !matchesShortcut(event, action.shortcut)) continue;
        if (action.confirm && !ask) continue;
        event.preventDefault();
        event.stopPropagation();
        if (action.confirm && ask) ask(action);
        else run(action);
        return;
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [enabled]);
}

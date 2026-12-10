// ActionContextMenu (hansenexus/design#275): a right-click menu built from a list of actions, on
// the kit ContextMenu and AlertDialog. Ported from @hn-monorepo/ui's action-context-menu with the
// same props and the same ActionItem / ActionGroup types, so an app swaps it by changing the
// import. An item with `children` opens a sub-menu, `hidden` items are skipped, `destructive`
// items take the danger row, and an item with `confirm` asks in an AlertDialog before its handler
// runs. `shortcut.display` shows the hint; useActionShortcuts binds the keys.
// Styling hooks (design#281): `classNames` reaches the menu, the sub-menus, the rows and the
// confirm dialog, and each of those parts carries a stable `data-slot` (ACTION_CONTEXT_MENU_SLOTS),
// so an app keys its CSS on the kit's names rather than on Radix internals. `subSideOffset` and
// `subAlignOffset` place the sub-menu. Left out, the kit look is unchanged.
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
import { cx } from "./cx";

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

/**
 * The parts `classNames` reaches. Every part but `icon` also carries
 * `data-slot={ACTION_CONTEXT_MENU_SLOTS[part]}`; the icon is the caller's component, which
 * receives only the class.
 */
export type ActionContextMenuPart =
  /** The menu surface at the pointer. */
  | "content"
  /** Every sub-menu surface. */
  | "subContent"
  /** Every action row, the rows of sub-menus included. */
  | "item"
  /** The row that opens a sub-menu. */
  | "subTrigger"
  /** The icon of a row or a sub-menu trigger. */
  | "icon"
  /** The shortcut hint at the right of a row. */
  | "shortcut"
  | "separator"
  /** The confirm dialog's sheet (AlertDialogContent). */
  | "confirm"
  /** Mark, title and description; the mark is its `[data-mark]` child. */
  | "confirmHeader"
  | "confirmTitle"
  | "confirmDescription"
  | "confirmFooter"
  | "confirmCancel"
  | "confirmAction";

/** Class names per part, appended after the kit's own classes. */
export type ActionContextMenuClassNames = Partial<Record<ActionContextMenuPart, string>>;

/** The stable `data-slot` value of each part; `icon` has none. */
export const ACTION_CONTEXT_MENU_SLOTS = {
  content: "action-context-menu",
  subContent: "action-context-menu-sub",
  item: "action-context-menu-item",
  subTrigger: "action-context-menu-sub-trigger",
  shortcut: "action-context-menu-shortcut",
  separator: "action-context-menu-separator",
  confirm: "action-context-menu-confirm",
  confirmHeader: "action-context-menu-confirm-header",
  confirmTitle: "action-context-menu-confirm-title",
  confirmDescription: "action-context-menu-confirm-description",
  confirmFooter: "action-context-menu-confirm-footer",
  confirmCancel: "action-context-menu-confirm-cancel",
  confirmAction: "action-context-menu-confirm-action",
} as const satisfies Record<Exclude<ActionContextMenuPart, "icon">, string>;

const SLOT = ACTION_CONTEXT_MENU_SLOTS;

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
  /** Extra classes per part; see ActionContextMenuPart. */
  classNames?: ActionContextMenuClassNames;
  /** The sub-menu's distance from its parent menu, in px. Defaults to 4. */
  subSideOffset?: number;
  /** The sub-menu's shift along its trigger, in px; negative moves it up. Defaults to -5. */
  subAlignOffset?: number;
};

type MenuStyling = Pick<ActionContextMenuProps, "classNames" | "subSideOffset" | "subAlignOffset">;

/** Runs a handler and drops its promise; a rejection is the handler's to report. */
function run(item: ActionItem) {
  void item.handler();
}

function ActionRow({
  item,
  onPick,
  classNames,
}: {
  item: ActionItem;
  onPick: (item: ActionItem) => void;
  classNames?: ActionContextMenuClassNames;
}) {
  const Icon = item.icon;
  return (
    <ContextMenuItem
      data-slot={SLOT.item}
      data-action={item.id}
      disabled={item.disabled}
      variant={item.destructive ? "danger" : "default"}
      className={classNames?.item}
      onSelect={() => onPick(item)}
    >
      {Icon ? <Icon className={cx("shrink-0", classNames?.icon)} /> : null}
      {item.label}
      {item.shortcut ? (
        <ContextMenuShortcut data-slot={SLOT.shortcut} className={classNames?.shortcut}>
          {item.shortcut.display}
        </ContextMenuShortcut>
      ) : null}
    </ContextMenuItem>
  );
}

function ActionMenuItems({
  actions,
  onPick,
  classNames,
  subSideOffset,
  subAlignOffset,
}: MenuStyling & {
  actions: ActionEntry[];
  onPick: (item: ActionItem) => void;
}) {
  return (
    <>
      {actions.map((item, idx) => {
        if (item === "separator") {
          const prev = actions[idx - 1];
          const key = prev && prev !== "separator" ? `sep-${prev.id}` : `sep-${idx}`;
          return (
            <ContextMenuSeparator
              key={key}
              data-slot={SLOT.separator}
              className={classNames?.separator}
            />
          );
        }
        if (item.hidden) return null;
        if (item.children && item.children.length > 0) {
          const Icon = item.icon;
          return (
            <ContextMenuSub key={item.id}>
              <ContextMenuSubTrigger
                data-slot={SLOT.subTrigger}
                data-action={item.id}
                disabled={item.disabled}
                className={classNames?.subTrigger}
              >
                {Icon ? <Icon className={cx("shrink-0", classNames?.icon)} /> : null}
                {item.label}
              </ContextMenuSubTrigger>
              <ContextMenuSubContent
                data-slot={SLOT.subContent}
                sideOffset={subSideOffset}
                alignOffset={subAlignOffset}
                className={classNames?.subContent}
              >
                {item.children
                  .filter((child) => !child.hidden)
                  .map((child) => (
                    <ActionRow
                      key={child.id}
                      item={child}
                      onPick={onPick}
                      classNames={classNames}
                    />
                  ))}
              </ContextMenuSubContent>
            </ContextMenuSub>
          );
        }
        return <ActionRow key={item.id} item={item} onPick={onPick} classNames={classNames} />;
      })}
    </>
  );
}

export type ActionConfirmDialogProps = {
  /** The item asking; null keeps the dialog closed. */
  item: ActionItem | null;
  /** Closed without acting: Cancel, Escape or the overlay. */
  onCancel: () => void;
  /** Extra classes for the `confirm*` parts; the menu parts are ignored here. */
  classNames?: ActionContextMenuClassNames;
};

/**
 * The confirmation before an item's handler: destructive tone for a destructive item, neutral
 * otherwise. The handler runs only from the confirm button.
 */
export function ActionConfirmDialog({ item, onCancel, classNames }: ActionConfirmDialogProps) {
  const confirm = item?.confirm;
  return (
    <AlertDialog open={item !== null} onOpenChange={(open) => (open ? undefined : onCancel())}>
      <AlertDialogContent
        data-slot={SLOT.confirm}
        tone={item?.destructive ? "destructive" : "neutral"}
        className={classNames?.confirm}
      >
        <AlertDialogHeader data-slot={SLOT.confirmHeader} className={classNames?.confirmHeader}>
          <AlertDialogTitle data-slot={SLOT.confirmTitle} className={classNames?.confirmTitle}>
            {confirm?.title}
          </AlertDialogTitle>
          <AlertDialogDescription
            data-slot={SLOT.confirmDescription}
            className={classNames?.confirmDescription}
          >
            {confirm?.description}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter data-slot={SLOT.confirmFooter} className={classNames?.confirmFooter}>
          <AlertDialogCancel data-slot={SLOT.confirmCancel} className={classNames?.confirmCancel}>
            {confirm?.cancelLabel ?? "Cancel"}
          </AlertDialogCancel>
          <AlertDialogAction
            data-slot={SLOT.confirmAction}
            className={classNames?.confirmAction}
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
  classNames,
  subSideOffset,
  subAlignOffset,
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
        <ContextMenuContent data-slot={SLOT.content} className={cx("w-56", classNames?.content)}>
          <ActionMenuItems
            actions={actions}
            onPick={pick}
            classNames={classNames}
            subSideOffset={subSideOffset}
            subAlignOffset={subAlignOffset}
          />
        </ContextMenuContent>
      </ContextMenu>
      <ActionConfirmDialog
        item={confirmItem}
        onCancel={() => setConfirmItem(null)}
        classNames={classNames}
      />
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

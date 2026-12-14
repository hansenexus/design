# Changelog

Earlier versions (0.1.0 to 0.8.0) have no entry here; their notes are the GitHub releases of the
`ui-v*` tags and the merged PRs.

## 0.11.0

Needs `@hansenexus/tokens` `^0.14.0`, as 0.10.0 did. No new dependency.

### Added

- `@hansenexus/ui/source.css` (design#288): one line, `@source "./dist";`, resolved relative to the
  installed package. Tailwind v4 apps replace their hand-written
  `@source "../node_modules/@hansenexus/ui/dist"` with `@import "@hansenexus/ui/source.css";`.
  The hand-written path only held where the package sat at that exact spot; under
  `bun install --linker hoisted` (Docker images) it pointed at nothing, Tailwind skipped it
  silently, and production shipped none of the kit's utilities (hn-monorepo#4015). A test compiles
  through the import in an isolated and a hoisted `node_modules` layout and checks that
  `bg-hn-action-accent` is emitted.

## 0.10.0

Needs `@hansenexus/tokens` `^0.14.0`, as 0.9.0 did. No new runtime dependency: `dependencies` is
still only `radix-ui`. ChatMarkdown adds two optional peers, see below.

### Added

- `ActionContextMenu` styling hooks (design#281). `classNames?: ActionContextMenuClassNames` takes
  one class string per part (`content`, `subContent`, `item`, `subTrigger`, `icon`, `shortcut`,
  `separator`, `confirm`, `confirmHeader`, `confirmTitle`, `confirmDescription`, `confirmFooter`,
  `confirmCancel`, `confirmAction`), added after the kit classes; `ActionConfirmDialog` takes the
  same `classNames` and uses the `confirm*` parts. Every part except `icon` carries a stable
  `data-slot`, exported as `ACTION_CONTEXT_MENU_SLOTS` (`action-context-menu`,
  `action-context-menu-sub`, `action-context-menu-item`, …, `action-context-menu-confirm-action`).
  `subSideOffset` / `subAlignOffset` pass through to the sub-menu (defaults stay 4 / -5). Left
  out, the markup and classes are as in 0.9.0. Apps that styled the menu through global CSS (for
  example a bridge stylesheet matching `[role="menu"]:not([data-slot])`) can move those rules to
  `classNames` or to CSS keyed on the new `data-slot` values; `cx` does not merge Tailwind
  classes, so a passed utility that competes with a kit one needs the `!` suffix (`w-64!`).
  Registry item `action-context-menu` now also lists `@hansenexus/cx`.
- `ChatMarkdown` (design#272), on its own entry `@hansenexus/ui/markdown` (with
  `ChatMarkdownProps`, `chatMarkdownClass`, `chatLinkFocusRing`): a chat message's Markdown on
  react-markdown with remark-gfm, in the bubble's own text colour (`text-inherit`, no `.prose`),
  tight rhythm, links in a new tab with `rel="noopener noreferrer"`, raw HTML kept as text, and a
  link focus ring in `currentColor`. Same props as the `@hn-monorepo/ui` original
  (`children: string`, `className?`), so an app swaps the import to
  `import { ChatMarkdown } from "@hansenexus/ui/markdown"`. Like `@hansenexus/ui/chart`, the entry
  needs two **optional peers** the app installs itself: `react-markdown` `^10` and `remark-gfm`
  `^4`. The core entry never imports them (the build checks), so apps without chat add nothing.
  Registry item `chat-markdown` (dependencies `react-markdown`, `remark-gfm`).
- `Avatar` custom fallback (design#273). `fallback?: ReactNode` replaces the initials (an icon, a
  count); `fallbackClassName?: string` lands on the fallback layer and, when given, replaces the
  default ink `text-hn-ink-body`, so set the resting text colour there too. `size` also takes a
  number, a px diameter for a one-off circle (`size={36}`); the initials step is the nearest
  token at or below. The root stays the one `role="img"` named by `name`. Existing call sites
  render the same markup.
- `Calendar` per-day hooks (design#271). `dayProps?: (day, state) => CalendarDayProps | null`
  merges `className`, `style`, `title` and `data-*` onto a day button, after the defaults and
  `classNames.day` (the Calendar's own `data-*` win on a clash). `renderDay?: (day, state) =>
  ReactNode` replaces the day number; the full date stays the button's name and the content
  becomes its description (`aria-describedby`), so an `sr-only` text is read after the date.
  `state` is `CalendarDayState` (`selected`, `disabled`, `today`, `outside`,
  `range?: "start" | "middle" | "end"`). This replaces a react-day-picker custom `DayButton`:
  per-day data and tile classes go in `dayProps`, the content in `renderDay`.
- `Calendar` `mode="multiple"` (design#282): `selected?: readonly Date[] | null`,
  `onSelect?: (days: Date[]) => void` (always an array). A pick toggles the day (new export
  `toggleDay`), disabled days are not picked, the grid is `aria-multiselectable`, and the keyboard
  is the single-mode model (one tab stop, Enter/Space toggles). New types `CalendarMultipleProps`,
  `CalendarDayState`, `CalendarDayProps`.

### Changed

- `ActionContextMenu`'s menu, sub-menu, rows, sub-trigger, shortcut, separator and every part of
  the confirm dialog (Cancel and Confirm included) now carry a `data-slot` (design#281). Global CSS
  that singled them out with `:not([data-slot])` stops matching on upgrade; move it to the hooks
  above in the same change that bumps `@hansenexus/ui`.

## 0.9.0

Needs `@hansenexus/tokens` `^0.14.0`, as 0.8.0 did.

### Fixed

- The focus ring draws again under Tailwind 4 (design#274, WCAG 2.4.7). `focusRing` paired
  `outline-none` with `focus-visible:outline-2`; in Tailwind 4 `outline-none` sets
  `--tw-outline-style: none` and `outline-2` reads its style from that variable, so a focused
  control computed `outline-style: none` and showed no ring. `focusRing` is now
  `outline-hidden focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-hn-focus-ring`:
  a solid 2 px ring in `focus.ring`, 2 px off the control, and a transparent outline in
  forced-colors mode, where the ring takes the system colour. Every primitive that uses
  `focusRing` (Button, Input, Textarea, Checkbox, Switch, Select, Tabs, Toggle, Slider, …) is
  fixed with it. Apps that patched it (a `--tw-outline-style: solid` rule on
  `.focus-visible\:outline-hn-focus-ring:focus-visible`) can drop the patch.

### Added

- `ActionContextMenu` (design#275): a right-click, long-press or Shift+F10 action menu on the kit
  `ContextMenu` and `AlertDialog`, with the `ActionItem` / `ActionGroup` / `ActionEntry` types of
  `@hn-monorepo/ui`. Sub-menus, hidden and disabled items, destructive rows with a destructive
  confirm, `ActionConfirmDialog`, and `useActionShortcuts` (with `shortcutActions`,
  `matchesShortcut`) to bind the same list to keys. Registry item `action-context-menu`.
- `BetaBadge` and `BetaBanner` (design#276): a 20 px round wand marker (`role="img"`, named by
  `label`) and a warning `Alert` (`role="status"`). Default copy in `BETA_COPY.en|de` behind
  `locale`; every string has a prop. Registry item `beta-badge`.
- `Badge` `tone="warning"`: the `status.warn` tint and text.

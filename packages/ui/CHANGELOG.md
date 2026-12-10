# Changelog

Earlier versions (0.1.0 to 0.8.0) have no entry here; their notes are the GitHub releases of the
`ui-v*` tags and the merged PRs.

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

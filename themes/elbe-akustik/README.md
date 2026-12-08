# @hansenexus/theme-elbe-akustik

elbe-akustik's theme pack for the hansenexus design system (design#260): the look Elbe Akustik
ships in production today, on the core token names of `@hansenexus/tokens` and the components of
`@hansenexus/ui`. Its source is the shadcn palette in hn-monorepo's
`apps/elbe-akustik/src/app/globals.css`, so the move to `@hansenexus/ui` (hn-monorepo#3696) is a
library swap with no intended visual change. Recipes only, no skins.

Light only. The app pins light mode (`forcedTheme="light"` since 2026-09-08), and its admin,
`/intern` and `/display` surfaces load the same `globals.css`, so one direction covers every
surface. In dark mode the pack falls back to the core's dark colours.

- **Colours** (`elbe-akustik/palette.json`, one entry per `globals.css` variable, oklch converted
  to hex): slate (`--primary`) for the default button, checkbox and radio; the logo's navy
  (`--brand-strong`) for the accent button and the selected option button; warm paper page,
  white cards, ink, muted grey, cool grey lines, `--destructive` red, `--ring` focus.
- **Recipes**: radius 6/8/10/14 px (elbe-akustik's `--radius: 0.625rem`), 4 px checkbox corners,
  shadcn's soft `shadow-sm`/`md`/`lg` for raised, overlay and panel, comfortable density.
- **Fonts**: Dosis for sans and display. The app loads it (`next/font/google`, `--font-dosis`).

Where the pack and the live site differ, on purpose:

| What | Live | Pack | Why |
| --- | --- | --- | --- |
| Control outline (input, checkbox, radio) | `--input` | `line-deep`, a cool grey | WCAG 1.4.11 needs 3:1 (`bun run contrast`) |
| Focus ring | `--ring` at 50% | `--ring` | 3:1 against the page |
| Dividers and card frames | `--border` | `line`, `--border` a step deeper | the divider floor is 1.3:1 on white (`bun run contrast`) |
| Skeleton | `bg-accent` | `skeleton`, a cool grey | a placeholder needs 1.2:1 on every surface |
| Large button | `h-10` (40 px) | 48 px | the core holds `size.control-lg` in every pack |
| Card corner | `rounded-xl` (14 px) | 10 px | the core holds `control.card` at `radius.lg` in every pack |
| Card shadow | `shadow-sm` | none | the core Card draws no shadow |
| Body text size | 19 px on `body` | the core's type scale | type size is not part of the pack; the app keeps its `body` rule |

Calls to action in the app are `bg-brand-strong` classes on a Button today; on `@hansenexus/ui`
they become `variant="accent"`, and the booking chips' selected state becomes `aria-pressed` on an
outline Button (design#253).

```sh
bun add @hansenexus/tokens @hansenexus/ui @hansenexus/theme-elbe-akustik
```

```css
@import "tailwindcss";
@import "@hansenexus/tokens/tailwind.css";
@import "@hansenexus/theme-elbe-akustik/theme.css";
@source "../node_modules/@hansenexus/ui/dist";
```

```tsx
import { elbeAkustik } from "@hansenexus/theme-elbe-akustik";
import { ThemePack } from "@hansenexus/ui";

// <html data-theme="elbe-akustik" data-mode="light">
<ThemePack pack={elbeAkustik}>
  <App />
</ThemePack>;
```

The pack's layout, rules and release are in
[themes/README.md](https://github.com/hansenexus/design/blob/main/themes/README.md). Released
on a `theme-elbe-akustik-v<version>` tag by `.github/workflows/release-theme.yml`.

A private npm package (design#265): installing it needs read access to the hansenexus npm
account, see [Private theme packs](https://github.com/hansenexus/design/blob/main/README.md#private-theme-packs).
Releases publish from CI through npm trusted publishing (OIDC), never by hand.

MIT.

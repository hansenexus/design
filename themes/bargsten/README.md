# @hansenexus/theme-bargsten

bargsten's theme pack for the hansenexus design system (design#251): the look Bargsten
Hörakustik ships in production today, on the core token names of `@hansenexus/tokens` and the
components of `@hansenexus/ui`. Its source is the shadcn palette in hn-monorepo's
`apps/bargsten/src/app/globals.css`, so the move to `@hansenexus/ui` (hn-monorepo#3695) is a
library swap with no intended visual change. Recipes only, no skins. Light only: bargsten has no
dark mode, and in dark mode the pack falls back to the core's dark colours.

- **Colours** (`bargsten/palette.json`, one entry per `globals.css` variable): deep teal
  (`--teal-deep`) for the one action, the focus ring and links; cream page, white cards, ink,
  muted brand grey, sand (`--border-brand`) card frames and dividers, coral ink for destructive.
- **Recipes**: radius 8/10/12/16 px (bargsten's `--radius: 0.75rem`), 4 px checkbox corners,
  shadcn's soft `shadow-sm`/`md`/`lg` for raised, overlay and panel, comfortable density.
- **Fonts**: Roboto (sans) and Dosis (display). The app loads them (`next/font/google`).

Where the pack and the live site differ, on purpose:

| What | Live | Pack | Why |
| --- | --- | --- | --- |
| Control outline (input, checkbox, radio) | sand | `sand-deep`, a warm grey | WCAG 1.4.11 needs 3:1 (`bun run contrast`) |
| Focus ring | brand teal at 50% | teal-deep | 3:1 against the page |
| Primary hover | `bg-primary/90` | `teal-press`, teal-deep at 95% | white text keeps 4.5:1 |
| Outline and ghost hover | coral `bg-accent` | `teal-wash` | no core token for a second accent yet (design#253) |
| Large button | `h-10` (40 px) | 48 px | the core holds `size.control-lg` in every pack |
| Card shadow | `shadow-sm` | none | the core Card draws no shadow |

```sh
bun add @hansenexus/tokens @hansenexus/ui @hansenexus/theme-bargsten
```

```css
@import "tailwindcss";
@import "@hansenexus/tokens/tailwind.css";
@import "@hansenexus/theme-bargsten/theme.css";
@source "../node_modules/@hansenexus/ui/dist";
```

```tsx
import { bargsten } from "@hansenexus/theme-bargsten";
import { ThemePack } from "@hansenexus/ui";

// <html data-theme="bargsten" data-mode="light">
<ThemePack pack={bargsten}>
  <App />
</ThemePack>;
```

The pack's layout, rules and release are in
[themes/README.md](https://github.com/hansenexus/design/blob/main/themes/README.md). Released
on a `theme-bargsten-v<version>` tag by `.github/workflows/release-theme.yml`.

A private npm package (design#265): installing it needs read access to the hansenexus npm
account, see [Private theme packs](https://github.com/hansenexus/design/blob/main/README.md#private-theme-packs).
Releases publish from CI through npm trusted publishing (OIDC), never by hand.

MIT.

# Changelog

## 0.1.2

First release from CI (design#267). No code change.

- Published by `.github/workflows/release-theme.yml` through npm trusted publishing (OIDC)
  instead of by hand (private packs carry no provenance). The README says so.

## 0.1.1

Private package (design#265). No code change.

- Publishes as a private npm package under the `@hansenexus` scope
  (`publishConfig.access: "restricted"`); installing it needs read access to the hansenexus
  npm account. 0.1.0 was on public npm for a few hours on 2026-11-30 and is deleted; npm never
  reuses a deleted version, so the first private release is 0.1.1.

## 0.1.0

First release (design#260, for hn-monorepo#3696). Needs `@hansenexus/tokens` 0.14 and
`@hansenexus/ui` 0.8.

- `data-theme="elbe-akustik"`: the look elbe-akustik ships today, from its `globals.css`: slate
  default action, the logo's navy (`--brand-strong`) as the accent and the selected option, warm
  paper page, white cards, cool grey lines, Dosis throughout, radius 6/8/10/14 px, 4 px checkbox
  corners, shadcn's soft shadows. Light only.
- Deviations from the live site, for contrast or because the core holds a size in every pack,
  are listed in the README.

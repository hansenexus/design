# Changelog

## 0.1.1

Peer ranges only (design#255). No code change.

- `@hansenexus/tokens` peer widened from `^0.13.0` to `^0.13.0 || ^0.14.0`, and `@hansenexus/ui`
  from `^0.7.0` to `^0.7.0 || ^0.8.0`, so the pack installs next to ui 0.8.0 (design#253).

## 0.1.0

First release (design#251, for hn-monorepo#3695). Needs `@hansenexus/tokens` 0.13 and
`@hansenexus/ui` 0.7.

- `data-theme="bargsten"`: the look bargsten ships today, from its `globals.css`: deep teal
  action and focus ring, cream page, white cards, sand lines, Roboto and Dosis, radius 8/10/12/16
  px, 4 px checkbox corners, shadcn's soft shadows. Light only.
- Deviations from the live site, for contrast or because the core has no token for them yet,
  are listed in the README.

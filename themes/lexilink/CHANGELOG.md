# Changelog

## 0.1.3

First release from CI (design#267). No code change.

- Published by `.github/workflows/release-theme.yml` through npm trusted publishing (OIDC)
  instead of by hand (private packs carry no provenance). The README says so.

## 0.1.2

Private package (design#265). No code change.

- Publishes as a private npm package under the `@hansenexus` scope
  (`publishConfig.access: "restricted"`); installing it needs read access to the hansenexus
  npm account.

## 0.1.1

Peer ranges only (design#255). No code change.

- `@hansenexus/tokens` and `@hansenexus/ui` peer ranges widened so the pack installs next to
  tokens 0.14.0 and ui 0.8.0.

## 0.1.0

First release (hansenexus/design PR #146), with the fachwerk pack and the release workflow.

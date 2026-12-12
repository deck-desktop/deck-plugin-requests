# Changelog

## 1.3.0 (2026-12-12)

- The Requests tab keeps its responses and view while hidden.
- Squarer corners on its menus, dialogs and cards, matching Deck 1.24.0.

## 1.2.1 (2026-11-12)

- A workspace shared with a team catches up every 2 minutes, so a change missed while a connection
  dropped arrives without reopening it.

## 1.2.0 (2026-10-31)

- Share a workspace with a Deck team from the workspace menu: every member keeps it in step
  whenever they are online together. Secrets (environment values, auth, credential headers) stay
  on each Deck, and sending a request a teammate changed asks first. Needs Deck 1.14.0.
- A shared workspace shows the team icon in the workspace menu, and only whoever shared it or the
  team's owner can stop sharing it or delete it for everyone.
- The script worker is bundled by a `?worker` import rather than a deck-plugin.config.mjs, so the registry can
  rebuild and type-check it. Nothing changes in the plugin itself.

## 1.1.4 (2026-10-30)

- A licence, this changelog, a README rewritten with a screenshot, and the permissions it uses
  declared. Built from its own lockfile.

## 1.1.3 (2026-10-24)

- Report through Deck's notifications instead of toast()

## 1.1.2 (2026-10-20)

- The request view works in a floating window

## 1.1.1 (2026-10-19)

- Requests's keys follow Settings > Keybindings
- Save in a code box follows its key in Settings

## 1.1.0 (2026-10-18)

- The first version in Deck's plugin registry.

# DuoGlass changes

## 0.3.1

[Release archive](https://github.com/jizhi0v0/duo-glass/releases/tag/v0.3.1) ·
[npm package](https://www.npmjs.com/package/@duoupdater/glass/v/0.3.1)

- Keep help, pickers, action menus, sheets and popovers in the visible
  part of a zoomed page. Account for panning in Safari on iPhone.
- Fit component search and Export above the on-screen keyboard. Keep the
  close button and copy actions accessible on narrow screens.
- Document [supported CSS and window parts](docs/consumer.md#supported-styling-and-window-parts).
  Check host theme overrides and all five window parts during upgrades.
- Choosing the current picker value briefly restores its highlight during
  dismissal. Help expands and settles around the pointer. Both respect
  reduced motion. See [the reference measurements](docs/fidelity.md).
- Keep an action menu open when a separate sidebar finishes scrolling
  after the user has opened the menu with the keyboard.
- Find examples by export name in both Playground searches. Expand the
  selected import and copy it into a React project. Reopen the browser
  or export dialog with Enter immediately after Escape.
- Compile the Playground imports in isolated consumers and compare named
  runtime exports on upgrade. The public entry points are unchanged.

## 0.3.0

[Release archive](https://github.com/jizhi0v0/duo-glass/releases/tag/v0.3.0) ·
[npm package](https://www.npmjs.com/package/@duoupdater/glass/v/0.3.0)

- Control window movement, tiling, dismissal and restoration with
  `WindowSurface`. Use `useWindowStack` to manage focus order across
  multiple windows. Applications supply the content and own DOM focus.
- Compose search fields, sidebar lists and toolbar controls. Build
  grouped forms with text, checkboxes, steppers, pickers and help.
- Add nested action menus, contextual popovers, sheets and alerts.
  Handle focus return and interrupted closing transitions.
- Browse a collection with a tab strip, source list, detail pane and
  progress indicators. Each group has its own stylesheet.
- Search 21 [interactive examples](https://duoupdater.app/duoglass#components)
  by name or group, or browse them with the previous and next buttons.
- Try the [two consumer projects](docs/consumer.md). The source includes
  regression tests for keyboard input, pointer gestures, motion and
  package upgrades from 0.2.0.

The previous material and window imports remain available. Use the
[upgrade instructions](docs/consumer.md#upgrade-an-application) to
verify your installation.

## 0.2.0

[Release archive](https://github.com/jizhi0v0/duo-glass/releases/tag/v0.2.0)
with the window shell, desktop demonstrations and standalone styles.

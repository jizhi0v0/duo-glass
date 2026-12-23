# DuoGlass changes

## 0.3.0 · Source build

- Control window movement, tiling, dismissal and restoration with
  `WindowSurface`. Use `useWindowStack` to manage focus order across
  multiple windows. Applications supply the content and own DOM focus.
- Compose search fields, sidebar lists and toolbar controls. Build
  grouped forms with text, checkboxes, steppers, pickers and help.
- Add nested action menus, contextual popovers, sheets and alerts.
  Handle focus return and interrupted closing transitions.
- Browse a collection with a tab strip, source list, detail pane and
  progress indicators. Each group has its own stylesheet.
- Try the [two consumer projects](docs/consumer.md) and the
  [interactive samples](playground/Components.tsx). The source includes
  regression tests for keyboard input, pointer gestures, motion and
  package upgrades from 0.2.0.

The previous material and window imports remain available. Use the
[upgrade instructions](docs/consumer.md#upgrade-an-application) to
verify a local archive. This entry describes the source tree and
does not indicate publication.

## 0.2.0

[Release archive](https://github.com/jizhi0v0/duo-glass/releases/tag/v0.2.0)
with the window shell, desktop demonstrations and standalone styles.

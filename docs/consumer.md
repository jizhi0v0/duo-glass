# Use DuoGlass from a package

DuoGlass 0.3.0 adds controlled windows, navigation, forms,
overlays and collections. The [component guide](components.md) describes
each entry point. [DuoUpdater Web](https://github.com/jizhi0v0/duo-updater-site)
is the application example. Try the controls together in the
[desktop demo](https://duoupdater.app/).

## Build the two examples

Start in the library root with Node.js and npm. These commands use a
temporary directory so neither project can resolve modules from the
library checkout. Both pages work from local files after the build.

```sh
npm ci
work=$(mktemp -d)
archive="duoupdater-glass-$(node -p 'require("./package.json").version').tgz"
npm pack --pack-destination "$work"
cp -R examples/panel examples/reading-list "$work/"
cd "$work/panel"
npm install "../$archive"
npm run build
cd "$work/reading-list"
npm install "../$archive" react@19 react-dom@19 @types/react@19 @types/react-dom@19
npm run build
```

Open `panel/index.html` and `reading-list/index.html` in the temporary
directory. Change all four React majors to `18` to try that version.

- [Trail notes](../examples/panel/index.html) uses a native disclosure
  and [one stylesheet](../examples/panel/panel.css). The browser runs no
  JavaScript. esbuild resolves the material import during the build.
- [Reading List](../examples/reading-list/App.tsx) renders a movable
  window. Filter the guides, select a row, then choose **Options** and
  **Edit progress**. Save a chapter count or change a favorite. Minimize
  or close the window and reopen it. The page keeps its state until reload.
  A narrow frame moves the shelves above the selected guide.
- [The renderer](../examples/reading-list/render.tsx) emits HTML.
  [The browser entry](../examples/reading-list/client.tsx) imports the
  styles and hydrates the same tree. A host using React Server Components
  should place interactive state and handlers in a client component.

## Upgrade an application

For a registry installation, run `npm install @duoupdater/glass@0.3.0`
and commit the updated manifest and lockfile together.

If you use the [GitHub archive](https://github.com/jizhi0v0/duo-glass/releases/tag/v0.3.0),
keep it with the application that installs it. Use a new filename
for each version to give npm an unambiguous dependency and integrity entry.
In the consuming project, copy the new archive to `vendor/` and run

```sh
npm install ./vendor/duoupdater-glass-0.3.0.tgz
npm ci
```

Review the dependency path and the archive integrity in `package-lock.json`.
Keep the old archive with the previous lockfile if you need to roll back.
For a site checkout, rebuild [the Playground snapshot](https://github.com/jizhi0v0/duo-updater-site#duoglass)
alongside the package. The two builds use different entry points.

The 0.2.0 material, window, highlights, refraction and callout imports
continue to work. `shapeCallout` keeps the four-argument signature and
accepts an optional fifth flag to fit the pointer into a tight corner.
React and React DOM remain optional peers. Use matching versions for an
interactive application. Keep application policies and data in the host.

## Verify a release locally

Use a Node.js version that runs TypeScript tests directly. Install the
Playwright browsers once with `npx playwright install webkit firefox`.
The Chrome option uses a locally installed Chrome.

```sh
npm ci
npm test
BROWSER=firefox npm run test:browser
BROWSER=chrome npm run test:browser
npm run test:consumer -- /path/to/duoupdater-glass-0.2.0.tgz
```

`npm test` runs the unit tests, builds `duoglass.css`, exercises the
Playground in WebKit and installs a fresh package in three isolated
projects. `test:consumer` checks CSS without React, and both React 18
and 19. It validates module resolution, lockfile integrity, TypeScript,
the component guide's TSX examples, every Playground import, server rendering, hydration, editing,
keyboard navigation and narrow layouts. It checks window restoration with
reduced motion and during an animated fold, then resizes the desktop while
the window is closed or minimized. npm needs
registry access or a populated cache for the example dependencies.

Pass an earlier trusted archive as the positional argument to run upgrade
checks. They verify that the previous package's entry points and named
runtime exports remain available, compile the same [0.2 API example](../tests/legacy.tsx) before
and after updating the dependency, and repeat the clean install from the new
lockfile. Set `GLASS_TARBALL` to test a particular
archive. Otherwise the test packs this checkout. `BROWSER` selects the
engine for both browser suites. Playwright WebKit and Safari are separate
checks. For Safari, open the local pages and follow the interactions above.

The library package includes styles, ES modules, declarations, a README
and the license. The examples, Playground, source tests and application
stay in their source trees. See [the roadmap](../ROADMAP.md) for
native measurements and the remaining deployment checks.

## P15 · Compatibility before 1.0

The 0.3.0 baseline exports nine stylesheets and 29 JavaScript values
across nine modules. Import the named paths below under `@duoupdater/glass/`.
The package has no root entry. Use the public types from each module
instead of importing files from `dist/`.

| Module | Named values | Styles for the surface |
| --- | --- | --- |
| `callout` | `shapeCallout` | `material.css` for the callout |
| `react` | `GlassHighlights` | `material.css` |
| `refraction` | `WallpaperRefraction`, `DEFAULT_OFFSET` | `material.css` |
| `window` | `Window`, `WindowControls` | `window.css` |
| `desktop` | `WindowSurface`, `applicationLayout`, `useWindowStack` | `desktop.css` and `window.css` for windows. The hook works alone. |
| `navigation` | `SearchField`, `SidebarList`, `SidebarToggle`, `ToolbarButton` | `navigation.css` |
| `forms` | `Checkbox`, `FormGroup`, `FormRow`, `InfoButton`, `Picker`, `SegmentedControl`, `Stepper`, `TextField` | `forms.css` |
| `overlays` | `ActionMenu`, `Alert`, `Popover`, `Sheet` | `overlays.css` includes forms |
| `collections` | `DetailPane`, `Progress`, `SourceList`, `TabStrip` | `collections.css` includes overlays |

`material.css` loads `base.css` and the dark appearance from `dark.css`.
Use those two entries separately for manual theme switching.

Before tagging a stable major, decide which CSS variables, class names
and compound component members to support long term. A runtime export
comparison cannot detect a removed type, a changed callback contract
or a visual regression. Compare the declarations with the last published
archive, run the consumer and interaction suites, and record any migration
steps. Check the published package and deployed site separately after a
release.

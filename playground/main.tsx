import { ArrowLeft, ArrowUpRight, Check, CodeXml, Copy, Moon, RotateCcw, Sun, X } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";

import { DEFAULT_OFFSET } from "@duoupdater/glass/refraction";
import { Preview, variables, wallpapers, type Material, type Settings, type Values } from "./Preview";
import { WindowPreview } from "./WindowPreview";
import { ComponentPicker } from "./ComponentPicker";
import { PreviewIcon } from "./PreviewIcon";
import { useWindowScene } from "./useWindowScene";
import "@duoupdater/glass/base.css";
import "./playground.css";

const root = document.getElementById("root")!;
const { home, homeLabel, github } = root.dataset;

type Mode = "light" | "dark";

function Slider({ label, value, min = 0, max, onChange, unit = "px", step = 1 }: {
  label: string;
  value: number;
  min?: number;
  max: number;
  onChange: (value: number) => void;
  unit?: "px" | "%";
  step?: number;
}) {
  const display = unit === "%" ? Math.round(value * 1000) / 10 : value;
  return (
    <label className="slider">
      {label}<span>{display}{unit}</span>
      <input type="range" aria-label={label} aria-valuetext={display + unit} min={min} max={max}
        step={step} value={value} onChange={(event) => onChange(event.target.valueAsNumber)}
        style={{ backgroundSize: `${100 * (value - min) / (max - min)}% 100%` }} />
    </label>
  );
}

function Export({ mode, material, values, settings, windowState, close }: {
  mode: Mode;
  material: Material;
  values: Values;
  settings: Settings;
  windowState: { active: boolean; sidebar: boolean };
  close: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const code = useRef<HTMLElement>(null);
  const [format, setFormat] = useState<"CSS" | "JSON">("CSS");
  const [status, setStatus] = useState("");
  const properties = Object.entries(variables(values)).map(([key, value]) => `    ${key}: ${value};`).join("\n");
  const css = `@media (prefers-color-scheme: ${mode}) {
  .dg-${material} {
${properties}
  }
}`;
  const panel = { highlights: settings.highlights !== false, offset: settings.offset ?? DEFAULT_OFFSET };
  const effects = material === "window" ? panel : material === "frame" ? windowState : {};
  const text = format === "CSS" ? css : JSON.stringify({ version: 1, mode, material, css: variables(values), ...effects }, null, 2);

  useLayoutEffect(() => { dialog.current!.showModal(); }, []);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      if (code.current?.textContent === text) setStatus("Copied");
    } catch {
      if (code.current?.textContent !== text) return;
      getSelection()?.selectAllChildren(code.current);
      setStatus("Copy the selected text manually.");
    }
  }

  return (
    <dialog className="dg-popup" ref={dialog} aria-label="Export material" onClose={close}>
      <div className="row">
        <h2>Export .dg-{material}</h2>
        <button aria-label="Close" onClick={() => dialog.current?.close()}><X size={18} /></button>
      </div>
      <p>Load <code>@duoupdater/glass/{material === "frame" ? "window" : "material"}.css</code> before your overrides.</p>
      <div className="segments">
        {(["CSS", "JSON"] as const).map((f) => (
          <button key={f} aria-pressed={format === f} onClick={() => { setFormat(f); setStatus(""); }}>{f}</button>
        ))}
      </div>
      <pre><code ref={code}>{text}</code></pre>
      {material === "window" && (
        <p>{panel.highlights ? "Include <GlassHighlights />." : "Omit <GlassHighlights />."}{" "}
          {panel.offset ? `Place <WallpaperRefraction target={panel} offset={${panel.offset}} /> before the window on an opaque wallpaper.` : "Omit <WallpaperRefraction />."}</p>
      )}
      {material === "callout" && <p>Run <code>shapeCallout</code> after layout and whenever the size, anchor or radius changes.</p>}
      {material === "frame" && (
        <p>Use <code>{windowState.active ? "<Window>" : "<Window active={false}>"}</code>{" "}
          {windowState.sidebar ? "with" : "without"} <code>{"<Window.Sidebar />"}</code>.</p>
      )}
      <div className="row">
        <span role="status">{status}</span>
        <button className="primary" onClick={copy}>{status === "Copied" ? <Check /> : <Copy />} Copy {format}</button>
      </div>
    </dialog>
  );
}

const surfaces = [
  ["window", "Panel"],
  ["field", "Search"],
  ["menu", "Menu"],
  ["callout", "Callout"],
] as const;

const windowScenes = [
  ["frame", "#window", "Window"],
  ["stack", "#stack", "Stack", "Two overlapping windows"],
  ["settings", "#settings", "Settings", "System Settings"],
] as const;
const scenes = [
  ["window", "#popover", "Popover"],
  ...windowScenes,
  ["components", "#components", "Components", "Component examples"],
] as const;

const scene = () => scenes.find(([, hash]) => hash === location.hash)?.[0] ?? "window";

function Playground({ darkSheet }: { darkSheet: CSSStyleSheet }) {
  const [mode, setMode] = useState<Mode>(() => matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  const [selection, setSelection] = useState<Material | "stack" | "settings" | "components">(scene);
  const [preview, , previewName] = scenes.find(([id]) => id === selection) ?? scenes[0];
  const windowScene = windowScenes.find(([id]) => id === preview);
  const [lastWindow, setLastWindow] = useState<typeof windowScenes[number]>(windowScenes[0]);
  const stacked = selection === "stack";
  const systemSettings = selection === "settings";
  const application = selection === "components";
  const frame = application || selection === "frame" || stacked || systemSettings;
  const material = frame ? "frame" : selection;
  const windows = useWindowScene(frame ? selection : null, mode);
  const { active, front } = windows;
  const { layout, sidebar: visibleSidebar } = front;
  const empty = frame && !!front.hidden;
  const [wallpaper, setWallpaper] = useState(wallpapers[0]);
  const [edits, setEdits] = useState<Record<Mode, Settings>>({ light: {}, dark: {} });
  const [values, setValues] = useState<Values>({});
  const controls = useRef<HTMLElement>(null);
  const [controlsHeight, setControlsHeight] = useState(0);
  const [exporting, setExporting] = useState(false);
  const [pointerFocus, setPointerFocus] = useState(false);
  const settings = edits[mode];
  const highlights = settings.highlights !== false;

  useEffect(() => {
    const navigate = () => setSelection(scene());
    window.addEventListener("hashchange", navigate);
    return () => window.removeEventListener("hashchange", navigate);
  }, []);

  useEffect(() => {
    if (windowScene) setLastWindow(windowScene);
  }, [windowScene]);

  useEffect(() => {
    if (!frame || !pointerFocus) return;
    // Safari can send just a Tab keyup both after a browser tab switch and
    // on entry from the address bar. Only the latter focuses a page element.
    let focusChanged = false;
    const focus = () => { focusChanged = true; };
    const blur = () => { focusChanged = false; };
    const tab = (event: KeyboardEvent) => {
      if (event.key !== "Tab") return;
      const down = event.type === "keydown";
      if (down && !event.repeat) focusChanged = false;
      if (focusChanged || (down && !event.ctrlKey && !event.metaKey)) setPointerFocus(false);
    };
    window.addEventListener("focusin", focus);
    window.addEventListener("blur", blur);
    window.addEventListener("keydown", tab, true);
    window.addEventListener("keyup", tab, true);
    return () => {
      window.removeEventListener("focusin", focus);
      window.removeEventListener("blur", blur);
      window.removeEventListener("keydown", tab, true);
      window.removeEventListener("keyup", tab, true);
    };
  }, [frame, pointerFocus]);

  useEffect(() => {
    if (!frame || !front.fullscreen || exporting) return;
    const exit = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !event.defaultPrevented && !event.repeat) front.act("exit");
    };
    window.addEventListener("keydown", exit);
    return () => window.removeEventListener("keydown", exit);
  }, [frame, front, exporting]);

  // Toggle the loaded sheet synchronously. Disabling the link itself can
  // trigger a refetch and leave the inspector one appearance behind.
  useLayoutEffect(() => {
    darkSheet.disabled = mode === "light";
  }, [mode, darkSheet]);

  // Read the actual CSS preset, including the single-pass blur when highlights are off.
  useLayoutEffect(() => {
    const selector = frame ? '.finder-window[data-front="true"] .dg-frame' : `.stage .dg-${material}`;
    const style = getComputedStyle(document.querySelector(selector)!);
    const read = (key: string) => parseFloat(style.getPropertyValue("--dg-" + key));
    setValues({
      radius: read("radius"),
      ...((!frame || visibleSidebar) && { blur: read("blur") }),
      ...((!frame || (visibleSidebar && active)) && { "tint-opacity": read("tint-opacity") }),
      ...(material === "window" && highlights && { diffusion: read("diffusion") }),
    });
  }, [mode, material, settings, highlights, frame, visibleSidebar, active, selection, front.title, front.values]);

  const update = (patch: Settings) => setEdits({ ...edits, [mode]: { ...settings, ...patch } });
  const change = (key: keyof Values) => (value: number) => {
    if (frame) front.change(key, value);
    else update({ [material]: { ...settings[material], [key]: value } });
  };
  const reset = () => {
    if (frame) windows.reset();
    else setEdits({ ...edits, [mode]: {} });
  };

  return (
    <>
      <header>
        {home && homeLabel && (
          <a className="home-link" href={home} aria-label={`Back to ${homeLabel}`} title={`Back to ${homeLabel}`}>
            <ArrowLeft aria-hidden="true" /><span>{homeLabel}</span>
          </a>
        )}
        <h1><span className="logo" />DuoGlass <span>Playground</span></h1>
        {github && (
          <a className="github-link" href={github} target="_blank" rel="noopener noreferrer">
            GitHub <ArrowUpRight aria-hidden="true" />
          </a>
        )}
        <button className="reset" aria-label="Reset" title={`Reset ${previewName} for this appearance`}
          disabled={frame ? !windows.dirty : !Object.keys(settings).length} onClick={reset}>
          <RotateCcw /><span>Reset</span>
        </button>
        <button className="primary" aria-label="Export" disabled={empty} onClick={() => setExporting(true)}><CodeXml /><span>Export</span></button>
      </header>
      <div className="workspace">
        <div className="canvas" data-mode={mode} style={{ colorScheme: mode }}
          onPointerDownCapture={event => {
            if (!frame || !event.isPrimary) return;
            // A mouse and a finger can both be primary at the same time.
            if (windows.dragging) {
              event.preventDefault();
              event.stopPropagation();
              return;
            }
            // A right-click or Control-click can open a menu without moving focus.
            const target = (event.target as Element).closest("button, [tabindex]");
            const primary = event.button === 0 && !event.ctrlKey;
            if (primary || (target && target !== document.activeElement)) setPointerFocus(true);
            setControlsHeight(controls.current!.getBoundingClientRect().height);
          }}>
          {frame ? (
            <section key={windows.key} className={`stage finder-stage ${wallpaper.id}`} aria-label="Window preview"
              data-dg-desktop="" data-pointer-focus={pointerFocus || undefined}
              onKeyDownCapture={event => {
                // Holding Enter must not trigger the newly focused restore button.
                if (event.key === "Enter" && event.repeat) {
                  event.preventDefault();
                  event.stopPropagation();
                }
              }}
              onKeyDown={event => {
                // Window actions consume their keys. Escape and ignored keys do not.
                if (event.defaultPrevented) setPointerFocus(false);
              }}
              onClickCapture={event => {
                // Use the actual button activation, including modified clicks.
                if ((event.target as Element).closest("button")) setPointerFocus(event.detail !== 0);
              }}
              onPointerDown={event => {
                if (active && event.isPrimary && event.button === 0 && event.target === event.currentTarget) windows.setActive(false);
              }}>
              {windows.frames.map(item => (
                <WindowPreview key={item.title} item={item} mode={mode} active={active && item.front}
                  covered={front.fullscreen && !item.front} setDrag={windows.setDrag} />
              ))}
              {!front.fullscreen && windows.frames.map(({ title, slot, act, hidden, layout, sidebar }) => hidden && (
                <button type="button" key={title} tabIndex={0} className="finder-shelf" data-target={title}
                  style={{ left: slot.x, top: slot.y, width: slot.width, height: slot.height }}
                  aria-label={`${hidden === "closed" ? "Reopen" : "Restore"} ${title}`} onClick={() => act("focus")}>
                  {hidden === "closed" ? <RotateCcw size={15} /> : (
                    <span className="finder-thumbnail" style={{ backgroundSize: `${sidebar ? 100 * layout.sidebarWidth / layout.bounds.width : 0}% 100%` }} />
                  )}
                  {title}
                </button>
              ))}
            </section>
          ) : (
            <Preview settings={settings} material={material} select={setSelection}
              wallpaper={wallpaper} setWallpaper={setWallpaper} />
          )}
        </div>
        <aside ref={controls} className="controls" aria-label="Material editor"
          style={{ minHeight: windows.dragging ? controlsHeight : undefined }}>
          <div className="row">
            <h2>Preview</h2>
            <div className="segments" role="group" aria-label="Appearance">
              <button aria-label="Light" title="Light" aria-pressed={mode === "light"} onClick={() => setMode("light")}><Sun /></button>
              <button aria-label="Dark" title="Dark" aria-pressed={mode === "dark"} onClick={() => setMode("dark")}><Moon /></button>
            </div>
          </div>
          <div className="scenes" role="group" aria-label="Preview">
            <button aria-pressed={!frame} onClick={() => { if (frame) location.hash = "#popover"; }}>Popover</button>
            <button aria-pressed={!!windowScene} onClick={() => { if (!windowScene) location.hash = lastWindow[1]; }}>Windows</button>
            <button aria-pressed={application} onClick={() => { if (!application) location.hash = "#components"; }}>Components</button>
          </div>
          {application ? <ComponentPicker item={front} /> : windowScene ? (
            <div className="previews" role="group" aria-label="Window scenes">
              {windowScenes.map(([id, hash, label, title]) => (
                <button key={id} aria-pressed={preview === id} title={title} onClick={() => { location.hash = hash; }}>
                  <PreviewIcon id={id} />{label}
                </button>
              ))}
            </div>
          ) : (
            <div className="previews" role="group" aria-label="Material">
              {surfaces.map(([key, label]) => (
                <button key={key} aria-pressed={key === material} onClick={() => setSelection(key)}>
                  <PreviewIcon id={key} />{label}
                </button>
              ))}
            </div>
          )}
          {frame && (
            <>
              <div className="backdrops" role="group" aria-label="Wallpaper">
                {wallpapers.map((item) => (
                  <button key={item.id} className={`swatch ${item.id}`} aria-label={item.name} title={item.name}
                    aria-pressed={wallpaper === item} onClick={() => setWallpaper(item)} />
                ))}
              </div>
              <p className="window-help" id="window-help">
                {empty ? "Choose a window on the wallpaper to bring it back." : front.fullscreen
                  ? "Move to the top to show the controls. Press Escape to exit full screen."
                  : application
                  ? <>Double-click the title bar to fill or restore. Hover over green for more layouts.</>
                  : systemSettings
                  ? <>Drag the top or bottom edge to resize.<br />Arrows move. Shift + ↑ or ↓ resizes.<br />Green toggles full height until you move.</>
                  : <>Drag the title bar, edges or divider.<br />Arrows move. Shift + arrows resize.<br />Option-click green to fit or restore.</>}
              </p>
              {stacked && (
                <div className="row window-picker">Front
                  <div className="segments" role="group" aria-label="Front window">
                    {windows.frames.map(({ title, front, hidden, act }) => (
                      <button key={title} aria-pressed={front && !hidden} onClick={() => act("focus")}
                        title={hidden && `${hidden === "closed" ? "Reopen" : "Restore"} ${title}`}>{title}</button>
                    ))}
                  </div>
                </div>
              )}
              {!empty && (
                <>
                  <label className="row">Active window
                    <input type="checkbox" role="switch" checked={active} onChange={(e) => windows.setActive(e.target.checked)} />
                  </label>
                  {!systemSettings && (
                    <label className="row">Sidebar
                      <input type="checkbox" role="switch" checked={visibleSidebar} onChange={(e) => front.showSidebar(e.target.checked)} />
                    </label>
                  )}
                  {visibleSidebar && layout.maxSidebar > layout.minSidebar && (
                    <Slider label="Sidebar width" value={layout.sidebarWidth} min={layout.minSidebar} max={layout.maxSidebar} onChange={change("sidebar-width")} />
                  )}
                </>
              )}
            </>
          )}
          <p className="opaque-note">Your display settings use opaque surfaces. You can still export the glass settings.</p>
          {!empty && !(frame && front.fullscreen) && values.radius !== undefined && (
            <>
              {values.blur !== undefined && (
                <Slider label="Blur" value={values.blur} max={frame ? 64 : 24} step={0.5} onChange={change("blur")} />
              )}
              {values["tint-opacity"] !== undefined && (
                <Slider label="Tint opacity" value={values["tint-opacity"]} max={1} step={0.001} unit="%" onChange={change("tint-opacity")} />
              )}
              <Slider label="Corner radius" value={values.radius} max={material === "field" ? 16 : 36} onChange={change("radius")} />
              {material === "window" && (
                <>
                  <hr />
                  <label className="row">Highlights
                    <input type="checkbox" role="switch" checked={highlights}
                      onChange={(event) => update({ highlights: event.target.checked })} />
                  </label>
                  {values.diffusion !== undefined && <Slider label="Diffusion" value={values.diffusion} unit="%" max={1} step={0.01} onChange={change("diffusion")} />}
                  <Slider label="Refraction" value={settings.offset ?? DEFAULT_OFFSET} max={100} onChange={(offset) => update({ offset })} />
                </>
              )}
            </>
          )}
        </aside>
      </div>
      {exporting && <Export mode={mode} material={material}
        values={frame && visibleSidebar ? { ...values, "sidebar-width": layout.sidebarWidth } : values} settings={settings}
        windowState={{ active, sidebar: visibleSidebar }} close={() => setExporting(false)} />}
    </>
  );
}

function loadedSheet(selector: string) {
  const sheet = document.querySelector<HTMLLinkElement>(selector)?.sheet;
  // An HTTP error can leave an empty sheet. Browsers restrict access to
  // cssRules when opening the standalone build directly from disk.
  if (sheet && location.protocol !== "file:" && !sheet.cssRules.length) return null;
  return sheet;
}

// WebKit can run the deferred script before either stylesheet is ready.
// The very first layout effect needs both to read the selected preset.
window.addEventListener("load", () => {
  const main = loadedSheet('link[rel="stylesheet"]:not(#dark)');
  const dark = loadedSheet("#dark");
  createRoot(root).render(main && dark ? <Playground darkSheet={dark} /> : (
    <header>
      <h1>Couldn’t load the Playground styles.</h1>
      <button className="primary" onClick={() => location.reload()}>Try again</button>
    </header>
  ));
}, { once: true });

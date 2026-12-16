import { AppWindow, ArrowLeft, ArrowUpRight, Check, CodeXml, Copy, ListFilter, MessageSquare, Moon, RotateCcw, Search, Sun, X } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";

import { DEFAULT_OFFSET } from "@duoupdater/glass/refraction";
import { Preview, variables, wallpapers, type Material, type Settings, type Values } from "./Preview";
import { WindowPreview } from "./WindowPreview";
import { restoreSidebar, windowLayout, type Adjustment, type Bounds } from "./windowLayout";
import "@duoupdater/glass/base.css";
import "./playground.css";

const root = document.getElementById("root")!;
const { home, homeLabel, github } = root.dataset;

const surfaces = [
  ["window", "Panel", AppWindow],
  ["field", "Search", Search],
  ["menu", "Menu", ListFilter],
  ["callout", "Callout", MessageSquare],
] as const;

type Mode = "light" | "dark";
const initialWindow = { active: true, sidebar: true };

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
  windowState: typeof initialWindow;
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

const scene = () => location.hash === "#window" ? "frame" : "window";

function Playground() {
  const [mode, setMode] = useState<Mode>(() => matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  const [material, setMaterial] = useState<Material>(scene);
  const [wallpaper, setWallpaper] = useState(wallpapers[0]);
  const [edits, setEdits] = useState<Record<Mode, Settings>>({ light: {}, dark: {} });
  const [values, setValues] = useState<Values>({});
  const [windowState, setWindowState] = useState(initialWindow);
  const [windowKey, setWindowKey] = useState(0);
  const [canvas, setCanvas] = useState({ width: 1120, height: 660 });
  const [placement, setPlacement] = useState<Bounds | null>(null);
  const [reveal, setReveal] = useState<{ width: number; automatic: boolean } | null>(null);
  const [draft, setDraft] = useState<Adjustment | null>(null);
  const controls = useRef<HTMLElement>(null);
  const [controlsHeight, setControlsHeight] = useState(0);
  const [exporting, setExporting] = useState(false);
  const settings = edits[mode];
  const { frame: frameEdits, ...popoverEdits } = settings;
  const highlights = settings.highlights !== false;
  const frame = material === "frame";
  const { active, sidebar } = windowState;
  const split = draft && "sidebarWidth" in draft ? draft.sidebarWidth : undefined;
  const preferred = frameEdits?.["sidebar-width"];
  // Recompute any room made for the sidebar on the current canvas. Never
  // commit the temporary dimensions imposed by a smaller viewport.
  const expanded = reveal && restoreSidebar(windowLayout(canvas, placement, false, reveal.width), reveal.automatic);
  const layout = windowLayout(canvas, draft && "bounds" in draft ? draft.bounds : expanded ?? placement,
    sidebar, split || preferred);
  const visibleSidebar = sidebar && split !== 0;

  useEffect(() => {
    const navigate = () => setMaterial(scene());
    window.addEventListener("hashchange", navigate);
    return () => window.removeEventListener("hashchange", navigate);
  }, []);

  // Toggle the loaded sheet synchronously. Disabling the link itself can
  // trigger a refetch and leave the inspector one appearance behind.
  useLayoutEffect(() => {
    document.querySelector<HTMLLinkElement>("#dark")!.sheet!.disabled = mode === "light";
  }, [mode]);

  // Preserve the chosen geometry while the stage adapts to the viewport.
  useLayoutEffect(() => {
    if (!frame) return;
    const element = document.querySelector<HTMLElement>(".finder-stage")!;
    const measure = () => {
      const { clientWidth: width, clientHeight: height } = element;
      if (width && height) setCanvas({ width, height });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => {
      observer.disconnect();
      setDraft(null);
    };
  }, [frame, windowKey]);

  // Read the actual CSS preset, including the single-pass blur when highlights are off.
  useLayoutEffect(() => {
    const style = getComputedStyle(document.querySelector(`.stage .dg-${material}`)!);
    const read = (key: string) => parseFloat(style.getPropertyValue("--dg-" + key));
    setValues({
      radius: read("radius"),
      ...((!frame || visibleSidebar) && { blur: read("blur") }),
      ...((!frame || (visibleSidebar && active)) && { "tint-opacity": read("tint-opacity") }),
      ...(material === "window" && highlights && { diffusion: read("diffusion") }),
    });
  }, [mode, material, settings, highlights, frame, visibleSidebar, active]);

  const update = (patch: Settings) => setEdits({ ...edits, [mode]: { ...settings, ...patch } });
  const change = (key: keyof Values) => (value: number) =>
    update({ [material]: { ...settings[material], [key]: value } });
  const commit = (adjustment: Adjustment) => {
    setDraft(null);
    if ("bounds" in adjustment) {
      setPlacement(adjustment.bounds);
      setReveal(null);
    } else if (adjustment.sidebarWidth) change("sidebar-width")(adjustment.sidebarWidth);
    else setWindowState({ ...windowState, sidebar: false });
  };
  const showSidebar = (show: boolean) => {
    // A reveal can grow the frame, but a narrower split must not shrink it.
    if (show && (placement || layout.sidebarWidth > layout.maxSidebar)) setReveal({
      width: Math.max(reveal?.width ?? 0, preferred ?? 0),
      automatic: preferred === undefined || !!reveal?.automatic,
    });
    setWindowState({ ...windowState, sidebar: show });
  };
  const reset = () => {
    const keep = frame ? popoverEdits : { frame: frameEdits };
    setEdits({ ...edits, [mode]: keep });
    if (frame) {
      setWindowState(initialWindow);
      // Start with a fresh frame, without replaying a sidebar reveal.
      setWindowKey(key => key + 1);
      setDraft(null);
      setPlacement(null);
      setReveal(null);
    }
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
        <button className="reset" aria-label="Reset" title={`Reset ${frame ? "Window" : "Popover"} for this appearance`}
          disabled={frame ? !frameEdits && !placement && !expanded && active && sidebar : !Object.keys(popoverEdits).length} onClick={reset}>
          <RotateCcw /><span>Reset</span>
        </button>
        <button className="primary" aria-label="Export" onClick={() => setExporting(true)}><CodeXml /><span>Export</span></button>
      </header>
      <div className="workspace">
        <div className="canvas" data-mode={mode} style={{ colorScheme: mode }}
          onPointerDownCapture={event => {
            // Removing sliders mid-drag must not scroll a short page and cancel the gesture.
            if (frame && event.isPrimary) setControlsHeight(controls.current!.getBoundingClientRect().height);
          }}>
          {frame
            ? <WindowPreview key={windowKey} settings={settings} mode={mode} wallpaper={wallpaper.id} layout={layout}
                active={active} sidebar={visibleSidebar} preview={setDraft} commit={commit}
                activate={(next) => { if (next !== active) setWindowState({ ...windowState, active: next }); }} />
            : <Preview settings={settings} material={material} select={setMaterial}
                wallpaper={wallpaper} setWallpaper={setWallpaper} />}
        </div>
        <aside ref={controls} className="controls" aria-label="Material editor"
          style={{ minHeight: draft ? controlsHeight : undefined }}>
          <div className="row">
            <h2>Preview</h2>
            <div className="segments" role="group" aria-label="Appearance">
              <button aria-label="Light" title="Light" aria-pressed={mode === "light"} onClick={() => setMode("light")}><Sun /></button>
              <button aria-label="Dark" title="Dark" aria-pressed={mode === "dark"} onClick={() => setMode("dark")}><Moon /></button>
            </div>
          </div>
          <div className="segments scenes" role="group" aria-label="Preview">
            <button aria-pressed={!frame} onClick={() => { if (frame) location.hash = "popover"; }}>Popover</button>
            <button aria-pressed={frame} onClick={() => { if (!frame) location.hash = "window"; }}>Window</button>
          </div>
          {frame ? (
            <>
              <div className="backdrops" role="group" aria-label="Wallpaper">
                {wallpapers.map((item) => (
                  <button key={item.id} className={`swatch ${item.id}`} aria-label={item.name} title={item.name}
                    aria-pressed={wallpaper === item} onClick={() => setWallpaper(item)} />
                ))}
              </div>
              <p className="window-help" id="window-help">Drag the title bar, edges or divider.<br />
                Arrow keys move. Shift + arrows resize.</p>
              <label className="row">Active window
                <input type="checkbox" role="switch" checked={active} onChange={(e) => setWindowState({ ...windowState, active: e.target.checked })} />
              </label>
              <label className="row">Sidebar
                <input type="checkbox" role="switch" checked={visibleSidebar} onChange={(e) => showSidebar(e.target.checked)} />
              </label>
              {visibleSidebar && layout.maxSidebar > layout.minSidebar && (
                <Slider label="Sidebar width" value={layout.sidebarWidth} min={layout.minSidebar} max={layout.maxSidebar} onChange={change("sidebar-width")} />
              )}
            </>
          ) : (
            <div className="surfaces" role="group" aria-label="Material">
              {surfaces.map(([key, label, Icon]) => (
                <button key={key} aria-pressed={key === material} onClick={() => setMaterial(key)}>
                  <Icon />{label}
                </button>
              ))}
            </div>
          )}
          <p className="opaque-note">Your display settings use opaque surfaces. You can still export the glass settings.</p>
          {values.radius !== undefined && (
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

createRoot(root).render(<Playground />);

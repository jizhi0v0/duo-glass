import { AppWindow, ArrowLeft, ArrowUpRight, Check, CodeXml, Copy, ListFilter, MessageSquare, Moon, RotateCcw, Search, Sun, X } from "lucide-react";
import { useLayoutEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";

import { DEFAULT_OFFSET } from "@duoupdater/glass/refraction";
import { Preview, variables, type Material, type Settings, type Values } from "./Preview";
import "@duoupdater/glass/base.css";
import "./playground.css";

const root = document.getElementById("root")!;
const { home, homeLabel, github } = root.dataset;

const surfaces = [
  ["window", "Window", AppWindow],
  ["field", "Search", Search],
  ["menu", "Menu", ListFilter],
  ["callout", "Callout", MessageSquare],
] as const;

type Mode = "light" | "dark";

function Slider({ label, value, max, onChange, unit = "px", step = 1 }: {
  label: string;
  value: number;
  max: number;
  onChange: (value: number) => void;
  unit?: "px" | "%";
  step?: number;
}) {
  const display = unit === "%" ? Math.round(value * 1000) / 10 : value;
  return (
    <label className="slider">
      {label}<span>{display}{unit}</span>
      <input type="range" aria-label={label} aria-valuetext={display + unit} min={0} max={max}
        step={step} value={value} onChange={(event) => onChange(event.target.valueAsNumber)}
        style={{ backgroundSize: `${100 * value / max}% 100%` }} />
    </label>
  );
}

function Export({ mode, material, values, settings, close }: {
  mode: Mode;
  material: Material;
  values: Values;
  settings: Settings;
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
  const effects = material === "window" ? { highlights: settings.highlights !== false, offset: settings.offset ?? DEFAULT_OFFSET } : {};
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
      <p>Load <code>@duoupdater/glass/material.css</code> before your overrides.</p>
      <div className="segments">
        {(["CSS", "JSON"] as const).map((f) => (
          <button key={f} aria-pressed={format === f} onClick={() => { setFormat(f); setStatus(""); }}>{f}</button>
        ))}
      </div>
      <pre><code ref={code}>{text}</code></pre>
      {material === "window" && (
        <p>{effects.highlights ? "Include <GlassHighlights />." : "Omit <GlassHighlights />."}{" "}
          {effects.offset ? `Place <WallpaperRefraction target={panel} offset={${effects.offset}} /> before the window on an opaque wallpaper.` : "Omit <WallpaperRefraction />."}</p>
      )}
      {material === "callout" && <p>Run <code>shapeCallout</code> after layout and whenever the size, anchor or radius changes.</p>}
      <div className="row">
        <span role="status">{status}</span>
        <button className="primary" onClick={copy}>{status === "Copied" ? <Check /> : <Copy />} Copy {format}</button>
      </div>
    </dialog>
  );
}

function Playground() {
  const [mode, setMode] = useState<Mode>(() => matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  const [material, setMaterial] = useState<Material>("window");
  const [edits, setEdits] = useState<Record<Mode, Settings>>({ light: {}, dark: {} });
  const [values, setValues] = useState<Values>({});
  const [exporting, setExporting] = useState(false);
  const settings = edits[mode];
  const highlights = settings.highlights !== false;

  // Toggle the loaded sheet synchronously. Disabling the link itself can
  // trigger a refetch and leave the inspector one appearance behind.
  useLayoutEffect(() => {
    document.querySelector<HTMLLinkElement>("#dark")!.sheet!.disabled = mode === "light";
  }, [mode]);

  // Read the actual CSS preset, including the single-pass blur when highlights are off.
  useLayoutEffect(() => {
    const style = getComputedStyle(document.querySelector(`.stage .dg-${material}`)!);
    const read = (key: string) => parseFloat(style.getPropertyValue("--dg-" + key));
    setValues({
      blur: read("blur"), radius: read("radius"), "tint-opacity": read("tint-opacity"),
      ...(material === "window" && highlights && { diffusion: read("diffusion") }),
    });
  }, [mode, material, settings, highlights]);

  const update = (patch: Settings) => setEdits({ ...edits, [mode]: { ...settings, ...patch } });
  const change = (key: keyof Values) => (value: number) =>
    update({ [material]: { ...settings[material], [key]: value } });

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
        <button className="reset" aria-label="Reset" title="Reset materials for this appearance"
          disabled={!Object.keys(settings).length} onClick={() => setEdits({ ...edits, [mode]: {} })}>
          <RotateCcw /><span>Reset</span>
        </button>
        <button className="primary" aria-label="Export" onClick={() => setExporting(true)}><CodeXml /><span>Export</span></button>
      </header>
      <div className="workspace">
        <div className="canvas" data-mode={mode} style={{ colorScheme: mode }}>
          <Preview settings={settings} material={material} select={setMaterial} />
        </div>
        <aside className="controls" aria-label="Material editor">
          <div className="row">
            <h2>Material</h2>
            <div className="segments" role="group" aria-label="Appearance">
              <button aria-label="Light" title="Light" aria-pressed={mode === "light"} onClick={() => setMode("light")}><Sun /></button>
              <button aria-label="Dark" title="Dark" aria-pressed={mode === "dark"} onClick={() => setMode("dark")}><Moon /></button>
            </div>
          </div>
          <div className="surfaces" role="group" aria-label="Material">
            {surfaces.map(([key, label, Icon]) => (
              <button key={key} aria-pressed={key === material} onClick={() => setMaterial(key)}>
                <Icon />{label}
              </button>
            ))}
          </div>
          <p className="opaque-note">Your display settings use opaque surfaces. You can still export the glass settings.</p>
          {values.blur !== undefined && (
            <>
              <Slider label="Blur" value={values.blur} max={24} step={0.5} onChange={change("blur")} />
              <Slider label="Tint opacity" value={values["tint-opacity"]!} max={1} step={0.001} unit="%" onChange={change("tint-opacity")} />
              <Slider label="Corner radius" value={values.radius!} max={material === "field" ? 16 : 36} onChange={change("radius")} />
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
      {exporting && <Export mode={mode} material={material} values={values} settings={settings} close={() => setExporting(false)} />}
    </>
  );
}

createRoot(root).render(<Playground />);

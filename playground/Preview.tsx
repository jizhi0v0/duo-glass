import { ArrowUpDown, Check, Info, Search } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";

import { shapeCallout } from "@duoupdater/glass/callout";
import { GlassHighlights } from "@duoupdater/glass/react";
import { WallpaperRefraction, type RefractionBounds } from "@duoupdater/glass/refraction";

export type Material = "window" | "field" | "menu" | "callout" | "frame";
export type Values = Partial<Record<"blur" | "radius" | "tint-opacity" | "diffusion" | "sidebar-width", number>>;
export type Settings = Partial<Record<Material, Values>> & { offset?: number; highlights?: boolean };

export function variables(values: Values = {}) {
  return Object.fromEntries(Object.entries(values).map(([key, value]) => [
    `--dg-${key}`, key === "tint-opacity" || key === "diffusion" ? String(value) : `${value}px`,
  ]));
}

export const wallpapers = [
  { id: "iris", name: "Iris", category: "Abstract" },
  { id: "fjord", name: "Fjord", category: "Landscape" },
  { id: "ember", name: "Ember", category: "Gradient" },
  { id: "grid", name: "Grid", category: "Calibration" },
];

const orders = ["Default", "Name", "Category"] as const;

function Callout({ anchor, values }: { anchor: RefObject<HTMLButtonElement | null>; values?: Values }) {
  const bubble = useRef<HTMLElement>(null);
  const outline = useRef<SVGPathElement>(null);

  useLayoutEffect(() => {
    const box = bubble.current!;
    const button = anchor.current!;
    const draw = () => shapeCallout(box, outline.current!, button.offsetLeft + button.offsetWidth / 2 - box.offsetLeft, false);
    draw();
    const observer = new ResizeObserver(draw);
    observer.observe(box);
    observer.observe(button);
    return () => observer.disconnect();
  }, [anchor, values?.radius]);

  return (
    <aside ref={bubble} className="dg-callout" style={variables(values)} id="about">
      <svg className="dg-callout-edge" aria-hidden="true"><path ref={outline} /></svg>
      <div>
        <strong>Wallpaper refraction</strong>
        <p>Choose Grid to see how the glass bends straight lines along the window’s edge.</p>
      </div>
    </aside>
  );
}

export function Preview({ material, select, settings, wallpaper, setWallpaper }: {
  material: Material;
  select: (material: Material) => void;
  settings: Settings;
  wallpaper: typeof wallpapers[number];
  setWallpaper: (item: typeof wallpapers[number]) => void;
}) {
  const panel = useRef<HTMLElement>(null);
  const sort = useRef<HTMLButtonElement>(null);
  const info = useRef<HTMLButtonElement>(null);
  const [query, setQuery] = useState("");
  const [order, setOrder] = useState<typeof orders[number]>("Default");
  const [bounds, setBounds] = useState<RefractionBounds>();
  const results = wallpapers.filter(({ name, category }) =>
    (name + " " + category).toLowerCase().includes(query.trim().toLowerCase()));
  if (order !== "Default") {
    const key = order === "Name" ? "name" : "category";
    results.sort((a, b) => a[key].localeCompare(b[key]));
  }

  // A radius edit changes the displacement map without resizing the window.
  useLayoutEffect(() => {
    const box = panel.current!;
    const measure = () => setBounds({
      x: box.offsetLeft, y: box.offsetTop, width: box.offsetWidth, height: box.offsetHeight,
      radius: parseFloat(getComputedStyle(box).borderTopLeftRadius),
    });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    observer.observe(box.parentElement!);
    return () => observer.disconnect();
  }, [settings.window?.radius]);

  const menu = material === "menu";
  const about = material === "callout";
  // Tab past the overlay to the inspector. A click on an exposed part of
  // the list or field still switches surfaces directly.
  const backgroundTabIndex = menu || about ? -1 : undefined;

  // A pointer click in Safari can leave keyboard focus on the document body.
  useEffect(() => {
    if (!menu && !about) return;
    const dismiss = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.isComposing || event.defaultPrevented) return;
      // Tab past the last dialog button can also leave focus on the body.
      if (document.querySelector("dialog[open]")) return;
      event.preventDefault();
      select("window");
      if (panel.current?.contains(document.activeElement)) {
        (menu ? sort : info).current?.focus();
      }
    };
    document.addEventListener("keydown", dismiss);
    return () => document.removeEventListener("keydown", dismiss);
  }, [menu, about, select]);

  return (
    <section
      className={`stage ${wallpaper.id}`}
      aria-label="Live preview"
      onClick={(event) => {
        if (event.target === event.currentTarget) select("window");
      }}
    >
      {bounds && settings.offset !== 0 && <WallpaperRefraction target={bounds} offset={settings.offset} />}
      <section ref={panel} className="dg-window" style={variables(settings.window)} aria-label="Wallpapers">
        {settings.highlights !== false && <GlassHighlights />}
        <div className="dg-content">
          <div className="title">
            <h2>Wallpapers</h2>
            <button ref={info} aria-label="About refraction" aria-expanded={about}
              onClick={() => select(about ? "window" : "callout")}>
              <Info size={17} />
            </button>
            {about && <Callout anchor={info} values={settings.callout} />}
            <button ref={sort} aria-label="Sort wallpapers" aria-expanded={menu}
              onClick={() => select(menu ? "window" : "menu")}>
              <ArrowUpDown size={17} />
            </button>
            {menu && (
              <div className="dg-menu" style={variables(settings.menu)} role="group" aria-label="Sort by">
                <div>
                  <strong>Sort by</strong>
                  {orders.map((item) => (
                    <button key={item} aria-pressed={order === item} onClick={() => {
                      setOrder(item);
                      select("window");
                      sort.current?.focus();
                    }}>
                      {order === item && <Check size={15} />}{item}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
          <label className="dg-field" style={variables(settings.field)}>
            <Search size={15} />
            <input type="search" aria-label="Search wallpapers" placeholder="Search wallpapers" value={query}
              tabIndex={backgroundTabIndex}
              onClick={() => select("field")}
              onChange={(event) => {
                select("field");
                setQuery(event.target.value);
              }} />
          </label>
          <div className="wallpapers">
            {results.map((item) => (
              <button key={item.id} tabIndex={backgroundTabIndex} aria-pressed={wallpaper === item} onClick={() => {
                setWallpaper(item);
                select("window");
              }}>
                <span className={`swatch ${item.id}`} />
                <span>{item.name}<small>{item.category}</small></span>
                {wallpaper === item && <Check size={18} strokeWidth={3} />}
              </button>
            ))}
            {!results.length && <p role="status">No matches for “{query}”</p>}
          </div>
        </div>
      </section>
    </section>
  );
}

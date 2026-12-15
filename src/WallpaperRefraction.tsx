"use client";

import { useEffect, useId, useRef, type RefObject } from "react";

// Red and green encode the inward normal of the rounded rectangle.
// A neutral center leaves the wallpaper in place. This canvas contains
// vectors only, never the desktop, the text or the application icons.
function displacement(ctx: CanvasRenderingContext2D, width: number, height: number, radius: number, band: number) {
  ctx.canvas.width = width;
  ctx.canvas.height = height;
  const field = ctx.createImageData(width, height);
  const pixels = field.data;
  for (let y = 0; y < height; y++) {
    const dy = y + 0.5 - height / 2;
    const qy = Math.abs(dy) - height / 2 + radius;
    for (let x = 0; x < width; x++) {
      const dx = x + 0.5 - width / 2;
      const qx = Math.abs(dx) - width / 2 + radius;
      const u = Math.max(qx, 0);
      const v = Math.max(qy, 0);
      const length = Math.sqrt(u * u + v * v);
      const inside = radius - length - Math.min(Math.max(qx, qy), 0);
      const weight = inside >= 0 && inside < band ? 127.5 * (1 - inside / band) ** 2 : 0;
      const nx = length ? u / length : Number(qx >= qy);
      const ny = length ? v / length : Number(qy > qx);
      const i = (y * width + x) * 4;
      pixels[i] = Math.round(127.5 - Math.sign(dx) * nx * weight);
      pixels[i + 1] = Math.round(127.5 - Math.sign(dy) * ny * weight);
      pixels[i + 3] = 255;
    }
  }
  ctx.putImageData(field, 0, 0);
  return ctx.canvas.toDataURL();
}

/** A nested overlay can supply its measured bounds relative to the wallpaper. */
export type RefractionBounds = { x: number; y: number; width: number; height: number; radius: number };
type Field = { size: string; url: string };

function clip({ x, y, width, height, radius }: RefractionBounds) {
  return `inset(${y}px calc(100% - ${x + width}px) calc(100% - ${y + height}px) ${x}px round ${radius}px)`;
}

export const DEFAULT_OFFSET = 56;

/** Place before the windows on a positioned, opaque CSS background. */
export function WallpaperRefraction({
  target,
  offset = DEFAULT_OFFSET,
  band = 10,
}: {
  target: RefObject<HTMLElement | null> | RefractionBounds;
  offset?: number;
  band?: number;
}) {
  const id = useId();
  const layer = useRef<HTMLDivElement>(null);
  const image = useRef<SVGFEImageElement>(null);
  // Measured menus can move without changing shape. Keep their maps across
  // position changes as well as the two resting sizes of a resizable window.
  const fields = useRef<{ latest?: Field; previous?: Field }>({});
  // A measured menu can move every frame. Position the layer in JSX so
  // those moves never restart the timer for a pending change in shape.
  const panelRef = "current" in target ? target : null;
  const bounds = "current" in target ? undefined : target;
  const { width: measuredWidth, height: measuredHeight, radius: measuredRadius } = bounds ?? {};

  useEffect(() => {
    const surface = layer.current;
    const map = image.current;
    const panel = panelRef?.current;
    if (!surface || !map || !offset || typeof ResizeObserver === "undefined") return;
    const cache = fields.current;
    let settle: number | undefined;
    let requested: string | undefined;
    const position = () => {
      const width = panel?.offsetWidth ?? measuredWidth;
      const height = panel?.offsetHeight ?? measuredHeight;
      const corner = panel ? parseFloat(getComputedStyle(panel).borderTopLeftRadius) : measuredRadius;
      // The stylesheet hides this surface for reduced transparency and
      // forced colours. ResizeObserver also reports when it becomes visible.
      if (!width || !height || corner === undefined || !surface.offsetWidth) {
        window.clearTimeout(settle);
        requested = undefined;
        surface.style.visibility = "hidden";
        return;
      }
      const radius = Math.min(corner, width / 2, height / 2);
      if (panel) {
        const x = panel.offsetLeft;
        const y = panel.offsetTop;
        map.setAttribute("x", String(x));
        map.setAttribute("y", String(y));
        map.setAttribute("width", String(width));
        map.setAttribute("height", String(height));
        surface.style.clipPath = clip({ x, y, width, height, radius });
      }
      surface.style.visibility = cache.latest ? "visible" : "hidden";

      // Keep the SVG in CSS pixels but address whole pixels on the canvas.
      const w = Math.max(1, Math.round(width));
      const h = Math.max(1, Math.round(height));
      const size = [w, h, radius, band].join("/");
      if (size === requested) return;
      requested = size;
      window.clearTimeout(settle);
      if (cache.latest?.size === size) return;
      const update = () => {
        let next = cache.previous;
        if (next?.size !== size) {
          const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
          if (!ctx) {
            requested = undefined;
            surface.style.visibility = "hidden";
            return;
          }
          next = { size, url: displacement(ctx, w, h, radius, band) };
        }
        cache.previous = cache.latest;
        cache.latest = next;
        map.setAttribute("href", next.url);
        surface.style.visibility = "visible";
      };
      // Scale the last field until a new size settles.
      if (!cache.latest || cache.previous?.size === size) update();
      else settle = window.setTimeout(update, 64);
    };
    const observer = new ResizeObserver(position);
    observer.observe(surface);
    if (panel) observer.observe(panel);
    else position();
    return () => {
      observer.disconnect();
      window.clearTimeout(settle);
      surface.style.visibility = "hidden";
    };
  }, [panelRef, measuredWidth, measuredHeight, measuredRadius, offset, band]);

  return (
    <>
      <div
        ref={layer}
        aria-hidden="true"
        className="dg-refraction"
        style={{ filter: `url("#${id}")`, clipPath: bounds && clip(bounds) }}
      />
      <svg aria-hidden="true" width="0" height="0" style={{ position: "absolute" }}>
        <defs>
          <filter id={id} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
            <feImage
              ref={image}
              x={bounds?.x}
              y={bounds?.y}
              width={bounds?.width}
              height={bounds?.height}
              preserveAspectRatio="none"
              result="field"
            />
            <feDisplacementMap in="SourceGraphic" in2="field" xChannelSelector="R" yChannelSelector="G" scale={2 * offset} />
            <feComposite in2="field" operator="in" />
          </filter>
        </defs>
      </svg>
    </>
  );
}

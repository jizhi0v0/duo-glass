import { useId, type CSSProperties } from "react";

// In light mode, lift the low channels of very bright colours. In dark
// mode, reduce highlights without flattening the hue of a bright object.
// Compute the adjustment from luminance, with a smaller per-channel term.
function curve(knee: number, slope: number, desaturation: number) {
  const dark = slope < 0;
  const luma = [0.2126, 0.7152, 0.0722];
  const offset = dark ? 1 : 0;
  // feColorMatrix clamps at 0 and 1, so the composite adds just the
  // positive part in light mode or just the negative part in dark mode.
  const rows = luma.flatMap((_, channel) => [
    ...luma.map((w, i) => w * (slope + desaturation) - (i === channel ? desaturation : 0)),
    0, offset - knee * slope,
  ]);

  // WebKit skips SVG backdrop filters. Blend the equivalent linear
  // transform with the original via lighten / darken instead.
  const gain = 1 + slope;
  const brightness = gain - 2 * knee * slope;
  const level = `contrast(${gain / brightness}) brightness(${brightness})`;
  const colour = `saturate(${(1 - desaturation) / gain})`;
  return {
    values: [...rows, 0, 0, 0, 1, 0].join(" "),
    offset: -offset,
    blend: dark ? `${level} ${colour}` : `${colour} ${level}`,
  };
}

const light = curve(0.98, 0.215, 0.39);
const dark = curve(0.484, -0.548, 0.096);

export function GlassHighlights() {
  const id = useId();
  return (
    <>
      <div aria-hidden="true" className="dg-diffusion" />
      <div
        aria-hidden="true"
        className="dg-highlights"
        style={{
          "--dg-light-curve": `url("#${id}-light")`,
          "--dg-dark-curve": `url("#${id}-dark")`,
          "--dg-light-blend": light.blend,
          "--dg-dark-blend": dark.blend,
        } as CSSProperties}
      >
        <svg width="0" height="0">
          <defs>
            {[light, dark].map((tone) => (
              <filter
                key={tone.offset}
                id={`${id}-${tone === dark ? "dark" : "light"}`}
                x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB"
              >
                <feColorMatrix values={tone.values} />
                <feComposite in="SourceGraphic" operator="arithmetic" k2="1" k3="1" k4={tone.offset} />
              </filter>
            ))}
          </defs>
        </svg>
      </div>
    </>
  );
}

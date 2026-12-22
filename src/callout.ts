// The stroke and the backdrop use the same contour. Its pointer is centred on
// the trigger unless the available screen space pushes it against a corner.
export function shapeCallout(
  surface: HTMLElement, outline: SVGPathElement, anchor: number, above: boolean, fitCorners = false,
) {
  const style = getComputedStyle(surface);
  // Read the layout size independently of the opening scale animation.
  const width = parseFloat(style.width);
  const height = parseFloat(style.height);
  const radius = Math.min(parseFloat(style.borderRadius), width / 2, height / 2);
  const bleed = parseFloat(style.getPropertyValue("--dg-bleed"));
  // Normally the pointer stays between the two corners. For a tooltip
  // against an edge, compress only the adjacent corner and half-pointer
  // horizontally so the tip can still point at the trigger.
  const half = Math.min(15, width / 2 - radius);
  const margin = radius + half;
  const inset = fitCorners ? 0 : margin;
  const x = Math.max(inset, Math.min(anchor, width - inset));
  const left = x < margin ? x / margin : 1;
  const right = width - x < margin ? (width - x) / margin : 1;
  const tip = -0.7 * half;
  const handle = 0.35 * half;
  const corner = radius * 0.34;
  const y = (v: number) => above ? height - v : v;
  surface.style.transformOrigin = `${x}px ${y(tip)}px`;
  const path = [
    `M ${radius * left} ${y(0)} H ${x - half * left}`,
    `C ${x - (half - handle) * left} ${y(0)} ${x - handle * left} ${y(tip)} ${x} ${y(tip)}`,
    `C ${x + handle * right} ${y(tip)} ${x + (half - handle) * right} ${y(0)} ${x + half * right} ${y(0)} H ${width - radius * right}`,
    `C ${width - corner * right} ${y(0)} ${width} ${y(corner)} ${width} ${y(radius)} V ${y(height - radius)}`,
    `C ${width} ${y(height - corner)} ${width - corner} ${y(height)} ${width - radius} ${y(height)} H ${radius}`,
    `C ${corner} ${y(height)} 0 ${y(height - corner)} 0 ${y(height - radius)} V ${y(radius)}`,
    `C 0 ${y(corner)} ${corner * left} ${y(0)} ${radius * left} ${y(0)} Z`,
  ].join(" ");
  const box = `${-bleed} ${-bleed} ${width + 2 * bleed} ${height + 2 * bleed}`;
  const mask = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}" preserveAspectRatio="none"><path d="${path}"/></svg>`;
  surface.style.setProperty("--dg-shape", `url("data:image/svg+xml,${encodeURIComponent(mask)}")`);
  outline.setAttribute("d", path);
}

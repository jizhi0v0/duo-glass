// The stroke and the backdrop use the same contour. Its pointer is centred on
// the trigger unless the available screen space pushes it against a corner.
export function shapeCallout(surface: HTMLElement, outline: SVGPathElement, anchor: number, above: boolean) {
  const style = getComputedStyle(surface);
  // Read the layout size independently of the opening scale animation.
  const width = parseFloat(style.width);
  const height = parseFloat(style.height);
  const radius = Math.min(parseFloat(style.borderRadius), width / 2, height / 2);
  const bleed = parseFloat(style.getPropertyValue("--dg-bleed"));
  // Keep the pointer inside the straight segment between the two corners.
  const half = Math.min(15, width / 2 - radius);
  const margin = radius + half;
  const x = Math.max(margin, Math.min(anchor, width - margin));
  const tip = -0.7 * half;
  const handle = 0.35 * half;
  const corner = radius * 0.34;
  const y = (v: number) => above ? height - v : v;
  surface.style.transformOrigin = `${x}px ${y(tip)}px`;
  const path = [
    `M ${radius} ${y(0)} H ${x - half}`,
    `C ${x - half + handle} ${y(0)} ${x - handle} ${y(tip)} ${x} ${y(tip)}`,
    `S ${x + half - handle} ${y(0)} ${x + half} ${y(0)} H ${width - radius}`,
    `C ${width - corner} ${y(0)} ${width} ${y(corner)} ${width} ${y(radius)} V ${y(height - radius)}`,
    `C ${width} ${y(height - corner)} ${width - corner} ${y(height)} ${width - radius} ${y(height)} H ${radius}`,
    `C ${corner} ${y(height)} 0 ${y(height - corner)} 0 ${y(height - radius)} V ${y(radius)}`,
    `C 0 ${y(corner)} ${corner} ${y(0)} ${radius} ${y(0)} Z`,
  ].join(" ");
  const box = `${-bleed} ${-bleed} ${width + 2 * bleed} ${height + 2 * bleed}`;
  const mask = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}" preserveAspectRatio="none"><path d="${path}"/></svg>`;
  surface.style.setProperty("--dg-shape", `url("data:image/svg+xml,${encodeURIComponent(mask)}")`);
  outline.setAttribute("d", path);
}

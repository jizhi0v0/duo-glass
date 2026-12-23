import type { Bounds } from "./geometry.js";

const ease = (t: number) => (1 - Math.cos(Math.PI * Math.max(0, Math.min(1, t)))) / 2;
const px = (n: number) => n.toFixed(2) + "px";
const point = (x: number, y: number) => px(x) + " " + px(y);

// The lower edge bends before the title starts to travel. Each horizontal
// row then follows the same two curves down to the thumbnail.
export function fold(from: Bounds, to: Bounds, sidebar: number, radius: number, progress: number) {
  const travel = to.y - from.y;
  // A host may place a thumbnail beside the title or above it. There is
  // no downward path to bend along in that case. Shrink the frame as one.
  const direct = travel <= 0;
  const bend = ease(direct ? progress : progress / .53);
  const top = travel * (direct ? bend : ease((progress - .24) / .76));
  const bottom = travel + to.height;
  const height = direct ? from.height + (to.height - from.height) * bend
    : Math.min(from.height, bottom - top + Math.max(0, from.height - bottom) * (1 - bend));
  function row(y: number) {
    const mix = direct ? bend : bend * ease((top + y) / travel);
    const left = (to.x - from.x) * mix;
    const width = from.width + (to.width - from.width) * mix;
    return { left, width, right: left + width, scale: width / from.width };
  }

  const start = row(0);
  const end = row(height);
  const x = Math.min(start.left, end.left);
  const width = Math.max(start.right, end.right) - x;
  const left: string[] = [], split: string[] = [], right: string[] = [];
  const r = Math.min(radius, height / 2);
  function sample(y: number, inset: number) {
    const line = row(y);
    left.push(point(line.left - x + inset * line.scale, y));
    if (sidebar) split.push(point(line.left - x + sidebar * line.scale, y));
    right.push(point(line.right - x - inset * line.scale, y));
  }
  for (let i = 0; i < 6; i++) {
    const angle = i * Math.PI / 12;
    sample(r * (1 - Math.cos(angle)), r * (1 - Math.sin(angle)));
  }
  for (let i = 0; i <= 32; i++) sample(r + (height - 2 * r) * i / 32, 0);
  for (let i = 1; i <= 6; i++) {
    const angle = i * Math.PI / 12;
    sample(height - r * (1 - Math.sin(angle)), r * (1 - Math.cos(angle)));
  }

  // Give each toolbar group the slope at its position. A single perspective
  // transform flattens against the clip in WebKit and cuts off the search icon.
  const barHeight = Math.min(52, height);
  const bar = row(barHeight);
  function transform(cx: number, cy: number) {
    const center = row(cy * barHeight / 52);
    const slope = (bar.left - start.left + (bar.scale - start.scale) * cx) / 52;
    const dx = center.left - x + cx * (center.scale - 1);
    const dy = cy * (barHeight / 52 - 1);
    return `matrix(${center.scale},0,${slope},${barHeight / 52},${dx},${dy})`;
  }
  right.reverse();
  return {
    x, top, width, height, transform,
    outline: `${left},${right},${left[0]}`,
    paper: `polygon(${sidebar ? split : left},${right})`,
  };
}

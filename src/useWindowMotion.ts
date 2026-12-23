import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { fold } from "./genie.js";
import type { SurfaceState } from "./Desktop.js";
import type { Bounds } from "./geometry.js";

// React 18 warns about layout effects during server rendering.
export const useBrowserLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

function bounds({ x, y, width, height }: Bounds) {
  return { left: x + "px", top: y + "px", width: width + "px", height: height + "px" };
}

function minimize(element: HTMLElement, source: Bounds, slot: Bounds, hidden: boolean, start: number, done: () => void) {
  const shell = element.querySelector<HTMLElement>(".dg-frame")!;
  const split = element.querySelector<HTMLElement>(".dg-sidebar")?.getBoundingClientRect().width ?? 0;
  const radius = parseFloat(getComputedStyle(shell).borderTopLeftRadius);
  const target = { x: slot.x + 9, y: slot.y + 10, width: 28, height: 18 };
  const origin = element.getBoundingClientRect();
  const groups = [...shell.querySelectorAll<HTMLElement>(".dg-lights, .dg-toolbar > *, [data-fold-content]")].flatMap(group => {
    const box = group.getBoundingClientRect();
    return box.width ? [{ group, cx: box.left - origin.left + box.width / 2, cy: box.top - origin.top + box.height / 2 }] : [];
  });
  let request: number;
  let progress = start;
  const started = performance.now();
  element.dataset.folding = "";
  shell.style.setProperty("--toolbar-width", source.width - split + "px");
  shell.style.setProperty("--toolbar-left", split + "px");
  shell.style.setProperty("--content-height", source.height - 52 + "px");

  function draw(now: number) {
    const elapsed = Math.max(0, now - started) / 450;
    progress = hidden ? Math.min(1, start + elapsed) : Math.max(0, start - elapsed);
    const shape = fold(source, target, split, radius, progress);
    shell.style.setProperty("--fold-x", shape.x + "px");
    shell.style.setProperty("--fold-y", shape.top + "px");
    shell.style.setProperty("--fold-width", shape.width + "px");
    shell.style.setProperty("--fold-height", shape.height + "px");
    for (const { group, cx, cy } of groups) group.style.transform = shape.transform(cx, cy);
    shell.style.setProperty("--fold-outline", shape.outline);
    shell.style.setProperty("--fold-paper", shape.paper);
    shell.style.setProperty("--fold-alpha", String(1 - progress * progress));
    if (progress !== (hidden ? 1 : 0)) request = requestAnimationFrame(draw);
    else {
      stop();
      done();
    }
  }
  function stop() {
    cancelAnimationFrame(request);
    delete element.dataset.folding;
    for (const { group } of groups) group.style.removeProperty("transform");
    for (const key of ["toolbar-width", "toolbar-left", "content-height", "fold-x", "fold-y", "fold-width",
      "fold-height", "fold-outline", "fold-paper", "fold-alpha"]) shell.style.removeProperty("--" + key);
    return progress;
  }
  draw(started);
  return stop;
}

// The scene owns the final state. Motion only presents the change and can
// be discarded on resize, reset or navigation without a pending state write.
export function useWindowMotion(frame: RefObject<HTMLDivElement | null>, item: SurfaceState, active: boolean, covered: boolean, focusAfterDismiss: (stage: HTMLElement) => HTMLElement | null) {
  const { hidden, fullscreen, zoomed, tile, layout, sidebar } = item;
  const { x, y, width, height } = layout.bounds;
  const previous = useRef({ item, active });
  const interrupted = useRef<{ progress?: number; rectangle?: Bounds }>({});
  const [departing, setDeparting] = useState<{ active: boolean; fullscreen: boolean } | null>(null);

  useBrowserLayoutEffect(() => {
    const { item: from, active: wasActive } = previous.current;
    const node = frame.current!;
    const resume = interrupted.current;
    interrupted.current = {};
    const visibility = from.hidden !== hidden ? hidden ?? from.hidden : undefined;
    const full = fullscreen !== from.fullscreen;
    // An arrow key or drag can end a fit without requesting a zoom animation.
    const zoom = (from.zoomed !== zoomed || from.tile !== tile) && from.placement === item.placement;
    const reveal = !item.grab && !fullscreen && sidebar && !from.sidebar && width > from.layout.bounds.width;
    // Layout can change behind a closed or minimized window. Starting
    // motion here would expose it even though it was never restored.
    if (covered || (hidden && from.hidden) || (!visibility && !full && !zoom && !reveal)) return;
    if (visibility) {
      const stage = node.parentElement!;
      if (!hidden) node.focus({ preventScroll: true });
      else {
        // Let every sibling finish clearing inert before looking up the
        // newly exposed window. DOM order need not match the stacking order.
        queueMicrotask(() => {
          if (node.isConnected && node.dataset.hidden === hidden) {
            focusAfterDismiss(stage)?.focus({ preventScroll: true });
          }
        });
      }
    }
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const effects: Animation[] = [];
    let stopFold: (() => number) | undefined;
    function clear() {
      for (const effect of effects) {
        effect.onfinish = null;
        effect.cancel();
      }
      delete node.dataset.motion;
      setDeparting(null);
    }

    const start = resume.rectangle ?? from.layout.bounds;
    function resize(duration: number) {
      const animation = node.animate([bounds(start), bounds(layout.bounds)], {
        duration, easing: full ? "cubic-bezier(.2,.74,.22,1)" : "ease-in-out",
      });
      effects.push(animation);
      animation.onfinish = clear;
    }
    node.dataset.motion = hidden && from.front ? "departing" : "moving";
    if (hidden) setDeparting({ active: wasActive, fullscreen: from.fullscreen });
    if (visibility === "minimized") {
      const progress = resume.progress ?? (hidden ? 0 : 1);
      // A fold can interrupt a zoom, then itself be reversed. Keep both
      // directions on the same rectangle and finish the resize on return.
      const hold = resume.rectangle && node.animate([bounds(start), bounds(start)], { fill: "both" });
      if (hold) effects.push(hold);
      function settled() {
        stopFold = undefined;
        if (!hold || hidden) return clear();
        hold.cancel();
        resize(180);
      }
      if (progress === (hidden ? 1 : 0)) settled();
      else stopFold = minimize(node, resume.rectangle ?? layout.bounds, hidden ? item.slot : from.slot, !!hidden, progress, settled);
    } else if (visibility && hidden) {
      // An opacity layer around the frame would interrupt sidebar sampling.
      // Fade each painted surface in its own compositing context instead.
      const timing = { duration: 110, easing: "ease-in", fill: "forwards" } as const;
      effects.push(node.animate([
        { ...bounds(start), transform: "scale(1)" },
        { ...bounds(start), transform: "scale(.98)" },
      ], timing));
      for (const surface of node.querySelectorAll<HTMLElement>(".dg-sidebar, .dg-main, .dg-lights")) {
        effects.push(surface.animate({ opacity: [1, 0] }, timing));
      }
      const shell = node.querySelector<HTMLElement>(".dg-frame")!;
      if (!from.fullscreen) effects.push(shell.animate([{ boxShadow: "none", offset: 1 }], timing));
    } else if (visibility) {
      effects.push(node.animate([
        { transform: "scale(.98)" },
        { transform: "scale(1.001)", offset: .6 },
        { transform: "scale(1)" },
      ], { duration: 250, easing: "ease-out" }));
    } else resize(full ? 440 : reveal ? 230 : 350);
    if (visibility === "closed") effects[0].onfinish = clear;
    // A second press can reverse a fold or a resize before it has settled.
    return () => {
      if (!node.hasAttribute("data-motion")) return;
      if (stopFold) interrupted.current = { progress: stopFold(), rectangle: resume.rectangle };
      else if (!visibility || resume.rectangle) interrupted.current.rectangle = {
        x: node.offsetLeft, y: node.offsetTop, width: node.offsetWidth, height: node.offsetHeight,
      };
      clear();
    };
  }, [hidden, fullscreen, covered, zoomed, tile, sidebar, x, y, width, height, layout.right, layout.bottom]);

  useBrowserLayoutEffect(() => { previous.current = { item, active }; });
  return departing;
}

import {
  useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore,
  type KeyboardEvent as ReactKeyboardEvent, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent,
} from "react";
import { shapeCallout } from "./callout.js";

const useLayout = typeof window === "undefined" ? useEffect : useLayoutEffect;
const subscribe = () => () => {};

// Keep the server-rendered select usable before hydration and in older browsers.
export function usePopoverSupport() {
  return useSyncExternalStore(subscribe, () => typeof HTMLElement.prototype.showPopover === "function", () => false);
}

// Scrolling the row with scrollIntoView can also move the surrounding form.
export function revealOption(row: HTMLElement) {
  const list = row.parentElement!;
  if (row.offsetTop < list.scrollTop) list.scrollTop = row.offsetTop;
  else if (row.offsetTop + row.offsetHeight > list.scrollTop + list.clientHeight) {
    list.scrollTop = row.offsetTop + row.offsetHeight - list.clientHeight;
  }
}

function position(button: HTMLElement, popup: HTMLElement, desktop: Element | null) {
  const anchor = button.getBoundingClientRect();
  const area = desktop?.getBoundingClientRect();
  let left = Math.max(0, area?.left ?? 0) + 6;
  let top = Math.max(0, area?.top ?? 0) + 6;
  let right = Math.min(document.documentElement.clientWidth, area?.right ?? Infinity) - 6;
  let bottom = Math.min(document.documentElement.clientHeight, area?.bottom ?? Infinity) - 6;
  let centerX = anchor.left + anchor.width / 2;
  let centerY = anchor.top + anchor.height / 2;
  // A transformed modal contains even fixed-position descendants. Map both
  // the anchor and available space into its scrolling padding box.
  const host = popup.hasAttribute("popover") ? null : popup.offsetParent;
  if (host instanceof HTMLElement && host.localName === "dialog") {
    const rect = host.getBoundingClientRect();
    const x = (v: number) => (v - rect.left) * host.offsetWidth / rect.width - host.clientLeft + host.scrollLeft;
    const y = (v: number) => (v - rect.top) * host.offsetHeight / rect.height - host.clientTop + host.scrollTop;
    centerX = x(centerX);
    centerY = y(centerY);
    left = Math.max(x(left), host.scrollLeft + 6);
    top = Math.max(y(top), host.scrollTop + 6);
    right = Math.min(x(right), host.scrollLeft + host.clientWidth - 6);
    bottom = Math.min(y(bottom), host.scrollTop + host.clientHeight - 6);
  }
  const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(n, max));
  const content = popup.firstElementChild as HTMLElement;
  popup.style.maxWidth = Math.max(0, right - left) + "px";

  if (popup.getAttribute("role") === "tooltip") {
    // Leave room for the curved pointer and a small gap next to the icon.
    const above = centerY - top - 20;
    const below = bottom - centerY - 20;
    // Only use the smaller side if the whole text fits. A single height
    // limit keeps a flip from resizing the bubble in its own observer.
    content.style.maxHeight = Math.max(0, above, below) + "px";
    const up = above >= below || content.scrollHeight <= above;
    const x = clamp(centerX - popup.offsetWidth / 2, left, right - popup.offsetWidth);
    popup.style.left = x + "px";
    popup.style.top = (up ? centerY - popup.offsetHeight - 20 : centerY + 20) + "px";
    shapeCallout(popup, popup.querySelector("path")!, centerX - x, up, true);
    return;
  }

  // Align the ticked row with the control, even with a scrollable list.
  popup.style.minWidth = Math.min(anchor.width, right - left) + "px";
  content.style.maxHeight = Math.max(0, bottom - top - 10) + "px";
  const row = content.querySelector<HTMLElement>('[aria-selected="true"]') ?? content.firstElementChild as HTMLElement;
  const offset = row.offsetTop + row.offsetHeight / 2;
  const y = clamp(centerY - 5 - offset, top, bottom - popup.offsetHeight);
  content.scrollTop = y + 5 + offset - centerY;
  revealOption(content.querySelector<HTMLElement>("[data-active]") ?? row);
  popup.style.left = clamp(anchor.left - 13, left, right - popup.offsetWidth) + "px";
  popup.style.top = y + "px";
}

/** Use the browser's top layer without moving the control out of its window's
 * colour scheme, the accessibility tree or its React event hierarchy. */
export function useFormPopup(open: boolean, dismiss: () => void, { afterShow, onLabelPressChange }: {
  afterShow?: (popup: HTMLElement) => void;
  onLabelPressChange?: (held: boolean) => void;
}) {
  const ref = useRef<HTMLButtonElement>(null);
  const surface = useRef<HTMLSpanElement>(null);
  // The click can arrive after Control is released or even after the popup
  // closes and reopens. Track its ownership independently of the popup.
  const press = useRef<{
    id: number;
    label?: HTMLLabelElement;
    labelClick?: MouseEvent;
    ignoreClick: boolean;
  } | null>(null);
  function beginPress(event: ReactPointerEvent | PointerEvent, handled = false, label?: HTMLLabelElement) {
    const primary = event.isPrimary && event.button === 0 && !event.ctrlKey;
    press.current = { id: event.pointerId, label, ignoreClick: handled || !primary };
    return primary;
  }
  // Crossing the icon or bubble during a caption press still belongs to
  // that gesture. The mouse pointer ID alone also matches later hovers.
  function holdingLabel(event: ReactPointerEvent) {
    const current = press.current;
    return !!(current?.label && !current.ignoreClick && current.id === event.pointerId && (event.buttons & 1));
  }
  function acceptClick(event: ReactMouseEvent | MouseEvent) {
    // A keyboard or assistive activation has no preceding pointer press.
    return !event.ctrlKey && (!event.detail || (!press.current?.ignoreClick && !event.buttons));
  }
  // Escape can make :focus-visible appear after a click in WebKit.
  // Firefox can also keep it off after switching to arrow keys in place.
  // Let the browser decide on entry, then follow the user's input.
  const [focusSource, setFocusSource] = useState<"pointer" | "keyboard">();
  function focusTrigger(fromPointer: boolean) {
    // Record the input mode only when accepting the activation. A secondary
    // click or a cancelled touch need not move focus onto this control.
    setFocusSource(fromPointer ? "pointer" : "keyboard");
    ref.current!.focus({ preventScroll: true });
  }
  function activateTrigger(event: ReactMouseEvent) {
    const click = press.current?.labelClick;
    if (press.current) press.current.labelClick = undefined;
    if (!acceptClick(event)) return;
    const fromPointer = !!event.detail || (!!click && !click.defaultPrevented);
    focusTrigger(fromPointer);
    return fromPointer ? "pointer" : "keyboard";
  }
  const trigger = {
    ref, tabIndex: 0,
    "data-focus-source": focusSource,
    onKeyDownCapture: (event: ReactKeyboardEvent) => {
      if (!["Escape", "Control", "Alt", "Shift", "Meta"].includes(event.key)) setFocusSource("keyboard");
    },
    onBlurCapture: () => setFocusSource(undefined),
    // Safari blurs on mouse down, including the one synthesized for a tap.
    onMouseDown: (event: ReactMouseEvent) => event.preventDefault(),
  };
  // A wrapping label can live outside React, and its association can
  // change. Check the original press before the browser forwards the
  // label click as a button click (with detail 0 in WebKit).
  useLayout(() => {
    const onLabel = (event: MouseEvent) => {
      // Mouse presses reuse the same pointer ID. A new press (including
      // one in a portaled tooltip) cannot belong to an earlier label.
      if (event.type === "pointerdown") press.current = null;
      const button = ref.current;
      const target = event.target;
      if (!button || !(target instanceof Element)) return;
      const label = target.closest("label");
      if (label?.control !== button || button.contains(target) || target.closest("a[href]")) return;
      if (surface.current?.contains(target)) {
        // Clicking help text inside a wrapping label must not toggle it.
        if (event.type === "click") event.preventDefault();
      } else if (event.type === "pointerdown") {
        beginPress(event as PointerEvent, false, label);
      } else if ((event.detail && press.current?.label !== label) || !acceptClick(event)) {
        event.preventDefault();
      } else if (event.detail && press.current) {
        press.current.labelClick = event;
      }
    };
    document.addEventListener("pointerdown", onLabel, true);
    document.addEventListener("click", onLabel, true);
    return () => {
      document.removeEventListener("pointerdown", onLabel, true);
      document.removeEventListener("click", onLabel, true);
    };
  }, []);
  useLayout(() => {
    const popup = surface.current;
    if (!popup) return;
    if (!open) {
      // Safari removes the top layer immediately on hidePopover(). The
      // popup is already inert to pointers and hidden from assistive tech.
      if (!popup.hidePopover || !popup.matches(":popover-open")) return;
      const fade = popup.firstElementChild!.getAnimations()
        .find(a => a instanceof CSSAnimation && a.animationName === "dg-form-fade");
      if (!fade) return popup.hidePopover();
      let reopened = false;
      const finish = () => { if (!reopened && popup.isConnected) popup.hidePopover(); };
      fade.finished.then(finish, finish);
      return () => { reopened = true; };
    }
    const button = ref.current!;
    const desktop = button.closest("[data-dg-desktop]");
    const place = () => {
      if (!button.getClientRects().length || button.closest("[inert], [data-inactive]")) return dismiss();
      position(button, popup, desktop);
    };
    if (popup.hasAttribute("popover")) popup.showPopover();
    else {
      popup.style.colorScheme = getComputedStyle(button).colorScheme;
      // The portal may have left several stacking contexts, including
      // one enclosing a nonmodal dialog. Stop at the portal's own layer.
      let layer = 0;
      for (let el: HTMLElement | null = button; el && el !== popup.parentElement; el = el.parentElement) {
        const z = Number(getComputedStyle(el).zIndex);
        if (z > layer) layer = z;
      }
      if (layer) popup.style.zIndex = String(layer + 1);
    }
    if (popup.getAttribute("role") === "tooltip") popup.firstElementChild!.scrollTop = 0;
    place();
    afterShow?.(popup);
    const observer = new ResizeObserver(place);
    observer.observe(button);
    observer.observe(popup);
    if (!popup.hasAttribute("popover") && popup.parentElement?.localName === "dialog") {
      observer.observe(popup.parentElement);
    }
    if (desktop) observer.observe(desktop);
    const origin = button.getBoundingClientRect();
    const outside = (event: Event) => {
      // A scroll into view can finish before the press but dispatch its
      // event after it. Dismiss on actual movement of the anchor only.
      if (event.type === "scroll") {
        const rect = button.getBoundingClientRect();
        if (origin.x === rect.x && origin.y === rect.y) return;
      }
      if (!(event.target instanceof Node)) return;
      // A label click forwards to the button. A drag from elsewhere
      // ending on the label is an outside release, with no forwarded click.
      if (event instanceof PointerEvent && event.target instanceof Element &&
          press.current?.label && press.current.id === event.pointerId &&
          press.current.label === event.target.closest("label")) {
        if (!press.current.ignoreClick) {
          // A label can blur the trigger or focus a containing window
          // before its click reaches the button. Keep the preview open.
          if (event.type === "pointerdown") event.preventDefault();
          onLabelPressChange?.(event.type === "pointerdown");
        }
        return;
      }
      if (event instanceof PointerEvent && event.type === "pointerdown" && event.button === 0 &&
          !event.ctrlKey && popup.contains(event.target)) setFocusSource("pointer");
      if (!button.contains(event.target) && !popup.contains(event.target)) dismiss();
    };
    const keyboard = (event: KeyboardEvent) => {
      if (event.isComposing) return;
      if (event.key === "Tab") dismiss();
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      dismiss();
    };
    document.addEventListener("keydown", keyboard, true);
    const events = ["pointerdown", "pointerup", "pointercancel", "focusin", "scroll"];
    for (const type of events) document.addEventListener(type, outside, true);
    window.addEventListener("resize", dismiss);
    window.addEventListener("blur", dismiss);
    return () => {
      // A press on the exposed part of an open trigger belongs to this
      // menu. A keyboard dismissal must also cancel its pending click.
      if (press.current) press.current.ignoreClick = true;
      observer.disconnect();
      document.removeEventListener("keydown", keyboard, true);
      for (const type of events) document.removeEventListener(type, outside, true);
      window.removeEventListener("resize", dismiss);
      window.removeEventListener("blur", dismiss);
    };
  }, [open, dismiss, afterShow, onLabelPressChange]);
  return { trigger, surface, focusTrigger, beginPress, holdingLabel, acceptClick, activateTrigger };
}

"use client";

import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { revealOption, useFormPopup, usePopoverSupport } from "./formPopup.js";

export function Picker<T extends string>({ label, value, options, disabled, onChange, accessory, trailing }: {
  label: string;
  disabled?: boolean;
  value: T;
  options: readonly { value: T; label: string; disabled?: boolean }[];
  onChange: (value: T) => void;
  accessory?: ReactNode;
  trailing?: boolean;
}) {
  const id = useId();
  const enhanced = usePopoverSupport();
  const selected = options.findIndex(option => option.value === value);
  // A number tracks the open row. A string remembers the confirmed value
  // only for the closing animation, even if the options change mid-fade.
  const [cursor, setActive] = useState<number | T | null>(null);
  const active = typeof cursor === "number" ? cursor : null;
  const open = active !== null && !disabled && !!options.length;
  const drag = useRef<{ id: number; x: number; y: number } | null>(null);
  const endDrag = useCallback(() => { drag.current = null; }, []);
  const keyboardRow = useRef(-1);
  const search = useRef({ text: "", time: 0 });
  const finish = useCallback((confirmed: T | null) => {
    endDrag();
    setActive(confirmed);
    keyboardRow.current = -1;
    search.current.text = "";
  }, [endDrag]);
  const close = useCallback(() => finish(null), [finish]);
  const locatePress = useCallback((menu: HTMLElement) => {
    if (!drag.current) return;
    // Clamping at the desktop edge can place a different row under the
    // stationary pointer. Hit-test only after the menu has been positioned.
    const { x, y } = drag.current;
    const row = document.elementFromPoint(x, y)?.closest('[role="option"]');
    const index = row && row.getAttribute("aria-disabled") !== "true"
      ? Array.from(menu.firstElementChild!.children).indexOf(row) : -1;
    setActive(index);
  }, []);
  const { trigger, surface, focusTrigger, beginPress, acceptClick, activateTrigger } =
    useFormPopup(open, close, { afterShow: locatePress });
  useEffect(() => { if (disabled || !options.length) close(); }, [disabled, options.length, close]);

  function choose(index: number) {
    const option = options[index];
    if (!option || option.disabled || disabled) return;
    if (option.value === value) return finish(value);
    close();
    onChange(option.value);
  }

  function highlight(index: number) {
    keyboardRow.current = index;
    setActive(index);
    const row = surface.current?.firstElementChild?.children[index] as HTMLElement | undefined;
    if (open && row) revealOption(row);
  }

  function navigate(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.ctrlKey || event.metaKey || event.nativeEvent.isComposing) return;
    const key = event.key;
    const current = active !== null && active >= 0 ? active : selected;
    if (key === "Enter" || key === " " || (event.altKey && key === "ArrowUp")) {
      event.preventDefault();
      if (event.repeat) return;
      if (!open) highlight(selected);
      else if (active === -1 || options[current]?.disabled) close();
      else choose(current);
      return;
    }
    const enabled = options.map((_, i) => i).filter(i => !options[i].disabled);
    if (!enabled.length) return;
    const start = enabled.indexOf(current);
    if (key === "Home" || key === "End" || key === "ArrowUp" || key === "ArrowDown") {
      event.preventDefault();
      const next = key === "Home" ? 0 : key === "End" ? enabled.length - 1 :
        !open && start >= 0 ? start :
        key === "ArrowUp" ? Math.max(0, start - 1) : Math.min(enabled.length - 1, start + 1);
      highlight(enabled[next]);
    } else if (key.length === 1 && !event.altKey) {
      event.preventDefault();
      const char = key.toLocaleLowerCase();
      const prior = performance.now() - search.current.time < 700 ? search.current.text : "";
      const text = prior === char ? char : prior + char;
      search.current = { text, time: performance.now() };
      const offset = Math.max(0, start + (text === char ? 1 : 0));
      const index = [...enabled.slice(offset), ...enabled.slice(0, offset)]
        .find(i => options[i].label.toLocaleLowerCase().startsWith(text));
      if (index !== undefined) highlight(index);
    }
  }

  // An opening drag can end on the exposed arrow, a row or the menu
  // padding. Let the row handle the release before clearing the drag.
  return <div className="dg-picker" data-trailing={trailing || undefined}
    onPointerDownCapture={endDrag} onPointerUp={endDrag} onPointerCancel={endDrag}>
    <div>
      <label htmlFor={id} onMouseDown={enhanced ? trigger.onMouseDown : undefined}>{label}</label>
      {accessory}
    </div>
    <span>
      {!enhanced ?
        <select id={id} disabled={disabled} value={value} onChange={e => onChange(e.target.value as T)}>
          {options.map(option => <option key={option.value} value={option.value} disabled={option.disabled}>{option.label}</option>)}
        </select> :
        <button {...trigger} type="button" role="combobox" id={id} disabled={disabled || !options.length}
          aria-expanded={open} aria-controls={id + "-options"} aria-haspopup="listbox"
          aria-activedescendant={open && options[active] ? id + "-" + active : undefined}
          onKeyDown={navigate}
          // Space is handled on keydown. A held mouse button can cause a
          // second activation on keyup even after keydown was cancelled.
          onKeyUp={event => { if (event.key === " ") event.preventDefault(); }}
          onPointerDown={event => {
            const openOnPress = !open && event.pointerType === "mouse";
            if (!beginPress(event, openOnPress) || !openOnPress) return;
            event.preventDefault();
            focusTrigger(true);
            drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
            setActive(selected);
          }}
          onClick={event => {
            const source = activateTrigger(event);
            if (!source) return;
            if (open) return close();
            if (source === "pointer") setActive(-1);
            else highlight(selected);
          }}>
          {options.map((option, i) => <span key={option.value} aria-hidden={i !== selected}>{option.label}</span>)}
        </button>}
      <svg viewBox="0 0 10 14" aria-hidden="true"><path d="M2 5 5 2l3 3M2 9l3 3 3-3" /></svg>
      {enhanced && <span ref={surface} id={id + "-options"} className="dg-form-popup dg-picker-menu"
        role="listbox" aria-label={label} popover="manual" aria-hidden={!open}
        data-reselected={cursor === value || undefined}
        onPointerLeave={() => { if (open) highlight(keyboardRow.current); }}
        onPointerDown={event => { beginPress(event); }}
        // Keep focus on the combobox through both mouse clicks and synthetic
        // mouse events following a tap. A long list still needs touch scrolling.
        onMouseDown={event => event.preventDefault()}>
        <span className="dg-picker-items" tabIndex={-1}>
          {options.map((option, i) => <span key={option.value} role="option" id={id + "-" + i}
            aria-selected={i === selected} aria-disabled={option.disabled} data-active={i === active || undefined}
            onPointerMove={event => {
              if (event.pointerType === "mouse" && open) setActive(option.disabled ? -1 : i);
            }}
            onPointerUp={event => {
              // A stationary mouse release after opening must leave the menu open.
              const start = drag.current;
              if (start && start.id === event.pointerId && event.button === 0 && !event.buttons && !event.ctrlKey &&
                  (start.x !== event.clientX || start.y !== event.clientY) && i !== selected) choose(i);
            }}
            onClick={event => { if (acceptClick(event)) choose(i); }}>
            {i === selected && <svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 6.5 5 10l5-8" /></svg>}
            {option.label}
          </span>)}
        </span>
      </span>}
    </span>
  </div>;
}

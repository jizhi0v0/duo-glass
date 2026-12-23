"use client";

import { useCallback, useEffect, useId, useRef, useState, type ComponentPropsWithoutRef, type PointerEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useFormPopup, usePopoverSupport } from "./formPopup.js";

export { Picker } from "./Picker.js";

export function FormGroup({ heading, accessory, footer, children }: {
  heading?: string;
  accessory?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
}) {
  return <div className="dg-form-group" role="group" aria-label={heading}>
    {heading && <div className="dg-form-heading">{heading}{accessory}</div>}
    <div className="dg-form-card">{children}</div>
    {footer && <div className="dg-form-footer">{footer}</div>}
  </div>;
}

export function FormRow({ children, description, className, ...props }: ComponentPropsWithoutRef<"div"> & {
  description?: ReactNode;
}) {
  return <div {...props} className={className ? `dg-form-row ${className}` : "dg-form-row"}>
    {children}
    {description && <div className="dg-description">{description}</div>}
  </div>;
}

type Field = { label: string; disabled?: boolean };

export function Checkbox({ label, description, accessory, checked, disabled, onChange }: Field & {
  description?: string;
  accessory?: ReactNode;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  const id = useId();
  return <div className="dg-checkbox">
    <input type="checkbox" id={id} checked={checked} disabled={disabled}
      aria-labelledby={id + "-label"} aria-describedby={description ? id + "-detail" : undefined} onChange={e => onChange(e.target.checked)} />
    <div>
      <label id={id + "-label"} htmlFor={id}>{label}</label>{accessory}
      {description && <label className="dg-description" htmlFor={id} id={id + "-detail"}>{description}</label>}
    </div>
  </div>;
}

/** A non-interactive help bubble. Click or tap to keep reading after leaving the icon. */
export function InfoButton({ label, text }: { label: string; text: string }) {
  const id = useId();
  const enhanced = usePopoverSupport();
  const [mode, show] = useState<"hover" | "focus" | "pinned" | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const cancel = () => clearTimeout(timer.current);
  const dismiss = useCallback(() => {
    clearTimeout(timer.current);
    show(null);
  }, []);
  // A caption can be pressed while the pointer is crossing the gap
  // from the icon. Resume the grace period on release in case the
  // consumer cancels the forwarded click. A successful click pins it.
  const holdPreview = useCallback((keep: boolean) => {
    clearTimeout(timer.current);
    if (!keep) timer.current = window.setTimeout(() => show(state => state === "hover" ? null : state), 160);
  }, []);
  const { trigger, surface, beginPress, holdingLabel, activateTrigger } =
    useFormPopup(!!mode, dismiss, { onLabelPressChange: holdPreview });
  const leave = (event: PointerEvent) => holdPreview(holdingLabel(event));
  useEffect(() => () => clearTimeout(timer.current), []);

  const bubble = <span ref={surface} className="dg-form-popup dg-tooltip" id={id} role="tooltip"
    popover={enhanced ? "manual" : undefined} hidden={!enhanced && !mode} aria-hidden={!mode}
    onPointerEnter={cancel} onPointerLeave={leave} onMouseDown={event => event.preventDefault()}>
    {/* An overflowing element can otherwise become a Tab stop during exit. */}
    <span tabIndex={-1}>{text}</span>
    <svg aria-hidden="true"><path /></svg>
  </span>;
  return <>
    <button {...trigger} type="button" className="dg-info" aria-label={label} aria-describedby={id}
      onPointerEnter={event => {
        cancel();
        if (mode || event.pointerType === "touch") return;
        timer.current = window.setTimeout(() => {
          if (!trigger.ref.current?.matches(":hover") || document.querySelector('.dg-form-popup[aria-hidden="false"]')) return;
          show("hover");
        }, 500);
      }}
      onPointerLeave={leave} onPointerDown={event => { cancel(); beginPress(event); }}
      onFocus={event => {
        if (event.currentTarget.matches(":focus-visible")) {
          cancel();
          show("focus");
        }
      }}
      onBlur={() => { if (mode === "focus") dismiss(); }}
      onKeyDown={event => {
        if (!mode || event.altKey || event.ctrlKey || event.metaKey || event.nativeEvent.isComposing) return;
        // Keep focus on the icon so Tab still moves to the next control.
        const content = surface.current!.firstElementChild!;
        const end = content.scrollHeight - content.clientHeight;
        if (!end) return;
        const page = Math.max(18, content.clientHeight - 18);
        const next: Record<string, number> = {
          ArrowUp: content.scrollTop - 18, ArrowDown: content.scrollTop + 18,
          PageUp: content.scrollTop - page, PageDown: content.scrollTop + page,
          Home: 0, End: end,
        };
        if (next[event.key] === undefined) return;
        event.preventDefault();
        content.scrollTop = next[event.key];
      }}
      onClick={event => {
        if (!activateTrigger(event)) return;
        cancel();
        show(mode === "pinned" ? null : "pinned");
      }}>
      <svg viewBox="0 0 14 14" aria-hidden="true">
        <circle cx="7" cy="7" r="5.9" /><path d="M6 6.7h1.2v3H6m1.2 0h1.2M7 4.2h.01" />
      </svg>
    </button>
    {/* A nonmodal dialog can clip the bubble. Only a modal makes the rest
        of the page inert, so keep the fallback inside that layer. */}
    {!enhanced && mode ? createPortal(bubble, trigger.ref.current?.closest(
      CSS.supports("selector(:modal)") ? "dialog:modal" : "dialog[open]"
    ) ?? document.body) : bubble}
  </>;
}

/** A controlled integer stepper. The spinbutton owns keyboard focus. */
export function Stepper({ label, min, max, value, disabled, onChange, increaseLabel = "Increase", decreaseLabel = "Decrease" }: Field & {
  min: number;
  max: number;
  value: number;
  increaseLabel?: string;
  decreaseLabel?: string;
  onChange: (value: number) => void;
}) {
  const timer = useRef<number | undefined>(undefined);
  const current = useRef({ min, max, value, onChange, disabled });
  useEffect(() => {
    current.current = { min, max, value, onChange, disabled };
    if (disabled) stop();
  }, [min, max, value, onChange, disabled]);
  function stop() {
    clearTimeout(timer.current);
    timer.current = undefined;
  }
  useEffect(() => {
    window.addEventListener("blur", stop);
    document.addEventListener("visibilitychange", stop);
    return () => {
      stop();
      window.removeEventListener("blur", stop);
      document.removeEventListener("visibilitychange", stop);
    };
  }, []);

  function step(delta: number) {
    const { min, max, value, onChange, disabled } = current.current;
    const next = Math.min(max, Math.max(min, value + delta));
    if (disabled || next === value) return false;
    onChange(next);
    return true;
  }

  return <div className="dg-stepper">
    <span>{label}</span>
    <div role="spinbutton" tabIndex={disabled ? -1 : 0} aria-label={label} aria-disabled={disabled}
      aria-valuenow={value} aria-valuemin={min} aria-valuemax={max} onBlur={stop}
      onKeyDown={e => {
        if (e.key === "Escape") return stop();
        if (e.altKey || e.ctrlKey || e.metaKey || disabled) return;
        const delta = e.key === "ArrowUp" ? 1 : e.key === "ArrowDown" ? -1 :
          e.key === "Home" ? min - value : e.key === "End" ? max - value : null;
        if (delta === null) return;
        e.preventDefault();
        step(delta);
      }}>
      {[1, -1].map(delta => <button key={delta} type="button" tabIndex={-1}
        aria-label={delta > 0 ? increaseLabel : decreaseLabel} disabled={disabled || (delta > 0 ? value >= max : value <= min)}
        onPointerDown={e => {
          if (e.button !== 0 || !e.isPrimary || timer.current !== undefined) return;
          e.preventDefault();
          const node = e.currentTarget;
          const id = e.pointerId;
          node.parentElement!.focus({ preventScroll: true });
          node.setPointerCapture(id);
          function repeat() {
            if (!node.hasPointerCapture(id) || !step(delta)) return stop();
            timer.current = window.setTimeout(repeat, 100);
          }
          if (step(delta)) timer.current = window.setTimeout(repeat, 450);
        }}
        onPointerMove={e => {
          if (e.currentTarget.hasPointerCapture(e.pointerId) && !e.currentTarget.contains(document.elementFromPoint(e.clientX, e.clientY))) stop();
        }}
        onPointerUp={stop} onPointerCancel={stop} onLostPointerCapture={stop}
        onClick={e => { if (!e.detail) step(delta); }}>
        <svg viewBox="0 0 10 6" aria-hidden="true"><path d={delta > 0 ? "M1 5 5 1l4 4" : "M1 1l4 4 4-4"} /></svg>
      </button>)}
    </div>
  </div>;
}

/** A single-line input with the browser's native text selection and editing. */
export function TextField({ label, className, ...props }: Omit<ComponentPropsWithoutRef<"input">,
  "type" | "children"> & { label: string; type?: "text" | "search" | "password" | "url" | "email" | "tel" }) {
  return <input aria-label={label} className={className ? `dg-text-field ${className}` : "dg-text-field"} {...props} />;
}

/** Native radios provide a single Tab stop and platform arrow-key behavior. */
export function SegmentedControl<T extends string>({ label, value, options, disabled, onChange }: Field & {
  value: T;
  options: readonly { value: T; label: string; disabled?: boolean }[];
  onChange: (value: T) => void;
}) {
  const name = useId();
  return <div className="dg-segments" role="radiogroup" aria-label={label}>
    {options.map(option => <label key={option.value}>
      <input type="radio" name={name} checked={option.value === value} value={option.value}
        disabled={disabled || option.disabled} onChange={() => onChange(option.value)} />
      <span>{option.label}</span>
    </label>)}
  </div>;
}

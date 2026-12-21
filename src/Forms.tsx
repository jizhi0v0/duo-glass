"use client";

import { useEffect, useId, useRef, type ComponentPropsWithoutRef, type ReactNode } from "react";

export function FormGroup({ heading, footer, children }: {
  heading?: string;
  footer?: ReactNode;
  children: ReactNode;
}) {
  return <div className="dg-form-group" role="group" aria-label={heading}>
    {heading && <div className="dg-form-heading">{heading}</div>}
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

export function Picker<T extends string>({ label, value, options, disabled, onChange, accessory, trailing }: Field & {
  value: T;
  options: readonly { value: T; label: string; disabled?: boolean }[];
  onChange: (value: T) => void;
  accessory?: ReactNode;
  trailing?: boolean;
}) {
  const id = useId();
  return <div className="dg-picker" data-trailing={trailing || undefined}>
    <div><label htmlFor={id}>{label}</label>{accessory}</div>
    <span>
      <select id={id} disabled={disabled} value={value} onChange={e => onChange(e.target.value as T)}>
        {options.map(option => <option key={option.value} value={option.value} disabled={option.disabled}>{option.label}</option>)}
      </select>
      <svg viewBox="0 0 10 14" aria-hidden="true"><path d="M2 5 5 2l3 3M2 9l3 3 3-3" /></svg>
    </span>
  </div>;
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

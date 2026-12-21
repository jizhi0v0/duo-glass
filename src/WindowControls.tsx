"use client";

import { useEffect, useRef, useState } from "react";
import type { ComponentPropsWithoutRef } from "react";

export type WindowControlAction = "close" | "minimize" | "zoom" | "fullscreen" | "exit";

export type ControlLabels = Partial<Record<WindowControlAction | "restore", string>>;

export function WindowControls({ title, labels, front = true, fullscreen = false, zoomed = false, zoomOnly = false, onAction, greenButton }: {
  title: string;
  labels?: ControlLabels;
  front?: boolean;
  fullscreen?: boolean;
  zoomed?: boolean;
  zoomOnly?: boolean;
  onAction: (action: WindowControlAction, input: "keyboard" | "pointer") => void;
  greenButton?: Pick<ComponentPropsWithoutRef<"button">, "onPointerEnter" | "onPointerLeave" | "onContextMenu" | "onKeyDown" | "aria-expanded" | "aria-haspopup">;
}) {
  const [option, setOption] = useState(false);
  const pressed = useRef<HTMLButtonElement | null>(null);
  // A covered window can be raised with Enter before tabbing to its lights.
  const tabIndex = front ? 0 : -1;

  useEffect(() => {
    function modifier(event: KeyboardEvent) { setOption(event.altKey); }
    function clear() { setOption(false); }
    window.addEventListener("keydown", modifier);
    window.addEventListener("keyup", modifier);
    window.addEventListener("blur", clear);
    return () => {
      window.removeEventListener("keydown", modifier);
      window.removeEventListener("keyup", modifier);
      window.removeEventListener("blur", clear);
    };
  }, []);

  const zoom = zoomOnly || option;
  const action = fullscreen ? "exit" : zoom ? (zoomed ? "restore" : "zoom") : "fullscreen";
  const green = fullscreen ? "Exit full screen" : zoom ? (zoomed ? "Restore size" : "Zoom") : "Enter full screen";
  return (
    <div className="dg-lights" onPointerEnter={event => setOption(event.altKey)}
      onPointerDown={event => { pressed.current = (event.target as Element).closest("button"); }}
      onPointerUp={event => {
        // Touch may capture the press but send the click to a neighbouring light.
        const released = document.elementFromPoint(event.clientX, event.clientY)?.closest("button");
        if (released !== pressed.current) pressed.current = null;
      }}
      onClickCapture={event => {
        if (event.detail && pressed.current !== (event.target as Element).closest("button")) event.stopPropagation();
      }}>
      <span>
        <button type="button" tabIndex={tabIndex} aria-label={labels?.close ?? `Close ${title}`} onClick={e => onAction("close", e.detail ? "pointer" : "keyboard")}>
          <svg aria-hidden="true" viewBox="0 0 14 14"><path d="m4.3 4.3 5.4 5.4m0-5.4L4.3 9.7" /></svg>
        </button>
      </span>
      <span>
        <button type="button" tabIndex={tabIndex} aria-label={labels?.minimize ?? `Minimize ${title}`} disabled={fullscreen} onClick={e => onAction("minimize", e.detail ? "pointer" : "keyboard")}>
          <svg aria-hidden="true" viewBox="0 0 14 14"><path d="M4 7h6" /></svg>
        </button>
      </span>
      <span>
        <button type="button" tabIndex={tabIndex} {...greenButton} aria-label={labels?.[action] ?? `${green} for ${title}`}
          onKeyDown={event => {
            greenButton?.onKeyDown?.(event);
            if (event.defaultPrevented || fullscreen || !event.altKey || (event.key !== "Enter" && event.code !== "Space")) return;
            event.preventDefault();
            if (!event.repeat) onAction("zoom", "keyboard");
          }}
          onClick={event => {
            const action = fullscreen ? "exit" : zoomOnly || event.altKey ? "zoom" : "fullscreen";
            onAction(action, event.detail ? "pointer" : "keyboard");
          }}>
          <svg aria-hidden="true" viewBox="0 0 14 14">
            {fullscreen ? <path d="M6.4 2.8v3.6H2.8zm1.2 8.4V7.6h3.6z" /> :
              zoom ? <path d="M3 7h8M7 3v8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /> :
                <path d="M4 4h5L4 9zm6 6H5l5-5z" />}
          </svg>
        </button>
      </span>
    </div>
  );
}

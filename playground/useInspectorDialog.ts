import { observeViewport } from "../src/overlaySpace";
import { useLayoutEffect, useRef, type SyntheticEvent } from "react";

/** The browser can deliver the close event after Enter on the opener.
 * Update React on dismissal and return focus before removing the dialog. */
export function useInspectorDialog(close: () => void) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const node = ref.current!;
    const view = window.visualViewport;
    function fit() {
      if (!view) return;
      const { offsetTop, offsetLeft, width, height } = view;
      const right = document.documentElement.clientWidth - offsetLeft - width;
      const bottom = document.documentElement.clientHeight - offsetTop - height;
      // Retain the native dialog margins when the full page is visible.
      node.style.inset = `${offsetTop}px ${right}px ${bottom}px ${offsetLeft}px`;
      node.style.maxWidth = width < document.documentElement.clientWidth ? `${Math.max(0, width - 16)}px` : "";
      node.style.setProperty("--screen-width", `${width}px`);
      node.style.maxHeight = height < document.documentElement.clientHeight ? `${Math.max(0, height - 16)}px` : "";
    }
    node.showModal();
    fit();
    const stop = observeViewport(fit);
    return () => {
      stop();
      node.close();
    };
  }, []);

  return {
    ref,
    onCancel(event: SyntheticEvent<HTMLDialogElement>) {
      event.preventDefault();
      close();
    },
  };
}

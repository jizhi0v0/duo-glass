import { useLayoutEffect, useRef, type SyntheticEvent } from "react";

/** The browser can deliver the close event after Enter on the opener.
 * Update React on dismissal and return focus before removing the dialog. */
export function useInspectorDialog(close: () => void) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const node = ref.current!;
    node.showModal();
    return () => node.close();
  }, []);

  return {
    ref,
    onCancel(event: SyntheticEvent<HTMLDialogElement>) {
      event.preventDefault();
      close();
    },
  };
}

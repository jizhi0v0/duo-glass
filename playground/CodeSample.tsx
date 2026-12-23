import { Check, Copy } from "lucide-react";
import { useRef, useState, type MouseEvent, type ReactNode } from "react";

// Imports remain mounted behind Export. Both buttons write to the same
// clipboard and use the same document selection for manual copying.
let copyRevision = 0;

export function CodeSample({ text, label, children }: { text: string; label: string; children?: ReactNode }) {
  const code = useRef<HTMLElement>(null);
  const [status, setStatus] = useState("");

  async function copy(event: MouseEvent<HTMLButtonElement>) {
    const button = event.currentTarget;
    // Safari leaves pointer focus on the previous control. A permission
    // result must not replace a selection in a subsequently opened dialog.
    button.focus({ preventScroll: true });
    const id = ++copyRevision;
    setStatus("");
    let copied = false;
    try {
      await navigator.clipboard.writeText(text);
      copied = true;
    } catch {
      // Fall back to manual selection if clipboard access is unavailable.
    }
    if (id !== copyRevision || document.activeElement !== button) return;
    const node = code.current;
    if (node?.textContent !== text || !node.getClientRects().length) return;
    if (!copied) getSelection()?.selectAllChildren(node);
    setStatus(copied ? "Copied" : "Copy the selected text manually.");
  }

  return <>
    <pre><code ref={code}>{text}</code></pre>
    {children}
    <div className="row">
      <span role="status">{status}</span>
      <button type="button" className="primary" tabIndex={0} onClick={copy}
        // Tab can return to this button before the permission prompt resolves.
        onBlur={() => { copyRevision++; }}>
        {status === "Copied" ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />} Copy {label}
      </button>
    </div>
  </>;
}

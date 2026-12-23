import type { Material } from "./Preview";

// Use the same scale for a single control, a whole panel and a window.
export function PreviewIcon({ id }: { id: Material | "stack" | "settings" }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 40 28" fill="none" stroke="currentColor"
      strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round">
      {id === "window" && <>
        <rect x="7" y="2" width="26" height="24" rx="5" fill="currentColor" fillOpacity=".09" />
        <path d="M12 7h8M12 16h3m3 0h9M12 21h3m3 0h6" />
        <path d="M13 11h14" strokeWidth="3" opacity=".32" />
      </>}
      {id === "field" && <>
        <rect x="2" y="6" width="36" height="16" rx="8" fill="currentColor" fillOpacity=".09" />
        <circle cx="11" cy="13" r="3" />
        <path d="m13 15 3 3" />
        <path d="M20 14h11" opacity=".55" />
      </>}
      {id === "menu" && <>
        <rect x="6" y="3" width="28" height="22" rx="5" fill="currentColor" fillOpacity=".09" />
        <path d="M17 9h10m-10 5h7m-7 5h10M10 14l1.5 1.5 2.5-3" />
      </>}
      {id === "callout" && <>
        <path d="M10 7h12l4-5 4 5a5 5 0 0 1 5 5v8a5 5 0 0 1-5 5H10a5 5 0 0 1-5-5v-8a5 5 0 0 1 5-5Z"
          fill="currentColor" fillOpacity=".09" />
        <path d="M11 14h17m-17 5h11" />
      </>}
      {id === "stack" && <>
        <path d="M8 20H6a4 4 0 0 1-4-4V6a4 4 0 0 1 4-4h18a4 4 0 0 1 4 4" opacity=".6" />
        <rect x="12" y="8" width="26" height="18" rx="4" fill="currentColor" fillOpacity=".09" />
        <path d="M12 14h26M16 11h.1m3 0h.1" />
      </>}
      {(id === "frame" || id === "settings") && <>
        <rect x="3" y="3" width="34" height="22" rx="5" />
        <path d="M8 3h8v22H8a5 5 0 0 1-5-5V8a5 5 0 0 1 5-5Z" fill="currentColor" fillOpacity=".14" />
        <path d="M6.5 8h.1m3 0h.1m3 0h.1" />
        {id === "frame" ? <path d="M16 10h21" /> : <>
          <path d="M20 10h13M20 18h13" opacity=".58" />
          <path d="M24 8v4m5 4v4" strokeWidth="2.5" />
        </>}
      </>}
    </svg>
  );
}

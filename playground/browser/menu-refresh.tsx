import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { ActionMenu, type MenuItem } from "@duoupdater/glass/overlays";
import "@duoupdater/glass/overlays.css";

const root = createRoot(document.querySelector("main")!);
const output = document.querySelector("output")!;
const save = (label: string) => () => { output.value = label; };

window.addEventListener("refresh", event => {
  const mode = (event as CustomEvent<string>).detail;
  output.value = "";
  const items: MenuItem[] = [{
    // Wrap in place of the removed row so the pointer stays in the menu.
    label: mode === "remove" ? "A longer first action that now takes up several lines" : "First",
    action: save("First action"),
  }];
  if (mode !== "remove") {
    const label = mode === "initial" ? "Previous action" : "Current action";
    items.push({
      label: mode === "replace" ? "Different" : "More",
      disabled: mode === "disable", items: [{ label, action: save(label) }],
    });
  }
  flushSync(() => root.render(
    <div data-dg-desktop="" style={{ width: 200, height: 400 }}>
      <ActionMenu label="Available actions" items={items}>
        {trigger => <button {...trigger}>Actions</button>}
      </ActionMenu>
    </div>,
  ));
});

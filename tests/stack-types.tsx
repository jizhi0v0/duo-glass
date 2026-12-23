import { useWindowStack } from "@duoupdater/glass/desktop";

// An initially open window may be closed later. Both reads require a guard.
function useDocuments() {
  const stack = useWindowStack<"notes" | "agenda">("notes");
  const maybeOpen: "notes" | "agenda" | undefined = stack.front;
  // @ts-expect-error Dismissing the last window empties the stack.
  const alwaysOpen: string = stack.front;
  // @ts-expect-error A deactivated stack can have no active window.
  const alwaysActive: string = stack.active;
  // @ts-expect-error Only application IDs may be shown.
  stack.show("calendar");
  return maybeOpen;
}

export { WindowControls, type WindowControlAction, type ControlLabels } from "./WindowControls.js";
import type { ComponentPropsWithoutRef, ReactNode } from "react";

type PartProps = ComponentPropsWithoutRef<"div">;

function part(name: string) {
  function Part({ className, ...props }: PartProps) {
    return <div className={className ? `${name} ${className}` : name} {...props} />;
  }
  return Part;
}

function Lights() {
  return (
    <div className="dg-lights" aria-hidden="true">
      <span><svg viewBox="0 0 14 14"><path d="m4.3 4.3 5.4 5.4m0-5.4L4.3 9.7" /></svg></span>
      <span><svg viewBox="0 0 14 14"><path d="M4 7h6" /></svg></span>
      <span><svg viewBox="0 0 14 14"><path d="M4 4h5L4 9zm6 6H5l5-5z" /></svg></span>
    </div>
  );
}

function Frame({ active = true, appearance, lights = <Lights />, className, children, ...props }: PartProps & {
  active?: boolean;
  appearance?: "light" | "dark";
  /** Replace the decorative traffic lights with host-provided controls. */
  lights?: ReactNode;
}) {
  return (
    <div {...props} className={className ? `dg-frame ${className}` : "dg-frame"}
      data-appearance={appearance} data-inactive={!active || undefined}>
      {lights}
      {children}
    </div>
  );
}

/** A desktop window with optional sidebar. The host provides the toolbar actions and content. */
export const Window = Object.assign(Frame, {
  Sidebar: part("dg-sidebar"),
  Main: part("dg-main"),
  Toolbar: part("dg-toolbar"),
  Group: part("dg-toolbar-group"),
  Content: part("dg-body"),
});

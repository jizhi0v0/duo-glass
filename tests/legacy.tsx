// Compile and render the same 0.2 application before and after the upgrade.
import { renderToString } from "react-dom/server";
import { Window } from "@duoupdater/glass/window";
import { GlassHighlights } from "@duoupdater/glass/react";
import { WallpaperRefraction } from "@duoupdater/glass/refraction";
import { shapeCallout } from "@duoupdater/glass/callout";

export function positionCallout(surface: HTMLElement, outline: SVGPathElement) {
  shapeCallout(surface, outline, 60, false);
}

console.log(renderToString(<>
  <WallpaperRefraction target={{ x: 0, y: 0, width: 400, height: 300, radius: 10 }} />
  <div className="dg-window"><GlassHighlights /><div className="dg-content">Notes</div></div>
  <Window>
    <Window.Sidebar />
    <Window.Main>
      <Window.Toolbar><Window.Group className="tools">Documents</Window.Group></Window.Toolbar>
      <Window.Content>Field guide</Window.Content>
    </Window.Main>
  </Window>
</>));

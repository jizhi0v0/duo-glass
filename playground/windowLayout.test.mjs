import assert from "node:assert/strict";
import test from "node:test";
import { adjust, applicationLayout, restoreSidebar, settingsLayout, windowLayout } from "./windowLayout.ts";

// Dimensions from the Finder captures in docs/window-interactions.md.
const canvas = { width: 1120, height: 660 };
const initial = windowLayout(canvas, null, true);

test("Settings has a fixed split and resizes from either horizontal edge", () => {
  const start = settingsLayout(canvas, null);
  assert.deepEqual(start.bounds, { x: 190, y: 18, width: 740, height: 625 });
  assert.equal(start.sidebarWidth, 232);
  for (const [grip, dy, y] of [["n", 300, 173], ["s", -300, 18]]) {
    assert.deepEqual(adjust(start, grip, 100, dy).bounds, { x: 190, y, width: 740, height: 470 });
  }
});

test("Settings fills the available height and keeps its normal placement across viewport changes", () => {
  const placed = { x: 332, y: 61, width: 740, height: 520 };
  assert.deepEqual(settingsLayout(canvas, placed, true).bounds, { ...placed, y: 8, height: 644 });
  const narrow = settingsLayout({ width: 296, height: 330 }, placed, true);
  assert.deepEqual(narrow.bounds, { x: 8, y: 8, width: 280, height: 314 });
  assert.ok(narrow.sidebarWidth >= 128 && narrow.bounds.width - narrow.sidebarWidth >= 89);
  assert.deepEqual(settingsLayout(canvas, placed).bounds, placed);
});

test("the pair matches the measured Finder frames and sidebar widths", () => {
  const documents = windowLayout(canvas, null, true, undefined, "Documents");
  const archive = windowLayout(canvas, null, true, undefined, "Archive");
  assert.deepEqual(documents.bounds, { x: 44, y: 52, width: 731, height: 383 });
  assert.deepEqual(archive.bounds, { x: 335, y: 177, width: 738, height: 377 });
  assert.equal(documents.sidebarWidth, 169);
  assert.equal(archive.sidebarWidth, 169);
});

test("the pair keeps a visible strip of each window on small canvases", () => {
  for (const size of [{ width: 246, height: 330 }, { width: 366, height: 398 }, { width: 640, height: 660 }]) {
    const [first, second] = ["Documents", "Archive"].map(title => {
      const shown = windowLayout(size, null, true, undefined, title);
      assert.deepEqual(windowLayout(size, null, false, undefined, title).bounds, shown.bounds);
      assert.ok(shown.bounds.x >= 8 && shown.bounds.x + shown.bounds.width <= size.width - 8);
      assert.ok(shown.bounds.y >= 8 && shown.bounds.y + shown.bounds.height <= size.height - 8);
      return shown.bounds;
    });
    assert.ok(first.y + 52 <= second.y);
    assert.ok(first.y + first.height > second.y);
    assert.ok(first.y + first.height + 52 <= second.y + second.height);
  }
});

test("shrinking from each corner leaves the opposite corner in place", () => {
  const { x, y, width, height } = initial.bounds;
  for (const [corner, dx, dy] of [
    ["nw", 800, 400], ["ne", -800, 400], ["sw", 800, -400], ["se", -800, -400],
  ]) {
    const next = adjust(initial, corner, dx, dy).bounds;
    assert.deepEqual(next, {
      x: dx > 0 ? x + width - 487 : x,
      y: dy > 0 ? y + height - 252 : y,
      width: 487,
      height: 252,
    }, corner);
  }
});

test("the divider can reverse past both limits within a single drag", () => {
  const widthAt = dx => adjust(initial, "divider", dx, 0).sidebarWidth;
  assert.equal(widthAt(550), 604);
  assert.equal(widthAt(-100), 118);
  assert.equal(widthAt(-130), 0);
  assert.equal(widthAt(-100), 118);
  assert.equal(widthAt(20), 191);
  assert.equal(adjust(initial, "divider", 0, 0), null);
});

test("restoring a hidden sidebar at minimum size preserves the document", () => {
  const hidden = windowLayout(canvas, { x: 400, y: 120, width: 316, height: 252 }, false);
  const expanded = restoreSidebar(hidden);
  assert.deepEqual(expanded, { x: 229, y: 120, width: 487, height: 252 });
  assert.equal(windowLayout(canvas, expanded, false).bounds.width, 487);
  const nearLeft = windowLayout(canvas, { ...hidden.bounds, x: 25 }, false);
  assert.equal(restoreSidebar(nearLeft).width, 487);
  assert.ok(restoreSidebar(nearLeft).x >= 0);
});

test("a wider appearance preset cannot move the frame under the divider", () => {
  const narrow = adjust(initial, "w", 500, 0).bounds;
  const dark = windowLayout(canvas, narrow, true, 300);
  const width = adjust(dark, "divider", -50, 0).sidebarWidth;
  const next = windowLayout(canvas, narrow, true, width);
  assert.deepEqual(next.bounds, narrow);
  assert.equal(next.bounds.x + next.sidebarWidth, dark.bounds.x + dark.sidebarWidth - 50);
});

test("hiding the sidebar keeps the same automatic frame even on a narrow stage", () => {
  const small = { width: 246, height: 330 };
  const shown = windowLayout(small, null, true);
  const hidden = windowLayout(small, null, false);
  assert.deepEqual(hidden.bounds, shown.bounds);
  assert.equal(restoreSidebar(hidden), null);
});

test("tiled windows respect frame minima and a fixed split", () => {
  const size = { width: 680, height: 492, minWidth: 660, minHeight: 492, sidebarWidth: 212 };
  const start = applicationLayout(canvas, null, size);
  assert.deepEqual(start.bounds, { x: 220, y: 84, width: 680, height: 492 });
  for (const grip of ["se", "sw", "ne", "nw"]) {
    const next = adjust(start, grip, grip.includes("w") ? 100 : -100, grip.includes("n") ? 100 : -100);
    assert.equal(next.bounds.width, 660);
    assert.equal(next.bounds.height, 492);
    assert.equal(next.bounds.x, grip.includes("w") ? 240 : 220);
  }
  for (const width of [296, 550, 676, 1120, 1600]) {
    for (const tile of ["fill", "left", "right", "top", "bottom"]) {
      const layout = applicationLayout({ width, height: 330 }, null, size, tile);
      assert.equal(layout.sidebarWidth, 212);
      assert.equal(layout.bounds.height, 314);
      assert.ok(layout.bounds.x >= 8 && layout.bounds.x + layout.bounds.width <= width - 8);
    }
  }
});

test("a filled application keeps its size on drag, with room to grab the title again", () => {
  const size = { width: 680, height: 492, minWidth: 660, minHeight: 492, sidebarWidth: 212 };
  const filled = applicationLayout(canvas, null, size, "fill");
  const dragged = adjust(filled, "move", 96, 180).bounds;
  assert.deepEqual(dragged, { ...filled.bounds, x: 104, y: 188 });
  const regular = applicationLayout(canvas, dragged, size);
  assert.deepEqual(regular.bounds, dragged);
  assert.equal(adjust(regular, "se", 10, 0), null);
  assert.deepEqual(adjust(regular, "se", -10, 0).bounds, { ...dragged, width: dragged.width - 10 });
  assert.deepEqual(adjust(regular, "se", 0, -10).bounds, { ...dragged, height: dragged.height - 10 });
  assert.deepEqual(adjust(regular, "move", -96, -180).bounds, filled.bounds);
  const far = adjust(regular, "move", -2000, 2000).bounds;
  assert.ok(far.x + far.width >= 200);
  assert.ok(far.y + 52 <= canvas.height);
  const narrow = applicationLayout({ width: 440, height: 450 }, far, size);
  assert.deepEqual(narrow.bounds, { x: 8, y: 8, width: 424, height: 434 });
});

test("resizing a partly visible window keeps the opposite edge fixed through layout", () => {
  const size = { width: 680, height: 492, minWidth: 660, minHeight: 492, sidebarWidth: 212 };
  const filled = applicationLayout(canvas, null, size, "fill");
  const moved = (dx, dy) => applicationLayout(canvas, adjust(filled, "move", dx, dy).bounds, size);
  const left = moved(-2000, 0);
  assert.equal(adjust(left, "e", -40, 0), null);
  assert.equal(adjust(left, "se", -10, 0), null);
  assert.equal(adjust(moved(2000, 0), "w", 40, 0), null);
  assert.equal(adjust(moved(0, 2000), "n", 0, 40), null);

  const near = applicationLayout(canvas, { ...left.bounds, x: left.bounds.x + 20 }, size);
  const next = adjust(near, "e", -50, 0).bounds;
  assert.deepEqual(next, { ...near.bounds, width: near.bounds.width - 20 });
  assert.deepEqual(applicationLayout(canvas, next, size).bounds, next);
});

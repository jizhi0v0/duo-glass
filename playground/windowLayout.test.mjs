import assert from "node:assert/strict";
import test from "node:test";
import { adjust, restoreSidebar, windowLayout } from "./windowLayout.ts";

// Dimensions from the Finder captures in docs/window-interactions.md.
const canvas = { width: 1120, height: 660 };
const initial = windowLayout(canvas, null, true);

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

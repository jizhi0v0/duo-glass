import assert from "node:assert/strict";
import test from "node:test";
import { fold } from "../src/genie.ts";
import { perform, shelfSlot } from "./windowActions.ts";
import { windowLayout } from "./windowLayout.ts";

const canvas = { width: 1120, height: 660 };
const layout = windowLayout(canvas, null, true);
const pair = {
  front: "Archive", active: true, fullscreen: false,
  frames: [{ title: "Documents" }, { title: "Archive" }],
};

test("dismissing a rear window leaves the front alone, restoring brings it forward", () => {
  for (const action of ["minimize", "close"]) {
    for (const active of [false, true]) {
      const hidden = perform({ ...pair, active }, "Documents", action, layout);
      assert.equal(hidden.front, "Archive");
      assert.equal(hidden.active, active);
      assert.equal(hidden.frames[0].hidden.kind, action === "close" ? "closed" : "minimized");
      const back = perform(hidden, "Documents", "focus", layout);
      assert.equal(back.front, "Documents");
      assert.ok(back.active);
      assert.equal(back.frames[0].hidden, undefined);
    }
  }
});

test("the last window can close without losing either restore target", () => {
  const one = perform(pair, "Archive", "minimize", layout);
  assert.equal(one.front, "Documents");
  const both = perform(one, "Documents", "close", layout);
  assert.equal(both.active, false);
  const narrow = { width: 296, height: 330 };
  const [left, right] = both.frames.map(frame => shelfSlot(narrow, frame.hidden.left));
  assert.ok(left.x >= 0 && left.x + left.width < right.x && right.x + right.width <= narrow.width);
  const restored = perform(both, "Archive", "focus", layout);
  assert.deepEqual(shelfSlot(narrow, restored.frames[0].hidden.left), left);
  assert.equal(restored.front, "Archive");
  assert.ok(restored.active);
});

test("closing or minimizing the front window of an inactive pair keeps the other one dim", () => {
  for (const action of ["close", "minimize"]) {
    const remaining = perform({ ...pair, active: false }, "Archive", action, layout);
    assert.equal(remaining.front, "Documents");
    assert.equal(remaining.active, false);
  }
});

test("full screen and reopening preserve the fitted size until the next Option-click", () => {
  const placed = windowLayout(canvas, { x: 87, y: 44, width: 920, height: 436 }, true);
  const fit = perform(pair, "Archive", "zoom", placed);
  assert.deepEqual(fit.frames[1].zoom.bounds, { x: 87, y: 44, width: 487, height: 252 });
  const full = perform(fit, "Archive", "fullscreen", placed);
  assert.equal(full.fullscreen, true);
  const exited = perform(full, "Archive", "exit", placed);
  assert.deepEqual(perform(exited, "Archive", "exit", placed), fit);
  assert.deepEqual(windowLayout(canvas, fit.frames[1].zoom.bounds, true, undefined, undefined, true).bounds,
    { x: 0, y: 0, ...canvas });
  const closed = perform(full, "Archive", "close", placed);
  assert.equal(closed.fullscreen, false);
  const back = perform(closed, "Archive", "focus", placed);
  assert.deepEqual(back.frames[1].zoom, fit.frames[1].zoom);
  assert.equal(perform(back, "Archive", "zoom", placed).frames[1].zoom, undefined);
});

test("the title stays up while the lower edge bends, then lands on the thumbnail", () => {
  const target = { x: 989, y: 620, width: 28, height: 18 };
  const at = t => fold(layout.bounds, target, layout.sidebarWidth, 16, t);
  const start = at(0), bent = at(.2), middle = at(.6), end = at(1);
  assert.equal(start.width, layout.bounds.width);
  assert.equal(start.height, layout.bounds.height);
  assert.equal(bent.top, 0);
  assert.notEqual(bent.outline, start.outline);
  assert.ok(middle.top > 0 && middle.top < end.top && middle.width < start.width);
  assert.deepEqual({
    x: layout.bounds.x + end.x, y: layout.bounds.y + end.top, width: end.width, height: end.height,
  }, target);
});

test("a thumbnail beside or above the title keeps a valid shape in both directions", () => {
  const from = { x: 135, y: 400, width: 690, height: 480 };
  for (const y of [400, 320]) {
    const target = { x: 409, y, width: 28, height: 18 };
    const at = t => fold(from, target, 220, 16, t);
    for (let i = 0; i <= 60; i++) {
      const shape = at(i / 60);
      assert.ok([shape.x, shape.top, shape.width, shape.height].every(Number.isFinite));
      assert.ok(shape.width > 0 && shape.height > 0);
      assert.doesNotMatch(shape.outline + shape.paper + shape.transform(100, 26), /NaN|Infinity/);
    }
    for (const [time, expected] of [[0, from], [1, target]]) {
      const { x, top, width, height } = at(time);
      assert.deepEqual({ x: from.x + x, y: from.y + top, width, height }, expected);
    }
  }
});

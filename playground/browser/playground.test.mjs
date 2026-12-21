import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import test from "node:test";
import { webkit } from "playwright";

// Use a real HTTP cache. Playwright's request interception disables it.
const files = new Map(Object.entries({
  "index.html": "text/html", "main.js": "text/javascript", "main.css": "text/css", "dark.css": "text/css",
}).map(([file, type]) => ["/" + file, { type, body: readFileSync(new URL("../out/" + file, import.meta.url)) }]));

async function preview(t, respond = (_, send) => send()) {
  const revalidated = new Set();
  const server = createServer((req, res) => {
    const file = files.get(req.url);
    if (!file) return res.writeHead(404).end();
    const etag = JSON.stringify(req.url);
    const status = req.headers["if-none-match"] === etag ? 304 : 200;
    respond(req.url, (code = status) => {
      if (code === 304) revalidated.add(req.url);
      res.writeHead(code, { "Content-Type": file.type, "Cache-Control": "no-cache", ETag: etag });
      res.end(code === 200 ? file.body : undefined);
    });
  });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  t.after(() => server.close());
  const browser = await webkit.launch();
  t.after(() => browser.close());
  const page = await browser.newPage({ colorScheme: "light", reducedMotion: "reduce" });
  page.setDefaultTimeout(4000);
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  t.after(() => assert.deepEqual(errors, []));
  return { page, url: `http://127.0.0.1:${server.address().port}/index.html`, revalidated };
}

for (const sheet of ["/main.css", "/dark.css"]) {
  test(`WebKit reads the first preset when ${sheet} arrives last`, async t => {
    const { page, url, revalidated } = await preview(t, (path, send) => path === sheet ? setTimeout(send, 270) : send());
    const tint = page.getByRole("slider", { name: "Tint opacity" });
    const blur = page.getByRole("slider", { name: "Blur" });
    await page.goto(url);
    assert.equal(await tint.inputValue(), "0.426");
    assert.equal(await blur.inputValue(), "6");
    await page.getByRole("button", { name: "Dark" }).click();
    assert.equal(await tint.inputValue(), "0");

    await page.emulateMedia({ colorScheme: "dark" });
    await page.reload();
    assert.ok(revalidated.has(sheet), `expected a 304 response for ${sheet}`);
    assert.equal(await tint.inputValue(), "0");
    await page.getByRole("button", { name: "Light" }).click();
    assert.equal(await tint.inputValue(), "0.426");
  });

  test(`a failed ${sheet} can be retried without losing the scene`, async t => {
    let unavailable = true;
    const { page, url } = await preview(t, (path, send) => send(unavailable && path === sheet ? 503 : undefined));
    await page.goto(url + "#stack");
    unavailable = false;
    await page.getByRole("button", { name: "Try again" }).click();
    assert.equal(await page.getByRole("slider", { name: "Sidebar width" }).inputValue(), "169");
    assert.equal(await page.getByRole("button", { name: "Stack" }).getAttribute("aria-pressed"), "true");
  });
}

test("Settings keeps its own layout and leaves search text out of Export", async t => {
  const { page, url } = await preview(t);
  await page.setViewportSize({ width: 1520, height: 900 });
  await page.goto(url + "#settings");
  const button = name => page.getByRole("button", { name, exact: true });
  const frame = page.getByRole("group", { name: "System Settings window" });
  const search = page.getByRole("searchbox");
  await frame.waitFor();
  const start = await frame.boundingBox();
  assert.equal(start.width, 740);
  assert.equal(start.height, 625);
  assert.equal(await page.getByRole("switch", { name: "Sidebar" }).count(), 0);
  await search.fill("A local query");
  await search.press("ArrowLeft");
  assert.deepEqual(await frame.boundingBox(), start);
  await button("Export").click();
  await button("JSON").click();
  const text = await page.locator("pre code").textContent();
  assert.doesNotMatch(text, /A local query/);
  assert.equal(JSON.parse(text).css["--dg-sidebar-width"], "232px");
  await page.keyboard.press("Escape");
  await button("Popover").click();
  await page.locator(".dg-window").waitFor();
  await button("Settings").click();
  assert.equal(await search.inputValue(), "A local query");
  await button("Clear search").click();
  assert.equal(await search.inputValue(), "");

  await frame.press("Shift+ArrowRight");
  assert.deepEqual(await frame.boundingBox(), start);
  await frame.press("Shift+ArrowUp");
  const resized = { ...start, height: start.height - 10 };
  assert.deepEqual(await frame.boundingBox(), resized);
  await button("Zoom for Settings").click();
  assert.equal((await frame.boundingBox()).height, (await page.locator(".stage").boundingBox()).height - 16);
  await button("Restore size for Settings").click({ modifiers: ["Alt"] });
  assert.deepEqual(await frame.boundingBox(), resized);
  await button("Window").click();
  assert.equal(await page.getByRole("slider", { name: "Sidebar width" }).inputValue(), "171");
  await button("Settings").click();
  await frame.waitFor();
  assert.deepEqual(await frame.boundingBox(), resized);
  await button("Reset").click();
  assert.deepEqual(await frame.boundingBox(), start);
});

test("moving Settings at full height adopts that height like System Settings", async t => {
  const { page, url } = await preview(t);
  await page.setViewportSize({ width: 1520, height: 900 });
  await page.goto(url + "#settings");
  const frame = page.getByRole("group", { name: "System Settings window" });
  const zoom = page.getByRole("button", { name: "Zoom for Settings" });
  const restore = page.getByRole("button", { name: "Restore size for Settings" });
  await frame.press("Shift+ArrowUp");
  const start = await frame.boundingBox();
  await zoom.click();
  const tall = await frame.boundingBox();
  assert.ok(tall.height > start.height);
  await restore.click();
  assert.deepEqual(await frame.boundingBox(), start);
  await zoom.click();
  await frame.press("ArrowRight");
  await zoom.click();
  assert.equal(await restore.count(), 0);
  assert.deepEqual(await frame.boundingBox(), { ...tall, x: tall.x + 10 });

  await frame.press("Shift+ArrowUp");
  await zoom.click();
  await page.mouse.move(tall.x + 150, tall.y + 26);
  await page.mouse.down();
  await page.mouse.move(tall.x + 190, tall.y + 26);
  await page.mouse.up();
  await zoom.click({ modifiers: ["Alt"] });
  const moved = { ...tall, x: tall.x + 50 };
  assert.deepEqual(await frame.boundingBox(), moved);
  await frame.press("Shift+ArrowUp");
  await zoom.click();
  await restore.click();
  assert.deepEqual(await frame.boundingBox(), { ...moved, height: moved.height - 10 });
});

test("restoring during a fold finishes the interrupted Settings zoom", async t => {
  const { page, url } = await preview(t);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.setViewportSize({ width: 1520, height: 900 });
  await page.goto(url + "#settings");
  const frame = page.getByRole("group", { name: "System Settings window" });
  await frame.waitFor();
  const start = await frame.boundingBox();
  await page.getByRole("button", { name: "Zoom for Settings" }).press("Enter");
  await page.locator("[data-motion]").waitFor();
  await page.getByRole("button", { name: "Minimize Settings" }).press("Enter");
  await page.locator("[data-folding]").waitFor();
  await page.getByRole("button", { name: "Restore Settings" }).press("Enter");
  const settled = () => page.locator("[data-motion], [data-folding]").waitFor({ state: "detached" });
  await settled();
  assert.equal((await frame.boundingBox()).height, (await page.locator(".stage").boundingBox()).height - 16);
  await page.getByRole("button", { name: "Restore size for Settings" }).click();
  await settled();
  assert.deepEqual(await frame.boundingBox(), start);
});

test("the standalone file opens without access to cross-origin CSS rules", async t => {
  const { page } = await preview(t);
  await page.goto(new URL("../out/index.html#settings", import.meta.url).href);
  assert.equal(await page.getByRole("slider", { name: "Corner radius" }).inputValue(), "16");
});

test("losing capture over the same window cancels the drag", async t => {
  const { page, url } = await preview(t);
  for (const scene of ["window", "settings"]) {
    await page.goto(url + "#" + scene);
    const frame = page.getByRole("group", { name: scene === "settings" ? "System Settings window" : "Documents window" });
    await frame.waitFor();
    const start = await frame.boundingBox();
    const x = start.x + 136, y = start.y + 26;
    await frame.evaluate(node => node.addEventListener("gotpointercapture", event => {
      node.releasePointerCapture(event.pointerId);
    }, { once: true }));
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 14, y);
    await page.mouse.move(x + 26, y);
    await page.mouse.up();
    assert.deepEqual(await frame.boundingBox(), start);
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 20, y);
    await page.mouse.up();
    assert.deepEqual(await frame.boundingBox(), { ...start, x: start.x + 20 });
  }
});

test("closing a full-screen window focuses its uncovered sibling in either DOM order", async t => {
  const { page, url } = await preview(t);
  await page.goto(url + "#stack");
  const window = name => page.getByRole("group", { name: name + " window" });
  const button = name => page.getByRole("button", { name, exact: true });
  for (const name of ["Documents", "Archive"]) {
    const sibling = name === "Documents" ? "Archive" : "Documents";
    await window(name).press("Enter");
    await button("Enter full screen for " + name).press("Enter");
    assert.equal(await window(sibling).count(), 0);
    await button("Close " + name).press("Enter");
    assert.ok(await window(sibling).evaluate(node => document.activeElement === node));
    await button("Reopen " + name).press("Enter");
  }
});

test("the component window fills and restores without changing the regular frame", async t => {
  const { page, url } = await preview(t);
  await page.setViewportSize({ width: 1520, height: 900 });
  await page.goto(url + "#components");
  const frame = page.getByRole("group", { name: "Components window" });
  const button = name => page.getByRole("button", { name, exact: true });
  const start = await frame.boundingBox();
  assert.equal(start.width, 680);
  assert.equal(start.height, 492);
  assert.equal((await frame.locator(".dg-sidebar").boundingBox()).width, 192);
  await frame.locator(".dg-toolbar").dblclick();
  const stage = await page.locator(".stage").boundingBox();
  assert.equal((await frame.boundingBox()).width, stage.width - 16);
  assert.equal((await frame.boundingBox()).height, stage.height - 16);
  await button("Restore size for Components").click({ modifiers: ["Alt"] });
  assert.deepEqual(await frame.boundingBox(), start);
  await page.mouse.move(1, 1);
  await button("Zoom for Components").hover();
  await button("Tile right").click();
  const tile = await frame.boundingBox();
  assert.equal(tile.x + tile.width, stage.x + stage.width - 8);
  await button("Close Components").click();
  await button("Reopen Components").click();
  assert.deepEqual(await frame.boundingBox(), tile);
  await button("Reset").click();
  assert.deepEqual(await frame.boundingBox(), start);
});

test("the component example skips disabled options and keeps its own selection", async t => {
  const { page, url } = await preview(t);
  await page.goto(url + "#components");
  const search = page.getByRole("searchbox");
  await search.fill("step");
  await search.press("Tab");
  await page.keyboard.press("Enter");
  await page.getByRole("spinbutton").waitFor();
  await page.getByRole("button", { name: "Clear search" }).click();
  assert.ok(await search.evaluate(el => el === document.activeElement));
  await page.getByRole("option", { name: "Checkbox", exact: true }).click();
  await page.keyboard.press("End");
  assert.equal(await page.getByRole("option", { name: "Form group" }).getAttribute("aria-selected"), "true");
  await page.getByRole("option", { name: "Sidebar list" }).click();
  const colors = page.getByRole("listbox", { name: "Colors" });
  assert.ok(await colors.getByRole("option").last().isDisabled());
  await colors.getByRole("option").first().click();
  await page.keyboard.press("End");
  assert.equal(await colors.getByRole("option").nth(1).getAttribute("aria-selected"), "true");
  await page.getByRole("option", { name: "Form group" }).click();
  await page.getByRole("button", { name: "Window", exact: true }).click();
  await page.locator(".finder-toolbar").waitFor();
  await page.getByRole("button", { name: "Components", exact: true }).click();
  assert.equal(await page.getByRole("option", { name: "Form group" }).getAttribute("aria-selected"), "true");
});

test("the layout menu returns keyboard focus, and a moving fill can be canceled", async t => {
  const { page, url } = await preview(t);
  await page.setViewportSize({ width: 1520, height: 900 });
  await page.goto(url + "#components");
  const frame = page.locator(".dg-surface");
  const green = frame.getByRole("button", { name: "Zoom for Components" });
  await green.press("ArrowDown");
  await frame.getByRole("dialog").waitFor();
  await page.keyboard.press("Escape");
  assert.ok(await green.evaluate(button => document.activeElement === button));
  await green.click();
  const filled = await frame.boundingBox();
  const x = filled.x + 430, y = filled.y + 25;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 35, y + 28);
  assert.deepEqual(await frame.boundingBox(), { ...filled, x: filled.x + 35, y: filled.y + 28 });
  await page.keyboard.press("Escape");
  await page.mouse.up();
  assert.deepEqual(await frame.boundingBox(), filled);
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 35, y + 28);
  await page.mouse.up();
  const moved = { ...filled, x: filled.x + 35, y: filled.y + 28 };
  await frame.press("Shift+ArrowRight");
  assert.deepEqual(await frame.boundingBox(), moved);
  await frame.press("Shift+ArrowLeft");
  assert.deepEqual(await frame.boundingBox(), { ...moved, width: moved.width - 10 });
  await frame.press("Shift+ArrowUp");
  const smaller = { ...moved, width: moved.width - 10, height: moved.height - 10 };
  assert.deepEqual(await frame.boundingBox(), smaller);
  await page.mouse.move(smaller.x + 1, smaller.y + 1);
  await page.mouse.down();
  await page.mouse.move(smaller.x + 21, smaller.y + 17);
  await page.mouse.up();
  assert.deepEqual(await frame.boundingBox(), {
    x: smaller.x + 20, y: smaller.y + 16, width: smaller.width - 20, height: smaller.height - 16,
  });
  await green.click();
  assert.deepEqual(await frame.boundingBox(), filled);
});

test("form examples handle disabled fields, label activation and integer limits", async t => {
  const { page, url } = await preview(t);
  await page.goto(url + "#components");
  const frame = page.locator(".dg-surface");
  const list = frame.getByRole("listbox");
  const example = name => list.getByRole("option", { name, exact: true }).click();
  await frame.getByText("Show labels").click();
  assert.ok(await frame.getByRole("checkbox", { name: "Show icons" }).isDisabled());
  await example("Form group");
  const picker = frame.getByRole("combobox");
  await picker.selectOption("green");
  await frame.getByText("Show labels").click();
  assert.ok(await picker.isDisabled());
  await frame.getByText("Show labels").click();
  assert.equal(await picker.inputValue(), "green");
  await example("Stepper");
  const spin = frame.getByRole("spinbutton");
  await spin.press("End");
  assert.ok(await frame.getByRole("button", { name: "Increase" }).isDisabled());
  await spin.press("Home");
  assert.ok(await frame.getByRole("button", { name: "Decrease" }).isDisabled());
  await frame.getByRole("button", { name: "Increase" }).click();
  assert.equal(await spin.getAttribute("aria-valuenow"), "2");
});

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { launchBrowser } from "../../tests/browser.mjs";

// Use a real HTTP cache. Playwright's request interception disables it.
const files = new Map(Object.entries({
  "index.html": "text/html", "main.js": "text/javascript", "main.css": "text/css", "dark.css": "text/css",
}).map(([file, type]) => ["/" + file, { type, body: readFileSync(new URL("../out/" + file, import.meta.url)) }]));

async function preview(t, respond = (_, send) => send(), options = {}) {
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
  const browser = await launchBrowser();
  t.after(() => browser.close());
  const page = await browser.newPage({ colorScheme: "light", reducedMotion: "reduce", ...options });
  page.setDefaultTimeout(4000);
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  t.after(() => assert.deepEqual(errors, []));
  return { page, url: `http://127.0.0.1:${server.address().port}/index.html`, revalidated };
}

for (const sheet of ["/main.css", "/dark.css"]) {
  test(`the inspector reads the first preset when ${sheet} arrives last`, async t => {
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
  const search = frame.getByRole("searchbox", { name: "Search settings" });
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
  await button("Windows").click();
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
  assert.equal(await page.getByRole("option", { name: "Detail pane" }).getAttribute("aria-selected"), "true");
  await page.getByRole("option", { name: "Sidebar list" }).click();
  const colors = page.getByRole("listbox", { name: "Colors" });
  assert.ok(await colors.getByRole("option").last().isDisabled());
  await colors.getByRole("option").first().click();
  await page.keyboard.press("End");
  assert.equal(await colors.getByRole("option").nth(1).getAttribute("aria-selected"), "true");
  await page.getByRole("option", { name: "Form group" }).click();
  await page.getByRole("button", { name: "Windows", exact: true }).click();
  await page.locator(".finder-toolbar").waitFor();
  await page.getByRole("button", { name: "Components", exact: true }).click();
  assert.equal(await page.getByRole("option", { name: "Form group" }).getAttribute("aria-selected"), "true");
});

test("preview categories follow history and reopen the last window scene", async t => {
  const { page, url } = await preview(t);
  await page.goto(url);
  const editor = page.getByRole("complementary", { name: "Material editor" });
  const button = name => editor.getByRole("button", { name, exact: true });
  await button("Menu").click();
  await page.getByRole("group", { name: "Sort by" }).waitFor();
  await button("Windows").click();
  await button("Stack").click();
  await page.getByRole("group", { name: "Front window" }).waitFor();
  assert.equal(new URL(page.url()).hash, "#stack");
  await button("Components").click();
  await page.getByRole("checkbox", { name: "Show labels" }).waitFor();
  await button("Windows").click();
  await page.getByRole("group", { name: "Front window" }).waitFor();
  assert.equal(await button("Stack").getAttribute("aria-pressed"), "true");
  await page.goBack();
  await page.getByRole("checkbox", { name: "Show labels" }).waitFor();
  assert.equal(await button("Components").getAttribute("aria-pressed"), "true");
  await page.goForward();
  await page.getByRole("group", { name: "Front window" }).waitFor();
  await button("Popover").click();
  await button("Callout").click();
  assert.equal(await page.getByRole("button", { name: "About refraction" }).getAttribute("aria-expanded"), "true");
});

test("the inspector finds groups and examples without committing canceled searches", async t => {
  const { page, url } = await preview(t);
  await page.goto(url + "#components");
  const browse = page.getByRole("button", { name: /^Browse components/ });
  const dialog = page.getByRole("dialog", { name: "Browse components" });
  const search = dialog.getByRole("searchbox");
  const sidebar = page.getByRole("listbox", { name: "Components", exact: true });
  const filter = page.getByRole("searchbox", { name: "Find a component" });
  await filter.fill("check");
  await browse.press("Enter");
  assert.ok(await search.evaluate(el => el === document.activeElement));
  await search.fill("no results".repeat(40));
  await dialog.getByText("No matching components").waitFor();
  await search.press("Enter");
  assert.ok(await dialog.isVisible());
  await search.fill("  CoLLections ");
  await search.press("ArrowDown");
  await page.keyboard.press("End");
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "hidden" });
  assert.ok(await browse.evaluate(el => el === document.activeElement));
  assert.equal(await filter.inputValue(), "check");
  assert.equal(await sidebar.getByRole("option", { name: "Checkbox" }).getAttribute("aria-selected"), "true");
  await browse.click();
  await search.fill("detail");
  await search.press("Enter");
  await dialog.waitFor({ state: "hidden" });
  assert.ok(await browse.evaluate(el => el === document.activeElement));
  assert.equal(await filter.inputValue(), "");
  const option = sidebar.getByRole("option", { name: "Detail pane" });
  assert.equal(await option.getAttribute("aria-selected"), "true");
  const list = await sidebar.boundingBox(), row = await option.boundingBox();
  assert.ok(row.y >= list.y && row.y + row.height <= list.y + list.height);
  await page.getByRole("button", { name: "Next component" }).click();
  await page.getByRole("checkbox", { name: "Show labels" }).waitFor();
  await page.getByRole("button", { name: "Previous component" }).click();
  assert.equal(await option.getAttribute("aria-selected"), "true");
  await filter.fill("check");
  await browse.click();
  await dialog.getByRole("option", { name: "Detail pane" }).click();
  await dialog.waitFor({ state: "hidden" });
  assert.equal(await filter.inputValue(), "");
  const revealed = await option.boundingBox();
  assert.ok(revealed.y >= list.y && revealed.y + revealed.height <= list.y + list.height);
  await page.getByRole("listbox", { name: "Documents" }).getByRole("option", { name: "Index" }).click();
  await sidebar.evaluate(el => { el.scrollTop = 0; });
  assert.ok((await option.boundingBox()).y >= list.y + list.height);
  await browse.click();
  await dialog.getByRole("option", { name: "Detail pane" }).click();
  await dialog.waitFor({ state: "hidden" });
  const repeated = await option.boundingBox();
  assert.ok(repeated.y >= list.y && repeated.y + repeated.height <= list.y + list.height);
  assert.ok(await page.getByText("1. Introduction · 2. Illustrations").isVisible());
  await browse.click();
  await search.press("Escape");
  await dialog.waitFor({ state: "hidden" });
  assert.ok(await browse.evaluate(el => el === document.activeElement));
  await page.getByRole("button", { name: "Reset" }).click();
  await page.getByRole("checkbox", { name: "Show labels" }).waitFor();
});

test("a compact inspector opens a component even when the window is minimized", async t => {
  const { page, url } = await preview(t, undefined, { hasTouch: true, viewport: { width: 320, height: 640 } });
  await page.goto(url + "#components");
  const browse = page.getByRole("button", { name: /^Browse components/ });
  await page.getByRole("button", { name: "Minimize Components" }).tap();
  await page.getByRole("button", { name: "Restore Components" }).waitFor();
  await browse.tap();
  const catalog = page.getByRole("dialog");
  await catalog.getByRole("searchbox").fill("overlays");
  await catalog.getByRole("option", { name: "Interactive popover" }).tap();
  await page.getByRole("button", { name: "Label options", exact: true }).waitFor();
  assert.ok(await browse.evaluate(el => el.scrollWidth <= el.clientWidth));
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth === innerWidth));
});

function emulateZoom(page) {
  // Model a keyboard, pinch and pan independently of the layout viewport.
  // Playwright viewport resizes also trigger rotation handlers that close menus.
  async function viewport(left, top, width, height, visualClient = false) {
    await page.evaluate(([offsetLeft, offsetTop, width, height, visualClient]) => {
      const view = window.visualViewport;
      const resize = width !== view.width || height !== view.height;
      const pageLeft = scrollX + (visualClient ? 0 : offsetLeft);
      const pageTop = scrollY + (visualClient ? 0 : offsetTop);
      for (const [key, value] of Object.entries({ offsetLeft, offsetTop, width, height, pageLeft, pageTop })) {
        Object.defineProperty(view, key, { configurable: true, value });
      }
      view.dispatchEvent(new Event(resize ? "resize" : "scroll"));
    }, [left, top, width, height, visualClient]);
  }
  async function fits(locator) {
    await locator.waitFor();
    const { rect, view } = await locator.evaluate(node => {
      const { left, right, top, bottom } = node.getBoundingClientRect();
      const { offsetLeft: x, offsetTop: y, width, height } = visualViewport;
      return { rect: [left, top, right, bottom], view: [x, y, x + width, y + height] };
    });
    assert.ok(rect[0] >= view[0] && rect[1] >= view[1] && rect[2] <= view[2] && rect[3] <= view[3],
      JSON.stringify({ rect, view }));
  }
  return { viewport, fits };
}

test("a context menu keeps its click position while the visual viewport pans", async t => {
  const { page, url } = await preview(t);
  const { viewport } = emulateZoom(page);
  await page.goto(url + "#components");
  await page.getByRole("option", { name: "Action menu" }).click();
  const trigger = page.getByRole("button", { name: "Actions ⌄" });
  await viewport(20, 10, 1000, 600, true);
  await trigger.click({ button: "right", position: { x: 14, y: 8 } });
  const menu = page.getByRole("menu");
  const before = await menu.boundingBox();
  // Safari's client rect moves by the pan distance, but the click
  // should stay at the same fixed coordinates until a screen edge.
  await trigger.evaluate(node => { node.style.translate = "-40px -25px"; });
  await viewport(60, 35, 1000, 600, true);
  assert.deepEqual(await menu.boundingBox(), before);
  // A host transition can also move the trigger independently of the
  // viewport. A context menu stays at the click, unlike a button menu.
  await trigger.evaluate(node => { node.style.translate = "-25px -15px"; });
  await viewport(60, 35, 990, 600, true);
  assert.deepEqual(await menu.boundingBox(), before);
});

test("a short visual viewport keeps popover content visible and scrollable", async t => {
  const { page, url } = await preview(t);
  const { viewport, fits } = emulateZoom(page);
  await page.goto(url + "#components");
  await page.getByRole("option", { name: "Interactive popover" }).click();
  const trigger = page.getByRole("button", { name: "Label options", exact: true });
  const rect = await trigger.boundingBox();
  await trigger.click();
  const bubble = page.getByRole("dialog", { name: "Label options" });
  await viewport(0, rect.y + rect.height / 2 - 50, 1000, 100);
  await fits(bubble);
  const content = bubble.locator(":scope > div").first();
  assert.ok(await content.evaluate(node => {
    node.scrollTop = node.scrollHeight;
    return node.clientHeight >= 18 && node.scrollTop > 0;
  }));
  await viewport(0, 0, 1280, 720);
  assert.equal(await content.evaluate(node => getComputedStyle(node).paddingTop), "20px");
});

test("a menu keeps the keyboard selection and submenu visible on visual resize", async t => {
  const { page, url } = await preview(t);
  const { viewport, fits } = emulateZoom(page);
  await page.goto(url + "#components");
  await page.getByRole("option", { name: "Action menu" }).click();
  const trigger = page.getByRole("button", { name: "Actions ⌄" });
  const top = (await trigger.boundingBox()).y;
  await trigger.press("ArrowDown");
  await page.keyboard.press("End");
  const owner = page.getByRole("menuitem", { name: "Label" });
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("End");
  const child = page.getByRole("menuitemcheckbox", { name: "Green" });
  await child.waitFor();
  await viewport(0, top, 1000, 62);
  await fits(owner);
  await fits(child);
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  assert.equal(await page.getByRole("menu").count(), 2);
  await page.keyboard.press("Enter");
  assert.equal(await page.locator(".component-sample output").innerText(), "Green");
  assert.ok(await trigger.evaluate(node => document.activeElement === node));

  // Scrolling the parent list independently still dismisses its submenu.
  await trigger.press("ArrowDown");
  await page.keyboard.press("End");
  await page.keyboard.press("ArrowRight");
  await child.waitFor();
  await owner.evaluate(node => { node.parentElement.scrollTop = 0; });
  await child.waitFor({ state: "hidden" });
  assert.equal(await page.getByRole("menu").count(), 1);
});

test("zoomed touch controls fit the visible screen and reflow with the keyboard", async t => {
  const { page, url } = await preview(t, undefined, { hasTouch: true, viewport: { width: 390, height: 844 } });
  await page.goto(url + "#components");
  const { viewport, fits } = emulateZoom(page);
  await page.getByRole("button", { name: "Export", exact: true }).tap();
  const panel = page.getByRole("dialog", { name: "Export material" });
  await viewport(50, 80, 130, 281);
  await fits(panel);
  assert.ok(await panel.evaluate(node => node.scrollWidth <= node.clientWidth));
  await fits(panel.getByRole("button", { name: "Close" }));
  await panel.getByRole("button", { name: "Close" }).tap();
  await viewport(0, 0, 390, 844);
  const browse = page.locator(".component-choice");
  const dialog = page.getByRole("dialog", { name: "Browse components" });
  // The software keyboard can arrive after the selection was revealed.
  // In landscape there may only be space for a single row.
  await browse.tap();
  const search = dialog.getByRole("searchbox");
  await search.fill("Progress");
  await search.press("Enter");
  await browse.tap();
  await viewport(0, 0, 390, 146);
  const selected = dialog.getByRole("option", { selected: true });
  async function visibleSelection(label) {
    assert.equal(await selected.innerText(), label);
    await page.waitForFunction(() => {
      const list = document.querySelector("dialog[open] [role=listbox]");
      const row = list.querySelector('[aria-selected="true"]').getBoundingClientRect();
      const area = list.getBoundingClientRect();
      return row.top >= area.top - 1 && row.bottom <= area.bottom + 1;
    }, null, { timeout: 2000 });
    await fits(selected);
  }
  await visibleSelection("Progress");
  await search.fill("InfoButton");
  await visibleSelection("Help tooltip");
  await selected.tap();
  await viewport(0, 0, 390, 844);
  for (const [name, control, role] of [
    ["Help tooltip", "About label color", "tooltip"],
    ["Action menu", "Actions ⌄", "menu"],
    ["Interactive popover", "Label options", "dialog"],
    ["Sheet", "Edit label…", "dialog"],
  ]) {
    await browse.tap();
    await dialog.getByRole("searchbox").fill(name);
    await viewport(0, 0, 390, 340);
    await fits(dialog);
    const result = dialog.getByRole("option", { name, exact: true });
    await fits(result);
    await result.tap();
    await viewport(0, 0, 390, 844);
    const trigger = page.getByRole("button", { name: control, exact: true });
    await trigger.tap();
    const surface = page.getByRole(role);
    await viewport(40, 80, 195, 350);
    await fits(surface);
    await viewport(105, 140, 195, 350);
    await fits(surface);
    if (role === "tooltip") {
      // On iPhone the client bounds already exclude the panned distance.
      await viewport(90, 50, 195, 350, true);
      const anchor = await trigger.boundingBox();
      const box = await surface.boundingBox();
      const tip = await surface.evaluate(node => parseFloat(node.style.transformOrigin));
      assert.ok(Math.abs(box.x + tip - 90 - (anchor.x + anchor.width / 2)) < 1);
      assert.ok(Math.abs(box.y + box.height - 50 - (anchor.y + anchor.height / 2 - 20)) < 1);
    }
    if (name === "Sheet") {
      await surface.getByRole("combobox").tap();
      const list = surface.getByRole("listbox");
      await fits(list);
      await list.getByRole("option", { name: "Green" }).tap();
      await surface.getByRole("button", { name: "Apply" }).tap();
      assert.equal(await page.locator(".component-sample output").innerText(), "Green");
    } else {
      await page.keyboard.press("Escape");
    }
    await surface.waitFor({ state: "hidden" });
    assert.ok(await trigger.evaluate(node => node === document.activeElement));
    await viewport(0, 0, 390, 844);
  }

  await browse.tap();
  await dialog.getByRole("searchbox").fill("Picker");
  await dialog.getByRole("option", { name: "Picker", exact: true }).tap();
  const picker = page.getByRole("combobox", { name: "Color" });
  await picker.tap();
  const list = page.getByRole("listbox", { name: "Color" });
  await viewport(0, 0, 310, 500, true);
  const initial = await list.boundingBox();
  await viewport(70, 50, 310, 500, true);
  await fits(list);
  const panned = await list.boundingBox();
  assert.ok(Math.abs(panned.x - 70 - initial.x) < 1, JSON.stringify({ initial, panned }));
  await list.getByRole("option", { name: "Green" }).tap();
  assert.equal(await picker.innerText(), "Green");
});

test("the inspector dialogs reopen on Enter immediately after Escape", async t => {
  const { page, url } = await preview(t);
  await page.goto(url + "#components");
  for (const [name, title] of [[/^Browse components/, "Browse components"], ["Export", "Export material"]]) {
    const trigger = page.getByRole("button", { name });
    const dialog = page.getByRole("dialog", { name: title });
    await trigger.press("Enter");
    await dialog.waitFor();
    await page.keyboard.press("Escape");
    await page.keyboard.press("Enter");
    await dialog.waitFor();
    await dialog.getByRole("button", { name: "Close" }).press("Enter");
    assert.ok(await trigger.evaluate(el => el === document.activeElement));
  }
});

test("the inspector and sidebar find public exports and keep imports in sync", async t => {
  const { page, url } = await preview(t);
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", { value: {
      async writeText(text) { window.copied = text; },
    } });
  });
  await page.goto(url + "#components");
  const browse = page.getByRole("button", { name: /^Browse components/ });
  const dialog = page.getByRole("dialog", { name: "Browse components" });
  const search = dialog.getByRole("searchbox");
  const filter = page.getByRole("searchbox", { name: "Find a component" });
  await browse.press("Enter");
  assert.ok(await search.evaluate(el => document.getElementById(el.getAttribute("aria-describedby"))?.textContent.includes("Down Arrow")));
  await search.fill("  InFoBuTtOn  ");
  assert.deepEqual(await dialog.getByRole("option").allInnerTexts(), ["Help tooltip"]);
  await search.press("Enter");
  await page.getByRole("button", { name: "About label color" }).waitFor();
  const summary = page.locator(".component-imports summary");
  await summary.press("Enter");
  const imports = page.locator(".component-imports");
  const code = imports.locator("pre code");
  const copy = imports.getByRole("button", { name: "Copy imports" });
  await page.keyboard.press("Tab");
  assert.equal(await code.textContent(), 'import { InfoButton } from "@duoupdater/glass/forms";\nimport "@duoupdater/glass/forms.css";');
  assert.ok(await copy.evaluate(el => el === document.activeElement));
  await page.keyboard.press("Enter");
  assert.equal(await page.evaluate(() => window.copied), await code.textContent());
  assert.equal(await imports.getByRole("status").innerText(), "Copied");
  await filter.fill("useWindowStack");
  await page.getByRole("option", { name: "Window stack" }).click();
  assert.equal(await imports.getByRole("status").innerText(), "");
  assert.equal(await code.textContent(), 'import { useWindowStack } from "@duoupdater/glass/desktop";');
  await browse.click();
  await search.fill("ActionMenu");
  await search.press("Escape");
  await dialog.waitFor({ state: "hidden" });
  assert.equal(await filter.inputValue(), "useWindowStack");
  assert.equal(await summary.innerText(), "Import useWindowStack");
  await page.getByRole("button", { name: "Previous component" }).click();
  assert.match(await code.textContent(), /glass\/window\.css/);
  await page.setViewportSize({ width: 320, height: 640 });
  assert.ok(await imports.evaluate(el => el.scrollWidth <= el.clientWidth && document.documentElement.scrollWidth <= innerWidth));
});

test("a failed copy selects only the current snippet, including in Export", async t => {
  const { page, url } = await preview(t);
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", { value: {
      writeText() { return new Promise((_, reject) => { window.deny = reject; }); },
    } });
  });
  await page.goto(url + "#components");
  const imports = page.locator(".component-imports");
  const copy = imports.getByRole("button", { name: "Copy imports" });
  await imports.locator("summary").click();
  await copy.click();
  await page.getByRole("button", { name: "Next component" }).click();
  await page.evaluate(() => window.deny());
  assert.equal(await page.evaluate(() => getSelection().toString()), "");
  assert.equal(await imports.getByRole("status").innerText(), "");
  await copy.click();
  await page.evaluate(() => window.deny());
  assert.equal(await page.evaluate(() => getSelection().toString()), await imports.locator("pre code").textContent());
  await page.getByRole("button", { name: "Export" }).click();
  const dialog = page.getByRole("dialog", { name: "Export material" });
  await dialog.getByRole("button", { name: "Copy CSS" }).click();
  await dialog.getByRole("button", { name: "JSON", exact: true }).click();
  await page.evaluate(() => window.deny());
  assert.equal(await dialog.getByRole("status").innerText(), "");
  await dialog.getByRole("button", { name: "Copy JSON" }).click();
  await page.evaluate(() => window.deny());
  assert.equal(await page.evaluate(() => getSelection().toString()), await dialog.locator("pre code").textContent());
});

test("leaving and returning to Copy imports never revives a pending request", async t => {
  const { page, url } = await preview(t);
  await page.addInitScript(() => {
    window.pending = [];
    Object.defineProperty(navigator, "clipboard", { value: {
      writeText(text) {
        return new Promise((resolve, reject) => window.pending.push({ text, resolve, reject }));
      },
    } });
  });
  await page.goto(url + "#components");
  const imports = page.locator(".component-imports");
  const copy = imports.getByRole("button", { name: "Copy imports" });
  const dialog = page.getByRole("dialog", { name: "Export material" });
  await imports.locator("summary").click();
  for (const [copyExport, outcome] of [[false, "reject"], [false, "resolve"], [true, "reject"], [true, "resolve"]]) {
    await copy.click();
    await page.getByRole("button", { name: "Export", exact: true }).click();
    await dialog.waitFor();
    if (copyExport) {
      await dialog.getByRole("button", { name: "Copy CSS" }).click();
      assert.equal(await page.evaluate(() => {
        const latest = window.pending.pop();
        latest.resolve();
        return latest.text;
      }), await dialog.locator("pre code").textContent());
      await dialog.getByText("Copied", { exact: true }).waitFor();
    }
    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "detached" });
    // Moving focus back must not make the earlier request current again.
    await copy.focus();
    const selection = await imports.locator("summary").evaluate(async (node, outcome) => {
      getSelection().selectAllChildren(node);
      const selected = getSelection().toString();
      window.pending.shift()[outcome]();
      await new Promise(requestAnimationFrame);
      return selected;
    }, outcome);
    assert.ok(selection.includes("Import Checkbox"));
    assert.equal(await page.evaluate(() => getSelection().toString()), selection);
    assert.equal(await imports.getByRole("status").innerText(), "");
  }
  await copy.click();
  await page.evaluate(() => window.pending.shift().resolve());
  await imports.getByText("Copied", { exact: true }).waitFor();
});

test("a delayed clipboard denial keeps the text selected in the foreground dialog", async t => {
  const { page, url } = await preview(t);
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", { value: {
      writeText() { return new Promise((_, reject) => { window.deny = reject; }); },
    } });
  });
  await page.goto(url + "#components");
  const imports = page.locator(".component-imports");
  await imports.locator("summary").click();
  await imports.getByRole("button", { name: "Copy imports" }).click();
  await page.getByRole("button", { name: "Export", exact: true }).click();
  const css = page.getByRole("dialog", { name: "Export material" }).locator("pre code");
  await css.evaluate(async node => {
    getSelection().selectAllChildren(node);
    window.deny();
    await new Promise(requestAnimationFrame);
  });
  assert.equal(await page.evaluate(() => getSelection().toString()), await css.textContent());
  await page.keyboard.press("Escape");
  assert.equal(await imports.getByRole("status").innerText(), "");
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

for (const deviceScaleFactor of [1, 2]) {
  test(`the painted checkmark is centered in its blue square at ${deviceScaleFactor}×`, async t => {
    const { page, url } = await preview(t, undefined, { deviceScaleFactor });
    await page.goto(url + "#components");
    // Common consumer resets also apply border-box to generated content.
    await page.addStyleTag({ content: "*::before, *::after { box-sizing: border-box; }" });
    const box = page.getByRole("checkbox", { name: "Show labels" });
    for (const name of ["Light", "Dark"]) {
      await page.getByRole("button", { name, exact: true }).click();
      const image = await box.screenshot();
      const offset = await page.evaluate(async bytes => {
        const bitmap = await createImageBitmap(new Blob([new Uint8Array(bytes)], { type: "image/png" }));
        const { width, height } = bitmap;
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(bitmap, 0, 0);
        const pixels = ctx.getImageData(0, 0, width, height).data;
        const white = [], blue = [];
        for (let i = 0; i < pixels.length; i += 4) {
          const x = i / 4 % width, y = Math.floor(i / 4 / width);
          if (pixels[i + 2] - pixels[i] > 120) blue.push([x, y]);
          if (pixels[i] > 150 && pixels[i + 2] > 200) white.push([x, y]);
        }
        // At fractional positions the screenshot includes some of the white
        // page. The check only contains pixels flanked by blue on both sides.
        const mark = white.filter(([x, y]) => blue.some(([u, v]) => v === y && u < x)
          && blue.some(([u, v]) => v === y && u > x));
        function center(points, axis) {
          const coords = points.map(point => point[axis]);
          return (Math.min(...coords) + Math.max(...coords)) / 2;
        }
        return [0, 1].map(axis => center(mark, axis) - center(blue, axis));
      }, Array.from(image));
      assert.ok(offset.every(delta => Math.abs(delta) <= .5), name + " offset " + offset);
    }
  });
}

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
  await picker.click();
  const colors = frame.getByRole("listbox", { name: "Label color" });
  assert.ok(await colors.getByRole("option", { name: "Red" }).isDisabled());
  await colors.getByRole("option", { name: "Green" }).click();
  await frame.getByText("Show labels").click();
  assert.ok(await picker.isDisabled());
  await frame.getByText("Show labels").click();
  assert.equal(await picker.innerText(), "Green");
  await example("Stepper");
  const spin = frame.getByRole("spinbutton");
  await spin.press("End");
  assert.ok(await frame.getByRole("button", { name: "Increase" }).isDisabled());
  await spin.press("Home");
  assert.ok(await frame.getByRole("button", { name: "Decrease" }).isDisabled());
  await frame.getByRole("button", { name: "Increase" }).click();
  assert.equal(await spin.getAttribute("aria-valuenow"), "2");
});

test("picker keyboard navigation skips disabled options and keeps focus on the trigger", async t => {
  const { page, url } = await preview(t);
  await page.goto(url + "#components");
  await page.getByRole("option", { name: "Picker" }).click();
  const picker = page.getByRole("combobox", { name: "Color" });
  await picker.press("Space");
  await picker.press("End");
  await picker.press("Enter");
  assert.equal(await picker.innerText(), "Green");
  assert.ok(await picker.evaluate(el => document.activeElement === el));
  await picker.press("b");
  await picker.press("Escape");
  assert.equal(await picker.innerText(), "Green");
  await picker.press("b");
  await picker.press("Enter");
  assert.equal(await picker.innerText(), "Blue");
  await picker.press("Space");
  await page.keyboard.press("Tab");
  assert.equal(await picker.getAttribute("aria-expanded"), "false");
});

test("choosing the current value confirms once while the picker already yields input", async t => {
  const { page, url } = await preview(t, undefined, { reducedMotion: "no-preference" });
  await page.goto(url + "#components");
  await page.getByRole("option", { name: "Picker" }).click();
  const picker = page.getByRole("combobox", { name: "Color" });
  const menu = page.getByRole("listbox", { name: "Color" });
  await picker.press("Space");
  const frames = await menu.getByRole("option", { selected: true }).evaluate(async row => {
    const list = row.parentElement, popup = list.parentElement;
    const color = () => getComputedStyle(row).backgroundColor;
    const highlight = color();
    row.click();
    await Promise.resolve();
    const animations = [...list.getAnimations(), ...row.getAnimations()];
    for (const animation of animations) animation.pause();
    function at(ms) {
      for (const animation of animations) animation.currentTime = ms;
      return { color: color(), opacity: Number(getComputedStyle(list).opacity) };
    }
    return {
      highlight, off: at(16), on: at(65), fade: at(170),
      inert: popup.inert, pointer: getComputedStyle(popup).pointerEvents,
    };
  });
  assert.equal(frames.inert, true);
  assert.equal(frames.pointer, "none");
  assert.equal(await picker.getAttribute("aria-expanded"), "false");
  assert.equal(await picker.getAttribute("aria-activedescendant"), null);
  assert.equal(await menu.count(), 0);
  assert.notEqual(frames.off.color, frames.highlight);
  assert.deepEqual(frames.on, { color: frames.highlight, opacity: 1 });
  assert.equal(frames.fade.color, frames.highlight);
  assert.ok(frames.fade.opacity > 0 && frames.fade.opacity < 1);

  // A new gesture supersedes the unfinished confirmation.
  await picker.press("Space");
  await picker.press("End");
  assert.equal(await menu.locator("[data-active]").innerText(), "Green");
  await picker.press("Escape");
  await page.locator(".dg-picker-menu:popover-open").waitFor({ state: "detached" });
  assert.equal(await picker.innerText(), "Blue");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await picker.press("Space");
  await picker.press("Enter");
  assert.equal(await page.locator(".dg-picker-menu:popover-open").count(), 0);
});

test("a forwarded label click keeps pointer focus until keyboard navigation", async t => {
  const { page, url } = await preview(t);
  await page.goto(url + "#components");
  await page.getByRole("option", { name: "Picker" }).click();
  const picker = page.getByRole("combobox", { name: "Color" });
  const label = page.getByText("Color", { exact: true });
  const outline = () => picker.evaluate(el => getComputedStyle(el).outlineStyle);
  await label.click();
  assert.equal(await picker.getAttribute("aria-expanded"), "true");
  await page.keyboard.press("Escape");
  assert.equal(await outline(), "none");
  await label.click();
  await label.click();
  assert.equal(await picker.getAttribute("aria-expanded"), "false");
  assert.equal(await outline(), "none");
  await page.keyboard.press("Space");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Escape");
  assert.notEqual(await outline(), "none");
});

test("leaving a keyboard menu restores the keyboard highlight", async t => {
  const { page, url } = await preview(t);
  await page.goto(url + "#components");
  await page.getByRole("option", { name: "Picker" }).click();
  const picker = page.getByRole("combobox", { name: "Color" });
  await picker.press("Space");
  await picker.press("End");
  const menu = page.getByRole("listbox", { name: "Color" });
  const active = () => menu.locator("[data-active]").allInnerTexts();
  await menu.getByRole("option", { name: "Blue" }).hover();
  assert.deepEqual(await active(), ["Blue"]);
  await page.mouse.move(1, 1);
  assert.deepEqual(await active(), ["Green"]);
  await picker.press("Enter");
  assert.equal(await picker.innerText(), "Green");
});

for (const modal of [false, true]) {
  test(`without the Popover API, help escapes clipping in a ${modal ? "modal dialog" : "window"}`, async t => {
    const { page, url } = await preview(t);
    await page.addInitScript(() => { delete HTMLElement.prototype.showPopover; });
    await page.goto(url + "#components");
    await page.getByRole("option", { name: "Picker" }).click();
    assert.equal(await page.getByRole("combobox", { name: "Color" }).evaluate(el => el.tagName), "SELECT");
    await page.getByRole("option", { name: "Help tooltip" }).click();
    const info = page.getByRole("button", { name: "About label color" });
    await info.evaluate((el, modal) => {
      if (modal) {
        const dialog = document.body.appendChild(document.createElement("dialog"));
        dialog.style.cssText = "width:100vw; height:100vh; padding:0";
        dialog.append(document.getElementById("root"));
        dialog.showModal();
      }
      el.parentElement.style.cssText = "display:inline-block; transform:translate(24px, 10px); overflow:hidden";
    }, modal);
    await info.click();
    const anchor = await info.boundingBox();
    const tip = page.getByRole("tooltip");
    const bubble = await tip.boundingBox();
    assert.ok(Math.abs(bubble.x + bubble.width / 2 - anchor.x - anchor.width / 2) <= 1);
    assert.ok(bubble.y + bubble.height < anchor.y);
    assert.ok(await tip.evaluate(el => {
      const rect = el.getBoundingClientRect();
      return el.contains(document.elementFromPoint(rect.x + 20, rect.y + 20));
    }));
    await page.keyboard.press("Escape");
    assert.ok(await tip.isHidden());
    if (modal) assert.ok(await page.getByRole("dialog").isVisible());
  });
}

for (const kind of ["nonmodal", "nested", "modal", "stacked", "nested-stacked", "large text", "left edge", "right edge"]) {
  test(`without the Popover API, help stays visible in a transformed dialog (${kind})`, async t => {
    const resizeText = kind === "large text" || kind.endsWith("edge");
    const { page, url } = await preview(t);
    await page.addInitScript(() => {
      delete HTMLElement.prototype.showPopover;
      delete HTMLElement.prototype.hidePopover;
    });
    await page.goto(url + "#components");
    await page.getByRole("option", { name: "Help tooltip" }).click();
    const info = page.getByRole("button", { name: "About label color" });
    await info.evaluate((el, { kind, resizeText }) => {
      const root = document.getElementById("root");
      let parent = root;
      if (kind.startsWith("nested")) {
        parent = parent.appendChild(document.createElement("dialog"));
        parent.style.cssText = "width:80vw; height:70vh";
        parent.showModal();
      }
      if (kind.endsWith("stacked")) {
        parent = parent.appendChild(document.createElement("div"));
        parent.style.cssText = "position:relative; z-index:20; height:400px; background:white";
      }
      const dialog = parent.appendChild(document.createElement("dialog"));
      dialog.style.cssText = "width:300px; height:200px; inset:0; margin:auto; padding:0; z-index:5; transform:translate(32px, 5px); overflow:hidden";
      const sample = dialog.appendChild(el.parentElement);
      sample.style.cssText = "position:absolute; left:75px; bottom:20px";
      if (resizeText) {
        // The short text fits above the icon. A larger text size needs
        // the extra space below it, even though the dialog hasn't moved.
        dialog.style.height = "300px";
        sample.style.bottom = "165px";
        if (kind.endsWith("edge")) {
          sample.style.left = sample.style.right = "0";
          el.style.position = "absolute";
          el.style[kind.startsWith("left") ? "left" : "right"] = "10px";
        }
      }
      if (kind === "modal" || resizeText) dialog.showModal();
      else dialog.show();
    }, { kind, resizeText });
    await info.click();
    const tip = page.getByRole("tooltip");
    const anchor = await info.boundingBox();
    const bounds = await tip.boundingBox();
    const x = anchor.x + anchor.width / 2;
    assert.ok(bounds.x < x && x < bounds.x + bounds.width);
    assert.ok(Math.abs(bounds.y + bounds.height + 20 - anchor.y - anchor.height / 2) <= 1);
    assert.ok(await tip.evaluate(el => {
      const { left, right, top, bottom } = el.getBoundingClientRect();
      return [left + 20, right - 20].every(x =>
        [top + 20, bottom - 20].every(y => el.contains(document.elementFromPoint(x, y))));
    }));
    if (resizeText) {
      // Measure the visible outline in screen coordinates. The body may
      // shift away from the centre to fit the dialog, but its tip must
      // still point at the icon when the text moves to the other side.
      const apex = above => tip.locator("path").evaluate((path, above) => {
        const matrix = path.getScreenCTM();
        const length = path.getTotalLength();
        let point = path.getPointAtLength(0).matrixTransform(matrix);
        for (let offset = 0.5; offset < length; offset += 0.5) {
          const p = path.getPointAtLength(offset).matrixTransform(matrix);
          if (above ? p.y > point.y : p.y < point.y) point = p;
        }
        return { x: point.x, y: point.y };
      }, above);
      const before = await apex(true);
      assert.ok(Math.abs(before.x - x) <= 1 && before.y > bounds.y + bounds.height && before.y < anchor.y);
      await tip.evaluate(async el => {
        await new Promise(requestAnimationFrame);
        el.firstElementChild.style.font = "24px/32px sans-serif";
        await new Promise(requestAnimationFrame);
        await new Promise(requestAnimationFrame);
      });
      const after = await apex(false);
      assert.ok(Math.abs(after.x - x) <= 1 && after.y < (await tip.boundingBox()).y && after.y > anchor.y + anchor.height);
      await page.keyboard.press("End");
      assert.ok(await tip.evaluate(el => {
        const text = el.firstElementChild;
        return text.scrollTop > 0 && text.scrollTop + text.clientHeight >= text.scrollHeight - 1;
      }));
    }
    await page.keyboard.press("Escape");
    assert.ok(await tip.isHidden());
    assert.equal(await page.locator("dialog[open]").count(), kind.startsWith("nested") ? 2 : 1);
  });
}

async function labeledHelp(t, fallback) {
  const { page, url } = await preview(t);
  if (fallback) await page.addInitScript(() => { delete HTMLElement.prototype.showPopover; });
  await page.goto(url + "#components");
  await page.getByRole("option", { name: "Help tooltip" }).click();
  const info = page.getByRole("button", { name: "About label color" });
  const tip = page.getByRole("tooltip");
  await info.evaluate(button => {
    const sample = button.parentElement;
    const wrapper = document.createElement("label");
    sample.replaceWith(wrapper);
    wrapper.append(sample);
  });
  const label = page.locator("label").filter({ has: info });
  const text = { position: { x: 10, y: 8 } };
  return { page, info, tip, label, text };
}

for (const fallback of [false, true]) {
  const mode = fallback ? "fallback" : "popover";
  test(`clicking the label pins help already shown by Tab (${mode})`, async t => {
    const { page, info, tip, label, text } = await labeledHelp(t, fallback);
    await info.focus();
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Tab");
    assert.ok(await info.evaluate(el => document.activeElement === el));
    await tip.waitFor();
    await label.click(text);
    await page.mouse.move(1, 1);
    assert.ok(await tip.isVisible());
    assert.equal(await info.evaluate(el => getComputedStyle(el).outlineStyle), "none");
    await label.click(text);
    assert.ok(await tip.isHidden());
  });

  test(`a caption press keeps hovered help open until click or cancellation (${mode})`, async t => {
    const { page, info, tip, label, text } = await labeledHelp(t, fallback);
    for (const action of ["hold", "cross icon", "cancel"]) {
      await info.hover();
      await tip.waitFor();
      await label.hover(text);
      await page.mouse.down();
      if (action !== "hold") {
        await info.hover();
        await label.hover(text);
      }
      // Hold past the grace period for moving from the icon to its bubble.
      await page.waitForTimeout(250);
      assert.ok(await tip.isVisible());
      if (action === "cancel") await label.evaluate(el => el.addEventListener("click", e => e.preventDefault(), { once: true }));
      await page.mouse.up();
      await page.mouse.move(1, 1);
      if (action === "cancel") await tip.waitFor({ state: "hidden" });
      else {
        await page.waitForTimeout(250);
        assert.ok(await tip.isVisible());
        await page.keyboard.press("Escape");
      }
    }
  });

  test(`a drag from help to the label dismisses without forwarding a click (${mode})`, async t => {
    const { page, tip, label, text } = await labeledHelp(t, fallback);
    await label.click(text);
    await tip.hover();
    await page.mouse.down();
    await label.hover(text);
    await page.mouse.up();
    assert.ok(await tip.isHidden());
    await label.click(text);
    assert.ok(await tip.isVisible());
  });

  test(`the label wrapping a help button toggles it once (${mode})`, async t => {
    const { page, info, tip, label, text } = await labeledHelp(t, fallback);
    await info.click();
    await tip.waitFor();
    await label.click(text);
    assert.ok(await tip.isHidden());
    assert.equal(await info.evaluate(el => getComputedStyle(el).outlineStyle), "none");
    await label.click(text);
    await tip.waitFor();
    await tip.click();
    assert.ok(await tip.isVisible());
    await label.hover(text);
    await page.mouse.down();
    await page.keyboard.press("Escape");
    await page.mouse.up();
    assert.ok(await tip.isHidden());
    await label.click(text);
    assert.ok(await tip.isVisible());
  });
}

test("help is transient on focus and can be pinned or dismissed without changing the sample", async t => {
  const { page, url } = await preview(t);
  await page.goto(url + "#components");
  await page.getByRole("option", { name: "Help tooltip" }).click();
  const info = page.getByRole("button", { name: "About label color" });
  const tip = page.getByRole("tooltip");
  await info.press("Enter");
  await tip.waitFor();
  assert.equal(await tip.getAttribute("id"), await info.getAttribute("aria-describedby"));
  await page.keyboard.press("Escape");
  assert.ok(await tip.isHidden());
  await info.click();
  await tip.waitFor();
  await info.click();
  assert.ok(await tip.isHidden());
  await page.getByRole("option", { name: "Picker" }).click();
  assert.equal(await page.getByRole("tooltip").count(), 0);
});

test("dismissing help draws it back toward the button and can be interrupted", async t => {
  const { page, url } = await preview(t, undefined, { reducedMotion: "no-preference" });
  await page.goto(url + "#components");
  await page.getByRole("option", { name: "Help tooltip" }).click();
  const info = page.getByRole("button", { name: "About label color" });
  const widths = await info.evaluate(async button => {
    const bubble = document.getElementById(button.getAttribute("aria-describedby"));
    button.click();
    await new Promise(requestAnimationFrame);
    const scale = bubble.getAnimations().find(a => a.transitionProperty === "scale");
    scale.pause();
    const widths = [55, 150, 240, 335].map(ms => {
      scale.currentTime = ms;
      return bubble.getBoundingClientRect().width / bubble.offsetWidth;
    });
    scale.finish();
    return widths;
  });
  assert.ok(widths[0] > .4 && widths[0] < .6);
  assert.ok(widths[1] > .88 && widths[1] < .97);
  assert.ok(widths[2] > 1 && widths[2] < 1.025);
  assert.ok(widths[3] > 1 && widths[3] < widths[2]);
  const tip = page.getByRole("tooltip");
  const settle = () => tip.evaluate(async node => {
    await Promise.all(node.getAnimations().map(animation => animation.finished));
  });
  await settle();
  const open = await tip.boundingBox();
  const closing = await info.evaluate(async button => {
    const bubble = document.getElementById(button.getAttribute("aria-describedby"));
    button.click();
    await new Promise(requestAnimationFrame);
    // Stop halfway through the exit instead of depending on a wall clock.
    for (const animation of bubble.getAnimations({ subtree: true })) {
      animation.pause();
      animation.currentTime = animation.effect.getTiming().duration / 2;
    }
    const rect = bubble.getBoundingClientRect();
    return { width: rect.width, y: rect.y, pointer: getComputedStyle(bubble).pointerEvents };
  });
  assert.ok(closing.width > 0 && closing.width < open.width);
  assert.ok(closing.y > open.y);
  assert.equal(closing.pointer, "none");
  await info.click();
  await settle();
  assert.deepEqual(await tip.boundingBox(), open);
});

test("context and button menus skip disabled items, transfer focus and dismiss one level at a time", async t => {
  const { page, url } = await preview(t);
  await page.goto(url + "#components");
  await page.getByRole("option", { name: "Action menu" }).click();
  const trigger = page.getByRole("button", { name: "Actions ⌄" });
  const menus = page.getByRole("menu");
  await trigger.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowRight");
  await menus.nth(1).waitFor();
  assert.ok(await page.getByRole("menuitemcheckbox", { name: "Blue" }).isChecked());
  await page.keyboard.press("Escape");
  assert.equal(await menus.count(), 1);
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("g");
  await page.keyboard.press("Enter");
  assert.equal(await menus.count(), 0);
  assert.ok(await trigger.evaluate(el => el === document.activeElement));
  assert.equal(await page.locator(".component-sample output").innerText(), "Green");
  await trigger.click({ button: "right" });
  await page.getByRole("menuitem", { name: "Label" }).hover();
  await menus.nth(1).waitFor();
  const owner = await page.getByRole("menuitem", { name: "Label" }).boundingBox();
  const submenu = await menus.nth(1).boundingBox();
  assert.ok(submenu.y <= owner.y && submenu.y + submenu.height >= owner.y + owner.height);
  const desktop = await page.locator("[data-dg-desktop]").boundingBox();
  for (const menu of await menus.all()) {
    const r = await menu.boundingBox();
    assert.ok(r.x >= desktop.x && r.x + r.width <= desktop.x + desktop.width);
    assert.ok(r.y >= desktop.y && r.y + r.height <= desktop.y + desktop.height);
  }
  await page.getByRole("menuitemcheckbox", { name: "Blue" }).click();
  assert.equal(await page.locator(".component-sample output").innerText(), "Blue");
  await trigger.click();
  await page.locator(".component-stage").click({ position: { x: 20, y: 90 } });
  assert.equal(await menus.count(), 0);
});

test("an asynchronous menu refresh cannot open a stale submenu", async t => {
  const { page } = await preview(t);
  // The Playground menu has fixed entries. Render a consumer that can
  // replace its items without moving the pointer or closing the menu.
  const { outputFiles } = await build({
    entryPoints: [fileURLToPath(new URL("./menu-refresh.tsx", import.meta.url))],
    bundle: true, outdir: "out", write: false, jsx: "automatic",
  });
  await page.setContent('<main></main><output></output>');
  await page.addStyleTag({ content: outputFiles.find(file => file.path.endsWith(".css")).text });
  await page.addScriptTag({ content: outputFiles.find(file => file.path.endsWith(".js")).text });
  await page.clock.install({ time: 0 });
  await page.clock.pauseAt(1000);
  const refresh = mode => page.evaluate(detail => dispatchEvent(new CustomEvent("refresh", { detail })), mode);
  const trigger = page.getByRole("button", { name: "Actions" });
  const menus = page.getByRole("menu");
  for (const mode of ["remove", "disable", "replace", "refresh"]) {
    await refresh("initial");
    await trigger.click();
    await page.getByRole("menuitem", { name: "More" }).hover();
    await refresh(mode);
    await page.clock.runFor(200);
    if (mode === "refresh") {
      await page.getByRole("menuitem", { name: "Current action" }).click();
      assert.equal(await page.locator("output").innerText(), "Current action");
    } else {
      assert.equal(await menus.count(), 1, mode);
      await page.keyboard.press("Home");
      await page.keyboard.press("Enter");
      assert.equal(await page.locator("output").innerText(), "First action");
    }
    assert.equal(await menus.count(), 0);
  }
});

test("an action menu stays open on sidebar scroll and dismisses when its trigger moves", async t => {
  const { page, url } = await preview(t);
  await page.goto(url + "#components");
  const item = page.getByRole("option", { name: "Action menu" });
  await item.click();
  const trigger = page.getByRole("button", { name: "Actions ⌄" });
  const menu = page.getByRole("menu");
  await trigger.press("ArrowDown");
  const scrolled = await item.evaluate(async row => {
    const list = row.closest(".dg-list");
    const start = list.scrollTop;
    list.scrollTop = start ? 0 : list.scrollHeight;
    await new Promise(requestAnimationFrame);
    return list.scrollTop !== start;
  });
  assert.ok(scrolled);
  assert.equal(await menu.count(), 1);
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowRight");
  await menu.nth(1).waitFor();
  await page.evaluate(() => window.scrollBy(0, 32));
  await menu.first().waitFor({ state: "detached" });
  assert.ok(await trigger.evaluate(node => node === document.activeElement));
});

test("a sheet owns focus, cancels a picker first and keeps unapplied edits local", async t => {
  const { page, url } = await preview(t);
  await page.goto(url + "#components");
  await page.getByRole("option", { name: "Sheet", exact: true }).click();
  const trigger = page.getByRole("button", { name: "Edit label…" });
  await trigger.click();
  const sheet = page.getByRole("dialog");
  await sheet.getByRole("combobox").press("ArrowDown");
  await page.keyboard.press("Escape");
  assert.ok(await sheet.isVisible());
  await sheet.getByRole("combobox").press("End");
  await page.keyboard.press("Enter");
  await page.keyboard.press("Escape");
  assert.ok(await trigger.evaluate(el => el === document.activeElement));
  await trigger.click();
  assert.match(await sheet.getByRole("combobox").innerText(), /Blue/);
  await sheet.getByRole("combobox").press("End");
  await page.keyboard.press("Enter");
  await sheet.getByRole("button", { name: "Apply" }).click();
  assert.equal(await page.locator(".component-sample output").innerText(), "Green");
  await page.getByRole("option", { name: "Alert", exact: true }).click();
  await page.getByRole("button", { name: "Remove label…" }).click();
  const alert = page.getByRole("alertdialog");
  assert.ok(await alert.getByRole("button", { name: "Cancel" }).evaluate(el => el === document.activeElement));
  await page.keyboard.press("Enter");
  assert.equal(await alert.count(), 0);
  assert.equal(await page.locator(".component-sample output").innerText(), "");
});

test("interactive popover returns focus after its nested picker handles Escape", async t => {
  const { page, url } = await preview(t);
  await page.goto(url + "#components");
  await page.getByRole("option", { name: "Interactive popover" }).click();
  const launch = page.getByRole("button", { name: "Label options" });
  await launch.click();
  const bubble = page.getByRole("dialog", { name: "Label options" });
  await bubble.getByRole("checkbox").uncheck();
  await bubble.getByRole("combobox").press("ArrowDown");
  await bubble.getByRole("listbox").waitFor();
  await page.keyboard.down("Escape");
  await page.keyboard.down("Escape");
  await page.keyboard.up("Escape");
  assert.equal(await bubble.getByRole("listbox").count(), 0);
  assert.equal(await bubble.count(), 1);
  await page.keyboard.press("Escape");
  assert.equal(await bubble.count(), 0);
  assert.ok(await launch.evaluate(el => document.activeElement === el));
  assert.equal(await page.locator(".component-sample output").innerText(), "Hidden");
});

test("a fallback action menu belongs to its parent popover", async t => {
  const { page, url } = await preview(t);
  await page.addInitScript(() => { delete HTMLElement.prototype.showPopover; });
  await page.goto(url + "#components");
  await page.getByRole("option", { name: "Interactive popover" }).click();
  await page.getByRole("button", { name: "Label options" }).click();
  const bubble = page.getByRole("dialog", { name: "Label options" });
  const launch = bubble.getByRole("button", { name: "Preset" });
  await launch.press("Shift+F10");
  await bubble.getByRole("menuitem", { name: "Forest" }).click();
  assert.equal(await bubble.getByRole("combobox").inputValue(), "green");
  assert.ok(await launch.evaluate(el => document.activeElement === el));
  await page.keyboard.press("Escape");
  assert.equal(await bubble.count(), 0);
});

test("text and segmented examples preserve native editing and single-choice keys", async t => {
  const { page, url } = await preview(t);
  await page.goto(url + "#components");
  await page.getByRole("option", { name: "Text field", exact: true }).click();
  const input = page.getByRole("textbox", { name: "Document name" });
  await input.fill("Milchstraße · 銀河");
  await input.press("End");
  await input.press("Backspace");
  assert.equal(await page.locator(".component-sample output").innerText(), "Milchstraße · 銀");
  await page.getByRole("option", { name: "Segmented control" }).click();
  const group = page.getByRole("radiogroup", { name: "Color" });
  const radio = name => group.getByRole("radio", { name });
  assert.ok(await radio("Red").isDisabled());
  await radio("Blue").press("ArrowRight");
  assert.ok(await radio("Green").isChecked());
  await radio("Green").press("ArrowLeft");
  assert.ok(await radio("Blue").isChecked());
  await radio("Green").click();
  assert.ok(await radio("Green").isChecked());
});

test("the tab strip previews a drag, switches once on release and skips disabled tabs", async t => {
  const { page, url } = await preview(t);
  await page.goto(url + "#components");
  await page.getByRole("option", { name: "Tab strip" }).click();
  const tabs = page.getByRole("tablist", { name: "Files" });
  const tab = name => tabs.getByRole("tab", { name });
  const from = await tab("All").boundingBox(), to = await tab("Archive").boundingBox();
  await page.mouse.move(from.x + 20, from.y + 15);
  await page.mouse.down();
  await page.mouse.move(to.x + 18, to.y + 15, { steps: 10 });
  assert.equal(await tab("All").getAttribute("aria-selected"), "true");
  assert.equal(await tab("Archive").getAttribute("data-highlighted"), "true");
  await page.mouse.up();
  await page.getByText("12 archived documents").waitFor();
  await tab("Archive").press("ArrowLeft");
  assert.equal(await tab("Starred").getAttribute("aria-selected"), "true");
  await tab("All").click();
  await page.getByText("28 documents").waitFor();
  await page.mouse.move(from.x + 20, from.y + 15);
  await page.mouse.down();
  await page.mouse.move(to.x + 18, to.y + 15, { steps: 8 });
  await page.keyboard.press("Escape");
  await page.mouse.up();
  assert.equal(await tab("All").getAttribute("data-highlighted"), "true");
  assert.equal(await tab("Archive").getAttribute("aria-selected"), "false");
  const star = await tab("Starred").boundingBox(), disabled = await tab("Shared").boundingBox();
  await page.mouse.move(star.x + 15, star.y + 15);
  await page.mouse.down();
  await page.mouse.move(disabled.x + 20, disabled.y + 15, { steps: 6 });
  await page.mouse.up();
  assert.equal(await tab("All").getAttribute("aria-selected"), "true");
  assert.ok(await tab("All").evaluate(node => node === document.activeElement));
});

test("grouped rows, selection, disclosure, progress and detail panes work without application data", async t => {
  const { page, url } = await preview(t);
  await page.goto(url + "#components");
  const sample = page.locator(".component-sample");
  const show = name => page.getByRole("option", { name, exact: true }).click();
  await show("Source list");
  const tree = sample.getByRole("tree");
  const row = name => tree.getByRole("treeitem", { name });
  await row("Design brief").press("ArrowDown");
  assert.equal(await row("Index").getAttribute("aria-selected"), "true");
  await row("Index").press("ArrowLeft");
  assert.ok(await row("Recent").evaluate(el => el === document.activeElement));
  await row("Recent").press("ArrowLeft");
  assert.equal(await row("Design brief").count(), 0);
  await row("Archive").press("ArrowRight");
  assert.equal(await row("Memo").getAttribute("aria-selected"), "true");
  await row("Recent").press("ArrowRight");
  await row("Index").press("Shift+F10");
  await page.getByRole("menuitem", { name: "Preview" }).click();
  await sample.getByText("Preview · Index").waitFor();
  await show("Progress");
  await sample.getByRole("spinbutton").press("End");
  assert.deepEqual(await sample.getByRole("progressbar").evaluateAll(nodes =>
    nodes.map(el => el.getAttribute("aria-valuenow"))), ["100", "100"]);
  await show("Detail pane");
  await sample.getByRole("option", { name: "Index" }).click();
  await sample.getByText(/1\. Introduction/).waitFor();
});

test("the window stack cycles, raises by pointer and restores a minimized document", async t => {
  const { page, url } = await preview(t);
  await page.goto(url + "#components");
  await page.getByRole("option", { name: "Window stack" }).click();
  const sample = page.locator(".stack-sample");
  const button = name => sample.getByRole("button", { name, exact: true });
  const front = () => sample.locator('button[aria-pressed="true"]').innerText();
  await button("Notes").press("Enter");
  await button("Outline").click();
  assert.equal(await front(), "Outline");
  await button("Cycle").press("Space");
  assert.equal(await front(), "Notes");
  await button("Activate Agenda").click({ position: { x: 12, y: 12 } });
  assert.equal(await front(), "Agenda");
  await button("Minimize").click();
  assert.equal(await front(), "Notes");
  await button("Close").click();
  assert.equal(await front(), "Outline");
  assert.ok(await button("Cycle").isDisabled());
  await button("Close").click();
  assert.equal(await sample.locator("output").innerText(), "All windows hidden");
  await button("Agenda ↑").click();
  assert.equal(await front(), "Agenda");
});

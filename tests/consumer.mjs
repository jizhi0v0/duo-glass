import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { appendFileSync, copyFileSync, cpSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import test from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { examples as components } from "../playground/componentCatalog.ts";
import { launchBrowser } from "./browser.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const json = file => JSON.parse(readFileSync(file, "utf8"));
const manifest = json(join(root, "package.json"));
const options = ["--no-audit", "--no-fund", "--ignore-scripts"];

function npm(cwd, ...args) {
  const cli = process.env.npm_execpath;
  if (cli) execFileSync(process.execPath, [cli, ...args], { cwd, stdio: "inherit" });
  else execFileSync("npm", args, { cwd, stdio: "inherit" });
}

// Verify the bytes selected by npm as well as the files resolved by a consumer.
function installed(dir, archive) {
  const modules = join(dir, "node_modules");
  const pkg = json(join(modules, manifest.name, "package.json"));
  const lock = json(join(dir, "package-lock.json")).packages["node_modules/" + manifest.name];
  assert.equal(pkg.name, manifest.name);
  assert.equal(lock.version, pkg.version);
  assert.equal(lock.integrity, "sha512-" + createHash("sha512").update(readFileSync(archive)).digest("base64"));
  copyFileSync(join(root, "tests/exports.mjs"), join(dir, "exports.mjs"));
  const entries = JSON.parse(execFileSync(process.execPath, ["exports.mjs"], { cwd: dir, encoding: "utf8" }));
  return { pkg, entries };
}

function legacy(dir) {
  copyFileSync(join(root, "tests/legacy.tsx"), join(dir, "legacy.tsx"));
  writeFileSync(join(dir, "legacy.json"), JSON.stringify({ extends: "./tsconfig.json", include: ["legacy.tsx"] }));
  npm(dir, "exec", "--offline", "--", "tsc", "-p", "legacy.json");
  const html = execFileSync(process.execPath, ["dist/legacy.js"], { cwd: dir, encoding: "utf8" });
  assert.match(html, /dg-sidebar/);
  const toolbar = html.match(/class="([^"]*)">Documents</)?.[1].split(" ");
  assert.ok(toolbar?.includes("dg-toolbar-group") && toolbar.includes("tools"));
  assert.match(html, /Field guide/);
  assert.match(html, /dg-highlights/);
}

function includeTypeChecks(dir) {
  copyFileSync(join(root, "tests/stack-types.tsx"), join(dir, "stack-types.tsx"));
  const guide = readFileSync(join(root, "docs/components.md"), "utf8");
  const examples = [...guide.matchAll(/^```tsx\r?\n([\s\S]*?)^```/gm)];
  assert.ok(examples.length, "Expected runnable TSX examples in the component guide");
  examples.forEach(([, code], index) => writeFileSync(join(dir, "guide-" + index + ".tsx"), code));
  // Compile the exact snippets offered by the Playground against the installed
  // package. The consumer also resolves side-effect imports of stylesheets.
  for (const { id, imports, symbol } of components) {
    writeFileSync(join(dir, "component-" + id + ".tsx"), imports + "\nexport default " + symbol + ";\n");
  }
}

async function open(t, browser, dir, options = {}) {
  const page = await browser.newPage({ reducedMotion: "reduce", ...options });
  const messages = [];
  page.setDefaultTimeout(5000);
  page.on("pageerror", error => messages.push(error.message));
  page.on("console", message => {
    if (["warning", "error"].includes(message.type())) messages.push(message.text());
  });
  t.after(async () => {
    await page.close();
    assert.deepEqual(messages, []);
  });
  await page.goto(pathToFileURL(join(dir, "index.html")).href);
  return page;
}

async function panel(t, browser, dir) {
  for (const name of ["react", "react-dom"]) assert.ok(!existsSync(join(dir, "node_modules", name)));
  const page = await open(t, browser, dir, { javaScriptEnabled: false, colorScheme: "dark" });
  const radius = await page.locator("main").evaluate(node => getComputedStyle(node).borderRadius);
  assert.ok(parseFloat(radius) > 0);
  // Load the host overrides as part of the static page, with scripting off.
  appendFileSync(join(dir, "style.css"), "\n.dg-window { --dg-radius: 27px; --dg-bleed: 14px; }");
  await page.reload();
  const panel = page.locator("main");
  assert.deepEqual(await panel.evaluate(node => [
    getComputedStyle(node).borderTopLeftRadius, getComputedStyle(node, "::before").top,
  ]), ["27px", "-14px"]);
  await page.locator("summary").click();
  assert.ok(await page.locator("details p").isVisible());
}

async function readerMotion(t, browser, dir) {
  const wide = { width: 960, height: 660 };
  const page = await open(t, browser, dir, { viewport: wide, reducedMotion: "no-preference" });
  const surface = page.locator(".dg-surface");
  const button = name => page.getByRole("button", { name: name + " Reading List", exact: true });
  const settled = () => page.locator(".dg-surface[data-motion]").waitFor({ state: "detached" });
  await page.locator("[data-unmeasured]").waitFor({ state: "detached" });
  const title = await page.locator(".dg-toolbar > span").boundingBox();
  const start = await surface.boundingBox();
  await page.mouse.move(title.x + 5, title.y + 5);
  await page.mouse.down();
  await page.mouse.move(title.x + 5, title.y + 5 + 400 - start.y, { steps: 5 });
  await page.mouse.up();
  assert.equal((await surface.boundingBox()).y, 400);

  const trace = await surface.evaluateHandle(node => {
    const shell = node.querySelector(".dg-frame");
    const frames = [];
    const observer = new MutationObserver(() => {
      if (!node.hasAttribute("data-motion")) return;
      frames.push(["x", "y", "width", "height"].map(key => parseFloat(shell.style.getPropertyValue("--fold-" + key))));
    });
    observer.observe(node, { attributes: true, subtree: true, attributeFilter: ["data-motion", "style"] });
    return () => frames.splice(0);
  });
  for (const action of ["Minimize", "Restore"]) {
    await button(action).click();
    await settled();
    const frames = await trace.evaluate(take => take());
    assert.ok(frames.length > 0, action);
    assert.ok(frames.every(frame => frame.every(Number.isFinite) && frame[2] > 0 && frame[3] > 0), action);
    assert.equal(await surface.isVisible(), action === "Restore");
  }
  await button("Minimize").click();
  await page.locator(".dg-surface[data-folding]").waitFor();
  await button("Restore").press("Enter");
  await settled();
  assert.ok(await surface.isVisible());
  assert.equal((await surface.boundingBox()).y, 400);

  for (const action of ["Close", "Minimize"]) {
    await page.setViewportSize({ width: 390, height: 760 });
    await page.locator(".dg-sidebar").waitFor({ state: "detached" });
    await button(action).click();
    await surface.waitFor({ state: "hidden" });
    await trace.evaluate(take => take());
    await page.setViewportSize(wide);
    await page.locator(".dg-sidebar").waitFor({ state: "attached" });
    assert.deepEqual(await trace.evaluate(take => take()), [], action + " must survive a sidebar reveal");
    assert.ok(await surface.isHidden());
    await button(action === "Close" ? "Open" : "Restore").click();
    await settled();
    assert.ok(await surface.isVisible());
  }
}

async function reader(t, browser, dir, version) {
  assert.equal(json(join(dir, "node_modules/react/package.json")).version.split(".")[0], version);
  const html = readFileSync(join(dir, "index.html"), "utf8");
  assert.match(html, /Tidal pools/);
  assert.match(html, /aria-valuenow="25"/);
  const plain = await open(t, browser, dir, { viewport: { width: 390, height: 760 }, javaScriptEnabled: false });
  for (const selector of [".shelves", ".dg-detail"]) {
    const { x, width, height } = await plain.locator(selector).boundingBox();
    assert.ok(x >= 0 && width > 0 && x + width <= 390 && height > 0, selector);
  }
  // In a short frame the shelf is capped by the height below the toolbar.
  // Both panes should stay put when the client first measures the desktop.
  const small = { width: 320, height: 380 };
  await plain.setViewportSize(small);
  const page = await open(t, browser, dir, { viewport: small });
  await page.locator(".dg-sidebar").waitFor({ state: "detached" });
  for (const selector of [".shelves", ".dg-detail"]) {
    const before = await plain.locator(selector).boundingBox();
    const after = await page.locator(selector).boundingBox();
    assert.ok(before.y >= 0 && before.height > 0 && before.y + before.height <= small.height);
    assert.ok(Math.abs(before.y - after.y) <= 1 && Math.abs(before.height - after.height) <= 1, selector);
  }
  for (const view of [plain, page]) {
    assert.ok(await view.locator(".excerpt").evaluate(node => {
      node.scrollIntoView({ block: "end" });
      const text = document.createRange();
      text.selectNodeContents(node);
      const line = Array.from(text.getClientRects()).at(-1);
      return node.contains(document.elementFromPoint(line.x + line.width / 2, line.y + line.height / 2));
    }));
  }
  await page.setViewportSize({ width: 960, height: 660 });
  await page.locator(".dg-sidebar").waitFor();
  const button = name => page.getByRole("button", { name, exact: true });
  const progress = () => page.getByRole("progressbar").getAttribute("aria-valuenow");
  const search = page.getByRole("searchbox");
  const theme = await page.addStyleTag({ content: ".dg-frame { --dg-paper: #12456a; }" });
  assert.equal(await page.locator(".dg-main").evaluate(node => getComputedStyle(node).backgroundColor), "rgb(18, 69, 106)");
  await theme.evaluate(node => node.remove());
  const original = await page.locator(".dg-surface").boundingBox();
  const icon = await page.locator(".dg-search label svg").boundingBox();
  for (const clickCount of [1, 2]) {
    await page.mouse.click(icon.x + icon.width / 2, icon.y + icon.height / 2, { clickCount });
    assert.ok(await search.evaluate(node => node === document.activeElement));
  }
  assert.deepEqual(await page.locator(".dg-surface").boundingBox(), original);
  await search.fill("high");
  assert.equal(await progress(), "50");
  await search.press("Escape");
  await page.getByRole("treeitem", { name: /Tidal pools/ }).press("ArrowDown");
  assert.equal(await progress(), "50");
  const edit = async () => {
    await button("Options").click();
    await page.getByRole("menuitem", { name: "Edit progress…" }).click();
  };
  await edit();
  assert.ok(await button("Save").evaluate(node => node === document.activeElement));
  await button("Increase").click();
  await button("Cancel").click();
  assert.equal(await progress(), "50");
  await edit();
  await page.getByRole("spinbutton").press("ArrowUp");
  await page.getByRole("checkbox", { name: "Favorite" }).check();
  await button("Save").click();
  assert.equal(await progress(), "66");
  await page.getByRole("tab", { name: /Favorites/ }).click();
  assert.equal(await page.getByRole("treeitem").count(), 3);
  await button("Minimize Reading List").click();
  await button("Restore Reading List").click();
  await button("Close Reading List").click();
  await button("Open Reading List").click();
  assert.equal(await progress(), "66");
  await page.setViewportSize({ width: 390, height: 760 });
  await page.locator(".dg-sidebar").waitFor({ state: "detached" });
  await page.getByRole("treeitem", { name: /After dusk/ }).click();
  assert.equal(await progress(), "70");
  await edit();
  await page.keyboard.press("Escape");
  assert.ok(await page.getByRole("dialog").isHidden());
  await search.fill("dusk");
  await edit();
  await page.getByRole("checkbox", { name: "Favorite" }).uncheck();
  await button("Save").press("Enter");
  assert.ok(await page.getByText("No matching guides").isVisible());
  assert.ok(await page.getByRole("tab", { name: /Favorites/ }).evaluate(node => node === document.activeElement));
  await readerMotion(t, browser, dir);
}

test("installed DuoGlass", async t => {
  const temp = mkdtempSync(join(tmpdir(), "duoglass-"));
  t.after(() => rmSync(temp, { recursive: true, force: true }));
  const candidate = join(temp, "candidate.tgz");
  const previous = process.argv[2];
  if (process.env.GLASS_TARBALL) copyFileSync(process.env.GLASS_TARBALL, candidate);
  else {
    npm(root, "pack", "--pack-destination", temp);
    const [archive] = readdirSync(temp).filter(name => name.endsWith(".tgz"));
    copyFileSync(join(temp, archive), candidate);
  }
  if (previous) copyFileSync(previous, join(temp, "prior.tgz"));
  const browser = await launchBrowser();
  t.after(() => browser.close());

  for (const version of [null, "18", "19"]) {
    const example = version ? "reading-list" : "panel";
    await t.test((previous ? "upgrade · " : "install · ") + (version ? "React " + version : "CSS only"), async t => {
      const dir = join(temp, version ?? "css");
      const source = join(root, "examples", example);
      cpSync(source, dir, {
        recursive: true,
        filter: file => !["dist", "node_modules", "package-lock.json"].includes(basename(file)),
      });
      const peers = version ? ["react", "react-dom", "@types/react", "@types/react-dom"].map(name => name + "@" + version) : [];
      let prior;
      if (previous) {
        npm(dir, "install", ...options, "../prior.tgz", ...peers);
        prior = installed(dir, join(temp, "prior.tgz"));
        assert.notEqual(prior.pkg.version, manifest.version);
        if (version) legacy(dir);
        else npm(dir, "run", "build");
        npm(dir, "install", ...options, "../candidate.tgz");
      } else {
        npm(dir, "install", ...options, "../candidate.tgz", ...peers);
      }
      npm(dir, "ci", ...options);
      const { pkg, entries } = installed(dir, candidate);
      assert.equal(pkg.version, manifest.version);
      assert.deepEqual(pkg.exports, manifest.exports);
      for (const [entry, names] of Object.entries(prior?.entries ?? {})) {
        assert.ok(Object.hasOwn(entries, entry), "Missing prior entry " + entry);
        for (const name of names) assert.ok(entries[entry].includes(name), `Missing ${name} from ${entry}`);
      }
      if (version) {
        legacy(dir);
        includeTypeChecks(dir);
      }
      npm(dir, "run", "build");
      if (version) await reader(t, browser, dir, version);
      else await panel(t, browser, dir);
    });
  }
});

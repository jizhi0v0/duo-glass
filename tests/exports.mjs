// Run from the consumer, once per installation. Node caches package.json
// during module resolution, even when npm replaces the package on disk.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const pkg = JSON.parse(readFileSync("node_modules/@duoupdater/glass/package.json", "utf8"));
const entries = {};
for (const entry of Object.keys(pkg.exports)) {
  const name = pkg.name + entry.slice(1);
  const file = fileURLToPath(import.meta.resolve(name));
  assert.ok(existsSync(file), entry);
  entries[entry] = [];
  if (file.endsWith(".js")) {
    assert.ok(existsSync(file.slice(0, -3) + ".d.ts"), entry);
    if (entry === "./callout" || existsSync("node_modules/react")) entries[entry] = Object.keys(await import(name));
  }
}
process.stdout.write(JSON.stringify(entries));

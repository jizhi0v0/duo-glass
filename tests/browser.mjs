import { chromium, firefox, webkit } from "playwright";

export function launchBrowser(name = process.env.BROWSER ?? "webkit") {
  if (name === "chrome") return chromium.launch({ channel: "chrome" });
  if (name === "chromium") return chromium.launch();
  if (name === "firefox") return firefox.launch();
  if (name === "webkit") return webkit.launch();
  throw new Error("Use BROWSER=webkit, firefox, chrome or chromium.");
}

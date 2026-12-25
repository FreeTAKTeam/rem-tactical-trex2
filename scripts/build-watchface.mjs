import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

// Zeus empties its project's dist directory. Build a source snapshot so the
// repository's retained app packages, QRs and verification records survive.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const [command, ...rawArgs] = process.argv.slice(2);
const themeIndex = rawArgs.indexOf("--theme");
const theme = themeIndex === -1 ? "dark" : rawArgs[themeIndex + 1];
const args = themeIndex === -1 ? rawArgs : rawArgs.filter((_, index) => index !== themeIndex && index !== themeIndex + 1);
if (!["dark", "light"].includes(theme)) throw new Error("--theme must be dark or light");
if (!["build", "preview", "bridge"].includes(command)) {
  throw new Error("Usage: node scripts/build-watchface.mjs <build|preview|bridge> [Zeus options]");
}
const manifest = JSON.parse(fs.readFileSync(path.join(root, "app.json"), "utf8"));
if (manifest.app.appType !== "watchface") throw new Error("Expected the watch-face manifest");
fs.mkdirSync(path.join(root, ".tools"), { recursive: true });
const stage = fs.mkdtempSync(path.join(root, ".tools", "watchface-build-"));
for (const name of ["app.json", "app.js", "package.json"]) {
  fs.copyFileSync(path.join(root, name), path.join(stage, name));
}
for (const name of ["common", "shared", "watchface", "assets"]) {
  fs.cpSync(path.join(root, name), path.join(stage, name), { recursive: true });
}
const packageName = theme === "dark" ? "REM-Tactical" : "REM-Tactical-Light";
const lightAssets = path.join(stage, "assets", "trex2", "images", "light");
if (theme === "dark") {
  fs.rmSync(lightAssets, { recursive: true, force: true });
} else {
  // High-visibility daylight variant of REM Dark Ops: same code, light palette.
  const themeFile = path.join(stage, "common", "watchTheme.js");
  fs.writeFileSync(themeFile, fs.readFileSync(themeFile, "utf8")
    .replace(/WATCH_THEME_NAME = "dark"/, `WATCH_THEME_NAME = "${theme}"`));
  const assets = path.join(stage, "assets", "trex2");
  fs.copyFileSync(path.join(assets, `preview-${theme}.png`), path.join(assets, "preview.png"));
  fs.copyFileSync(path.join(assets, `icon-${theme}.png`), path.join(assets, "icon.png"));
  const lightManifest = structuredClone(manifest);
  lightManifest.app.appName = "REM Tactical Light";
  lightManifest.app.description = "High-visibility light tactical watch face for Amazfit T-Rex 2";
  lightManifest.i18n["en-US"].name = "REM Tactical Light";
  if (process.env.REM_TACTICAL_LIGHT_APP_ID) {
    lightManifest.app.appId = Number(process.env.REM_TACTICAL_LIGHT_APP_ID);
  } else {
    console.warn("REM_TACTICAL_LIGHT_APP_ID is not set: the light face reuses the dark face's app ID and replaces it on install.");
  }
  fs.writeFileSync(path.join(stage, "app.json"), JSON.stringify(lightManifest, null, 2) + "\n");
}
console.log(`Watch-face build workspace: ${stage}`);
const result = spawnSync(process.execPath, [path.join(root, "scripts", "run-zeus.cjs"), command, ...args], {
  cwd: stage, stdio: "inherit",
});
if (result.error) throw result.error;
if (result.status !== 0) process.exit(result.status || 1);
if (command !== "bridge") {
  const packages = fs.readdirSync(path.join(stage, "dist")).filter((name) => name.endsWith(".zab"));
  if (packages.length !== 1) throw new Error("Expected one freshly built watch-face package");
  const destination = path.join(root, "dist", `${packageName}-${manifest.app.version.name}${command === "build" ? "-development" : ""}.zab`);
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.copyFileSync(path.join(stage, "dist", packages[0]), destination);
  console.log(`Retained watch-face package: ${destination}`);
}

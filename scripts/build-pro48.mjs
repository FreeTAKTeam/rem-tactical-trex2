import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import sharp from "sharp";

const root = fileURLToPath(new URL("../", import.meta.url));
const command = process.argv[2] || "build";
if (!["build", "preview"].includes(command)) throw Error("Use build or preview");
const device = "Amazfit T-Rex 3 Pro (48mm)";
const out = path.join(root, "dist", "trex3pro48");
fs.mkdirSync(out, { recursive: true });
fs.mkdirSync(path.join(root, ".tools"), { recursive: true });
for (const sync of [false, true]) {
  const source = sync ? path.join(root, "rem-zepp-sync-trex2") : root;
  const manifest = JSON.parse(fs.readFileSync(path.join(source, "app.json")));
  const name = sync ? "REM-Sync" : "REM-Tactical";
  manifest.app.version = sync ? { code: 35, name: "0.2.0" } : { code: 49, name: "1.4.0" };
  manifest.debug = true;
  const stage = fs.mkdtempSync(path.join(root, ".tools", "pro48-"));
  fs.writeFileSync(path.join(stage, "app.json"), JSON.stringify(manifest, null, 2));
  for (const item of ["app.js", "package.json", "common", "shared", ...(sync ? ["page", "setting", "app-side"] : ["watchface"])]) {
    fs.cpSync(path.join(source, item), path.join(stage, item), { recursive: true });
  }
  const assets = path.join(source, "assets", "trex2");
  fs.cpSync(assets, path.join(stage, "assets", "trex2"), { recursive: true });
  for (const file of fs.readdirSync(assets, { recursive: true })) {
    if (!file.endsWith(".png") || file.split(path.sep).includes("light")) continue;
    const output = path.join(stage, "assets", "trex3pro48", file);
    fs.mkdirSync(path.dirname(output), { recursive: true });
    const image = sharp(path.join(assets, file));
    const { width, height } = await image.metadata();
    const size = file === "preview.png" ? 324 : file === "icon.png" ? 124 : 0;
    const scale = n => size || Math.max(1, Math.round(n * 480 / 454));
    await image.resize(scale(width), scale(height), { fit: "fill" }).png().toFile(output);
  }
  console.log(name, stage);
  // Zeus runs in a separate Node process and does not inherit parent CLI flags.
  const result = spawnSync(process.execPath, [
    "--dns-result-order=ipv4first", path.join(root, "scripts/run-zeus.cjs"),
    command, "-t", device, "--legacy-zpk-name",
  ], { cwd: stage, encoding: "utf8", timeout: 120000 });
  if (result.error) {
    console.error(name, result.error.message);
    process.exitCode = 1;
    continue;
  }
  fs.writeFileSync(path.join(stage, "zeus.log"), result.stdout + result.stderr);
  const connectionFailure = (result.stdout + result.stderr).match(/(?:ENOTFOUND|ETIMEDOUT|EAI_AGAIN|ENETUNREACH)[^\r\n]*/);
  if (connectionFailure) {
    console.error(name, connectionFailure[0], "See", path.join(stage, "zeus.log"));
    process.exitCode = 1;
    if (connectionFailure[0].includes("upload-cdn.zepp.com") ||
        result.stderr.includes("Updating devices")) break;
    continue;
  }
  console.log(result.stdout, result.stderr);
  if (command === "preview" && !result.stdout.includes("▀") && !result.stdout.includes("▄")) {
    console.error("No terminal QR detected for " + name);
    process.exitCode = 1;
  }
  if (result.status) { process.exitCode = 1; continue; }
  if (command === "build") {
    const files = fs.readdirSync(path.join(stage, "dist")).filter(f => f.endsWith(".zab"));
    if (files.length !== 1) throw Error("Expected one ZAB");
    fs.copyFileSync(path.join(stage,"dist",files[0]),path.join(out,name+"-"+manifest.app.version.name+"-prototype.zab"));
  }
}

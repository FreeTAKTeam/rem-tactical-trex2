import sharp from "sharp";
import fs from "node:fs";
import path from "node:path";

export async function generateProAssets(assets, stage) {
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
}

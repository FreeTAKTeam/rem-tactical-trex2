// High-visibility light theme ("REM Dark Ops" inverted for daylight).
// Same geometry as generate-assets.mjs; ink-on-bone palette, heavier strokes
// and a safety-orange north mark so the face reads in direct sun.
import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const root = path.resolve(import.meta.dirname, "..");
const assetDir = path.join(root, "assets", "trex2");
const lightDir = path.join(assetDir, "images", "light");
const fontPath = path.join(root, "design", "fonts", "Teko.ttf");

const INK = "#0b120a";
const OLIVE = "#1d5e17";
const FRAME = "#22401c";
const BONE = "#f7f8f1";
const SAFETY = "#e5570c";
const transparent = { r: 0, g: 0, b: 0, alpha: 0 };

async function timeGlyph(character, width) {
  const height = 108;
  const text = await sharp({
    text: {
      text: `<span foreground="${INK}">${character}</span>`,
      font: "Teko SemiBold",
      fontfile: fontPath,
      width: width - 4,
      height: height - 6,
      align: "center",
      rgba: true,
    },
  })
    .extend({ top: 2, bottom: 2, left: 2, right: 2, background: transparent })
    .resize(width, height, { fit: "contain", background: transparent })
    .png()
    .toBuffer();

  // Same worn-stencil cuts as the dark face, so the two read as one family.
  const wear = Buffer.from(`
    <svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
      <g fill="white" opacity=".78">
        <path d="M8 19h8v1H8zM34 14h6v2h-6zM18 36h10v1H18z"/>
        <path d="M7 52h7v2H7zM33 61h10v1H33zM13 72h8v1H13z"/>
        <path d="M40 28h6v1h-6zM23 45h5v1h-5z"/>
      </g>
    </svg>`);
  return sharp(text).composite([{ input: wear, blend: "dest-out" }]).png().toBuffer();
}

async function metricGlyph(digit) {
  return sharp({
    text: {
      text: `<span foreground="${INK}">${digit}</span>`,
      font: "Arial Narrow Bold",
      width: 22,
      height: 34,
      align: "center",
      rgba: true,
    },
  })
    .resize(22, 34, { fit: "contain", background: transparent })
    .png()
    .toBuffer();
}

const svgFile = (svg, file) => sharp(Buffer.from(svg)).png().toFile(path.join(lightDir, file));

const contourPaths = Array.from({ length: 19 }, (_, index) => {
  const y = 18 + index * 17;
  const bend = index % 2 ? 14 : -11;
  return `<path d="M12 ${y} C85 ${y + bend}, 116 ${y - bend}, 182 ${y}
    S302 ${y + bend}, 442 ${y - 2}" />`;
}).join("");

// Minute-style bezel ticks, visible in the gaps between panels.
const bezelTicks = Array.from({ length: 60 }, (_, index) => {
  const major = index % 5 === 0;
  return `<path d="M227 ${major ? 5 : 6} V${major ? 13 : 9}" transform="rotate(${index * 6} 227 227)"
    stroke="${FRAME}" stroke-width="${major ? 2.2 : 1.1}"/>`;
}).join("");

const background = `
<svg xmlns="http://www.w3.org/2000/svg" width="454" height="454" viewBox="0 0 454 454">
  <defs>
    <radialGradient id="dial" cx="50%" cy="45%" r="62%">
      <stop offset="0" stop-color="#eef1e6"/>
      <stop offset="0.7" stop-color="#e2e7d6"/>
      <stop offset="1" stop-color="#c9d1b8"/>
    </radialGradient>
    <pattern id="grain" width="7" height="7" patternUnits="userSpaceOnUse">
      <circle cx="1" cy="2" r=".55" fill="#3d4f36" opacity=".10"/>
      <circle cx="5" cy="6" r=".45" fill="#3d4f36" opacity=".07"/>
    </pattern>
    <clipPath id="round"><circle cx="227" cy="227" r="225"/></clipPath>
  </defs>

  <g clip-path="url(#round)">
    <rect width="454" height="454" fill="url(#dial)"/>
    <rect width="454" height="454" fill="url(#grain)"/>

    <g fill="none" stroke="#6f8460" stroke-width=".7" opacity=".35">
      ${contourPaths}
      <path d="M28 31 C70 64 55 114 94 139 S168 175 145 210 S73 262 103 304 S184 355 151 416"/>
      <path d="M397 22 C356 69 388 118 344 146 S285 192 315 229 S395 280 361 323 S293 371 319 438"/>
    </g>

    <circle cx="227" cy="227" r="223" fill="none" stroke="${FRAME}" stroke-width="4"/>
    <circle cx="227" cy="227" r="216" fill="none" stroke="#8a9a7c" stroke-width="1"/>
    ${bezelTicks}

    <g fill="${BONE}" fill-opacity=".9" stroke="${FRAME}" stroke-width="2" stroke-linejoin="round">
      <path d="M156 8 H298 L316 38 L294 67 H160 L138 38 Z"/>
      <path d="M43 72 H184 L204 92 L191 148 H35 L25 120 Z"/>
      <path d="M270 72 H411 L429 120 L419 148 H263 L250 92 Z"/>
      <path d="M25 153 H429 L439 180 V245 L424 273 H30 L15 245 V180 Z" fill="#ffffff" fill-opacity=".94"/>
      <path d="M27 280 H158 V365 L112 407 H46 L18 365 Z"/>
      <path d="M164 280 H290 V403 H164 Z"/>
      <path d="M296 280 H427 L436 365 L408 407 H342 L296 365 Z"/>
      <path d="M132 410 H322 L342 432 H112 Z"/>
    </g>

    <!-- clock panel corner brackets -->
    <g fill="none" stroke="${FRAME}" stroke-width="3.5" stroke-linecap="square">
      <path d="M33 167 V159 H45"/><path d="M421 167 V159 H409"/>
      <path d="M33 259 V267 H45"/><path d="M421 259 V267 H409"/>
    </g>

    <g stroke="${FRAME}" stroke-width="1.4" opacity=".8">
      <path d="M48 394 H112"/>
      <path d="M342 394 H406"/>
    </g>

    <path d="M52 115 C47 108 35 110 35 119 C35 129 52 139 52 139 C52 139 69 129 69 119 C69 110 57 108 52 115Z"
      fill="${OLIVE}"/>

    <!-- The operator/team rule is a connected-only widget here: baked in, it
         would strike through the disconnected BAR reading on a light dial. -->
    <g fill="${OLIVE}">
      <rect x="371" y="417" width="5" height="6"/>
      <rect x="379" y="413" width="5" height="10"/>
      <rect x="387" y="408" width="5" height="15"/>
      <rect x="395" y="402" width="5" height="21"/>
    </g>
  </g>
</svg>`;

const compassDial = `
<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80" viewBox="0 0 80 80">
  <circle cx="40" cy="40" r="38" fill="${BONE}" stroke="${FRAME}" stroke-width="2.4"/>
  <g stroke="${FRAME}" stroke-width="1.8">
    <path d="M40 70V77 M3 40H10 M70 40H77"/>
    <path d="M14 14L19 19 M61 61L66 66 M66 14L61 19 M19 61L14 66" stroke-width="1.2"/>
  </g>
  <path d="M40 2V11" stroke="${SAFETY}" stroke-width="3"/>
</svg>`;

const compassArrow = `
<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80" viewBox="0 0 80 80">
  <path d="M40 7L51 45L40 40L29 45Z" fill="${INK}"/>
  <path d="M40 73L32 41L40 46L48 41Z" fill="#9aa88c"/>
  <path d="M40 7L44.5 21H35.5Z" fill="${SAFETY}"/>
  <circle cx="40" cy="40" r="3.5" fill="${BONE}" stroke="${INK}" stroke-width="1.2"/>
</svg>`;

const largeGlyph = (text, width) => `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="34"><text x="2" y="27" fill="${INK}" font-family="Arial Narrow, Arial" font-weight="bold" font-size="22">${text}</text></svg>`;

await fs.mkdir(path.join(lightDir, "time"), { recursive: true });
await fs.mkdir(path.join(lightDir, "metrics"), { recursive: true });
await fs.mkdir(path.join(lightDir, "large"), { recursive: true });

for (let digit = 0; digit <= 9; digit += 1) {
  await fs.writeFile(path.join(lightDir, "time", `${digit}.png`), await timeGlyph(String(digit), 68));
  await fs.writeFile(path.join(lightDir, "metrics", `${digit}.png`), await metricGlyph(digit));
}
await fs.writeFile(path.join(lightDir, "time", "colon.png"), await timeGlyph(":", 24));
for (const [name, text, width] of [["minus", "-", 14], ["invalid", "--", 28], ["dot", ".", 8]]) {
  await svgFile(largeGlyph(text, width), path.join("large", `${name}.png`));
}
await svgFile(`<svg xmlns="http://www.w3.org/2000/svg" width="26" height="34"><text x="2" y="29" fill="${INK}" font-family="DejaVu Sans, Arial" font-weight="bold" font-size="25">%</text></svg>`, "battery-percent.png");
await svgFile(background, "tactical-bg.png");
await svgFile(compassDial, "compass-dial.png");
await svgFile(compassArrow, "compass-arrow.png");

console.log(`Generated light theme assets in ${lightDir}`);

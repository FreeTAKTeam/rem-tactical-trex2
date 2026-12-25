const digitPaths = (folder) => Array.from({ length: 10 }, (_, digit) => `${folder}/${digit}.png`);

// "dark" is REM Dark Ops (the original face). "light" is its high-visibility
// daylight counterpart: same layout and behaviour, inverted ink-on-bone palette
// tuned for direct sun. The light build rewrites WATCH_THEME_NAME in its staged
// copy (scripts/build-watchface.mjs --theme light). AOD stays black in both,
// because a lit AMOLED always-on screen would drain the battery.
export const WATCH_THEME_NAME = "dark";

export const WATCH_THEMES = {
  dark: {
    color: {
      background: 0x030603,
      green: 0x76d35d,
      greenBright: 0x8be85f,
      white: 0xe5e5e5,
      textDim: 0x8fa08c,
      cyan: 0x6ff5e7,
      blue: 0x72b8ff,
      yellow: 0xffe45c,
      orange: 0xff9f2e,
      red: 0xff4a32,
    },
    assets: {
      background: "images/tactical-bg-v3.png",
      timeDigits: digitPaths("images/time/teko"),
      timeColon: "images/time/teko/colon.png",
      metricDigits: digitPaths("images/metrics/operator"),
      metricGlyphs: "images/tactical/large/",
      batteryPercent: "images/tactical/battery-percent.png",
      compassDial: "images/compass-dial.png",
      compassArrow: "images/compass-arrow.png",
    },
    // Operator/team divider is baked into the dark background.
    teamRuleColor: null,
  },
  light: {
    // Every text colour clears WCAG AA (4.5:1) against the bone panel fill.
    color: {
      background: 0xe8ecdf,
      green: 0x1d5e17,
      greenBright: 0x247a1c,
      white: 0x0b120a,
      textDim: 0x46543f,
      cyan: 0x006f7d,
      blue: 0x1449a3,
      yellow: 0x7a5c00,
      orange: 0xb34700,
      red: 0xb5150a,
    },
    assets: {
      background: "images/light/tactical-bg.png",
      timeDigits: digitPaths("images/light/time"),
      timeColon: "images/light/time/colon.png",
      metricDigits: digitPaths("images/light/metrics"),
      metricGlyphs: "images/light/large/",
      batteryPercent: "images/light/battery-percent.png",
      compassDial: "images/light/compass-dial.png",
      compassArrow: "images/light/compass-arrow.png",
    },
    teamRuleColor: 0x22401c,
  },
};

export const WATCH_THEME = WATCH_THEMES[WATCH_THEME_NAME];

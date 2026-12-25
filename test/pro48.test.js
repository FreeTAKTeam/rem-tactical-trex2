import test from "node:test";
import assert from "node:assert/strict";
import { watchfaceHarness } from "../scripts/testing/watchface-harness.mjs";
import { createWidgetRenderer } from "../rem-zepp-sync-trex2/common/radar/widgetRenderer.js";

for (const width of [454, 480]) {
  const px = n => Math.round(n * width / 454);
  test("Face background, AOD digits and compass at " + width, () => {
    const h = watchfaceHarness({ px });
    h.build();
    const props = h.widgets.map(w => w.props);
    assert.ok(props.some(p => p.w === width && p.h === width));
    assert.ok(props.some(p => p.hour_startX === px(144) && p.hour_startY === px(195)));
    assert.ok(props.some(p => p.center_x === width / 2 && p.center_y === px(370)));
  });
  test("Radar panel height at " + width, () => {
    let height;
    const renderer = createWidgetRenderer({ setScrollView: (_, h) => { height = h; } }, px, () => {});
    renderer.destroy();
    assert.equal(height, width);
  });
}

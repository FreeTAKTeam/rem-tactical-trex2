import test from "node:test";
import assert from "node:assert/strict";
import { createPairing, PAIR_METHOD } from "../common/radar/pairing.js";
import { createRadarController } from "../common/radar/controller.js";
import { createState, reduce } from "../common/radar/state.js";
import { radarScene } from "../common/radar/view.js";

const ticket = "a".repeat(64), token = "b".repeat(64);
function fixture() {
  const f = { time: 0, raw: null, patch: {}, calls: [] };
  f.client = createPairing({
    now: () => f.time,
    storage: { getItem: () => f.raw, setItem: (_, value) => { f.raw = value; } },
    fetchImpl: async req => {
      f.calls.push(req);
      const data = JSON.parse(req.body);
      const begin = req.url.endsWith("/begin");
      if (!begin) assert.equal(data.ticket, ticket);
      return { status: f.status || 200, body: { version: 1, attempt: data.attempt, number: "012345",
        ...(begin ? { status: "pending", ticket } : { status: "approved", token }), ...f.patch } };
    },
  });
  f.send = operation => f.client.handle({ operation, attempt: "one" });
  return f;
}

test("fresh watch → comparison → phone storage → real snapshot request", async () => {
  const f = fixture();
  let state = createState(), tick, calls = 0;
  const bridge = { async request(payload) {
    if (payload.method !== PAIR_METHOD) {
      calls++;
      return { type: "rem.radar.error", requestId: payload.requestId, code: calls === 1 ? "NotConfigured" : "Busy" };
    }
    const result = await f.client.handle(payload);
    assert.doesNotMatch(JSON.stringify(result), /[ab]{64}/);
    return { ...result, requestId: payload.requestId, type: PAIR_METHOD };
  } };
  const c = createRadarController({ bridge, emit: a => { state = reduce(state, a); },
    setTimer: fn => { tick = fn; }, clearTimer() {} });
  const flush = () => new Promise(resolve => setImmediate(resolve));
  c.start(); await flush();
  assert.equal(state.pairing, "Ready");
  c.pair(); await flush();
  assert.equal(f.raw, null);
  assert.ok(radarScene(state, 0).nodes.some(n => n.text === "012345"));
  tick(); await flush();
  assert.equal(JSON.parse(f.raw).token, token);
  assert.equal(calls, 2);
  assert.equal(state.view, "radar");
  c.stop();
});

for (const mode of ["expired","cancel","mismatch","replayed","changed","stopped","denied","legacy","late"]) {
  test("reject " + mode + " without overwriting settings", async () => {
    const f = fixture();
    f.raw = "existing";
    await f.send("begin");
    if (mode === "expired") f.time = 60001;
    if (mode === "cancel") await f.send("cancel");
    if (mode === "mismatch") f.patch.number = "654321";
    if (mode === "replayed") f.patch.attempt = "previous";
    if (mode === "changed") f.raw = "manual";
    if (mode === "stopped") f.client.stop();
    if (mode === "denied") f.status = 403;
    if (mode === "legacy") f.status = 404;
    const before = f.raw;
    const pending = f.send("poll");
    if (mode === "late") f.time += 7000;
    const result = await pending;
    assert.notEqual(result.status, "Saved");
    assert.equal(f.raw, before);
    assert.equal((await f.send("poll")).status, "Expired");
  });
}

import { RADAR_CONFIG_KEY } from "./phoneClient.js";

export const PAIR_METHOD = "REM_PAIR_V1";
const secret = value => typeof value === "string" && /^[a-f0-9]{64}$/.test(value);
const validId = value => typeof value === "string" && /^[\w-]{1,64}$/.test(value);

// Only the public attempt ID and comparison number cross Bluetooth.
export function createPairing({ storage, fetchImpl, now = Date.now }) {
  let current = null;
  let stopped = false;
  async function handle({ operation, attempt }) {
    if (stopped || !validId(attempt)) return { status: "Expired" };
    if (operation === "cancel") {
      if (current && current.id === attempt) current = null;
      return { status: "Expired" };
    }
    if (operation !== "begin" && operation !== "poll") return { status: "Expired" };
    let job, ownsRequest = false;
    try {
      const raw = storage.getItem(RADAR_CONFIG_KEY);
      if (operation === "begin") {
        if (current && current.id === attempt) return { status: "Busy" };
        current = { id: attempt, raw, until: now() + 60000 };
      }
      job = current;
      if (!job || job.id !== attempt || job.raw !== raw || now() >= job.until) return { status: "Expired" };
      if (job.busy) return { status: "Busy" };
      if (operation === "poll" && !job.ticket) return { status: "Expired" };
      job.busy = true;
      ownsRequest = true;
      const deadline = now() + 6000;
      const response = await fetchImpl({
        url: "http://127.0.0.1:29863/northbound/watch/pair/v1/" + operation,
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ attempt, ticket: job.ticket }),
      });
      const body = response.body === undefined ? await response.text() : response.body;
      if (current !== job || now() >= deadline || now() >= job.until || storage.getItem(RADAR_CONFIG_KEY) !== raw)
        return { status: "Expired" };
      if (response.status === 404) return { status: "Manual" };
      if (response.status === 403) return { status: "Denied" };
      if (response.status === 410) return { status: "Expired" };
      if (response.status !== 200 || response.ok === false) return { status: "Unavailable" };
      const data = typeof body === "string" ? JSON.parse(body) : body;
      if (data.version !== 1 || data.attempt !== attempt || typeof data.number !== "string" ||
          !/^\d{6}$/.test(data.number)) return { status: "Expired" };
      if (operation === "begin") {
        if (!secret(data.ticket) || data.status !== "pending") return { status: "Expired" };
        job.ticket = data.ticket;
        job.number = data.number;
      }
      if (job.number !== data.number) return { status: "Expired" };
      if (data.status === "pending") {
        job.busy = false;
        return { status: "Pending", number: job.number };
      }
      if (data.status !== "approved" || !secret(data.token)) return { status: "Denied" };
      const config = JSON.stringify({ enabled: true, port: 29863, token: data.token });
      storage.setItem(RADAR_CONFIG_KEY, config);
      return { status: storage.getItem(RADAR_CONFIG_KEY) === config ? "Saved" : "Unavailable" };
    } catch { return { status: "Unavailable" }; }
    finally {
      if (ownsRequest && job === current && job.busy && job.id === attempt) current = null;
    }
  }
  return { handle, stop() { stopped = true; current = null; } };
}

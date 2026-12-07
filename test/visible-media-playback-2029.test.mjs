import test from "node:test";
import assert from "node:assert/strict";
import { measureVisiblePlayback } from "../src/lib/visibleMediaPlayback2029.js";

test("measures visible advancing playback once, excluding skips, waits and hidden time", () => {
  const page = Object.assign(new EventTarget(), { visibilityState: "visible", defaultView: new EventTarget() });
  const media = Object.assign(new EventTarget(), { paused: false, seeking: false, readyState: 4, playbackRate: 1 });
  let now = 0;
  const reports = [];
  const finish = measureVisiblePlayback(media, value => reports.push(value), page, () => now);
  const sample = (time, position) => {
    now = time;
    media.currentTime = position;
    media.dispatchEvent(new Event("timeupdate"));
  };
  sample(0, 0);
  sample(300, 0.3);
  media.dispatchEvent(new Event("seeking"));
  sample(500, 40);
  sample(800, 40.3);
  media.dispatchEvent(new Event("waiting"));
  sample(1500, 40.3);
  page.visibilityState = "hidden";
  page.dispatchEvent(new Event("visibilitychange"));
  sample(1800, 40.6);
  page.visibilityState = "visible";
  page.dispatchEvent(new Event("visibilitychange"));
  sample(2100, 40.9);
  sample(2400, 41.2);
  finish();
  finish();
  assert.deepEqual(reports, [900]);
});

test("opening without advance has no playback summary", () => {
  const page = Object.assign(new EventTarget(), { visibilityState: "visible" });
  const media = new EventTarget();
  const finish = measureVisiblePlayback(media, () => assert.fail("no playback"), page);
  finish();
});

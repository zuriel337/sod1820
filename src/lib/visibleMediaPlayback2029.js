// Used by on-demand players. Compare media progress with the wall clock so
// seeks and playback speed cannot inflate time spent watching.
export function measureVisiblePlayback(media, report, page = document, now = () => performance.now()) {
  let sample;
  let total = 0;
  let finished = false;
  const reset = () => { sample = undefined; };
  const tick = () => {
    if (page.visibilityState !== "visible" || media.paused || media.seeking || media.readyState < 3) {
      reset();
      return;
    }
    const current = { time: now(), position: media.currentTime };
    if (sample) {
      const elapsed = current.time - sample.time;
      const progress = (current.position - sample.position) * 1000 / media.playbackRate;
      if (elapsed > 0 && elapsed <= 2000 && progress > 0) total += Math.min(elapsed, progress);
    }
    sample = current;
  };
  const boundaries = ["pause", "waiting", "seeking", "ended", "ratechange"];
  media.addEventListener("timeupdate", tick);
  for (const event of boundaries) media.addEventListener(event, reset);
  page.addEventListener("visibilitychange", reset);
  const onPageHide = event => { if (!event.persisted) finish(); };
  const finish = () => {
    if (finished) return;
    finished = true;
    media.removeEventListener("timeupdate", tick);
    for (const event of boundaries) media.removeEventListener(event, reset);
    page.removeEventListener("visibilitychange", reset);
    page.defaultView?.removeEventListener("pagehide", onPageHide);
    if (total >= 1) report(Math.min(Math.round(total), 86400000));
  };
  page.defaultView?.addEventListener("pagehide", onPageHide);
  return finish;
}

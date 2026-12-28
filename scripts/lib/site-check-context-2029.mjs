// The ONE way an automated visit to the live site opens a browser context (traffic_intelligence_law v17: an agent is not a visitor).
// The check runs a regular headed browser, so the site rightly takes it for a person; only the check itself knows that it is not one.
// Every request that would record the visit is stopped here, before it leaves the browser. Reading pages, content and guards is untouched.

// Site records (events, visits, identity, searches, shares) and the outside meters the public page loads.
export const MEASUREMENT_REQUEST = /\/rpc\/(?:ingest_event|track_visit|link_identity|link_visitor_identity|record_referral|increment_post_share|fn_log_name_research|log_[a-z0-9_]+)(?:\?|$)|\/functions\/v1\/meta-capi(?:\?|$)|https:\/\/(?:[a-z0-9-]+\.)*(?:google-analytics\.com|googletagmanager\.com|connect\.facebook\.net|facebook\.com)\//;

// Context routing also sees the fetches of the service worker, unlike routing a single page, so the site's worker stays active.
// `delivered` counts recording requests that the network answered in spite of the block: any value above zero fails the check.
// The site's worker answers the page itself ("denied") when its own request was stopped; that answer reached nobody and is not counted.
// A record the worker does get through is counted by the worker's own request.
export async function openSiteCheckContext(browser, options = {}) {
  const context = await browser.newContext(options);
  const measurement = { blocked: 0, delivered: 0 };
  context.on('response', response => { if (MEASUREMENT_REQUEST.test(response.url()) && !response.fromServiceWorker()) measurement.delivered++; });
  await context.route(MEASUREMENT_REQUEST, route => {
    measurement.blocked++;
    return route.abort();
  });
  // A beacon sent while the page is closing leaves the browser without passing the route above (measured: one record per closed context).
  // It is answered inside the page as accepted, so the page has no reason to retry it another way.
  await context.addInitScript(source => {
    const recording = new RegExp(source), send = navigator.sendBeacon.bind(navigator);
    navigator.sendBeacon = (url, body) => recording.test(new URL(url, document.baseURI).href) || send(url, body);
  }, MEASUREMENT_REQUEST.source);
  return { context, measurement };
}

// Printed once per context, before it closes. Returns true when a recording request got through.
export function reportMeasurement(name, measurement, print = console.log) {
  const leaked = measurement.delivered > 0;
  print(`${leaked ? 'FAIL' : 'PASS'} ${name} not counted as a visit (${measurement.blocked} recording requests stopped, ${measurement.delivered} delivered)`);
  return leaked;
}

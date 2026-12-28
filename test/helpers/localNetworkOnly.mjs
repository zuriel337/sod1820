// A page opened by a test reaches this computer only (ZURIEL, 27.12.2026). Every other address goes to a door that does not exist, so nothing is sent to the live site.
// "<-loopback>" comes first: older Playwright (1.55, the one CI installs) otherwise appends it last and sends this computer's own pages to the dead door too.
export const LOCAL_ONLY = Object.freeze({ proxy: Object.freeze({ server: 'http://127.0.0.1:9', bypass: '<-loopback>,localhost,127.0.0.1' }) });

import React from "react";

// e5012821 hero art, restored for the 2029 number page. Pure decoration (aria-hidden):
// the number itself stays the real, selectable, openable control. Colours come only from the
// palette roles declared in royalMethods2029.css (aliases of --s29-brand-*), never from literals.
// Static SVG, no canvas and no animation: it adds no request and no layout shift.
function seeded(seed) {
  let a = (Number(seed) >>> 0) || 1;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const SPARK = "M-5 0Q0 0 0 -9Q0 0 5 0Q0 0 0 9Q0 0 -5 0Z";

function buildSky(root) {
  const rnd = seeded(337 + (Number(root) || 0));
  return Array.from({ length: 64 }, (_, i) => {
    const x = rnd() * 560 - 280, y = rnd() * 190 - 95, size = .45 + rnd() * 1.4, alpha = .12 + rnd() * .42;
    return i % 11 === 0
      ? <path key={i} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${(.7 + rnd() * .8).toFixed(2)})`} d={SPARK} opacity={alpha.toFixed(2)} />
      : <circle key={i} cx={x.toFixed(1)} cy={y.toFixed(1)} r={size.toFixed(2)} opacity={alpha.toFixed(2)} />;
  });
}

const TICKS = Array.from({ length: 72 }, (_, i) => <path key={i} transform={`rotate(${i * 5})`} d={`M0 -86v${i % 6 === 0 ? 9 : 4}`} />);

function RoyalHeroArt({ root, look = "sapphire" }) {
  const sky = React.useMemo(() => buildSky(root), [root]);
  const observatory = look === "observatory";
  return <svg className="rf-hero-art" viewBox="-300 -100 600 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
    <defs>
      <radialGradient id="rf-hero-halo" cx="50%" cy="50%" r="50%">
        <stop offset="0" style={{ stopColor: "var(--rf-gold-hi)", stopOpacity: .34 }} />
        <stop offset=".45" style={{ stopColor: "var(--rf-sap-hi)", stopOpacity: .2 }} />
        <stop offset="1" style={{ stopColor: "var(--rf-sap)", stopOpacity: 0 }} />
      </radialGradient>
    </defs>
    <rect x="-300" y="-100" width="600" height="200" fill="url(#rf-hero-halo)" />
    <g className="rf-hero-stars" fill="currentColor">{sky}</g>
    <g className="rf-hero-rings" fill="none" stroke="currentColor">
      <circle r="78" opacity=".34" /><circle r="70" strokeDasharray="1 5" opacity=".5" />
      <ellipse rx="230" ry="46" transform="rotate(-9)" opacity=".5" /><ellipse rx="230" ry="46" transform="rotate(9)" opacity=".5" />
      {observatory ? <g opacity=".55">{TICKS}</g> : <g opacity=".8" className="rf-hero-wings">
        <path d="M80 -16C150 -52 220 -20 272 -50Q232 -8 160 -10M80 16C150 52 220 20 272 50Q232 8 160 10" />
        <path d="M-80 -16C-150 -52 -220 -20 -272 -50Q-232 -8 -160 -10M-80 16C-150 52 -220 20 -272 50Q-232 8 -160 10" />
      </g>}
    </g>
    <g className="rf-hero-gems" fill="currentColor"><path transform="translate(0 -84)" d="M0 -9L6 0L0 9L-6 0Z" /></g>
  </svg>;
}

export default React.memo(RoyalHeroArt);

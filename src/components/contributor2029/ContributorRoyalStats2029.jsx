// "במספרים" on a writer page (337, 24.12.2026): the real counts and the real mix of the writer's public material. Props in, markup out; it reads nothing.
import React from "react";

const number = n => Number(n).toLocaleString("he-IL");

export default function ContributorRoyalStats2029({ stats }) {
  if (!stats?.tiles.length) return null;
  const { tiles, mix, total } = stats;
  return <section className="pc-royal-stats" aria-labelledby="pc-royal-stats-title">
    <h2 id="pc-royal-stats-title">במספרים</h2>
    <dl className="pc-tiles">
      {tiles.map(tile => <div key={tile.key} data-kind={tile.key}><dt>{tile.label}</dt><dd><bdi className="pc-number">{number(tile.value)}{tile.more ? "+" : ""}</bdi></dd></div>)}
    </dl>
    {mix.length > 1 ? <div className="pc-mix">
      <p className="pc-mix-bar" role="img" aria-label={`התפלגות החומר: ${mix.map(row => `${row.label} ${number(row.count)}`).join(", ")}`}>
        {mix.map(row => <i key={row.key} data-kind={row.key} style={{ flexGrow: row.count }} />)}
      </p>
      <ul className="pc-mix-key" aria-hidden="true">{mix.map(row => <li key={row.key} data-kind={row.key}>{row.label} <bdi>{Math.round(row.count / total * 100)}%</bdi></li>)}</ul>
    </div> : null}
    <p className="pc-reason">כל ספירה כאן היא הסכום המלא של החומר הציבורי המשויך לכותב, ומופיעה רק כשהקריאה שלמה. שיוך אינו אימות של תוכן.</p>
  </section>;
}

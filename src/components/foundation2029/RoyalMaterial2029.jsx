// OWNER PREVIEW AND LIVING LIBRARY · the shared parts as they look today, and the same parts wearing the art layer (ZURIEL 337, 26.12.2026). One switch, one set of parts, the same function the site
// will use (experience2029/royalArt2029.js). Nothing is drawn for this page only, and nothing here changes a page of the site.
import React, { useLayoutEffect, useState } from "react";
import Sod2029Shell from "../experience2029/Sod2029Shell.jsx";
import NavigationIcon2029 from "../experience2029/NavigationIcon2029.jsx";
import CanonicalProgress from "../CanonicalProgress.jsx";
import NumberPathContinuation2029 from "../number2029/NumberPathContinuation2029.jsx";
import { DiscoveryMoment } from "./DiscoveryMoment2029.jsx";
import { ESSENCE_STATES, progressCopy } from "./essenceMessages2029.js";
import { READING_EXAMPLES_2029 } from "./readingExamples2029.js";
import { setThemePreset, useThemePreset } from "../../lib/themePreset2029.js";
import "../experience2029/royal2029.css";
import { wearRoyalArt2029 } from "../experience2029/royalArt2029.js";
import "./royalMaterial2029.css";

const LOOKS = [["today", "כמו היום"], ["royal", "החומר החדש"], ["essence", "Royal Essence"], ["plain", "בלי תמונות"]];
const THEMES = [["dark", "לילה"], ["light", "יום"], ["parchment", "קלף"]];
const ROOMS = [["graph", "מחקר", "teal"], ["community", "קהילה", "azure"], ["books", "ספר", "teal"], ["els", "צופן", "ruby"], ["raziel", "רזיאל", "amethyst"], ["security", "נעול", "steel"]];
const SIZES = [[34, "קטן"], [64, "בינוני"], [112, "גדול"]];
const Medal = ({ icon, size = 84, stone, active }) => <span className={`r29-medal${size >= 60 ? " is-grand" : ""}${active ? " is-active" : ""}`} data-stone={stone} style={{ "--r29-medal": `${size}px` }} aria-hidden="true"><NavigationIcon2029 name={icon} /></span>;

export default function RoyalMaterial2029() {
  const theme = useThemePreset(), [look, setLook] = useState("essence"), [room, setRoom] = useState("graph"), [pick, setPick] = useState("all"), [sheet, setSheet] = useState(false), [walking, setWalking] = useState(false);
  useLayoutEffect(() => {
    const root = document.querySelector(".sod29-root"), at = root?.dataset.room || "open";
    wearRoyalArt2029(root, at, { parts: look === "today" ? "" : "material loading", kit: look });
    return () => wearRoyalArt2029(root, at, { parts: "" });
  }, [look]);
  return <Sod2029Shell surfaceKind="static" title="החומר המלכותי">
    <main className={`r29 rmt${look === "today" ? "" : " r29-art"}`} dir="rtl">
      <header><p>אותם רכיבים, אותו סדר ואותם סמלים. מתחלף רק החומר.</p>
        <div className="rmt-row" role="group" aria-label="מראה">{LOOKS.map(([id, name]) => <button key={id} type="button" className="r29-chip" aria-pressed={look === id} onClick={() => setLook(id)}>{name}</button>)}</div>
        <div className="rmt-row" role="group" aria-label="ערכה">{THEMES.map(([id, name]) => <button key={id} type="button" className="r29-chip" aria-pressed={theme === id} onClick={() => setThemePreset(id)}>{name}</button>)}</div></header>
      <section className="rmt-set" data-set="medals"><div className="rmt-medals" role="group" aria-label="חדרים">{ROOMS.map(([icon, name, stone]) =>
        <button key={name} type="button" className="rmt-medal" aria-pressed={room === icon} disabled={stone === "steel"} onClick={() => setRoom(icon)}><Medal icon={icon} stone={stone} active={room === icon} /><span>{name}</span></button>)}</div></section>
      <section className="rmt-set" data-set="sizes"><h2 className="r29-title">מדליון אחד בשלושה גדלים</h2>
        <div className="rmt-sizes">{SIZES.map(([size, name]) => <figure key={size}><div>{ROOMS.map(([icon, , stone]) => <Medal key={icon} icon={icon} stone={stone} size={size} active={room === icon} />)}</div><figcaption>{name}</figcaption></figure>)}</div></section>
      <div className="r29-rule" aria-hidden="true" />
      <section className="rmt-set" data-set="buttons"><h2 className="r29-title">כפתורים</h2>
        <div className="r29-btn-group"><button type="button" className="r29-btn is-primary">לפתוח את המחקר</button><button type="button" className="r29-btn">לשמור במסלול</button><button type="button" className="r29-btn is-quiet">לשתף</button></div>
        <div className="r29-btn-group"><button type="button" className="r29-btn is-door" data-stone="teal"><NavigationIcon2029 name="depth" />סקירות במחקר</button><button type="button" className="r29-btn is-door" data-stone="ruby"><NavigationIcon2029 name="els" />הצופן</button><button type="button" className="r29-btn is-door" data-stone="amethyst"><NavigationIcon2029 name="raziel" />רזיאל</button></div>
        <div className="rmt-row" role="group" aria-label="סינון">{[["all", "הכול"], ["posts", "פוסטים"], ["numbers", "מספרים"], ["verses", "פסוקים"]].map(([id, name]) => <button key={id} type="button" className="r29-btn is-quiet" aria-pressed={pick === id} onClick={() => setPick(id)}>{name}</button>)}</div>
        <div className="r29-btn-group"><button type="button" className="r29-btn" data-stone="steel" disabled><NavigationIcon2029 name="security" size={18} />נעול</button><button type="button" className="r29-btn is-primary" aria-busy="true">שומר</button><button type="button" className="r29-btn" onClick={() => setSheet(true)}>לפתוח חלונית</button></div></section>
      <section className="rmt-set" data-set="journey"><h2 className="r29-title">הכפתור של המסע בדף המספר</h2>
        <NumberPathContinuation2029 active={walking} selectionLabel="1820 · סוד · רגיל" onContinue={() => setWalking(!walking)} onWorkspace={() => setSheet(true)} /></section>
      <div className="r29-rule" data-stone="ruby" aria-hidden="true" />
      <section className="rmt-set" data-set="states"><h2 className="r29-title">טעינה, שדה ומדליון קטן</h2>
        <CanonicalProgress phase="סריקה" title="סורק את ספר שמות" percent={40} operations={[]} startedAt={Date.now() - 2000} />
        <label className="r29-field"><span className="r29-field-label">מה חוקרים?</span><input className="r29-input" placeholder="מילה, ביטוי או מספר" /></label>
        <div className="rmt-row">{ROOMS.map(([icon, name, stone]) => <span key={name} className="r29-chip" as="span"><Medal icon={icon} stone={stone} size={34} />{name}</span>)}</div></section>
      <section className="rmt-set" data-set="waiting"><h2 className="r29-title">המתנה ארוכה</h2>
        <CanonicalProgress phase={ESSENCE_STATES.scan.label} title={ESSENCE_STATES.wait.title} copy={progressCopy} expectedLong renderWaiting={({ tier }) => <DiscoveryMoment items={READING_EXAMPLES_2029} topic="1820" tier={tier} />} /></section>
      {sheet ? <div className="r29-sheet-backdrop" onClick={() => setSheet(false)}><div className="r29-sheet" role="dialog" aria-modal="true" aria-label="חלונית"><div className="r29-rule" aria-hidden="true" /><h2>להמשיך את המסלול?</h2><p>המסלול שמור במכשיר הזה. עם חשבון הוא ימשיך גם בטלפון.</p><div className="r29-btn-group"><button type="button" className="r29-btn is-primary">להמשיך</button><button type="button" className="r29-btn is-quiet" onClick={() => setSheet(false)}>לסגור</button></div></div></div> : null}
    </main></Sod2029Shell>;
}

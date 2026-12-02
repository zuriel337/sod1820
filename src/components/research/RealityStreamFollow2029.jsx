import React from 'react';
import WatchButton from '../WatchButton.jsx';
import { sharedFollowIO } from '../experience2029/postFollowShared2029.js';
import './realityRiver2029.css';

/** A callsite of the single follow controller; not a gallery subscription. It reads the saved follows through the ONE shared read the series bells use (337, 2.12.2026: one guest read per visit, not one per button). */
export default function RealityStreamFollow2029({ source = 'reality_stream_2029' }) {
  return <div className="r29-follow" aria-label="מעקב אחרי זרם המציאות">
    <WatchButton topic="stream:reality" source={source} variant="2029" compact noPush publicFollow followIO={sharedFollowIO}
      label="לעקוב אחרי הזרם" followLabel="במעקב אחרי הזרם"
      explainer="מעקב אחרי תמונות ורמזים שנוספים לזרם המציאות — לא אחרי כל שינוי בגלריות." />
    {import.meta.env.VITE_INTEGRATED_PREVIEW === 'true' && import.meta.env.VITE_FUNCTIONAL_UNIFIED_PREVIEW !== 'true' ? <p className="r29-note">הפריוויו לקריאה בלבד; שינויים במעקב אינם נשמרים כאן.</p> : null}
  </div>;
}

import React, { useEffect } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../src/lib/AuthContext.jsx';
import { use2029Palette } from '../../src/lib/palette2029.js';
import './review.css';

export function AtlasRootEntry({ children }) {
  const { search } = useLocation();
  const query = new URLSearchParams(search);
  return query.has('p') || query.has('page_id') ? children : <Navigate to="/world" replace/>;
}

const privateRoutes = new Set(['/heichal', '/היכל', '/2029/heichal', '/2029/control/material', '/2029/journey']);
export function isAtlasPrivateRoute(path) {
  try { return privateRoutes.has(decodeURIComponent(path).replace(/\/+$/, '')); }
  catch { return false; }
}

export function AtlasAdmin({children,personal=false,catalog=false}) {
  const {loading,isAdmin}=useAuth();
  if(loading)return <div className="atlas-gate" role="status">בודקים את החשבון…</div>;
  return isAdmin === true ? children : <div className="atlas-gate" data-testid="admin-locked"><span>{catalog?'כל החומר הקיים · למנהל':personal?'מסע החיים':'היכל המחקר'}</span><h1>{catalog?'העיון המנהלי מחייב חשבון מנהל':personal?'מסע החיים הוא המרחב האישי':'ההיכל נשאר נעול לציבור'}</h1><p>{catalog?'לאחר הכניסה אפשר לעיין ברשומות הממשיות, במצבי הקליטה ובחיבורים. ההרשאות הציבוריות אינן משתנות.':personal?'מידע אישי נשאר בחשבון. בתצוגת הביקורת הכניסה זמינה למנהל מאומת בלבד.':'פיתוח סביבת המחקר למנהל התחיל. הכניסה מחייבת חשבון מנהל מאומת.'}</p><Link to={'/login?returnTo='+encodeURIComponent(catalog?'/2029/control/material':personal?'/2029/journey':'/heichal')}>כניסה לחשבון מנהל</Link><Link to="/world">חזרה לעולם</Link></div>;
}

export function AtlasPreviewFrame({ children }) {
  const location=useLocation(),p=use2029Palette();
  useEffect(()=>{globalThis.__atlas337Boot?.ready();},[]);
  useEffect(()=>{document.documentElement.dir='rtl';document.documentElement.lang='he';const meta=document.querySelector('meta[name="robots"]');meta?.setAttribute('content','noindex,nofollow,noarchive');},[location.pathname]);
  return <div className="atlas-root" style={{'--atlas-bg':p.pageBg,'--atlas-card':p.card,'--atlas-soft':p.cardSoft,'--atlas-ink':p.ink,'--atlas-muted':p.inkSoft,'--atlas-border':p.border,'--atlas-gold':p.warmAccent,'--atlas-action':p.accentText,'--atlas-focus':p.focusRing}}>
    <div className="atlas-review-banner"><span>337 · תצוגת ביקורת מבודדת · קריאה בלבד</span><Link to="/world">אטלס החיבורים</Link><a href="/report.html">דוח ותוכנית השילוב</a></div>
    {children}
  </div>;
}

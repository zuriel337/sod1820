import { SystemFeedContext2029 } from '../../../src/components/experience2029/systemFeedContext2029.js';
// Controlled UI fixture. Real Frame/Home/feature resolver/CSS; synthetic AuthContext and readers.
import React, { useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, useLocation, useNavigate } from 'react-router-dom';
import { AuthFixture } from 'fixture-auth';
import ResearchProvider from '../../../src/lib/research/ResearchProvider.jsx';
import Sod2029Shell from '../../../src/components/experience2029/Sod2029Shell.jsx';
import HomeComposition2029 from '../../../src/components/experience2029/HomeComposition2029.jsx';
import { setThemePreset } from '../../../src/lib/themePreset2029.js';

const primaryReader = async () => window.__fixture.posts;
function Surface() {
  const location = useLocation(), navigate = useNavigate();
  const surface = location.pathname === '/' ? 'home' : location.pathname.split('/')[1] || 'home';
  useEffect(() => { window.fixtureNavigate = navigate; window.fixtureTheme = setThemePreset; }, [navigate]);
  return <Sod2029Shell surface={surface} title={surface === 'home' ? 'בית' : 'משטח בדיקה'} introVariant="none">
    {surface === 'home' ? <SystemFeedContext2029.Provider value={{loading:false,detailsPending:false,items:[]}}><HomeComposition2029 primaryReader={primaryReader} worldOpen={false}
      projection={{}} onSelectPost={() => {}} calculator={<a href="/gematria">מחשבון גימטריה</a>} /></SystemFeedContext2029.Provider>
      : <section className="sod29-card"><h1>משטח בדיקה · {surface}</h1><p>תוכן מבוקר בלבד; אין קריאה או כתיבה חיה.</p></section>}
  </Sod2029Shell>;
}
createRoot(document.getElementById('root')).render(<BrowserRouter><AuthFixture><ResearchProvider><Surface /></ResearchProvider></AuthFixture></BrowserRouter>);

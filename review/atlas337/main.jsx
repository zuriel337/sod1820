import React, { lazy, Suspense, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Routes, Route, Navigate, Link, useLocation, useParams } from 'react-router-dom';
import { AuthProvider, useAuth } from '../../src/lib/AuthContext.jsx';
import ResearchProvider from '../../src/lib/research/ResearchProvider.jsx';
import RazielSessionMount2029 from '../../src/components/experience2029/RazielSessionMount2029.jsx';
import RouteScrollReset2029 from '../../src/components/experience2029/RouteScrollReset2029.jsx';
import { use2029Palette } from '../../src/lib/palette2029.js';
import './review.css';

const World = lazy(() => import('./CleanAtlas.jsx'));
const AdminWorld = lazy(() => import('./World.jsx'));
const Gallery = lazy(() => import('../../src/pages/Gallery2029Page.jsx'));
const Posts = lazy(() => import('../../src/pages/Posts2029Page.jsx'));
const Post = lazy(() => import('../../src/pages/Post2029Page.jsx'));
const PublicPostAddress = lazy(() => import('../../src/pages/PublicPostAddress2029Page.jsx'));
const Topic = lazy(() => import('../../src/pages/Topic2029Page.jsx'));
const Writer = lazy(() => import('../../src/pages/PublicContributor2029Page.jsx'));
const Researcher = lazy(() => import('../../src/pages/Researcher2029Page.jsx'));
const EntityHub = lazy(() => import('../../src/pages/EntityHubPreviewPage.jsx'));
const Findings = lazy(() => import('../../src/pages/PublishedFindings2029Page.jsx'));
const History = lazy(() => import('../../src/pages/PublicHistory2029Page.jsx'));
const Video = lazy(() => import('../../src/pages/Video2029Page.jsx'));
const Continuity = lazy(() => import('../../src/pages/PublicContinuity2029Page.jsx'));
const Taxonomy = lazy(() => import('../../src/pages/PostsTaxonomy2029Page.jsx'));
const Personal = lazy(() => import('../../src/pages/WriterPersonal2029Page.jsx'));
const Reality = lazy(() => import('../../src/pages/RealityPublicReading2029Page.jsx'));
const Midrash = lazy(() => import('../../src/pages/BeitMidrash2029Page.jsx'));
const Locked = lazy(() => import('../../src/components/MaintenanceLock.jsx'));
const Calculator = lazy(() => import('../../src/pages/CalculatorPro2029Page.jsx'));
const Shell = lazy(() => import('../../src/components/experience2029/Sod2029Shell.jsx'));
function RootEntry(){const {search}=useLocation();return new URLSearchParams(search).has('p')?<PublicPostAddress/>:<Navigate replace to="/world"/>;}
function HistoryPage(){const {pathname}=useLocation();return <History path={pathname}/>;}
function PostEntry(){const {slug}=useParams();return <Post resolvedSlug={slug}/>;}

const Heichal = lazy(() => import('./Heichal.jsx'));
const Login = lazy(() => import('../../src/pages/Auth2029Page.jsx'));
const NumberPage = lazy(() => import('../../src/pages/NumberAddress2029Page.jsx'));
const Books = lazy(() => import('../../src/pages/Books2029Page.jsx'));
const PublicLibrary = lazy(() => import('../../src/pages/PublicLibraryContinuity2029Page.jsx'));
const Els = lazy(() => import('../../src/pages/Els2029Page.jsx'));
const Life = lazy(() => import('../../src/pages/LifeJourney2029Page.jsx'));
function BookEntry(){const {isAdmin,loading}=useAuth(),{slug}=useParams();return !loading&&isAdmin&&slug!=='ahavat-torah'?<Books/>:<PublicLibrary kind="books"/>;}
function ElsAlias(){const location=useLocation();return <Navigate replace to={'/code'+location.search+location.hash}/>;}

function Admin({children,personal=false,catalog=false}) {
  const {loading,isAdmin}=useAuth();
  if(loading)return <div className="atlas-gate" role="status">בודקים את החשבון…</div>;
  return isAdmin === true ? children : <div className="atlas-gate" data-testid="admin-locked"><span>{catalog?'כל החומר הקיים · למנהל':personal?'מסע החיים':'היכל המחקר'}</span><h1>{catalog?'העיון המנהלי מחייב חשבון מנהל':personal?'מסע החיים הוא המרחב האישי':'ההיכל נשאר נעול לציבור'}</h1><p>{catalog?'לאחר הכניסה אפשר לעיין ברשומות הממשיות, במצבי הקליטה ובחיבורים. ההרשאות הציבוריות אינן משתנות.':personal?'מידע אישי נשאר בחשבון. בתצוגת הביקורת הכניסה זמינה למנהל מאומת בלבד.':'פיתוח סביבת המחקר למנהל התחיל. הכניסה מחייבת חשבון מנהל מאומת.'}</p><Link to={'/login?returnTo='+encodeURIComponent(catalog?'/2029/control/material':personal?'/2029/journey':'/heichal')}>כניסה לחשבון מנהל</Link><Link to="/world">חזרה לעולם</Link></div>;
}
function PreviewFrame() {
  const location=useLocation(),p=use2029Palette();
  useEffect(()=>{globalThis.__atlas337Boot?.ready();},[]);
  useEffect(()=>{document.documentElement.dir='rtl';document.documentElement.lang='he';const meta=document.querySelector('meta[name="robots"]');meta?.setAttribute('content','noindex,nofollow,noarchive');},[location.pathname]);
  return <div className="atlas-root" style={{'--atlas-bg':p.pageBg,'--atlas-card':p.card,'--atlas-soft':p.cardSoft,'--atlas-ink':p.ink,'--atlas-muted':p.inkSoft,'--atlas-border':p.border,'--atlas-gold':p.warmAccent,'--atlas-action':p.accentText,'--atlas-focus':p.focusRing}}>
    <div className="atlas-review-banner"><span>337 · תצוגת ביקורת מבודדת · קריאה בלבד</span><Link to="/world">אטלס החיבורים</Link><a href="/report.html">דוח ותוכנית השילוב</a></div>
    <Suspense fallback={<div className="atlas-gate" role="status">פותחים את המרחב שבחרת…</div>}><Routes>
      <Route path="/" element={<RootEntry/>}/>
      <Route path="/2029" element={<Navigate replace to="/world"/>}/>
      <Route path="/world" element={<World/>}/>
      <Route path="/gallery" element={<Gallery/>}/>
      <Route path="/2029/posts" element={<Posts/>}/>
      <Route path="/posts" element={<Posts/>}/>
      <Route path="/post/:slug" element={<PostEntry/>}/>
      <Route path="/:slug" element={<PublicPostAddress/>}/>
      <Route path="/category/:slug" element={<Taxonomy/>}/>
      <Route path="/tag/:slug" element={<Taxonomy/>}/>
      <Route path="/topic/:slug" element={<Topic/>}/>
      <Route path="/researcher/:slug" element={<Researcher/>}/>
      <Route path="/community/researcher/:slug" element={<Shell surface="community" title="דף כותב" introVariant="none"><Writer/></Shell>}/>
      <Route path="/2029/me/:module" element={<Shell surface="community" title="האזור האישי" introVariant="none"><Personal/></Shell>}/>
      <Route path="/entity-hub-preview/:type/:key" element={<EntityHub/>}/>
      <Route path="/findings" element={<Findings/>}/>
      <Route path="/research" element={<Locked flag="lock_research" requireFlag homeHref="/world"><Midrash/></Locked>}/>
      <Route path="/gematria" element={<Calculator/>}/>
      <Route path="/2029/calculator" element={<Calculator/>}/>
      <Route path="/codes/:slug?" element={<PublicLibrary kind="codes"/>}/>
      <Route path="/timeline" element={<HistoryPage/>}/>
      <Route path="/broadcasts" element={<HistoryPage/>}/>
      <Route path="/reality" element={<Reality/>}/>
      <Route path="/beit-midrash/:method?" element={<Midrash/>}/>
      <Route path="/or-geula" element={<Continuity kind="or-geula"/>}/>
      <Route path="/or-geula/video/:id" element={<Continuity kind="or-geula"/>}/>
      <Route path="/video/:assetId" element={<Video/>}/>
      <Route path="/2029/control/material" element={<Admin catalog><AdminWorld/></Admin>}/>
      <Route path="/heichal" element={<Admin><Heichal/></Admin>}/>
      <Route path="/2029/heichal" element={<Admin><Heichal/></Admin>}/>
      <Route path="/login" element={<Login/>}/>
      <Route path="/number/:value" element={<NumberPage/>}/>
      <Route path="/2029/number/:value" element={<NumberPage/>}/>
      <Route path="/books/:slug?" element={<BookEntry/>}/>
      <Route path="/book/:slug?" element={<BookEntry/>}/>
      <Route path="/code" element={<Els/>}/>
      <Route path="/els" element={<ElsAlias/>}/>
      <Route path="/2029/journey" element={<Admin personal><Life/></Admin>}/>
      <Route path="*" element={<div className="atlas-gate"><h1>המרחב הזה מחוץ לתצוגת הביקורת</h1><p>האזור האישי ורזיאל ממשיכים דרך המסגרת הקיימת. פעולות שמירה ועיבוד אינן מופעלות בתצוגה.</p><Link to="/world">חזרה לעולם</Link></div>}/>
    </Routes></Suspense>
  </div>;
}
class ReviewBoundary extends React.Component {
  state={error:false}; static getDerivedStateFromError(){return{error:true};}
  componentDidCatch(){globalThis.__atlas337Boot?.ready();}
  render(){return this.state.error?<div dir="rtl" className="atlas-gate"><h1>התצוגה לא נטענה</h1><p>אפשר לרענן ולנסות שוב. לא נשמר שינוי במוצר.</p><a href="/world">פתיחה מחדש של האטלס</a></div>:this.props.children;}
}
createRoot(document.getElementById('root')).render(<ReviewBoundary><BrowserRouter><RouteScrollReset2029/><AuthProvider><ResearchProvider><RazielSessionMount2029><PreviewFrame/></RazielSessionMount2029></ResearchProvider></AuthProvider></BrowserRouter></ReviewBoundary>);

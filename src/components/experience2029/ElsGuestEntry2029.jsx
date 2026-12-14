import React from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../lib/AuthContext.jsx";
import Sod2029Shell from "./Sod2029Shell.jsx";

const AccountEntry = React.lazy(() => import("../auth2029/AccountEntry2029.jsx"));

// Keep the workspace unmounted until the account is verified. A guest search
// uses the same /code?term= entry as shared links, including after OAuth.
export default function ElsGuestEntry2029({ children }) {
  const { user, loading, verified } = useAuth();
  const { search, hash } = useLocation();
  const navigate = useNavigate();
  if (loading) return <p role="status">בודקים את החיבור לחשבון…</p>;
  if (verified && user?.id && user.is_anonymous !== true) return children;

  const params = new URLSearchParams(search);
  const requested = Boolean(hash || [...params.keys()].some(key => !["mode", "utm_source", "utm_medium", "utm_campaign"].includes(key)));
  return <Sod2029Shell surface="els" introVariant="compact" title="הצופן התנ״כי">
    <section className="sod29-section" dir="rtl">
      {requested ? <>
        <h2>לחיפוש ולפתיחת מטריצה נרשמים בחינם או נכנסים לחשבון</h2>
        <AccountEntry returnHref={"/code" + search + hash} inline />
        <Link to="/code">חזרה לחיפוש</Link>
      </> : <>
        <form onSubmit={event => {
          event.preventDefault();
          const term = event.currentTarget.elements.term.value.trim();
          if (!term) return;
          params.set("term", term);
          navigate({ pathname: "/code", search: params.toString() });
        }}>
          <label htmlFor="els-guest-term">מילה או ביטוי לחיפוש בצופן</label>
          <div style={{display:"flex", gap:8, flexWrap:"wrap", marginBlock:12}}>
            <input id="els-guest-term" name="term" required pattern=".*\S.*" style={{flex:"1 1 12rem", minWidth:0, fontSize:16, padding:10, borderRadius:10}} />
            <button type="submit" className="r29-btn is-gold">חיפוש בצופן</button>
          </div>
        </form>
      </>}
      <Link className="r29-btn is-quiet" to="/codes">לספריית הצפנים</Link>
    </section>
  </Sod2029Shell>;
}

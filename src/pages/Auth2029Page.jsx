import React, { useEffect } from "react";
import NavigationIcon2029 from "../components/experience2029/NavigationIcon2029.jsx";
import { Link, useLocation } from "react-router-dom";
import Sod2029Shell from "../components/experience2029/Sod2029Shell.jsx";
import AccountEntry2029 from "../components/auth2029/AccountEntry2029.jsx";
import { safePreviewOAuthReturnPath } from "../lib/oauthReturn.js";
import { PUBLIC_READING_RELEASE } from "../lib/publicReadingRelease2029.js";
import { applySeo } from "../lib/seo.js";
import "./auth2029.css";

export default function Auth2029Page() {
  const location = useLocation();
  const target = safePreviewOAuthReturnPath(new URLSearchParams(location.search).get("returnTo") || "/2029");
  const returnTo = target;
  useEffect(() => { applySeo({ title: "כניסה לחשבון", description: "כניסה והרשמה לחשבון באתר.", path: "/login", noindex: true }); }, []);
  return <Sod2029Shell surface="community" title="כניסה לחשבון" introVariant="none" status="חשבון" symbol="◎">
    <main className="sod29-auth" data-experience-surface="auth-2029" dir="rtl">
      <header className="sod29-auth-intro"><span className="sod29-auth-eyebrow">{"החשבון שלכם באתר"}</span><h1>טוב לראות אתכם כאן</h1><p>{"השיחות, ההודעות והאזור האישי שלכם — באותו חשבון. חלקים בבנייה פתוחים למנהל בלבד."}</p><Link data-action-id="signin.leave" className="sod29-auth-return" to={returnTo}><NavigationIcon2029 name="back" size={18} /> חזרה לגלישה</Link></header>
      <AccountEntry2029 returnHref={returnTo} initialStep={new URLSearchParams(location.search).get("reset") === "1" ? "reset" : "email"} />
      <footer className="sod29-auth-footer">החשבון שלכם נשאר פרטי. פרופיל ציבורי מוצג רק בהתאם לבחירות שלכם.</footer>
    </main>
  </Sod2029Shell>;
}

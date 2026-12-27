

import NavigationIcon from "./NavigationIcon2029.jsx";
import { createPortal } from "react-dom";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { Link, NavLink, useLocation, useNavigate, useNavigationType } from "react-router-dom";
import { Palette2029Provider, use2029Palette } from "../../lib/palette2029.js";
import { setThemePreset, useThemePreset } from "../../lib/themePreset2029.js";
import { BRAND_LOCKUP_2029, BRAND_LOCKUP_NAV_2029 } from "../../lib/brandAssets2029.js";
import { LAYOUT, RADIUS, RAZIEL_PRESENCE, TYPEFACE, TYPE_SCALE_V2 } from "../../lib/designTokens.js";
import { resolveExperienceContext } from "../../lib/experienceContext.js";
import { useResearch } from "../../lib/research/ResearchProvider.jsx";
import { buildExactReturnPatch, researchReturnTargets, researchContextNumber } from "../../lib/research/researchContext.js";
import { useAuth } from "../../lib/AuthContext.jsx";

import { useFeatureState } from "../MaintenanceLock.jsx";
import FeatureClosedNotice2029 from "./FeatureClosedNotice2029.jsx";
import { PUBLIC_READING_RELEASE, publicReadingPath } from "../../lib/publicReadingRelease2029.js";
// ZURIEL 1.12.2026 (337): Heichal permissions stay as they are in Production until a separate approval. The admin Heichal
// workspace opens only in the protected World/Heichal review build, the one build that defines VITE_WORLD_DRAFTS_REVIEW "true".
const HEICHAL_ADMIN_WORKSPACE_2029 = import.meta.env.VITE_WORLD_DRAFTS_REVIEW === "true";
import { CORE_PUBLIC_LAUNCH_2029, WORLD_MAINTENANCE, OWNER_HALL, OWNER_REVIEW as HERE_REVIEW } from "../../lib/publicLaunch2029.js";
import { NUMBER_PAGE_BASE, isNumberPagePath } from "../../lib/research/numberPageAddress.js";
import { makeEntity } from "../../lib/research/entity.js";

import CanonicalProgress from "../CanonicalProgress.jsx";
import ContactGateway from "./ContactGatewayOnDemand2029.jsx";
// Fetch the context rail when its existing desktop slot or the administrator’s Here panel first opens.
function Rose() {
  const Compass = React.useContext(Extras)?.Compass;
  return Compass ? <Compass /> : null;
}
const SurfaceContextRail2029 = React.lazy(() => import("./SurfaceContextRail2029.jsx"));
function OutlineBody({children}) { return children; }
// Preview-only (ZURIEL 12.11.2026): the left Companion returns on a series Post of the protected preview build. Elsewhere it stays unmounted.
// Shell weight 3/8 (SHELL_WEIGHT_REDUCTION_20261118): parts of the frame that are not needed to draw a page load on demand, each
// with its own empty Suspense so nothing else waits for it. The footer (with its newsletter form) is requested with the frame and drawn
// when it arrives, hidden while the route shows only its loading placeholder (footer2029.css), as before; drawing it only after the
// content measured a later largest paint on desktop (its styles and render landed in that window). The account-link offer only for a signed-in account (it was always empty for a visitor and appears only
// after its own read); the share row with the inspect panel that shows it; the living ribbon (hidden) and its detail when opened.
// ZURIEL 25.11.2026 ("אני רוצה את התפריט שביקשתי להחזיר"): the menu that opens from "פתח ניווט" is the 11.11.2026 one again (the two compact groups
// built from the rail lists), not the long public-discovery menu added on 22.11.2026 (4acd56782). The sections component, its data (publicMap2029.js, the
// site map page) and its tests are kept untouched: setting this to true brings that menu back. Nothing else reads this flag.
export const PUBLIC_EXPANDED_MENU = false;
const PublicMenuSections2029 = PUBLIC_EXPANDED_MENU && PUBLIC_READING_RELEASE ? React.lazy(() => import("./PublicMenuSections2029.jsx")) : null;
const PalaceNav2029 = React.lazy(() => import("../palaceNav2029/PalaceNav2029.jsx"));
const RoyalIntro2029 = React.lazy(() => import("./RoyalIntro2029.jsx"));
const RoomHelp = React.lazy(() => import("../RoomHelp.jsx"));
const PersonalAttentionBadge2029 = React.lazy(() => import("./PersonalAttentionBadge2029.jsx"));
const FooterLinks = React.lazy(() => import("./Footer2029.jsx"));
function Footer2029() {
  const { hallAdmitted } = use2029Shell();
  return <FooterLinks hallAdmitted={hallAdmitted} />;
}
const AccountLinkOffer2029 = React.lazy(() => import("./AccountLinkOffer2029.jsx"));
const loadPostNavigation = () => import("./PublicPostNavigation2029.jsx");
const PublicPostNavigation2029 = React.lazy(loadPostNavigation);
const InspectProjection = React.lazy(() => import("./InspectProjection2029.jsx"));
const SelectedRoyalItem2029 = React.lazy(() => import("./SelectedRoyalItem2029.jsx"));
const GlobalLivingRibbon2029 = React.lazy(() => import("./GlobalLivingRibbon2029.jsx"));
const DiscoveryTicker2029 = React.lazy(() => import("./DiscoveryTicker2029.jsx"));
const LivingRibbonDetail2029 = React.lazy(() => import("./GlobalLivingRibbon2029.jsx").then((module) => ({ default: module.LivingRibbonDetail2029 })));
// ZURIEL 12.11.2026: the header verse line («הנה אנכי שולח לכם את אליה הנביא…») is hidden on every page. One switch: set true to show it again.
const LIVING_RIBBON_VISIBLE_2029 = false;
import RazielSessionMount2029, { useOptionalRazielSession2029 } from "./RazielSessionMount2029.jsx";
// The story stages run only in a development build (storyStage is 0 in production), so production does not even declare the lazy import:
// an unused React.lazy still ships its preload list in the frame every page loads (Speed Law; the frame budget).
const OrGeulaStory2029 = import.meta.env.DEV ? React.lazy(() => import("./OrGeulaSourceShortcut2029.jsx")) : null;
const storyStage = import.meta.env.DEV ? Number(import.meta.env.VITE_OR_GEULA_STORY_STAGE || 0) : 0;
const AttentionProjection = React.lazy(() => import("./NowPublications2029.jsx").then(module => ({ default: module.AttentionProjection })));
const NowTabs2029 = React.lazy(() => import("./NowPublications2029.jsx").then(module => ({ default: module.NowTabs2029 })));
// The research indicator loads only while a research operation exists. LAB_SIMULATED_RESEARCH is set only in a lab build
// (VITE_LAB_SIMULATED_RESEARCH=1) to show a marked, simulated operation; a normal build drops it entirely.
const ResearchActivity2029 = React.lazy(() => import("./ResearchActivity2029.jsx"));
const LAB_SIMULATED_RESEARCH = import.meta.env.VITE_LAB_SIMULATED_RESEARCH === "1";
const MorePanel2029 = React.lazy(() => import("./MorePanel2029.jsx"));
const ROYAL_SHELL_PREVIEW = import.meta.env.VITE_ROYAL_FOUNDATION_PREVIEW === "true";
const Skin = ROYAL_SHELL_PREVIEW ? React.lazy(async () => {
  const skin = await import("./RoyalMotion2029.jsx");
  await skin.shellReady;
  return skin;
}) : null;
const Extras = React.createContext(null);
let hallSeen = null;
import { publicContextLabel, contextDisplayTitle, contextNavigationItems2029, surfaceContextForRoute2029, entityTypeNounHe } from "./razielSessionSeam2029.js";

import { publicPageShareUrl, postAddressSlug } from "../../lib/publicPostUrls.js";
import { contactSourceHref } from "./contactSource2029.js";
import { useSystemFeed2029 } from "./useSystemFeed2029.js";
import { SystemFeedContext2029 } from "./systemFeedContext2029.js";

import LearnMark2029 from "./LearnMark2029.jsx";
import DiscoveryGateMark2029 from "./DiscoveryGateMark2029.jsx";
import {
  classifyEntryArrival,
  emitEntryLearn,
  getSurfaceFamiliarity,
  isEntryLearnSurfaceActive,
  LEARN_LAYER,
  LEARN_SCOPE,
  markSurfaceFamiliarity,
  resolveEntryOrientation,
} from "../../lib/entryLearn2029.js";

import { SystemToolDockContext2029, SystemToolDockActions2029 } from "./SystemToolDock2029.jsx";
import "./sod2029.css";
import "./sod2029-closed.css";
import "./systemFrame2029.css";

import "./discoveryGate2029.css";
import "./systemToolDock2029.css";
import "./systemFrame2029-unified-bar.css";
import "./systemFrame2029-topbar-crown.css";
import "./googleEntry2029.css";

const NumberDrawer2029 = React.lazy(() => import("../number2029/NumberDrawer2029.jsx"));
const SiteSearch2029 = React.lazy(() => import("./SiteSearch2029.jsx"));
// The invitation's code and stylesheet are fetched before it opens, so the panel appears at its final size (CLS, 18.11.2026:
// it opened with the frame panel's size and moved when its own stylesheet arrived).
// React.lazy still shows its fallback for one render after the code has arrived, so the loaded component is kept and used directly.
let guestNewsletterInviteLoaded2029 = null;
const loadGuestNewsletterInvite2029 = () => import("./GuestNewsletterInvite2029.jsx").then((module) => { guestNewsletterInviteLoaded2029 = module.default; return module; });
const GuestNewsletterInviteLazy2029 = React.lazy(loadGuestNewsletterInvite2029);
const GuestNewsletterInvite2029 = (props) => { const Loaded = guestNewsletterInviteLoaded2029; return Loaded ? <Loaded {...props} /> : <GuestNewsletterInviteLazy2029 {...props} />; };
import { GUEST_NEWSLETTER_ASKS, dismissGuestNewsletterInvite2029, guestNewsletterRoute2029, useGuestNewsletterInvite2029 } from "./useGuestNewsletterInvite2029.js";

const TRANSIENT = Object.freeze({
  COMMAND: "command",
  SEARCH: "site-search",
  ACTION: "action",
  CAPABILITY: "capability",
  INSPECT: "inspect",
  ATTENTION: "attention",
  TOOLS: "tools",
  MORE: "more",
  RAZIEL: "raziel",
  RAZIEL_LOCKED: "raziel_locked",
  WORKSPACE: "workspace",
  ISSUE: "issue",
  CONTEXT: "context",
  NEWSLETTER: "newsletter-invite",
});

const ShellContext = createContext({
  openCommand: () => {},
  openAction: () => {},
  openCapability: () => {},
  openInspect: () => {},
  openNumber: () => {},
  openAttention: () => {},
  openTools: () => {},
  openRaziel: () => {},
  razielLocked: true,
  closeRaziel: () => {},
  openWorkspace: () => {},
  openIssueReport: () => {},
  closeWorkspace: () => {},
  closeTransient: () => {},
  go: () => {},
  returnExact: () => {},
  registerOrientationHost: () => {},
  registerSelectedItemActions: () => () => {},
  experience: null,
});

export const use2029Shell = () => useContext(ShellContext);

// The current route is authoritative during navigation; a previous page's SEO
// effect must never make the global share sheet target a stale document.
export function framePublicShareHref(location, canonicalHref = null) {
  let path;
  try { path = decodeURIComponent(location?.pathname || "/"); } catch { return null; }
  if (/^\/(?:auth|login|join|welcome|unsubscribe|updates|credits|buy|admin|profile|journey|raziel|community\/researcher\/me|2029\/(?:me|control|journey|raziel))(?:\/|$)/.test(path)) return null;
  const params = new URLSearchParams(location?.search || "");
  if (params.has("claim") || params.has("dm")) return null;
  // A review-only room or tree has no public permalink. Keep pending cuts local.
  if (params.has("royal-room") || params.has("previewPath") || (path === "/world" && params.has("tree"))) return null;
  for (const key of ["study", "compare337", "hall", "sources19"]) params.delete(key);
  params.delete("returnTo"); params.delete("back");
  let canonical = null;
  try {
    const url = new URL(canonicalHref);
    const currentSlug = postAddressSlug(location?.pathname);
    if (url.pathname === location?.pathname || currentSlug && currentSlug === postAddressSlug(url.pathname)) canonical = url.href;
  } catch { /* A missing or stale canonical falls back to this exact route. */ }
  return publicPageShareUrl({ pathname: location?.pathname || "/", search: params.toString(), hash: location?.hash || "" }, canonical);
}

const publicFoundationPreview = (import.meta.env.VITE_PUBLIC_FOUNDATION_PREVIEW === "true" || import.meta.env.VITE_PUBLIC_READING_RELEASE === "public-reading-20261101");
// Restored to the 11.11.2026 right-hand menu (ZURIEL 25.11.2026: "תחזיר לי רק את התפריט שהיה הימני"): the four lists below are the 11.11 lists, unchanged.
// Every destination names its own picture from the NavigationIcon2029 catalogue in `symbol`. The old text glyph (`icon`) no longer
// picks it: "123" was shared by the calculator and the Number page, "▤" by Books and Beit Midrash, "◌" by the World and the site map,
// and "◉" / "✉" / "◇" fell back to the generic tools grid. test/navigation-symbols-distinct-2029.test.mjs reads these four lists
// from this file, renders each item through the real component and fails on a missing, uncatalogued, shared or fallback symbol.
const PreviewHall = import.meta.env.VITE_ROYAL_HEICHAL_20 === "owner-only" && OWNER_HALL ? React.lazy(() => import("../../pages/Heichal2029Page.jsx").then(m => ({default:m.RoyalHeichalPreview}))) : null;
const HOME_NAV = [
  { to: publicFoundationPreview ? "/" : "/2029", label: "בית", symbol: "home", exact: true },
  { to: "/world", label: "העולם", symbol: "world" },
  { to: "/heichal", label: "היכל", symbol: "heichal" },
  { to: publicFoundationPreview ? "/post" : "/2029/posts", label: "פוסטים", symbol: "posts" },
  { to: "/2029/journey", label: "מסע החיים", symbol: "journey" },
  { to: "/community/chat", label: "קהילה", symbol: "community" },
];

const DIRECT_NAV = [
  { to: "/gematria", label: "מחשבון גימטריה", symbol: "calculator" },
  { action: "number-search", label: "דף המספר", symbol: "number" },
  { to: "/books", label: "ספרים ומקורות", symbol: "books" },
  { to: "/beit-midrash", label: "בית המדרש", symbol: "study" },
  { to: "/els", label: "ELS · הצופן התנ״כי", symbol: "els" },
  // Site map, email updates and privacy stay in the footer, not in this rail (ZURIEL 19.11.2026), as after that decision.
];

const CORE_HOME_NAV = [
  { to: publicFoundationPreview ? "/" : "/2029", label: "בית", symbol: "home", exact: true },
  { to: publicFoundationPreview ? "/post" : "/2029/posts", label: "פוסטים", symbol: "posts" },
  { to: "/community/chat", label: "קהילה", symbol: "community" },
  HOME_NAV[1],
  { to: "/heichal", label: "היכל", symbol: "heichal" },
  { to: "/2029/journey", label: "מסע החיים", symbol: "journey" },
];

const CORE_DIRECT_NAV = [
  { to: "/code", label: "ELS · הצופן התנ״כי", symbol: "els" },
  { to: "/gematria", label: "מחשבון גימטריה", symbol: "calculator" },
  { action: "number-search", label: "דף המספר", symbol: "number" },
  { to: "/books", label: "ספרים ומקורות", symbol: "books" },
  { to: "/beit-midrash", label: "בית המדרש", symbol: "study" },
];

const FOCUSABLE = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "[tabindex]:not([tabindex='-1'])",
].join(",");

// בית המדרש is a visible menu destination (ZURIEL 5.11.2026). Open to the public since 5.11.2026; if the router ever closes it again it appears
// with its true "בבנייה" state instead of a link that leads nowhere.
export function beitMidrashNavItem(item, isAdmin = false) {
  const state = publicReadingPath(item.to, { isAdmin: isAdmin === true });
  return state === "closed" || state === "missing" ? { label: item.label, symbol: item.symbol, status: "בבנייה" } : item;
}

function activeClass({ isActive }) {
  return `sod29-nav-link${isActive ? " active" : ""}`;
}

function directionForLocale(locale) {
  return /^(he|ar|fa|ur)(-|$)/i.test(locale || "he") ? "rtl" : "ltr";
}

export function normalizeTarget(input, source = "context") {
  if (!input) return null;
  const type = input.type || input.entityType || input.kind || null;
  const rawId = input.id ?? input.entityId ?? input.ref ?? input.locator ?? input.label ?? null;
  if (rawId == null || !type) return null;
  const id = String(rawId).trim();
  if (!id) return null;
  const resultValue = researchContextNumber(input.resultValue ?? input.number);
  const number = researchContextNumber(input.number);
  return {
    id,
    type: String(type),
    label: String(input.label || input.title || id),
    locator: input.locator || null,
    href: input.href || input.link || null,
    source: input.source || source,
    expression: input.expression || null,
    method: input.method || input.methodKey || null,
    resultValue: Number.isSafeInteger(resultValue) ? resultValue : null,
    number: Number.isSafeInteger(number) ? number : null,
    sectionLabel: input.sectionLabel || null,
    sourceLabel: input.sourceLabel || null,
    // Optional body of a public source message (already redacted by its reader). Absent for every other target.
    ...(typeof input.excerpt === "string" && input.excerpt.trim() ? {
      excerpt: input.excerpt.trim().slice(0, 1200),
      attribution: input.attribution ? String(input.attribution) : null,
      stateLabel: input.stateLabel ? String(input.stateLabel) : null,
    } : {}),
  };
}

function targetFromContext(context) {
  const selection = normalizeTarget(context?.selection, "context-selection");
  if (selection) return selection;
  return normalizeTarget(context?.subject, "research-context");
}

function targetFromSelectedText(raw) {
  const text = String(raw || "").trim().replace(/\s+/g, " ");
  if (!text || text.length > 120) return null;
  const numeric = /^\d+$/.test(text);
  return {
    id: numeric ? String(Number(text)) : text,
    type: numeric ? "number" : "phrase",
    label: text,
    locator: null,
    href: null,
    source: "selection",
  };
}

// The name of a room together with the seat of its one help mark (ZURIEL 27.12.2026): the "?" always stands beside the name, on its left. The seat takes no room of its
// own, so the name stays where it was. The frame draws the mark into the seat; `help` names the room's words in RoomHelp.jsx.
export function RoomTitle({ help, children }) {
  const { registerOrientationHost } = use2029Shell();
  return help ? <div className="room-title">{children}<span className="room-help-seat" data-room-help={help} ref={registerOrientationHost} /></div> : children;
}

export function FrameState({ kind = "empty", title, children, action = null, progress = null }) {
  if (kind === "loading") {
    return <CanonicalProgress
      title={title || "עובדים על זה"}
      detail={children}
      compact={progress?.compact ?? false}
      expectedLong={progress?.expectedLong ?? false}
      phase={progress?.phase || null}
      progress={progress?.progress ?? null}
      current={progress?.current ?? null}
      total={progress?.total ?? null}
      steps={progress?.steps || []}
      engagement={progress?.engagement || []}
      onCancel={progress?.onCancel || null}
      onMinimize={progress?.onMinimize || null}
      copy={progress?.copy || null}
    />;
  }
  return (
    <section className={`sod29-frame-state state-${kind}`} role={kind === "error" ? "alert" : "status"}>
      <span className="sod29-frame-state-icon" aria-hidden="true">
        {kind === "error" ? "!" : kind === "gated" ? "◇" : kind === "unavailable" ? "—" : "○"}
      </span>
      <div>
        {title ? <strong>{title}</strong> : null}
        {children ? <div>{children}</div> : null}
      </div>
      {action}
    </section>
  );
}

function BrandLockup2029({ className = "" }) {
  return (
    <img
      className={`sod29-brand-lockup${className ? ` ${className}` : ""}`}
      src={BRAND_LOCKUP_2029.src}
      width={BRAND_LOCKUP_2029.width}
      height={BRAND_LOCKUP_2029.height}
      alt={BRAND_LOCKUP_2029.alt}
      loading="eager"
      decoding="async"
      draggable="false"
      data-brand-asset-state={BRAND_LOCKUP_2029.state}
    />
  );
}

const THEME_PRESET_OPTIONS = Object.freeze([
  { id: "light", label: "יום", icon: "☀" },
  { id: "parchment", label: "קלף", icon: "▤" },
  { id: "dark", label: "לילה", icon: "☾" },
]);

function ThemePresetControl2029({ compact = false, header = false }) {
  const preset = useThemePreset();
  const [chooserOpen, setChooserOpen] = useState(false);
  const controlRef = useRef(null);
  const triggerRef = useRef(null);
  const optionsId = useId();
  const active = THEME_PRESET_OPTIONS.find((item) => item.id === preset) || THEME_PRESET_OPTIONS[2];
  useEffect(() => {
    if (!header || !chooserOpen) return undefined;
    const closeOutside = (event) => {
      if (!controlRef.current?.contains(event.target)) setChooserOpen(false);
    };
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, [header, chooserOpen]);
  return (
    <div ref={controlRef} className={`sod29-theme-presets${compact ? " is-compact" : ""}${header ? " is-header-control" : ""}${chooserOpen ? " is-open" : ""}`} role="group" aria-label="ערכת צבעים" onBlur={(event) => {
      if (header && !event.currentTarget.contains(event.relatedTarget)) setChooserOpen(false);
    }} onKeyDown={(event) => {
      if (header && chooserOpen && event.key === "Escape") {
        event.preventDefault(); event.stopPropagation(); setChooserOpen(false); triggerRef.current?.focus();
      }
    }}>
      {header ? <button ref={triggerRef} className="sod29-theme-trigger" type="button" onClick={() => setChooserOpen((value) => !value)} aria-expanded={chooserOpen} aria-controls={optionsId} aria-label={`מראה: ${active.label}. בחר יום, קלף או לילה`} title={`מראה: ${active.label}`}>
        <span aria-hidden="true">{active.icon}</span><b>{active.label}</b>
      </button> : null}
      <div id={optionsId} className="sod29-theme-options">
      {THEME_PRESET_OPTIONS.map((item) => (
        <button
          key={item.id}
          type="button"
          aria-pressed={preset === item.id}
          className={preset === item.id ? "is-active" : ""}
          onClick={() => { setThemePreset(item.id); setChooserOpen(false); if (header && chooserOpen) triggerRef.current?.focus(); }}
          title={item.label}
        >
          <span aria-hidden="true">{item.icon}</span>
          <b>{item.label}</b>
        </button>
      ))}
      </div>
    </div>
  );
}

function accountName(user, profile) {
  return profile?.display_name || profile?.full_name || user?.user_metadata?.full_name;
}

function accountShortName(user, profile) {
  return String(accountName(user, profile) || "").match(/\S+/)?.[0] || "האזור שלי";
}

export function UserAvatar2029({ user, profile, size = "normal" }) {
  const src = profile?.avatar_url || user?.user_metadata?.avatar_url || user?.user_metadata?.picture || null;

  const [failedAvatar, setFailedAvatar] = useState(null);
  const signedOut = !user && !profile;
  return (
    <span className={`sod29-user-avatar is-${size}`} aria-hidden="true">
      {src && failedAvatar !== src ? <img key={src} src={src} alt="" referrerPolicy="no-referrer" onError={() => setFailedAvatar(src)} /> : signedOut ? <NavigationIcon2029 name="personal" /> : <b>{String(accountName(user, profile) || user?.email || "אישי").match(/[\p{L}\p{N}]/u)?.[0] || "•"}</b>}
    </span>
  );
}

// Feed and research updates do not change the SVG of an unchanged destination.
const NavigationIcon2029 = React.memo(NavigationIcon);

// Share focus setup. The drawer uses native Tab within its boundaries,
// while a sidecar cycles across its panel and the separate command dock.
function bindFocusScope(nav, dock) {
  const drawer = dock === undefined;
  const controls = () => [...nav.querySelectorAll(`${FOCUSABLE},summary`)].filter(node =>
    node.getClientRects().length && (drawer || !node.matches('[role="option"][tabindex="-1"]')));
  const initial = nav.querySelector("[data-autofocus]") || controls()[0] || nav;
  requestAnimationFrame(() => initial.focus?.());
  const trap = event => {
    if (event.key !== "Tab") return;
    const current = controls();
    if (dock) current.push(...[...dock.querySelectorAll(FOCUSABLE)].filter(node => node.getClientRects().length));
    const index = current.indexOf(document.activeElement);
    if (drawer && current.length && index !== (event.shiftKey ? 0 : current.length - 1)) return;
    event.preventDefault();
    if (!current.length) return nav.focus();
    current[(index + (event.shiftKey ? -1 : 1) + current.length) % current.length].focus();
  };
  nav.addEventListener("keydown", trap);
  if (dock && !nav.contains(dock)) dock.addEventListener("keydown", trap);
  return () => {
    nav.removeEventListener("keydown", trap);
    dock?.removeEventListener("keydown", trap);
  };
}

function useFrameMedia(query) {
  const [media] = useState(() => globalThis.matchMedia?.(query));
  const [matches, setMatches] = useState(!!media?.matches);
  useEffect(() => {
    const sync = () => setMatches(!!media?.matches);
    media?.addEventListener?.("change", sync);
    sync();
    return () => media?.removeEventListener?.("change", sync);
  }, [media]);
  return matches;
}

function FrameNavigation({ home, direct, expanded, ...controls }) {
  const compact = <>
    <NavGroup title="בתים מרכזיים" items={home} expanded={expanded} {...controls} />
    <NavGroup title="גילוי וכלים" items={direct} expanded={expanded} {...controls} />
  </>;
  if (!expanded || !PublicMenuSections2029) return compact;
  return <React.Suspense fallback={compact}>
    <PublicMenuSections2029 home={home} direct={direct} NavGroup={NavGroup} {...controls} />
  </React.Suspense>;
}

function NavGroup({ title, items, preserveReturnFor, onNavigate, onAction, expanded, treeControl }) {
  const route=useLocation();
  const Tree=React.useContext(Extras)?.Tree;
  const atHall=OWNER_HALL && route.pathname === "/" && new URLSearchParams(route.search).get('royal-room')==='heichal';
  return (
    <div className="sod29-nav-group">
      {title && <div className="sod29-nav-group-title">{title}</div>}
      {items.map((item) => {
        const { label, status, action, locked, to } = item;
        const row = node => Tree ? <Tree key={item.symbol} {...{item,label,preserveReturnFor,onNavigate,expanded,treeControl}}>{node}</Tree> : node;
        const button = (icon, text, state = "", note) => {
          const title = note ? `${text} · ${note}` : text;
          return row(<button className={"sod29-nav-link" + state} key={label} type="button" disabled={Boolean(state)}
            aria-label={title} title={title} onClick={state ? undefined : () => { onAction?.(action); onNavigate?.(); }}>
            <span className="sod29-nav-icon" aria-hidden="true">{icon}</span>
            <span className="sod29-nav-copy">{text}</span>
            {note && <span className="sod29-nav-status">{note}</span>}
          </button>);
        };
        if (item.maintenance) return button(<NavigationIcon2029 name={item.symbol} />, label + " · בשיפוצים", " is-gated");
        if (locked) return button(<NavigationIcon2029 name={item.symbol} />, label + " · נעול", " is-gated");
        const title = item.building ? `${label} · בבנייה` : label;
        if (to) return row(
          <NavLink
            key={to}
            to={to}
            end={item.exact}
            aria-label={title}
            title={title}
            className={({isActive})=>activeClass({isActive:isActive && (to.startsWith('/?royal-room=') ? atHall : !atHall)})}
            aria-current={to.startsWith('/?royal-room=') ? (atHall?'page':'false') : atHall?'false':'page'}
            state={{ sodEntryArrival: "internal", ...(item.symbol==="heichal" && treeControl?.labFrom ? {labFrom:treeControl.labFrom,sodResearchIntent:"continue"}:{}) }}
            onClick={() => { preserveReturnFor(to); onNavigate?.(); }}
          >
            <span className="sod29-nav-icon" aria-hidden="true"><NavigationIcon2029 name={item.symbol} /></span>
            <span className="sod29-nav-copy">{item.label}</span>
            {/* Open, and marked as still being built (ZURIEL 18.11.2026: the World and the cipher). */}
            {item.building ? <span className="sod29-nav-building">בבנייה</span> : null}
          </NavLink>
        );
        if (action) return button(<NavigationIcon2029 name={item.symbol} />, label);
        return button(<NavigationIcon2029 name={item.symbol} />, label, " is-pending", status);
      })}
    </div>
  );
}

// The ELS reading line of the orb title is read from its module once Raziel is open to this viewer (today the administrator);
// a visitor's locked orb never loads it (shell weight 3/8). Until it arrives the orb shows its plain title, as with no reading.
let selectElsMatrixReadingActivity2029 = null;
function useElsReadingSelector2029(active) {
  const [select, setSelect] = useState(() => selectElsMatrixReadingActivity2029);
  useEffect(() => {
    if (!active || select) return undefined;
    let alive = true;
    import("../../lib/research/elsMatrixReadingActivity.js")
      .then((module) => { selectElsMatrixReadingActivity2029 = module.selectElsMatrixReadingActivity; if (alive) setSelect(() => selectElsMatrixReadingActivity2029); })
      .catch(() => {});
    return () => { alive = false; };
  }, [active, select]);
  return select;
}

export function RazielOrb({ compact = false, active = false, onClick, title = "פתח את רזיאל", locked = false }) {
  const RazielSeal=React.useContext(Extras)?.RazielSeal;
  const building = compact && ROYAL_SHELL_PREVIEW;
  locked = locked || building;
  const session = useOptionalRazielSession2029();
  const selectReading = useElsReadingSelector2029(!locked);
  const reading = locked || !selectReading ? null : selectReading(session);
  const readingTitle = reading ? `${reading.label} · ${reading.axis.term} · פתח את רזיאל` : title;
  return (
    <button
      type="button"
      className={`sod29-raziel-orb${compact ? " compact" : ""}${active ? " active" : ""}${locked ? " is-locked" : ""}`}
      onClick={onClick}
      aria-label={building ? "רזיאל · בבנייה" : locked ? "רזיאל · בבנייה · למנהל בלבד" : readingTitle}
      title={building ? "רזיאל · בבנייה" : locked ? "רזיאל בבנייה · למנהל בלבד" : `${readingTitle} · גישת מנהל`}
      data-matrix-reading-status={reading?.phase}
      aria-pressed={active}
      disabled={locked}
    >
      <span className="sod29-raziel-orb-core" aria-hidden="true">{RazielSeal && <RazielSeal/>}</span>
      {compact ? <span className="sod29-construction-badge" aria-hidden="true">{building ? <>רזיאל <small>בבנייה</small></> : "בבנייה"}</span> : null}
      {reading ? <span className="sod29-raziel-reading-badge" aria-hidden="true">{reading.active ? "סורק" : "סריקה"}</span> : null}
      {!compact ? <span className="sod29-raziel-orb-label">רזיאל</span> : null}
    </button>
  );
}

export function PreviewTransportDisclosure2029() {
  // The static review builder owns the mock marker. Ordinary app documents do
  // not contain it and never gain a Preview label from this projection.
  if (typeof document === "undefined" || !document.querySelector('[data-raziel-preview-transport="mock-only"]')) return null;
  return <p role="note" data-raziel-preview-disclosure="mock-only">תצוגת בדיקה · תשובות רזיאל הן תשובות דמה בלבד, ללא קריאת מודל או כתיבה חיה.</p>;
}

function FrameClose({ onClose, descriptionId }) {
  return <button type="button" onClick={onClose} aria-label="סגור" aria-describedby={descriptionId}>×</button>;
}

function PanelShell({ panelRef, icon, symbol, kicker, title, children, onClose, panelKind = null, expansion = null, activity = null }) {
  const { Resize, PanelTitle } = React.useContext(Extras) || {};
  const decorated = PanelTitle && symbol;
  const [size,resize] = useState(panelKind === "display" ? 2 : 1);
  return (
    <div className={`sod29-frame-backdrop${expansion ? " is-bar-expansion" : ""}`} onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <aside
        className="sod29-frame-panel"
        ref={panelRef}
        role="dialog"
        aria-modal="false"
        aria-label={title}
        data-experience-capability="contextual-sidecar"
        data-desktop-projection="left-context-sidecar"
        data-mobile-projection="bottom-context-sheet"
        data-rs-height={Resize ? size : undefined}
        data-rs-symbol={decorated || undefined}
        data-panel-kind={panelKind || undefined}
        data-bar-expansion={expansion || undefined}
        tabIndex={-1}
      >
        <header className="sod29-frame-panel-head">
          {decorated ? <PanelTitle {...{symbol,kicker,title}}/> : <div className="sod29-frame-panel-title">
            <span className="sod29-frame-panel-icon" aria-hidden="true">{icon}</span>
            <div><small>{kicker}</small><strong>{title}</strong></div>
          </div>}
          {Resize && <Resize size={size} resize={resize}/>}
          <FrameClose onClose={onClose} />
        </header>
        <div className="sod29-frame-panel-body">{activity}<PreviewTransportDisclosure2029 /><React.Suspense fallback={<div role="status">טוען…</div>}>{children}</React.Suspense></div>
      </aside>
    </div>
  );
}

function CommandProjection(props) {
  return <CommandForm {...props} />;
}
const CommandForm = React.lazy(() => contextualPanels().then(m => ({ default: m.CommandProjection })));
const contextualPanels = () => import("./ContextualPanels2029.jsx");
const ActionProjection = React.lazy(() => contextualPanels().then(m => ({ default: m.ActionProjection })));
const ToolsProjection = React.lazy(() => contextualPanels().then(m => ({ default: m.ToolsProjection })));

// The Raziel conversation panel (RazielNativeChat + RazielProjection) loads when the Raziel panel opens, not with the frame on every
// page (SHELL_WEIGHT_REDUCTION_20261118): for every viewer Raziel is locked for (the public release) it never renders at all.
// The panel already renders inside PanelShell's Suspense, which shows the live loading state while it arrives.
const RazielProjection = React.lazy(() => import("./RazielPanel2029.jsx"));

import useKeyboardClearance2029 from "./useKeyboardClearance2029.js";
// The personal workspace panel loads when it opens (WorkspaceProjection2029.jsx), not with the frame on every page (shell budget, ZURIEL 16.11.2026).
// While it arrives the panel shows a live loading state (Operation Visibility Law); `key` still remounts it per account exactly as before.
// The panel always renders the (already lazy) personal home; both are requested together so the first open is one round trip, not two.
const WorkspaceProjectionPanel2029 = React.lazy(() => { void import("./PersonalHome2029.jsx").catch(() => {}); return import("./WorkspaceProjection2029.jsx"); });
const WorkspaceProjection = (props) => <React.Suspense fallback={<FrameState kind="loading" title="פותח את האזור האישי">טוען את האזור האישי.</FrameState>}><WorkspaceProjectionPanel2029 {...props} /></React.Suspense>;
function IntroResearchContext2029({ context, currentHref, pageTitle, onReturnExact }) {
  const items=contextNavigationItems2029(context,{currentHref,pageTitle}).filter(item => item.key !== "page");
  if (!items.length) return null;
  const strip = <nav className="sod29-context-strip" aria-label="ההקשר שלך פעיל">
    {items.map(item=>item.href?(item.key==='return'
      ?<button key={item.key} className="r29-btn is-quiet" type="button" data-context-role={item.key} onClick={onReturnExact}>{item.prefix} · {item.label}</button>
      :<Link key={item.key} className="r29-btn is-quiet" data-context-role={item.key} to={item.href}>{item.prefix} · {item.label}</Link>)
      :<span key={item.key} data-context-role={item.key}>{item.prefix} · {item.label}</span>)}
  </nav>;
  const review = import.meta.env.VITE_INTEGRATED_PREVIEW === "true";
  if (!review) return strip;
  const arrivingWithContext = Boolean(context.selection?.locator || context.journey || context.returnTo?.href);
  const arrivalKey = [context.subject?.id, context.selection?.locator, context.journey?.position, context.returnTo?.href].join("|");
  return <details className="sod29-review-context" key={arrivalKey} open={arrivingWithContext}>
    <summary>ההקשר המחקרי</summary>
    {strip}
  </details>;
}

// Follow the reader boundary. Signed unsubscribe is a service, even in the public artifact.
export function isPublicStoryRoute2029(location, surface) {
  if (surface === "control") return false;
  const reading = publicReadingPath(location.pathname, { search: location.search });
  return (
    (reading === "public" && !/^\/unsubscribe\/*$/.test(location.pathname)) ||
    (reading === "post-lookup" && surface === "post")
  );
}

// App2029 owns the single session above Routes. A frame hosted by another entry point receives
// the same bounded mount locally instead of falling back to a second chat implementation.
export default function SystemFrame2029(props) {
  return useOptionalRazielSession2029()
    ? <SystemFrame2029Body {...props} />
    : <RazielSessionMount2029><SystemFrame2029Body {...props} /></RazielSessionMount2029>;
}

function SystemFrame2029Body({
  title,
  contentHeading = false,
  // The page draws its own approved emblem (community chat), so the shared symbol-only intro stays out.
  pageOwnsEmblem = false,
  eyebrow,
  description,
  children,
  wide = false,
  surface = "home",
  orientationCopy = null,
  calmBottomChrome = false,
  symbol = "✦",
  introVariant = "hero",
  // Which words the room's "?" says (RoomHelp.jsx); without a key it says the page's own description.
  help = "",
}) {
  useKeyboardClearance2029();   // the bottom bar steps aside while the on-screen keyboard is open
  const location = useLocation();
  const navigationType = useNavigationType();
  const recordTimeMode = surface === "home" ? "relative" : "bilingual";
  const navigate = useNavigate();
  const research = useResearch();
  const { user, profile, isAdmin, loading: authLoading } = useAuth();
  const corePublicViewer = CORE_PUBLIC_LAUNCH_2029 && !isAdmin;
  const worldFeature = useFeatureState("lock_world");
  const heichalFeature = useFeatureState("lock_heichal", { requireFlag: true, readPublic: ROYAL_SHELL_PREVIEW });
  const razielFeature = useFeatureState("lock_raziel_site", { requireFlag: true });
  const journeyFeature = useFeatureState("lock_life_journey", { requireFlag: true });
  const booksFeature = useFeatureState("lock_books", { requireFlag: true });
  const numberFeature = useFeatureState("lock_number", { requireFlag: true });
  const elsFeature = useFeatureState("lock_els");
  // "פעולות" and "כלים" (ZURIEL 11.11.2026: closed · בבנייה): availability comes ONLY from site_flags through the canonical hook. requireFlag fails
  // closed when the row is missing; the administrator keeps the existing admin bypass. A closed panel renders the notice only (no projection, no read).
  const actionsFeature = useFeatureState("lock_context_actions", { requireFlag: true });
  const toolsFeature = useFeatureState("lock_context_tools", { requireFlag: true });
  const heichalLocked = heichalFeature.loading || heichalFeature.blocked;
  const contextLocked = authLoading || isAdmin !== true;
  const razielLocked = contextLocked || razielFeature.loading || razielFeature.blocked;
  const journeyLocked = journeyFeature.loading || journeyFeature.blocked;
  const booksLocked = booksFeature.loading || booksFeature.blocked;
  const numberLocked = numberFeature.loading || numberFeature.blocked;
  const worldLocked = worldFeature.loading || worldFeature.blocked;
  const homeNav = (corePublicViewer ? CORE_HOME_NAV : HOME_NAV).filter(item=>!ROYAL_SHELL_PREVIEW || item.to!=="/2029/journey").map((item) => OWNER_HALL && item.to === "/heichal"
    ? {...item, to:"/?royal-room=heichal"}
    : ROYAL_SHELL_PREVIEW && item.to==="/heichal" ? {...item,locked:heichalLocked && !heichalFeature.adminViewAllowed}
    : item.to === "/heichal" && (contextLocked || !HEICHAL_ADMIN_WORKSPACE_2029) ? (PUBLIC_READING_RELEASE ? { ...item, to: "/findings", label: "ממצאים שפורסמו" } : { ...item, locked: heichalLocked && !heichalFeature.adminViewAllowed }) : item.to === "/2029/journey" ? { ...item, locked: journeyLocked && !journeyFeature.adminViewAllowed } : item.label === "העולם" ? { ...item, locked: worldLocked || WORLD_MAINTENANCE, maintenance: WORLD_MAINTENANCE, building: !PUBLIC_READING_RELEASE } : item);
  // "דף המספר" waits outside the menu until the page is finished (ZURIEL 23.12.2026). Its row stays in the lists above, ready to return.
  const directNav = (corePublicViewer ? CORE_DIRECT_NAV : DIRECT_NAV).filter((item) => !ROYAL_SHELL_PREVIEW || item.action !== "number-search").map((item) => (item.to === "/els" || item.to === "/code") ? { ...item, locked: elsFeature.loading || (elsFeature.blocked && !elsFeature.adminViewAllowed), building: !PUBLIC_READING_RELEASE } : item.to === "/books" ? { ...item, locked: booksLocked && !booksFeature.adminViewAllowed } : item.to === "/beit-midrash" ? beitMidrashNavItem(item, isAdmin) : item.action === "number-search" || isNumberPagePath(item.to) ? { ...item, locked: numberLocked } : item);
  const [branch,choose] = useState(null);
  const [navOpen, setNavOpen] = useState(false);

  // The crown settles into the bar once the page is scrolled, and the bar's line fills with how much of the page was read.
  // One passive, capture-phase scroll listener (it also hears a page that scrolls inside its own region); one rAF per frame; attributes and one variable on <html>.
  useEffect(() => {
    const html = document.documentElement;
    let frame = 0;
    let scrolled = false;
    let reading = null;
    let lastTarget = null;
    const metrics = (el) => {
      if (!el) {
        const doc = document.scrollingElement || html;
        return { top: window.scrollY || doc.scrollTop || 0, room: Math.max(0, doc.scrollHeight - window.innerHeight) };
      }
      return { top: el.scrollTop, room: Math.max(0, el.scrollHeight - el.clientHeight) };
    };
    const regionOf = (target) => {
      // The page scrolls with the window; if it does not, the region that holds the page content does (never a dialog or a small list).
      const doc = document.scrollingElement || html;
      if (doc.scrollHeight - window.innerHeight > 40) return null;
      if (!(target instanceof Element) || target.closest('[role="dialog"], .sod29-frame-panel, .sod29-mobile-drawer')) return reading;
      return target.clientHeight >= window.innerHeight * 0.5 ? target : reading;
    };
    const update = () => {
      frame = 0;
      reading = regionOf(lastTarget);
      const { top, room } = metrics(reading);
      const next = scrolled ? top > 10 : top > 48;
      if (next !== scrolled) { scrolled = next; html.setAttribute("data-crown-scrolled", String(next)); }
      const ratio = room > 40 ? Math.min(1, Math.max(0, top / room)) : 0;
      html.style.setProperty("--s29-read", ratio.toFixed(3));
      html.setAttribute("data-crown-read-mid", String(ratio >= 0.5));
    };
    const onScroll = (event) => {
      lastTarget = event.target === document || event.target === window ? null : event.target;
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    update();
    document.addEventListener("scroll", onScroll, { passive: true, capture: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      document.removeEventListener("scroll", onScroll, { capture: true });
      window.removeEventListener("resize", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
      ["data-crown-scrolled", "data-crown-read-mid"].forEach((name) => html.removeAttribute(name));
      html.style.removeProperty("--s29-read");
    };
  }, [location.pathname]);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    try { return localStorage.getItem("sod-global-rail") !== "expanded"; } catch { return true; }
  });
  // ZURIEL 1.11: Companion is temporarily unmounted on every 2029 surface.
  // Keep its component/preferences intact; no source-shortcut reader is imported.
  // This single feed still serves the Now sheet; the static header notice does not own it.
  const [transient, setTransient] = useState(null);
  const chatStory = storyStage >= 3 && location.pathname === "/community/chat" && !worldLocked;
  const outsideNowStory = !worldLocked && storyStage >= 2 && surface === "home" ? "home" : chatStory ? "chat" : null;
  const discoveries = surface !== "control" && !worldLocked;
  const storyRoute = !worldFeature.blocked && isPublicStoryRoute2029(location, surface);
  const feed = useSystemFeed2029({ discoveries, enabled: surface !== "control", nowOpen: transient?.kind === TRANSIENT.ATTENTION, homeStrip: chatStory || (surface === "home" && !(corePublicViewer && worldLocked)), afterContent: surface !== "home" });
  // The logo opens and closes the navigation rail (click, Enter or Space). Hover only highlights; nothing moves.
  const [toolDock, setToolDock] = useState(null);
  const [systemDockMode, setSystemDockMode] = useState(false);
  const registerToolDock = useCallback((projection) => {
    const lease = Symbol("tool-dock");
    setToolDock({ ...projection, lease });
    return () => setToolDock((current) => current?.lease === lease ? null : current);
  }, []);
  // Owners supply a validated target and their existing action renderer. No capability logic here.
  const [selectedItemActions, setSelectedItemActions] = useState(null);
  const registerSelectedItemActions = useCallback((projection) => {
    const lease = Symbol("selected-item-actions");
    setSelectedItemActions({ ...projection, lease, route: location.key });
    return () => setSelectedItemActions(current => current?.lease === lease ? null : current);
  }, [location.key]);
  const selectedItem = selectedItemActions?.route === location.key ? selectedItemActions : null;
  const selectedRoyal = (placement) => selectedItem ? <React.Suspense fallback={null}><SelectedRoyalItem2029 projection={selectedItem} placement={placement} /></React.Suspense> : null;
  const activeToolDock = toolDock?.surface === surface ? toolDock : null;
  const toolMode = Boolean(activeToolDock && !systemDockMode);
  useEffect(() => { if (!activeToolDock) setSystemDockMode(false); }, [activeToolDock]);
  const [ephemeralSelection, setEphemeralSelection] = useState(null);
  const [introHelpRoute, setIntroHelpRoute] = useState(null);
  const introHelpOpened = introHelpRoute === location.key;
  useEffect(() => setIntroHelpRoute(null), [location.key]);
  const [commandQuery, setCommandQuery] = useState("");
  const [siteSearchQuery, setSiteSearchQuery] = useState("");
  const reducedMotion = useFrameMedia("(prefers-reduced-motion: reduce)");
  // Matches the drawer breakpoint. Only Home skips hidden rail descendants. Other routes retain their deep links.
  const narrow = useFrameMedia("(max-width:980px)");
  // Reconcile the secondary Home navigation after the primary commit.
  // Keep its column reserved and draw it immediately on resize or explicit open.
  const railReady = React.useDeferredValue(true, surface !== "home" || narrow || !sidebarCollapsed);
  const [surfaceFamiliarity, setSurfaceFamiliarity] = useState(() => getSurfaceFamiliarity(surface));
  const panelRef = useRef(null);
  const navRef = useRef(null);
  const mobileMenuRef = useRef(null);
  const returnFocusRef = useRef(null);
  const context = research.context || null;
  const currentHref = `${location.pathname}${location.search || ""}${location.hash || ""}`;
  const pageContext = useMemo(() => surfaceContextForRoute2029(context, { surface, pathname: location.pathname, search: location.search, intent: location.state?.sodResearchIntent }), [context, surface, location.pathname, location.search, location.state?.sodResearchIntent]);
  const [publishedSource, setPublishedSource] = useState(null);
  const postPath = surface === "post" && contextLocked && !authLoading
    && pageContext?.dimensions?.surfaceContextHref === location.pathname + location.search
    ? pageContext.dimensions.surfaceContextHref : null;
  useEffect(() => {
    if (!postPath) return;
    const lifetime = new AbortController();
    loadPostNavigation().then(({ observePublishedSource }) => {
      observePublishedSource(postPath, setPublishedSource, lifetime.signal);
    }).catch(() => {});
    return () => lifetime.abort();
  }, [postPath]);
  const postNavigationSource = postPath && publishedSource?.path === postPath && publishedSource.source.isConnected ? publishedSource.source : null;
  const reviewHere = HERE_REVIEW && !authLoading && !user && surface !== "control";
  // ZURIEL 25.12.2026 (5a1a5e0b): "כאן" is open to every registered member; a guest's press opens the sign-in. The administrator's own view is unchanged.
  const hereOpen = reviewHere || (contextLocked && !authLoading && user && !user.is_anonymous && surface !== "control");
  const hereLocked = contextLocked && !postNavigationSource && !hereOpen;
  const viewEntry = location.state?.sodViewEntry || location.key;
  const rememberDeparture = useCallback((href = currentHref) => {
    if (ROYAL_SHELL_PREVIEW) research.viewReturn?.departing(viewEntry,href,context?.returnTo,location.key);
    return viewEntry;
  },[currentHref,viewEntry,research.viewReturn,context?.returnTo,location.key]);
  const returns = ROYAL_SHELL_PREVIEW ? researchReturnTargets(context,currentHref,research.viewReturn) : null;
  // The scope the top bar names: the Post, and the ACTIVE unit inside it when the Post holds units (one identity: post > unit > item). It exists only for the route of that Post;
  // a unit left over from another Post is never shown. "כל הפוסט" returns to the Post's own scope from its top (no unit parameter).
  const activeUnitScope = useMemo(() => {
    const dims = context?.dimensions || {};
    const contextPath = typeof dims.surfaceContextHref === "string" ? dims.surfaceContextHref.split(/[?#]/)[0] : "";
    if (context?.subject?.type !== "post" || !contextPath || contextPath !== location.pathname || !dims.activeUnitRef || !dims.activeUnitLabel) return null;
    return { id: String(dims.activeUnitRef), label: String(dims.activeUnitLabel), href: contextPath };
  }, [context, location.pathname]);
  const backToPostScope = () => {
    if (!activeUnitScope) return;
    navigate(activeUnitScope.href, { state: { puWhole: true } });
    requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: "instant" }));
  };
  const currentLabel = title || context?.subject?.label || "SOD1820";
  const locale = context?.locale || "he";
  const direction = directionForLocale(locale);
  const experience = useMemo(() => resolveExperienceContext({
    // The existing operational frame reuses the approved inspection projection.
    // Keep its raw "control" mode for the feed/context guards below.
    surface: surface === "control" ? "heichal" : surface,
    locale,
    lens: context?.lens || "kingdom",
    reducedMotion,
  }), [surface, locale, context?.lens, reducedMotion]);

  const historyIndex = (() => {
    try {
      const value = Number(window?.history?.state?.idx);
      return Number.isInteger(value) ? value : null;
    } catch {
      return null;
    }
  })();
  const arrival = useMemo(() => classifyEntryArrival({
    locationState: location.state,
    historyIndex,
    locationKey: location.key,
  }), [location.key, location.state, historyIndex]);
  // The page gives the help its place: a Post inside its own header, a room beside its name (RoomTitle). Same LearnMark, one owner, no extra bar.
  const [orientationHost, setOrientationHost] = useState(null);
  const orientation = useMemo(() => resolveEntryOrientation({
    surface,
    arrival,
    familiarity: surfaceFamiliarity,
  }), [surface, arrival, surfaceFamiliarity]);

  useEffect(() => {
    setSurfaceFamiliarity(getSurfaceFamiliarity(surface));
  }, [surface, location.pathname]);

  useEffect(() => {
    try { localStorage.setItem("sod-global-rail", sidebarCollapsed ? "collapsed" : "expanded"); } catch { /* ignore */ }
  }, [sidebarCollapsed]);
  // Hover opens the slim rail over the page, as in Google Analytics (ZURIEL 18.11.2026): a short delay on the way in and out so a passing
  // pointer does not flash it; keyboard focus opens it too; the pin (the rail button) keeps it open as before.
  const [railPeek, setRailPeek] = useState(false);
  const railPeekTimer = useRef(0);
  // Closed by hand (ZURIEL 19.11.2026: the close button looked broken): hover does not reopen the rail until the pointer has left it.
  const railHold = useRef(false);
  const peekRail = (open, delay) => {
    clearTimeout(railPeekTimer.current);
    if (open && (railHold.current || !sidebarCollapsed || !window.matchMedia?.("(hover: hover) and (min-width: 981px)").matches)) return;
    railPeekTimer.current = setTimeout(() => setRailPeek(open), delay);
  };
  const closeRail = () => {
    // Released once the pointer leaves the column the OPEN rail covered (the close button above it is in that column too).
    const r = document.getElementById("sod29-desktop-navigation")?.getBoundingClientRect();
    clearTimeout(railPeekTimer.current); railHold.current = true; setRailPeek(false); setSidebarCollapsed(true);
    const release = (event) => { if (!r || event.clientX < r.left - 8 || event.clientX > r.right + 8) { railHold.current = false; document.removeEventListener("pointermove", release); } };
    document.addEventListener("pointermove", release);
  };
  // Peeking widens the existing shortcuts in place. Opening the rail explicitly switches to all sections.
  const openRailLabel = PUBLIC_READING_RELEASE ? "פתח את כל מדורי האתר" : "נעץ את סרגל הניווט פתוח";
  const toggleRail = () => { if (sidebarCollapsed) { setRailPeek(false); setSidebarCollapsed(false); } else closeRail(); };

  useEffect(() => {
    if (orientation.mode !== "prominent" || !orientation.manifest) return;
    emitEntryLearn("orientation_shown", {
      entrySurface: surface,
      arrival,
      mode: orientation.mode,
      manifestVersion: orientation.manifest.version,
    }, { dedupe: true });
  }, [surface, arrival, orientation.mode, orientation.manifest]);

  const palette = use2029Palette(experience?.experience?.environmentRole || null);

  const contextTarget = useMemo(() => targetFromContext(pageContext), [pageContext]);
  const activeTarget = ephemeralSelection || contextTarget;

  const preserveReturn = useCallback(() => {
    const entry = rememberDeparture();
    const lab = ROYAL_SHELL_PREVIEW && research.viewReturn?.read("heichal", entry);
    const prior = context?.returnTo;
    // A checked Post claim carries its own exact occurrence. The address in
    // the router can still be the pre-click anchor when its drawer opens.
    if (ROYAL_SHELL_PREVIEW && surface === "post" && prior?.selection?.entityType === "post_occurrence"
        && prior.href?.split("#")[0] === currentHref.split("#")[0] && prior.selection.locator
        && prior.selection.locator === context?.dimensions?.postClaimLocator) return;
    research.updateResearchContext?.({
      returnTo: {
        href: currentHref,
        label: lab ? "מעבדת הגימטריה בהיכל" : currentLabel,
        subject: context?.subject || null,
        selection: lab?.selection || context?.selection || null,
        lens: lab ? "heichal" : context?.lens || null,
        dimensions: lab || ROYAL_SHELL_PREVIEW ? {...context?.dimensions, viewEntry:entry} : context?.dimensions || {},
        journey: context?.journey || null,
      },
    });
  }, [research, currentHref, currentLabel, context, location.key, location.state, surface, rememberDeparture]);

  const preserveReturnFor = useCallback((to) => {
    if (to && to !== currentHref) preserveReturn();
  }, [currentHref, preserveReturn]);

  const completeSurfaceEntry = useCallback((actionId, targetSurface = null) => {
    const manifest = orientation.manifest;
    if (!manifest || orientation.mode === "hidden" || !isEntryLearnSurfaceActive(surface) || actionId !== manifest.firstAction) return false;
    const familiarity = markSurfaceFamiliarity(surface, "complete", manifest.version);
    setSurfaceFamiliarity(familiarity);
    emitEntryLearn("first_action", {
      entrySurface: surface,
      arrival,
      actionId,
      targetSurface,
      mode: orientation.mode,
      manifestVersion: manifest.version,
    }, { dedupe: true });
    return true;
  }, [surface, arrival, orientation]);

  const expandOrientation = useCallback(() => {
    if (!orientation.manifest) return;
    emitEntryLearn("orientation_expanded", {
      entrySurface: surface,
      arrival,
      mode: orientation.mode,
      manifestVersion: orientation.manifest.version,
    });
  }, [surface, arrival, orientation]);

  const dismissOrientation = useCallback(() => {
    if (!orientation.manifest) return;
    const familiarity = markSurfaceFamiliarity(surface, "dismissed", orientation.manifest.version);
    setSurfaceFamiliarity(familiarity);
    emitEntryLearn("orientation_dismissed", {
      entrySurface: surface,
      arrival,
      mode: "compact",
      manifestVersion: orientation.manifest.version,
    });
  }, [surface, arrival, orientation]);

  const go = useCallback((to, { preserve = true, state = null } = {}) => {
    if (!to) return;
    if (preserve) preserveReturnFor(to);
    completeSurfaceEntry("route");
    setTransient(null);
    navigate(to, { state: { sodEntryArrival: "internal", ...(state || {}) } });
  }, [navigate, preserveReturnFor, completeSurfaceEntry]);

  useEffect(() => {
    // Finish a lazy source jump once. RouteScrollReset owns the saved position on Back.
    const home = surface === "home" && location.hash === "#hl29-now" && discoveries;
    if (!home && (surface !== "world" || location.hash !== "#world-public-content-map")) return undefined;
    if (home && navigationType === "POP" && location.key !== "default") return undefined;
    let frame;
    let observer;
    const revealSourceSection = () => {
      const section = document.getElementById(home ? "hl29-now" : "world-public-content-map");
      if (!section || !section.getClientRects().length) return false;
      // Latest posts and ciphers above the target share one busy marker.
      if (home && section.previousElementSibling?.getAttribute("aria-busy") === "true") return false;
      observer?.disconnect();
      frame = window.requestAnimationFrame(() => section.scrollIntoView({ block: "start", behavior: "instant" }));
      return true;
    };
    if (!revealSourceSection()) {
      observer = new MutationObserver(revealSourceSection);
      observer.observe(document.body, { childList: true, subtree: true,
        ...(home ? { attributeFilter: ["aria-busy"] } : {}) });
    }
    const timeout = window.setTimeout(() => observer?.disconnect(), 5000);
    return () => {
      observer?.disconnect();
      window.clearTimeout(timeout);
      if (frame != null) window.cancelAnimationFrame(frame);
    };
  }, [surface, location.hash, location.key, discoveries, navigationType]);

  const returnExact = useCallback((kind) => {
    const stops = ROYAL_SHELL_PREVIEW && researchReturnTargets(context,currentHref,research.viewReturn);
    const target = !stops ? context?.returnTo || null : kind === "source" ? stops.source
      : typeof kind?.station === "string" ? stops.stations?.find(stop=>stop.href===kind.station) : stops.previous;
    if (ROYAL_SHELL_PREVIEW && !target) return;
    setTransient(null);
    if (!target?.href) {
      navigate(-1);
      return;
    }
    const via = ROYAL_SHELL_PREVIEW && research.viewReturn?.read("via",target.dimensions?.viewEntry);
    research.updateResearchContext?.(current => {
      const patch = buildExactReturnPatch(current, target);
      if (patch && via?.href === target.href && via.previous) {
        patch.returnTo = researchReturnTargets({returnTo:via.previous},target.href).previous;
      }
      return patch;
    });
    emitEntryLearn("exact_return", {
      entrySurface: surface,
      arrival: "exact_return",
      actionId: "return_exact",
    });
    navigate(target.href, { state: { sodEntryArrival: "exact_return",
      ...(via?.href===target.href && via.locationKey && !["number","heichal"].includes(target.lens) ? {sodScrollEntry:via.locationKey} : {}),
      ...(ROYAL_SHELL_PREVIEW && target.dimensions?.viewEntry ? {sodViewEntry:target.dimensions.viewEntry} : {}) } });
  }, [context, currentHref, navigate, research, surface]);

  const closeTransient = useCallback(() => {
    if (transient?.kind === TRANSIENT.NEWSLETTER) dismissGuestNewsletterInvite2029();
    // A report opened from "האזור האישי שלי" returns to it when it closes (ZURIEL 11.11), the same panel, not the page behind it.
    setTransient(transient?.kind === TRANSIENT.ISSUE && transient.payload?.returnToWorkspace === true ? { kind: TRANSIENT.WORKSPACE, payload: null } : null);
    requestAnimationFrame(() => returnFocusRef.current?.focus?.());
  }, [transient?.kind]);

  const closeGate=React.useRef(null);
  const closeMobileNav = useCallback((restoreFocus = true) => {
    if(restoreFocus && closeGate.current?.(()=>{setNavOpen(false);requestAnimationFrame(()=>mobileMenuRef.current?.focus?.())}))return;
    setNavOpen(false);
    if (restoreFocus) requestAnimationFrame(() => mobileMenuRef.current?.focus?.());
  }, []);

  const openTransient = useCallback((kind, payload = null) => {
    if (kind === TRANSIENT.CONTEXT && hereLocked) return;
    // Switching an existing sheet must keep its persistent entry as the return
    // target; an inner tab/search button disappears when that sheet changes.
    if (!document.activeElement?.closest?.(".sod29-frame-panel")) {
      returnFocusRef.current = navOpen ? (mobileMenuRef.current || document.activeElement) : document.activeElement;
    }
    if ([TRANSIENT.COMMAND, TRANSIENT.SEARCH, TRANSIENT.ACTION, TRANSIENT.CAPABILITY, TRANSIENT.INSPECT, TRANSIENT.CONTEXT, TRANSIENT.MORE, TRANSIENT.TOOLS, TRANSIENT.RAZIEL, TRANSIENT.RAZIEL_LOCKED].includes(kind)) {
      completeSurfaceEntry(kind === TRANSIENT.CAPABILITY ? (payload?.capability || "capability") : kind);
    }
    setTransient({ kind, payload });
    setNavOpen(false);
  }, [navOpen, completeSurfaceEntry, hereLocked]);

  // ZURIEL 15.11: restore the existing guest invitation (30 s of reading). ZURIEL 29.11: never on a Post (any address form):
  // a Post shows its content at once; the window opens there only from the reader's own "עדכונים" entry.
  useGuestNewsletterInvite2029({
    eligible: GUEST_NEWSLETTER_ASKS && !authLoading && !user && surface !== "post" && guestNewsletterRoute2029(location.pathname),
    blocked: Boolean(transient) || navOpen,
    routeKey: location.pathname,
    onOpen: () => { loadGuestNewsletterInvite2029().then(() => openTransient(TRANSIENT.NEWSLETTER), () => openTransient(TRANSIENT.NEWSLETTER)); },
  });
  useEffect(() => {
    if (authLoading || user) setTransient(current => current?.kind === TRANSIENT.NEWSLETTER ? null : current);
  }, [authLoading, user?.id]);

  // "גימטריה" in the World opens the same calculator as the bottom bar. "דף המספר" in the menu asks for a number, which the calculator
  // does not take, so it keeps the number window; what is typed there opens the same calculator.
  const calculator = useRef(null);
  const openCommand = useCallback(() => calculator.current ? calculator.current() : openTransient(TRANSIENT.COMMAND), [openTransient]);
  // Keep the existing numeric entry used by World/menu callers; only global
  // site search and its keyboard shortcut use the new content projection.
  const openSiteSearch = useCallback(() => openTransient(TRANSIENT.SEARCH), [openTransient]);
  const handleGlobalNavAction = useCallback((action) => {
    if (action === "workspace") openTransient(TRANSIENT.WORKSPACE);
    if (action === "number-search") openTransient(TRANSIENT.COMMAND);
  }, [openTransient]);

  const openAction = useCallback((subject = null) => openTransient(TRANSIENT.ACTION, { subject: normalizeTarget(subject) }), [openTransient]);
  const openCapability = useCallback((capability, subject = null, payload = {}) => {
    const key = String(capability || "").trim();
    if (!key) return;
    openTransient(TRANSIENT.CAPABILITY, { ...payload, capability: key, subject: normalizeTarget(subject) });
  }, [openTransient]);
  const openInspect = useCallback((subject = null) => openTransient(TRANSIENT.INSPECT, { subject: normalizeTarget(subject) }), [openTransient]);
  const openNumber = useCallback((subject = null) => {
    const normalized = normalizeTarget(subject);
    if (
      normalized?.expression
      && normalized?.method
      && Number.isSafeInteger(normalized?.resultValue)
    ) {
      const resultValue = normalized.resultValue;
      const currentSelection = context?.selection || null;
      const sameSelection = Boolean(
        currentSelection?.entityId
        && String(currentSelection?.expression || "").trim() === normalized.expression
        && String(currentSelection?.method || "").trim() === normalized.method
        && Number(currentSelection?.resultValue) === resultValue
        && (!normalized.locator || currentSelection?.locator === normalized.locator)
      );
      research.updateResearchContext?.({
        subject: {
          id: String(resultValue),
          type: "number",
          label: String(resultValue),
          href: `${NUMBER_PAGE_BASE}/${resultValue}`,
        },
        selection: {
          entityId: sameSelection ? currentSelection.entityId : normalized.id,
          entityType: sameSelection ? (currentSelection.entityType || "gematria_expression") : "gematria_expression",
          locator: normalized.locator || currentSelection?.locator || null,
          expression: normalized.expression,
          method: normalized.method,
          resultValue,
        },
        lens: "gematria",
      });
    }
    openCapability("number", normalized || subject);
  }, [openCapability, research, context?.selection]);
  const openAttention = useCallback(() => openTransient(TRANSIENT.ATTENTION), [openTransient]);
  const openTools = useCallback(() => openTransient(TRANSIENT.TOOLS, { subject: normalizeTarget(activeTarget) }), [openTransient, activeTarget]);
  const openMore = useCallback(() => openTransient(TRANSIENT.MORE, { subject: normalizeTarget(activeTarget) }), [openTransient, activeTarget]);
  const openShare = useCallback(() => openTransient(TRANSIENT.MORE, { shareOnly: true }), [openTransient]);
  const openPalace = useCallback(() => openTransient(TRANSIENT.MORE,{palace:true}),[openTransient]);
  const royalShell = ROYAL_SHELL_PREVIEW;

  // One share window (ZURIEL 19.11.2026): a page's share button sends what it shares ("sod29:share", src/lib/share/barShare2029.js) and the bar opens it.
  useEffect(() => {
    const take = (event) => { if (!event.detail?.url) return; event.preventDefault(); openTransient(TRANSIENT.MORE, { shareOnly: true, item: event.detail }); };
    const mark = (on) => document.documentElement.toggleAttribute("data-share-bar", on); // ShareActions watches this attribute
    window.addEventListener("sod29:share", take); mark(true);
    return () => { window.removeEventListener("sod29:share", take); mark(false); };
  }, [openTransient]);
  const hall = OWNER_HALL && royalShell && location.pathname === "/" && new URLSearchParams(location.search).get("royal-room")==="heichal"
    || (royalShell && surface==="heichal");
  const fromNumber = royalShell && surface==="number" && pageContext?.dimensions?.expressionFocusExplicit;
  const rooms = fromNumber ? homeNav.map(item=>item.to==="/world" ? {...item,to:"/world?focus=context"} : item) : homeNav;
  const treeControl = {branch,choose,labFrom:fromNumber ? viewEntry : null,rooms:[...rooms,...directNav]};
  const openGimatria = () => {
    if (royalShell && !numberLocked) {
      openCapability("number",activeTarget,{ quick:true, seed:pageContext?.selection?.expression || activeTarget?.expression || (hall ? context?.selection?.expression : "") || "", method:pageContext?.selection?.method || (hall ? context?.selection?.method : "") });
      return;
    }
    setTransient(null);
    if (activeTarget?.expression && activeTarget?.method && Number.isSafeInteger(activeTarget?.resultValue)) { openNumber(activeTarget); return; }
    const value = researchContextNumber(surfaceFocus?.number ?? (activeTarget?.type === "number" ? activeTarget.id : null));
    openNumber(value != null ? { id: String(value), type: "number", label: String(value) } : activeTarget);
  };
  calculator.current = royalShell && !numberLocked ? openGimatria : null;
  const openRaziel = useCallback((payload = null) => {
    if (razielLocked) {
      openTransient(TRANSIENT.RAZIEL_LOCKED);
      return;
    }
    const boundedPayload = payload?.numberCoreFocus || payload?.razielMicroIntent || payload?.readingFocus || payload?.elsSurfaceContext || payload?.razielRouteAction
      ? payload
      : null;
    openTransient(TRANSIENT.RAZIEL, boundedPayload);
  }, [openTransient, razielLocked]);
  const openWorkspace = useCallback(() => openTransient(TRANSIENT.WORKSPACE), [openTransient]);
  // With something addressed to the person the picture goes straight to it (the unread mark sets data-attention-href): messages first, else notifications.
  const openPersonal = useCallback((event) => { const to = event?.currentTarget?.dataset?.attentionHref; if (to) navigate(to); else openWorkspace(); }, [navigate, openWorkspace]);
  const openPrivateHints = useCallback(() => {
    if (!user) { openWorkspace(); return; }
    if (journeyLocked) return;
    const params = new URLSearchParams({ focus: "hints" });
    go(`/2029/journey?${params.toString()}`, {
      preserve: false,
      state: { sodReturnTo2029: currentHref },
    });
  }, [currentHref, go, journeyLocked, openWorkspace, user]);
  const openIssueReport = useCallback((payload = null) => openTransient(TRANSIENT.ISSUE, {
    capability: payload?.capability || null, concept: payload?.concept || null,
    learnStage: payload?.learnStage || null, actionTried: payload?.actionTried || null,
    initialText: typeof payload?.initialText === "string" ? payload.initialText : "",
    returnToWorkspace: payload?.returnToWorkspace === true,
    sourceHref: contactSourceHref(location),
  }), [openTransient, location.pathname, location.search]);
  const closeRaziel = useCallback(() => { if ([TRANSIENT.RAZIEL, TRANSIENT.RAZIEL_LOCKED].includes(transient?.kind)) closeTransient(); }, [transient?.kind, closeTransient]);
  const closeWorkspace = useCallback(() => { if (transient?.kind === TRANSIENT.WORKSPACE) closeTransient(); }, [transient?.kind, closeTransient]);

  useEffect(() => {
    const onKeyDown = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        openSiteSearch();
      }
      if (event.key === "Escape") {
        if (transient) { event.preventDefault(); closeTransient(); }
        else if (navOpen) { event.preventDefault(); closeMobileNav(true); }
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [openSiteSearch, closeTransient, closeMobileNav, transient, navOpen]);

  useEffect(() => {
    if (!transient || !panelRef.current) return undefined;
    const panel = panelRef.current;
    // A contextual sidecar and its canonical dock form one keyboard scope.
    // Background page controls stay outside; global actions remain usable.
    const dock = transient?.kind === TRANSIENT.NEWSLETTER ? null : panel.closest(".sod29-root")?.querySelector(".sod29-command-island") || document.querySelector(".sod29-command-island");
    return bindFocusScope(panel, dock);
  }, [transient?.kind]);

  useEffect(() => {
    if (!navOpen || !navRef.current) return undefined;
    return bindFocusScope(navRef.current);
  }, [navOpen]);

  useEffect(() => {
    const readSelection = () => {
      const selection = window.getSelection?.();
      const text = selection?.toString?.() || "";
      const node = selection?.anchorNode?.nodeType === 3 ? selection.anchorNode.parentElement : selection?.anchorNode;
      const insideMain = node?.closest?.(".sod29-main");
      const editing = node?.closest?.("input,textarea,[contenteditable='true']");
      if (!insideMain || editing) { setEphemeralSelection(null); return; }
      setEphemeralSelection(targetFromSelectedText(text));
    };
    document.addEventListener("selectionchange", readSelection);
    return () => document.removeEventListener("selectionchange", readSelection);
  }, []);

  useEffect(() => {
    setTransient(null);
    setNavOpen(false);
    setEphemeralSelection(null);
  }, [location.pathname, location.search]);

  // Only the matching history entry may reopen its own calculator overlay.
  const restoredDrawer = useRef(null);
  useEffect(()=>{
    if(!ROYAL_SHELL_PREVIEW || numberFeature.loading || numberLocked || restoredDrawer.current===location.key)return;
    restoredDrawer.current=location.key;
    const point=research.viewReturn?.read("calculator-drawer",viewEntry);
    if(!point?.quick)return;
    openCapability("number",null,{quick:true,seed:point.t,method:point.m,point});
  },[viewEntry,location.key,numberFeature.loading,numberLocked,openCapability,research.viewReturn]);

  const inspectTarget = useMemo(() => {
    const payloadTarget = normalizeTarget(transient?.payload?.subject, "requested");
    return payloadTarget || activeTarget;
  }, [transient?.payload?.subject, activeTarget]);

  const setResearchFocus = useCallback((target) => {
    const normalized = normalizeTarget(target);
    if (!normalized) return;
    research.setResearchContext?.({
      subject: {
        id: normalized.id,
        type: normalized.type,
        label: normalized.label,
        href: normalized.href || currentHref,
      },
      selection: {
        entityId: normalized.id,
        entityType: normalized.type,
        locator: normalized.locator || null,
      },
      lens: context?.lens || null,
      locale,
      returnTo: context?.returnTo || null,
    });
    setEphemeralSelection(null);
    closeTransient();
  }, [research, currentHref, context?.lens, context?.returnTo, locale, closeTransient]);

  const entityFromTarget = useCallback((target) => {
    const normalized = normalizeTarget(target);
    if (!normalized) return null;
    return makeEntity({
      type: normalized.type,
      title: normalized.label,
      ref: normalized.id,
      link: normalized.href || currentHref,
      metadata: { source: "system-frame-2029", temporary_selection: normalized.source === "selection" },
    });
  }, [currentHref]);

  // Explicit capabilities, honest result: the boolean is the provider's own commit result.
  const addToResearch = useCallback((target) => {
    const entity = entityFromTarget(target);
    return entity && research.addToResearch ? Boolean(research.addToResearch(entity)) : false;
  }, [research, entityFromTarget]);

  const saveToLibrary = useCallback((target) => {
    const entity = entityFromTarget(target);
    return entity && research.saveItem ? Boolean(research.saveItem(entity)) : false;
  }, [research, entityFromTarget]);

  const submitCommand = useCallback((event) => {
    event?.preventDefault?.();
    const target = targetFromSelectedText(commandQuery);
    if (!target) return;
    setEphemeralSelection(target);
    setCommandQuery("");
    openCapability("number", target, { source: "command" });
  }, [commandQuery, openCapability]);

  const hallAdmitted = !heichalLocked && heichalFeature.allowed;
  // The Home front shows what a visitor can open: an administrator's bypass never adds a door there. null = the switch is still being read.
  if (ROYAL_SHELL_PREVIEW && !heichalFeature.loading) hallSeen = heichalFeature.publicState === "open";
  const hallPublic = hallSeen; // the last reading of this visit, so a page change never holds and then drops the place of the gates
  const shellApi = useMemo(() => ({
    hallAdmitted,
    hallPublic,
    openPalace: royalShell ? openPalace : undefined,
    experience,
    openCommand,
    openAction,
    openCapability,
    openInspect,
    openNumber,
    openAttention,
    openTools,
    openRaziel,
    razielLocked,
    closeRaziel,
    openWorkspace,
    openIssueReport,
    closeWorkspace,
    closeTransient,
    go,
    returnExact, rememberDeparture,
    registerOrientationHost: setOrientationHost,
    registerSelectedItemActions,
  }), [hallAdmitted, hallPublic, royalShell, openPalace, registerSelectedItemActions, experience, openCommand, openAction, openCapability, openInspect, openNumber, openAttention, openTools, openRaziel, razielLocked, closeRaziel, openWorkspace, openIssueReport, closeWorkspace, closeTransient, go, returnExact, rememberDeparture]);

  const shellStyle = useMemo(() => ({
    "--s29-page": palette.pageBg,
    "--s29-panel": palette.card,
    "--s29-panel-soft": palette.cardSoft,
    "--s29-panel-grad": palette.cardGrad,
    "--s29-frame": palette.frame || palette.card,
    "--s29-frame-soft": palette.frameSoft || palette.cardSoft,
    "--s29-line": palette.border,
    "--s29-line-strong": palette.borderStrong,
    "--s29-accent": palette.accent,
    "--s29-accent-text": palette.accentText,
    "--s29-accent-secondary": palette.accentSecondary,
    "--s29-discovery": palette.accentDiscovery,
    "--s29-focus-ring": palette.focusRing,
    "--s29-warm-accent": palette.warmAccent,
    "--s29-brand-sapphire": palette.brandSapphire,
    "--s29-brand-gold": palette.brandGold,
    "--s29-brand-glow": palette.brandGlow,
    "--s29-hero": palette.heroNum,
    "--s29-ink": palette.ink,
    "--s29-muted": palette.inkSoft,
    "--s29-glow": palette.glow,
    "--s29-on-accent": palette.onAccent,
    "--s29-accent-btn": palette.accentBtn,
    "--s29-on-accent-btn": palette.onAccentBtn,
    "--s29-radius": `${RADIUS.xl}px`,
    "--s29-control-min": `${LAYOUT.controlMinHeight}px`,
    "--s29-header-height": `${LAYOUT.headerHeight}px`,
    "--s29-surface-map-gap": `${LAYOUT.surfaceMapGap}px`,
    "--s29-surface-map-top": `${LAYOUT.headerHeight + LAYOUT.surfaceMapGap}px`,
    "--s29-surface-map-clearance": `${LAYOUT.headerHeight + LAYOUT.surfaceMapGap + LAYOUT.surfaceMapEstimatedHeight + 12}px`,
    "--s29-font-ui": TYPEFACE.ui,
    "--s29-font-body": TYPEFACE.body,
    "--s29-font-display": TYPEFACE.display,
    "--s29-font-numeric": TYPEFACE.numeric,
    "--s29-type-micro": `${TYPE_SCALE_V2.micro.fontSize}px`,
    "--s29-type-ui": `${TYPE_SCALE_V2.ui.fontSize}px`,
    "--s29-type-small": `${TYPE_SCALE_V2.small.fontSize}px`,
    "--s29-type-body": `${TYPE_SCALE_V2.body.fontSize}px`,
    "--s29-type-lead": `${TYPE_SCALE_V2.lead.fontSize}px`,
    "--s29-type-title": `${TYPE_SCALE_V2.title.fontSize}px`,
    "--s29-type-display": `${TYPE_SCALE_V2.display.fontSize}px`,
    "--s29-motion": `${typeof experience.motion.timing.duration === "number" ? experience.motion.timing.duration : experience.motion.timing.duration.normal}ms`,
    "--s29-raziel-blue": RAZIEL_PRESENCE.blue,
    "--s29-raziel-indigo": RAZIEL_PRESENCE.indigo,
    "--s29-raziel-violet": RAZIEL_PRESENCE.violet,
    "--s29-raziel-glow": RAZIEL_PRESENCE.glow,
    "--s29-raziel-cycle": `${RAZIEL_PRESENCE.cycleMs}ms`,
    fontFamily: TYPEFACE.body,
  }), [palette, experience.motion.timing.duration]);

  const transientKind = transient?.kind || null;

  useEffect(() => {
    if ((razielLocked && transientKind === TRANSIENT.RAZIEL) || (hereLocked && transientKind === TRANSIENT.CONTEXT)) setTransient(null);
  }, [razielLocked, hereLocked, transientKind]);
  const numberPageRoute = surface === "number" && /^\/(?:2029\/)?number\/[^/]+\/?$/.test(location.pathname);
  const subjectHref = pageContext?.subject?.href || "";
  const postTrail = surface === "post"
    && pageContext?.subject?.type === "post"
    && subjectHref
    && (subjectHref.split("#")[0] === location.pathname || pageContext?.dimensions?.surfaceContextHref === location.pathname + location.search)
    && Array.isArray(pageContext?.dimensions?.bottomTrail)
      ? pageContext.dimensions.bottomTrail.filter((item) => item?.label).slice(-6)
      : [];
  const configuredTrail = Array.isArray(pageContext?.dimensions?.bottomTrail)
    ? pageContext.dimensions.bottomTrail.filter((item) => item?.label).slice(-6)
    : [];
  const surfaceFocus = pageContext?.dimensions?.surfaceFocus || null;
  const fallbackTrail = [
    pageContext?.subject ? { id: "subject", label: pageContext.subject.label || pageContext.subject.id } : null,
    surfaceFocus?.sectionLabel ? { id: "section", label: surfaceFocus.sectionLabel } : null,
    surfaceFocus?.number != null ? { id: "number", label: String(surfaceFocus.number), active: true } : null,
  ].filter(Boolean);
  // Preserve the closed Number 2029 command-island behavior. Post keeps its stale-pageContext
  // guard; World/Topic may project the active Research Path when the surface supplies one.
  // The Home has the left panel for the administrator only, and only once its map (the sections it renders) is published; for everyone else "כאן" stays locked and the Home keeps its full width.
  const homeMapRail = surface === "home" && isAdmin === true && pageContext?.dimensions?.homeMap === true && (pageContext.dimensions.surfaceSections?.length || 0) >= 2;
  const bottomTrail = surface === "post"
    ? postTrail
    : (surface === "world" || surface === "topic" || homeMapRail)
      ? (configuredTrail.length ? configuredTrail : fallbackTrail)
      : [];
  const unifiedGlobalDock = !toolMode;
  // One expanding bar (preview): "עוד", "שיתוף" and "כאן" open an expansion attached to the bar, one at a time.
  // "עכשיו" and the personal area it holds open from the same bar too (ZURIEL 19.11.2026).
  const barExpansion = transientKind === TRANSIENT.MORE ? (transient?.payload?.shareOnly ? "share" : "more") : transientKind === TRANSIENT.CONTEXT ? "here" : transientKind === TRANSIENT.ATTENTION || transientKind === TRANSIENT.WORKSPACE ? "now" : null;
  const readingSession = useOptionalRazielSession2029();
  const researchTask = research.elsResearchOperation?.task || null;
  const hasActivity = researchTask || readingSession?.currentTurn?.kind === "els_matrix_reading" || readingSession?.thread?.some(row => row.elsMatrixReading) || LAB_SIMULATED_RESEARCH;
  const openActivity = kind => kind === "els_matrix_reading" ? openRaziel() : openWorkspace();
  const expansionActivity = hasActivity ? <React.Suspense fallback={null}><ResearchActivity2029 placement="panel" task={researchTask} lab={LAB_SIMULATED_RESEARCH} onOpen={openActivity} /></React.Suspense> : null;
  const showBottomTrail = !toolMode && !activeToolDock && bottomTrail.length > 0;
  // Thin reading progress: only from real surfaceSections + activeSectionId on Post/Topic (no percent, no invented marks).
  const progressSections = (surface === "post" || surface === "topic" || (surface === "home" && isAdmin === true)) && Array.isArray(pageContext?.dimensions?.surfaceSections)
    ? pageContext.dimensions.surfaceSections.filter((item) => item?.id && item?.label) : [];
  const progressIndex = progressSections.findIndex((item) => item.id === pageContext?.dimensions?.activeSectionId);
  const readingProgress = showBottomTrail && progressSections.length >= 2 && progressIndex >= 0
    ? { ids: progressSections.map((item) => item.id), index: progressIndex + 1, total: progressSections.length, label: progressSections[progressIndex].label }
    : null;
  // ELS owns its on-demand matrix inspector; avoid a second permanent pageContext column.
  const compass = royalShell && (!contextLocked || hereOpen) ? {
    review:reviewHere, view:hereOpen, returns, go, currentLabel, currentHref, surface, rose:<Rose/>,
    entry:viewEntry, numberAvailable:!numberFeature.loading && !numberFeature.blocked,
    onNumber:subject => openCapability("number",subject),
    outline:hereOpen && postNavigationSource ? <PublicPostNavigation2029 source={postNavigationSource} panel={OutlineBody} activeId={pageContext?.dimensions?.activeSectionId} onClose={closeTransient}/> : null,
    target:surfaceFocus || activeTarget, openWorkspace, openInspect, returnExact, journeyLocked, close:closeTransient
  } : null;
  const showContextRail = (surface !== "home" || homeMapRail || (reviewHere && pageContext?.lens === "heichal")) && surface !== "control" && surface !== "els" && surface !== "community"
    && Boolean(activeTarget || pageContext?.subject);
  const shareHref = framePublicShareHref(location, typeof document === "undefined" ? null : document.querySelector('link[rel="canonical"]')?.href);
  // S4: the open panel is reported to the nav measurement once it is loaded (visits.js loads it after the first page is measured); no import here, so the frame does not grow.
  useEffect(() => { globalThis.sodPanelNav?.(transient?.kind); }, [transient?.kind]);
  const renderTransient = (QuickCalculator) => {
    if (!transientKind) return null;
    const common = { panelRef, onClose: closeTransient };
    if (transientKind === TRANSIENT.NEWSLETTER) return <PanelShell {...common} symbol="mail" panelKind="newsletter" icon="✉" kicker="עדכוני האתר" title="הצטרפו לעדכונים"><GuestNewsletterInvite2029 onClose={closeTransient} /></PanelShell>;
    if (transientKind === TRANSIENT.SEARCH) return <PanelShell {...common} symbol="search" icon="⌕" kicker="תוכן האתר" title="חיפוש באתר"><SiteSearch2029 locale={experience.locale} royal={royalShell} query={siteSearchQuery} setQuery={setSiteSearchQuery} go={go} /></PanelShell>;
    if (transientKind === TRANSIENT.COMMAND) return <PanelShell {...common} symbol="number" icon="123" kicker="גימטריה" title="מספר / ביטוי"><CommandProjection query={commandQuery} setQuery={setCommandQuery} onSubmit={submitCommand} onClose={closeTransient} /></PanelShell>;
    if (transientKind === TRANSIENT.ACTION && actionsFeature.blocked) return <PanelShell {...common} symbol="action" icon="◎" kicker="פעולות" title="פעולות"><button className="sod29-action" type="button" onClick={openMore}>חזרה לעוד</button><FeatureClosedNotice2029 state={actionsFeature} title="פעולות" compact /></PanelShell>;
    if (transientKind === TRANSIENT.ACTION) return <PanelShell {...common} symbol="action" icon="◎" kicker="פעולות" title={`פעולה · ${contextDisplayTitle(pageContext, inspectTarget) || "ההקשר הנוכחי"}`}><button className="sod29-action" type="button" onClick={openMore}>חזרה לעוד</button><ActionProjection FrameState={FrameState} elsState={elsFeature} surface={surface} target={inspectTarget} context={pageContext} onInspect={openInspect} onCapability={openCapability} onRaziel={openRaziel} razielLocked={razielLocked} go={go} /></PanelShell>;
    if (transientKind === TRANSIENT.CAPABILITY) {
      const capability = transient?.payload?.capability || null;
      if (capability === "number" && numberLocked) return <PanelShell {...common} symbol="number" icon="123" kicker="מספר" title="כלי המספר"><FrameState kind="gated" title="כלי המספר נעול כרגע">המספר והמקור נשארים בעמוד; הכלי ייפתח כשיהיה זמין.</FrameState></PanelShell>;
      if (capability === "number" && QuickCalculator && !transient.payload?.window) return <PanelShell {...common} symbol="calculator" icon="◇" kicker="גימטריה" title="מחשבון גימטריה">
        <QuickCalculator payload={transient.payload} target={inspectTarget} open={openCapability} />
      </PanelShell>;
      if (capability === "number") return <PanelShell {...common} symbol="number" icon="123" kicker="מספר / גימטריה" title="מספר / ביטוי"><React.Suspense fallback={<div role="status">טוען כלי מספרים…</div>}><NumberDrawer2029 target={inspectTarget} context={pageContext} research={research} go={go} rememberDeparture={ROYAL_SHELL_PREVIEW ? rememberDeparture : undefined} openRaziel={openRaziel} /></React.Suspense></PanelShell>;
      return <PanelShell {...common} icon="◇" kicker="כלי" title={capability || "יכולת"}><FrameState kind="unavailable" title="הכלי עדיין לא מחובר כאן">כשהחיבור יהיה מוכן הוא ייפתח באותה חלונית, בלי להעביר אותך למערכת אחרת.</FrameState></PanelShell>;
    }
    if (transientKind === TRANSIENT.INSPECT) return <PanelShell {...common} icon={inspectTarget?.type === "number" ? "123" : "◎"} kicker="בדיקה" title={contextDisplayTitle(pageContext, inspectTarget) || "בדיקה מהירה"}><React.Suspense fallback={<div role="status">טוען פריט…</div>}><InspectProjection target={inspectTarget} context={pageContext} surface={surface} onSetFocus={setResearchFocus} onSave={saveToLibrary} onAddResearch={addToResearch} isSaved={Boolean(inspectTarget && research.cloudConfirmed === true && (research.saved || []).some((e) => e.id === inspectTarget.id || e.id === `${inspectTarget.type}:${inspectTarget.id}`))} inResearch={Boolean(inspectTarget && (research.cart || []).some((e) => e.id === inspectTarget.id || e.id === `${inspectTarget.type}:${inspectTarget.id}`))} onOpenNumber={openNumber} onNeedHelp={openIssueReport} shareHref={shareHref} /></React.Suspense></PanelShell>;
    if (transientKind === TRANSIENT.CONTEXT && contextLocked && !hereOpen) {
      if (!postNavigationSource) return null;
      return <React.Suspense fallback={null}><PublicPostNavigation2029 source={postNavigationSource} panel={PanelShell}
        {...common} activeId={pageContext?.dimensions?.activeSectionId} /></React.Suspense>;
    }
    if (transientKind === TRANSIENT.CONTEXT) return <PanelShell {...common} activity={expansionActivity} expansion="here" icon={royalShell ? <Rose/> : "✦"} kicker="הקשר" title="כאן · מפת העמוד וההקשר">{!hereOpen && selectedRoyal("here")}{!hereOpen && bottomTrail.length ? <nav className="sod29-sheet-trail" aria-label="מסלול המחקר הנוכחי">{bottomTrail.filter(item => publicContextLabel(item.label)).map((item, i) => <span key={item.id || i}>{i ? " ‹ " : ""}{publicContextLabel(item.label)}</span>)}</nav> : null}<React.Suspense fallback={<span role="status">טוען את מפת העמוד…</span>}><SurfaceContextRail2029 sheet compass={compass}
      surface={surface}
      context={pageContext}
      departure={{ location, currentLabel, go }}
      focus={surfaceFocus || activeTarget}
      onOpenNumber={(target) => openNumber(target || activeTarget)}
      onAskRaziel={razielLocked ? null : () => openRaziel(surfaceFocus?.readingFocus ? { readingFocus: surfaceFocus.readingFocus } : null)}
      onOpenContext={() => openInspect(surfaceFocus || activeTarget)}
      onNavigate={closeTransient}
      onNeedHelp={openIssueReport}
    /></React.Suspense></PanelShell>;
    if (transientKind === TRANSIENT.ATTENTION) return <PanelShell {...common} activity={expansionActivity} panelKind="now" expansion="now" icon="◉" kicker="פרסומי האתר" title="עכשיו">{royalShell && window.RoyalTreeNow337?.()}{storyStage >= 1 && !worldLocked ? <React.Suspense fallback={null}><OrGeulaStory2029 feed={feed} entry="now" onOpen={go} /></React.Suspense> : null}<NowTabs2029 task={researchTask} onWorld={openAttention} onMe={openWorkspace} onRaziel={() => openRaziel()} razielLocked={razielLocked} />{transient?.payload?.ribbonDetail ? <LivingRibbonDetail2029 detail={transient.payload.ribbonDetail} onOpen={go} feed={feed} /> : corePublicViewer ? worldLocked
      ? <FrameState kind="gated" title="העולם ייפתח בהמשך">כעת אפשר לקרוא פוסטים, לחקור ELS ולהשתמש במחשבון הגימטריה.</FrameState>
      : <FrameState title="העולם פתוח"><Link to="/world" onClick={closeTransient}>למקורות ולחיבורים בעולם ←</Link></FrameState>
      : <AttentionProjection context={pageContext} onWorkspace={() => openTransient(TRANSIENT.WORKSPACE)} onOpen={go} feed={feed} timeMode={recordTimeMode} />}</PanelShell>;
    if (transientKind === TRANSIENT.MORE) {
      const shareOnly = Boolean(transient?.payload?.shareOnly);
      const contextTitle = inspectTarget ? (contextDisplayTitle(pageContext, inspectTarget) || publicContextLabel(inspectTarget.label) || entityTypeNounHe(inspectTarget.type)) : "";
      return <PanelShell key={transient?.payload?.palace ? "display" : "more"} {...common} activity={transient?.payload?.palace ? null : expansionActivity} panelKind={transient?.payload?.palace ? "display" : "more"} symbol={shareOnly ? "share" : "kingdom"} expansion={shareOnly ? "share" : "more"} icon={<NavigationIcon2029 name={shareOnly ? "share" : "kingdom"} />} kicker={transient?.payload?.palace ? "הארמון שלי" : "סוד 1820"} title={transient?.payload?.palace ? "תצוגה ונגישות" : shareOnly ? `שיתוף ${transient?.payload?.item?.label || "העמוד"}` : "עוד"}>
        <MorePanel2029 royal={royalShell} onPalace={openPalace} railPinned={!sidebarCollapsed} onPinRail={toggleRail} palaceOnly={transient?.payload?.palace} shareOnly={shareOnly} context={contextTitle}
          onAction={() => openAction(inspectTarget)} onTools={openTools} onSearch={openSiteSearch}
          actionsBuilding={actionsFeature.blocked} toolsBuilding={toolsFeature.blocked}
          personal={{ signedIn: Boolean(user), name: profile?.display_name || profile?.full_name || user?.user_metadata?.full_name || "", avatar: user ? <UserAvatar2029 user={user} profile={profile} /> : null }}
          onPersonal={openWorkspace}
          onNumber={openGimatria} numberLocked={numberLocked} onShare={openShare} hallReview={OWNER_HALL}
          isAdmin={isAdmin} onDestination={(item) => { setTransient(null); go(item.href); }}
          toolDockReturn={activeToolDock ? () => { setTransient(null); setSystemDockMode(false); } : null}
          share={transient?.payload?.item || (shareHref ? { href: shareHref, type: surface === "post" ? "post" : "page", surface } : null)} />
      </PanelShell>;
    }
    if (transientKind === TRANSIENT.TOOLS && toolsFeature.blocked) return <PanelShell {...common} symbol="tools" icon="◇" kicker="כלים" title="כלים"><button className="sod29-action" type="button" onClick={openMore}>חזרה לעוד</button><FeatureClosedNotice2029 state={toolsFeature} title="כלים" compact /></PanelShell>;
    if (transientKind === TRANSIENT.TOOLS) return <PanelShell {...common} symbol="tools" icon="◇" kicker="כלים" title="כלים"><button className="sod29-action" type="button" onClick={openMore}>חזרה לעוד</button><button className="sod29-action" type="button" onClick={openSiteSearch}>חיפוש באתר</button><ToolsProjection elsState={elsFeature} surface={surface} target={inspectTarget} go={go} onCapability={openCapability} /></PanelShell>;
    if (transientKind === TRANSIENT.RAZIEL_LOCKED) return <PanelShell {...common} icon="◇" kicker="רזיאל" title="רזיאל נעול"><FrameState kind="gated" title="רזיאל נעול זמנית">החיבור לרזיאל ייפתח לאחר השלמת ההגדרה והאימות שלו.</FrameState></PanelShell>;
    if (transientKind === TRANSIENT.RAZIEL) return razielLocked ? null : <PanelShell {...common} panelKind="raziel" icon="●" kicker="רזיאל" title="רזיאל"><RazielProjection target={activeTarget} context={pageContext} numberCoreFocus={transient?.payload?.numberCoreFocus || null} microIntent={transient?.payload?.razielMicroIntent || null} readingFocus={transient?.payload?.readingFocus || null} elsSurfaceContext={transient?.payload?.elsSurfaceContext || null} razielRouteAction={transient?.payload?.razielRouteAction || null} onSignup={openWorkspace} /></PanelShell>;
    if (transientKind === TRANSIENT.ISSUE) return <PanelShell {...common} symbol="issue" icon="!" kicker="דיווח / קשר" title="דווחו על בעיה"><ContactGateway
      pathname={location.pathname}
      sourceHref={transient?.payload?.sourceHref || null}
      surface={surface}
      capability={transient?.payload?.capability || null}
      concept={transient?.payload?.concept || null}
      learnStage={transient?.payload?.learnStage || null}
      actionTried={transient?.payload?.actionTried || null}
      initialText={transient?.payload?.initialText || ""}
      locale={locale}
      onDone={closeTransient}
      onOpenPrivateHints={journeyLocked ? null : openPrivateHints}
    /></PanelShell>;
    return <PanelShell {...common} symbol="personal" activity={expansionActivity} panelKind="workspace" expansion="now" icon="◎" kicker="אישי" title="האזור האישי שלי"><WorkspaceProjection key={authLoading ? "auth-loading" : user?.id || "guest"}
      context={context}
      go={go}
      onRaziel={openRaziel}
      onOpenPrivateHints={openPrivateHints}
      journeyLocked={journeyLocked}
      elsLocked={elsFeature.loading || elsFeature.blocked}
      razielLocked={razielLocked}
      research={research}
      onInspect={openInspect}
      onOpenNumber={openNumber}
      pathResume={research.pathResume}
      onSavePath={() => research.saveCurrentResearchPath?.({ href: currentHref, label: currentLabel, surface })}
      onResumePath={(pathId) => research.resumeResearchPath?.(pathId)}
    /></PanelShell>;
  };

  const resolvedIntroVariant = introVariant === "none" ? "none" : introVariant === "full" ? "full" : "compact";
  const hasRoyalIntro = resolvedIntroVariant !== "none" && Boolean(eyebrow || title || description);
  const introHelpTrigger = <button type="button" className="sod29-action" style={{ position: "absolute", top: 14, insetInlineEnd: 16, zIndex: 5, background: "none", border: 0, boxShadow: "none", padding: "0 6px", fontSize: "var(--s29-type-micro,14px)", minHeight: 44 }} disabled={introHelpOpened} aria-expanded="false" onClick={() => setIntroHelpRoute(location.key)}>{introHelpOpened ? "טוען הסבר…" : "? מה זה?"}</button>;
  // The World keeps its own opening, help included (paused by the owner, 26.12.2026); a page that writes its own name gives the seat there.
  const helpAtName = contentHeading ? Boolean(orientationHost) : !/^\/(2029\/)?world(\/|$)/.test(location.pathname);
  const roomHelp = room => <LearnMark2029 ring scope={LEARN_SCOPE.SURFACE} label={title || currentLabel} onOpen={expandOrientation}>
    <React.Suspense fallback={<p role="status">טוען הסבר…</p>}><RoomHelp {...{ room, surface, title: title || currentLabel, description, orientationCopy }} /></React.Suspense>
  </LearnMark2029>;
  const introIcon = { post: "posts", topic: "graph", control: "tools", "beit-midrash": "study" }[surface] || surface;
  const renderFrame = (motion={}, {QuickCalculator,RoyalShellBar2029, Wings, GateMark, HomeCrownLight, FocusLine}={}) => (
    <ShellContext.Provider value={shellApi}>
    <SystemFeedContext2029.Provider value={feed}>
    <SystemToolDockContext2029.Provider value={registerToolDock}>
      <div
        className={`sod29-root closed-shell native-frame surface-${surface}${calmBottomChrome ? " calm-bottom-chrome" : ""}${numberPageRoute ? " number-page-route" : ""}${sidebarCollapsed && !railPeek ? " sidebar-collapsed" : ""}${railPeek ? " rail-peek" : ""}${activeToolDock ? " has-tool-dock" : ""}${royalShell ? " royal-shell" : ""}`}
        {...motion.attributes}
        dir={direction}
        style={shellStyle}
        data-experience-context={experience.version}
        data-frame-experience-surface={experience.surface}
        data-frame-experience-question={experience.experience.question}
        data-frame-experience-environment={experience.experience.environmentRole}
        data-frame-experience-spatial={experience.spatial.effectiveLevel}
        data-frame-experience-locale={experience.locale}
        data-frame-reduced-motion={String(experience.motion.reduced || !!motion.reduce)}
        data-frame-theme-mode={palette.mode}
        data-frame-theme-preset={palette.preset || palette.mode}
      >
        {royalShell && <Wings quality={motion.quality} scene={motion.scene} motion={motion.backdrop} />}
        <div className="sod29-ambient-field" aria-hidden="true"><i /><i /><i /></div>

        <button className="sod29-logo-toggle" type="button" onClick={toggleRail} aria-expanded={!sidebarCollapsed} aria-controls="sod29-desktop-navigation" aria-label={sidebarCollapsed ? "פתח את סרגל הניווט" : "סגור את סרגל הניווט"} title={sidebarCollapsed ? "פתח את סרגל הניווט" : "סגור את סרגל הניווט"}>
          {!narrow && <DiscoveryGateMark2029 open={!sidebarCollapsed} />}
        </button>

        <aside id="sod29-desktop-navigation" className="sod29-sidebar" aria-label="ניווט SOD1820" data-rail-state={railPeek ? "peek" : sidebarCollapsed ? "slim" : "open"}
          onMouseEnter={() => peekRail(true, 180)} onMouseLeave={() => peekRail(false, 260)} onFocus={() => peekRail(true, 0)}
          onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) peekRail(false, 0); }} onKeyDown={(event) => { if (event.key === "Escape") peekRail(false, 0); }}>
          {(surface !== "home" || (!narrow && railReady)) && <>
            <nav className="sod29-nav" aria-label="יעדים וכלי מחקר">
              <FrameNavigation treeControl={treeControl} home={rooms} direct={directNav} expanded={!sidebarCollapsed || railPeek} preserveReturnFor={preserveReturnFor} onAction={handleGlobalNavAction} />
            </nav>
            <div className="sod29-rail-foot">
            <div className="sod29-rail-utilities" aria-label="פעולות נוספות">
              <button type="button" onClick={returnExact} disabled={ROYAL_SHELL_PREVIEW ? !returns.previous : !context?.returnTo?.href} aria-label="חזרה לתחנה הקודמת" title={context?.returnTo?.label || "אין יעד חזרה שמור"}><span aria-hidden="true"><NavigationIcon2029 name="back" /></span><span className="sod29-nav-copy">חזרה לתחנה הקודמת</span></button>
              <button type="button" onClick={openIssueReport} aria-label="דווח על בעיה" title="דווח על בעיה"><span aria-hidden="true"><NavigationIcon2029 name="issue" /></span><span className="sod29-nav-copy">דווח על בעיה</span></button>
            </div>
            <button className="sod29-sidebar-workspace" type="button" onClick={openPersonal} aria-label="האזור האישי שלי" title="האזור האישי שלי"><UserAvatar2029 user={user} profile={profile} size="rail" />{user ? <React.Suspense fallback={null}><PersonalAttentionBadge2029 userId={user.id} /></React.Suspense> : null}<span className="sod29-sidebar-workspace-copy">האזור האישי שלי</span></button>
            <button className="sod29-rail-toggle" type="button" onClick={toggleRail} aria-expanded={!sidebarCollapsed} aria-controls="sod29-desktop-navigation" aria-label={sidebarCollapsed ? openRailLabel : "צמצם את סרגל הניווט"} title={sidebarCollapsed ? openRailLabel : "צמצם את סרגל הניווט"}>
              <span aria-hidden="true">{sidebarCollapsed ? "›" : "‹"}</span><b>{sidebarCollapsed ? (PUBLIC_READING_RELEASE ? "כל המדורים" : "נעץ") : "צמצם"}</b>
            </button>
            </div>
          </>}
        </aside>

        <div className="sod29-main" data-royal-intro={hasRoyalIntro || undefined}>
          <div className="sod29-living-header-stack">
          <header className="sod29-header closed-orientation">
            <div className="sod29-header-leading">
              <button ref={mobileMenuRef} className="sod29-mobile-menu-trigger sod29-gate-trigger" type="button" onClick={() => navOpen ? closeMobileNav(true) : setNavOpen(true)} aria-label={navOpen ? "סגור ניווט" : "פתח ניווט"} aria-expanded={navOpen} aria-controls="sod29-mobile-navigation">
                {narrow && (royalShell ? <GateMark/> : <DiscoveryGateMark2029 open={navOpen} />)}
              </button>
              <div className="sod29-orientation" data-rs-identity={motion.identity} aria-label="איפה אני" title={title || BRAND_LOCKUP_2029.alt}>
                <span>SOD1820</span><i>/</i><b dir={royalShell ? "auto" : undefined}>{motion.hall ? "היכל המחקר" : royalShell && location.pathname.includes("gematria") ? "מחשבון" : royalShell && surface==="number" ? "דף המספר" : title || BRAND_LOCKUP_2029.alt}</b>
                {pageContext?.subject ? <span className="sod29-orientation-context"><i>/</i><span className="sod29-context-name">{contextDisplayTitle(pageContext) || "ההקשר הנוכחי"}</span></span> : null}
                {activeUnitScope ? <span className="sod29-orientation-unit" data-active-unit={activeUnitScope.id}><i>/</i><span className="sod29-orientation-unit-name">{activeUnitScope.label}</span>
                  <button type="button" className="sod29-orientation-back" onClick={backToPostScope} aria-label="חזרה להיקף הפוסט כולו"><NavigationIcon2029 name="back" size={18} /> כל הפוסט</button></span> : null}
              </div>
              <i className="sod29-header-rail" aria-hidden="true" />
            </div>
            <Link to="/2029" state={{ sodEntryArrival: "internal" }} ref={motion.seal} className="sod29-header-crown" onClick={() => preserveReturnFor("/2029")} aria-label="SOD1820 · בית">
              <svg className="sod29-crown-dip" viewBox="0 0 320 64" preserveAspectRatio="none" aria-hidden="true" focusable="false">
                <path className="dip-line" d="M0 0C44 0 70 62 160 62S276 0 320 0" />
              </svg>
              <img
                src={royalShell ? "/brand/2029/canonical-lockup-384.webp" : BRAND_LOCKUP_NAV_2029.src}
                width={BRAND_LOCKUP_NAV_2029.width}
                height={BRAND_LOCKUP_NAV_2029.height}
                alt=""
                decoding="async"
                draggable="false"
                data-brand-asset-state={BRAND_LOCKUP_NAV_2029.state}
              />
              {royalShell && motion.entry && <HomeCrownLight/>}
            </Link>
            <div className="sod29-header-end">
            <i className="sod29-header-rail" aria-hidden="true" />
            <button className="sod29-header-search" type="button" onClick={openSiteSearch} aria-label="חיפוש באתר" aria-haspopup="dialog" aria-expanded={transientKind === TRANSIENT.SEARCH}>
              <span className="sod29-search-mobile-icon" aria-hidden="true">⌕</span>
              <span className="sod29-search-pill-icon" aria-hidden="true">⌕</span>
              <span className="label">חיפוש</span>
              <kbd>⌘K</kbd>
            </button>
            <div className="sod29-header-actions">
              <button className="sod29-header-return" type="button" onClick={returnExact} disabled={ROYAL_SHELL_PREVIEW ? !returns.previous : !context?.returnTo?.href} aria-label="חזרה לתחנה הקודמת" title={context?.returnTo?.label || "אין יעד חזרה שמור"}><span aria-hidden="true"><NavigationIcon2029 name="back" /></span><span className="return-label"> חזרה לתחנה הקודמת</span></button>
              <button type="button" className="sod29-header-issue" onClick={openIssueReport} aria-label="דווח על בעיה"><span aria-hidden="true"><NavigationIcon2029 name="issue" /></span><span className="issue-label"> דווח על בעיה</span></button>
              {royalShell ? <RoyalShellBar2029 onOpenPalace={openPalace} onLeave={preserveReturnFor} /> : <ThemePresetControl2029 compact header />}
              <button type="button" className={`sod29-header-workspace${user ? "" : " is-signed-out"}`} onClick={openPersonal} aria-label={user ? "האזור האישי שלי" : "התחברות לאזור האישי"} title={user ? "האזור האישי שלי" : "התחברות או הרשמה"}><UserAvatar2029 user={user} profile={profile} size="header" />{user ? <React.Suspense fallback={null}><PersonalAttentionBadge2029 userId={user.id} /></React.Suspense> : null}<span className="workspace-label">{user ? accountShortName(user, profile) : "התחברות"}</span></button>
            </div>
            </div>
          </header>
          {surface !== "control" ? <div className={storyRoute ? "sod29-discovery-slot expanded" : "sod29-discovery-slot"} aria-label="העת הזאת" role="region">
            <React.Suspense fallback={null}><DiscoveryTicker2029 key={location.pathname} compact storyRoute={storyRoute} /></React.Suspense>
          </div> : null}
          {LIVING_RIBBON_VISIBLE_2029 ? <React.Suspense fallback={null}><GlobalLivingRibbon2029 /></React.Suspense> : null}
          </div>

          {FocusLine && <FocusLine {...{surface,location,context,pageContext,returnExact,returns,hall}} />}
          {orientationHost ? createPortal(orientationHost.dataset.roomHelp ? roomHelp(orientationHost.dataset.roomHelp) : orientation.mode !== "hidden" && orientation.manifest ? <span className="sod29-entry-orientation-slot is-in-header"><LearnMark2029
              scope={LEARN_SCOPE.SURFACE}
              label={orientationCopy?.label || orientation.manifest.label}
              compact={orientation.mode === "compact"}
              prominent={orientation.mode === "prominent"}
              onOpen={expandOrientation}
              onDismiss={orientation.mode === "prominent" ? dismissOrientation : null}
            >
              <p>{orientationCopy?.body || orientation.manifest.body}</p>
              <p><strong>{experience.experience.question}</strong></p>
            </LearnMark2029></span> : null, orientationHost) : null}

          {user?.id ? <React.Suspense fallback={null}><AccountLinkOffer2029 /></React.Suspense> : null}
          <div className={`sod29-main-stage${showContextRail ? ` has-context-rail${numberPageRoute ? " number-context-only" : ""}` : ""}`}>
            <main className={`sod29-content${wide ? " wide" : ""}`}>
              {surface !== "home" && surface !== "control" && <div className="kg-seat"><React.Suspense fallback={null}><PalaceNav2029 preserveReturnFor={preserveReturnFor} /></React.Suspense></div>}
              {outsideNowStory && transientKind !== TRANSIENT.ATTENTION ? <React.Suspense fallback={null}><OrGeulaStory2029 feed={feed} entry={outsideNowStory} onOpen={go} /></React.Suspense> : null}
              {(hasRoyalIntro || (PUBLIC_READING_RELEASE && !pageOwnsEmblem)) ? (
                <section className="sod29-page-intro r29 r29-hall" data-intro-variant={hasRoyalIntro ? resolvedIntroVariant : "compact"} data-intro-symbol-only={!hasRoyalIntro || undefined} aria-hidden={!hasRoyalIntro || undefined}>
                  {hasRoyalIntro && !helpAtName && (!introHelpOpened ? introHelpTrigger : <React.Suspense fallback={introHelpTrigger}><RoyalIntro2029 key={currentHref} initialOpen surface={surface} title={title} description={description} orientationCopy={orientationCopy} /></React.Suspense>)}
                  <div className="sod29-hero-visual" aria-hidden="true"><span className="sod29-hero-symbol r29-medal">{React.isValidElement(symbol) ? symbol : <NavigationIcon2029 name={introIcon || "home"} />}</span></div>
                  {hasRoyalIntro && <div className="sod29-hero-copy" data-rs-identity={motion.identity}>
                    {eyebrow && eyebrow !== title ? <div className="sod29-eyebrow">{eyebrow}</div> : null}
                    {title && !contentHeading ? <div className={helpAtName ? "room-title" : undefined}><h1 dir={royalShell ? "auto" : undefined} style={{ fontFamily: TYPEFACE.display }}>{title}</h1>{helpAtName ? <span className="room-help-seat">{roomHelp(help)}</span> : null}</div> : null}
                    {description ? <p>{description}</p> : null}
                    <IntroResearchContext2029 context={pageContext || {}} currentHref={currentHref} pageTitle={currentLabel} onReturnExact={returnExact} />
                  </div>}
                </section>
              ) : null}
              {surface === "world" ? selectedRoyal("card") : null}
              {motion.hall && PreviewHall ? <React.Suspense fallback={<div role="status">פותח את ההיכל…</div>}><PreviewHall key={location.key} /></React.Suspense> : children}
            </main>
            {showContextRail && !(hereOpen && narrow) ? <React.Suspense fallback={null}><SurfaceContextRail2029 compass={compass}
              surface={surface}
              context={pageContext}
              departure={{ location, currentLabel, go }}
              focus={surfaceFocus || activeTarget}
              onOpenNumber={(target) => openNumber(target || activeTarget)}
              onAskRaziel={razielLocked ? null : () => openRaziel(surfaceFocus?.readingFocus ? { readingFocus: surfaceFocus.readingFocus } : null)}
              onOpenContext={() => openInspect(surfaceFocus || activeTarget)}
              onOpenSheet={() => openTransient(TRANSIENT.CONTEXT)}
              onNeedHelp={openIssueReport}
              suppressLearn={Boolean(transientKind)}
            /></React.Suspense> : null}
          </div>
          <React.Suspense fallback={null}><Footer2029 /></React.Suspense>
        </div>

        {navOpen ? <>
          <div className="sod29-mobile-drawer-backdrop" onMouseDown={() => closeMobileNav(true)} />
          <aside
            id="sod29-mobile-navigation"
            className="sod29-mobile-drawer"
            ref={navRef}
            role="dialog"
            aria-modal="true"
            aria-label="ניווט SOD1820"
            tabIndex={-1}
          >
            <div className="sod29-mobile-drawer-head">
              <div className="sod29-mobile-drawer-identity"><small>{royalShell ? '✧' : 'SOD1820'}</small><strong>{royalShell ? 'שערי הממלכה' : title || BRAND_LOCKUP_2029.alt}</strong></div>
              <button className="sod29-mobile-close" data-autofocus type="button" onClick={() => closeMobileNav(true)} aria-label="סגור ניווט">
                <span aria-hidden="true">{royalShell ? <NavigationIcon2029 name="back"/> : "×"}</span>
              </button>
            </div>
            <PreviewTransportDisclosure2029 />
            <FrameNavigation treeControl={treeControl} home={rooms} direct={directNav} expanded preserveReturnFor={preserveReturnFor} onNavigate={() => closeMobileNav(false)} onAction={handleGlobalNavAction} />
            <section className="sod29-mobile-theme-section" aria-label="בחירת מראה">
              {royalShell ? <RoyalShellBar2029 inDrawer onOpenPalace={() => { closeMobileNav(false); openPalace(); }} /> : <ThemePresetControl2029 />}
            </section>
            <div className="sod29-mobile-drawer-utilities" aria-label="פעולות כלליות">
              <button className="sod29-sidebar-workspace" type="button" disabled={ROYAL_SHELL_PREVIEW ? !returns.previous : !context?.returnTo?.href} onClick={() => { closeMobileNav(false); returnExact(); }}><span className="sod29-nav-icon"><NavigationIcon2029 name="back" /></span><span>חזרה לתחנה הקודמת</span></button>
              <button className="sod29-sidebar-workspace" type="button" onClick={(event) => { closeMobileNav(false); openPersonal(event); }}><UserAvatar2029 user={user} profile={profile} size="rail" />{user ? <React.Suspense fallback={null}><PersonalAttentionBadge2029 userId={user.id} /></React.Suspense> : null}<span>האזור האישי שלי</span></button>
              <button className="sod29-sidebar-workspace" type="button" onClick={() => { closeMobileNav(false); openIssueReport(); }}><span className="sod29-nav-icon"><NavigationIcon2029 name="issue" /></span><span>דווח על בעיה</span></button>
            </div>
          </aside>
        </> : null}

        {ephemeralSelection && !unifiedGlobalDock ? <button className="sod29-selection-cue" type="button" onClick={() => openAction(ephemeralSelection)}><small>בחרת</small><strong>{ephemeralSelection.label}</strong><span>פעולה</span></button> : null}

        {unifiedGlobalDock ? <div className="sod29-command-island is-unified-bar is-single-command-bar" role="toolbar" aria-label="מסלול המחקר והפעולות הזמינות עכשיו" data-raziel-anchor="center" data-command-mode="global" data-bar-expansion={barExpansion || undefined}>
          {hasActivity && !barExpansion ? <React.Suspense fallback={null}><ResearchActivity2029 task={researchTask} lab={LAB_SIMULATED_RESEARCH} onOpen={openActivity} /></React.Suspense> : null}
          <button type="button" className="sod29-dock-here" disabled={hereLocked && authLoading}
            title={hereOpen ? "כאן · הקשר, מחקר והמסע שלי" : postNavigationSource ? "ניווט ביחידות הפוסט" : contextLocked ? "כאן · לחברים רשומים" : homeMapRail ? "כאן · מפת הבית" : royalShell ? "כאן · הקשר, מחקר והמסע שלי" : "כאן בבנייה · גישת מנהל"}
            onClick={() => barExpansion==="here" ? closeTransient() : hereLocked ? openWorkspace() : openTransient(TRANSIENT.CONTEXT)} aria-expanded={barExpansion === "here"}
            aria-label={hereOpen ? "כאן · הקשר, מחקר והמסע שלי" : postNavigationSource ? "כאן · ניווט ביחידות הפוסט" : contextLocked ? "כאן · לחברים רשומים" : readingProgress ? `כאן · מפת העמוד: חלק ${readingProgress.index} מתוך ${readingProgress.total}` : "כאן · מפת העמוד וההקשר"}
            aria-haspopup="dialog" data-reading-progress={!contextLocked && readingProgress ? `${readingProgress.index}/${readingProgress.total}` : undefined}>
            {royalShell ? <Rose/> : <NavigationIcon2029 name="layers" />}<small>כאן</small>{royalShell || postNavigationSource || homeMapRail ? null : <span className="sod29-construction-badge" aria-hidden="true">בבנייה</span>}
            {!contextLocked && readingProgress ? <span className="sod29-dock-progress" aria-hidden="true">{readingProgress.ids.map((id,i) => <i key={id} className={i < readingProgress.index ? "is-read" : ""} />)}</span> : null}
          </button>
          {/* ZURIEL 17.12.2026 (Design V2 §14.16, canonical_ui_components_law v14 §1): the order is כאן · גימטריה · רזיאל · עכשיו · עוד.
              Gimatria keeps its own lock_number state and the same opener as its tile in "עוד"; share lives in "עוד" and in the content (v8 §1: one canonical share). */}
          <button type="button" className="sod29-dock-gimatria" onClick={openGimatria}
            aria-label={numberLocked ? "גימטריה · נעולה כרגע" : "גימטריה · מספר, ביטוי ושיטות חישוב"}
            aria-expanded={transientKind === TRANSIENT.CAPABILITY && transient?.payload?.capability === "number"} data-lock-state={numberLocked ? "locked" : "open"}><NavigationIcon2029 name="calculator" /><small>גימטריה</small></button>
          <RazielOrb compact active={!razielLocked && transientKind === TRANSIENT.RAZIEL} onClick={openRaziel} locked={razielLocked} />
          <button type="button" onClick={research.elsResearchOperation?.task ? openWorkspace : openAttention} aria-label={research.elsResearchOperation?.task ? `עכשיו · ${research.elsResearchOperation.task.status === "RUNNING" ? "סורק" : "תוצאות"}` : feed.newCount > 0 ? `עכשיו · ${feed.newCount} חדשים` : "עכשיו"} aria-haspopup="dialog" aria-expanded={transientKind === (research.elsResearchOperation?.task ? TRANSIENT.WORKSPACE : TRANSIENT.ATTENTION)}><NavigationIcon2029 name="now" /><small>{research.elsResearchOperation?.task ? research.elsResearchOperation.task.status === "RUNNING" ? "סורק" : "תוצאות" : "עכשיו"}</small>{feed.newCount > 0 ? <span className="sod29-dock-unread" aria-hidden="true">{feed.newCount}</span> : null}</button>
          <button type="button" onClick={openMore} title="עוד · פעולות, כלים, חיפוש ואזור אישי" aria-label="עוד · פעולות, כלים, חיפוש ואזור אישי" aria-haspopup="dialog" aria-expanded={barExpansion === "more"}><NavigationIcon2029 name="tools" /><small>עוד</small></button>
        </div> : <div className="sod29-command-island is-unified-bar" role="toolbar" aria-label="מסלול המחקר והפעולות הזמינות עכשיו" data-raziel-anchor="center" data-command-mode="tool" data-tool-owner={activeToolDock?.surface}>
          {hasActivity && !barExpansion ? <React.Suspense fallback={null}><ResearchActivity2029 task={researchTask} lab={LAB_SIMULATED_RESEARCH} onOpen={openActivity} /></React.Suspense> : null}
          <div className="sod29-bar-zone is-context"><SystemToolDockActions2029 actions={activeToolDock.actions.slice(0, 2)} onInvoke={(action, trigger) => { setTransient(null); action.onSelect(trigger); }} /></div>
          <RazielOrb compact active={!razielLocked && transientKind === TRANSIENT.RAZIEL} onClick={openRaziel} locked={razielLocked} />
          <div className="sod29-bar-zone is-actions"><SystemToolDockActions2029 actions={activeToolDock.actions.slice(2, 4)} onInvoke={(action, trigger) => { setTransient(null); action.onSelect(trigger); }} />
            <button type="button" onClick={() => { if (research.elsResearchOperation?.task) openTransient(TRANSIENT.WORKSPACE); else { setTransient(null); setSystemDockMode(true); } }} aria-label={research.elsResearchOperation?.task ? "פתח מעקב מחקר" : "פעולות המערכת"}><NavigationIcon2029 name="tools" /><small>{research.elsResearchOperation?.task ? research.elsResearchOperation.task.status === "RUNNING" ? "סורק" : "תוצאות" : "מערכת"}</small>{feed.newCount > 0 ? <span className="sod29-dock-unread" aria-hidden="true">{feed.newCount}</span> : null}</button>
          </div>
        </div>}

        {renderTransient(QuickCalculator)}
      </div>
    </SystemToolDockContext2029.Provider>
    </SystemFeedContext2029.Provider>
    </ShellContext.Provider>
  );
  return <Palette2029Provider value={palette}>{Skin ?
    /* No boundary here: until the palace skin arrives the route's own fallback (the opening bar) stays on screen, never a bare line of text. */
      <Skin {...{location,surface,narrow,navOpen,transientKind,closeGate,openNumber}}>{(motion,extras)=>
        <Extras.Provider value={extras}>{renderFrame(motion,extras)}</Extras.Provider>}
      </Skin> : renderFrame()}</Palette2029Provider>;
}

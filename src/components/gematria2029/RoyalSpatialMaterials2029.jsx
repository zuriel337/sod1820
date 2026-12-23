import { useEffect, useMemo } from "react";
import { useThree } from "@react-three/fiber";
import { CanvasTexture, Color, DoubleSide, MeshPhysicalMaterial, PMREMGenerator, SRGBColorSpace } from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { TYPEFACE } from "../../lib/designTokens.js";
import { FALLBACK_COLORS as MISTATER_COLORS, resolveTokenColors as resolveMistaterColors } from "./MistaterScene3D2029.jsx";

export const FALLBACK_COLORS = Object.freeze({...MISTATER_COLORS, gold: "#F9BA3F", sapphire: "#1957D9"});

export function resolveTokenColors(host) {
  const resolved = resolveMistaterColors(host);
  if (!host || typeof getComputedStyle !== "function") return {...FALLBACK_COLORS,...resolved};
  const styles = getComputedStyle(host);
  return {...FALLBACK_COLORS,...resolved,
    gold: styles.getPropertyValue("--s29-brand-gold").trim() || FALLBACK_COLORS.gold,
    sapphire: styles.getPropertyValue("--s29-brand-sapphire").trim() || FALLBACK_COLORS.sapphire};
}

// ---- ROYAL kit (shared by the lab scenes): sapphire + gold physical materials, image-based lighting, badge and halo textures ----
// Every color is derived from the resolved brand tokens (a darker/brighter shade of the SAME token, never a new literal).
const shade = (css, k) => new Color(css).multiplyScalar(k);

// Room-style environment for PBR reflections (gold is a metal: without an environment it renders as flat yellow). Generated once per canvas,
// disposed with it. three's own addon — no @react-three/drei. `tint` (a brand-token color) warms the environment's light panels, so gold reflects
// warm museum light instead of white room light.
export function RoyalEnvironment({ intensity = 0.85, tint = null }) {
  const { gl, scene, invalidate } = useThree();
  useEffect(() => {
    const room = new RoomEnvironment();
    if (tint) {
      const warm = new Color(tint);
      room.traverse((object) => { const color = object.material?.color; if (color && color.r > 1) color.multiply(warm); });
    }
    const pmrem = new PMREMGenerator(gl);
    const target = pmrem.fromScene(room, 0.04);
    scene.environment = target.texture;
    scene.environmentIntensity = intensity;
    invalidate();
    return () => { scene.environment = null; target.dispose(); pmrem.dispose(); room.dispose?.(); };
  }, [gl, scene, intensity, tint, invalidate]);
  return null;
}

// Ornament and lettering are never pick targets: the lab raycasts only the part bodies (a Hebrew glyph extrusion has thousands of triangles, and
// the pointer moves on every frame of a drag). Clicking a letter still selects its part, because the body behind it is hit.
export const noRaycast = () => null;

// A darker / richer shade of a brand-token color (same hue family; lightness scaled, saturation nudged). Never a new literal.
const rich = (css, lightness, saturation = 0) => { const c = new Color(css), hsl = {}; c.getHSL(hsl); return c.setHSL(hsl.h, Math.max(0, Math.min(1, hsl.s + saturation)), Math.min(1, hsl.l * lightness)); };

// state: base (verified, not selected) · on (selected) · hover · off (unverified: shown, dimmed, not counted) · offOn (unverified + selected)
// style "v1": the previous sapphire/gold look (kept for rollback). style "royal": deeper sapphire (gem-like: clearcoat, sheen, ior 1.77) and antique gold.
export function useRoyalMaterials(colors, style = "v1", quality = "rich") {
  const mats = useMemo(() => {
    const sap = colors.sapphire, gold = colors.gold;
    if (style === "royal") {
      // "lite" tier (phones): the same sapphire without the clearcoat and sheen layers — far cheaper per pixel on a mobile GPU
      const lite = quality !== "rich";
      const body = (color, extra = {}) => new MeshPhysicalMaterial({ color, metalness: 0.12, roughness: lite ? 0.3 : 0.18, clearcoat: lite ? 0 : 1, clearcoatRoughness: 0.06, ior: 1.77, sheen: lite ? 0 : 0.6, sheenRoughness: 0.5,
        sheenColor: rich(sap, 1.1, -0.1), envMapIntensity: lite ? 1.0 : 0.85, ...extra });
      const trim = (color, extra = {}) => new MeshPhysicalMaterial({ color, metalness: 1, roughness: 0.32, envMapIntensity: 1.1, side: DoubleSide, emissive: rich(gold, 0.62), emissiveIntensity: 0.13, ...extra });
      const deepSap = rich(sap, 0.42, -0.06), litSap = rich(sap, 0.66, -0.03), antique = rich(gold, 0.74, -0.05);
      return {
        body: { base: body(deepSap), hover: body(rich(sap, 0.54, -0.05), { emissive: new Color(sap), emissiveIntensity: 0.08 }), on: body(litSap, { emissive: new Color(sap), emissiveIntensity: 0.14 }),
          off: body(rich(sap, 0.3, -0.1), { transparent: true, opacity: 0.5 }), offOn: body(rich(sap, 0.5, -0.08), { emissive: new Color(sap), emissiveIntensity: 0.1, transparent: true, opacity: 0.72 }) },
        trim: { base: trim(antique), hover: trim(rich(gold, 0.88, -0.04), { emissiveIntensity: 0.16 }), on: trim(rich(gold, 0.95, 0), { emissiveIntensity: 0.26 }),
          off: trim(rich(gold, 0.42, -0.1), { transparent: true, opacity: 0.55 }), offOn: trim(rich(gold, 0.62, -0.06), { emissiveIntensity: 0.12, transparent: true, opacity: 0.78 }) },
        plinth: new MeshPhysicalMaterial({ color: rich(sap, 0.28, -0.1), metalness: 0, roughness: 0.04, clearcoat: lite ? 0 : 1, clearcoatRoughness: 0.03, ior: 1.5, envMapIntensity: 1.7, transparent: true, opacity: 0.62 }),
      };
    }
    const body = (color, extra = {}) => new MeshPhysicalMaterial({ color, metalness: 0.3, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 1.1, ...extra });
    const trim = (color, extra = {}) => new MeshPhysicalMaterial({ color, metalness: 0.9, roughness: 0.34, envMapIntensity: 1.15, side: DoubleSide, emissive: new Color(gold), emissiveIntensity: 0.24, ...extra });
    const v1 = {
      body: { base: body(shade(sap, 0.55)), on: body(shade(sap, 0.85), { emissive: new Color(sap), emissiveIntensity: 0.2 }), off: body(shade(sap, 0.4), { transparent: true, opacity: 0.5 }),
        offOn: body(shade(sap, 0.7), { emissive: new Color(sap), emissiveIntensity: 0.22, transparent: true, opacity: 0.72 }) },
      trim: { base: trim(new Color(gold)), on: trim(shade(gold, 1.05), { emissiveIntensity: 0.4 }), off: trim(shade(gold, 0.5), { transparent: true, opacity: 0.55 }),
        offOn: trim(shade(gold, 0.75), { emissive: new Color(gold), emissiveIntensity: 0.14, transparent: true, opacity: 0.78 }) },
      plinth: body(shade(sap, 0.1), { metalness: 0.6, roughness: 0.5, clearcoat: 0, envMapIntensity: 0.22 }),
    };
    v1.body.hover = v1.body.base; v1.trim.hover = v1.trim.base; // v1 has no hover state (same material object; disposed once below)
    return v1;
  }, [colors.sapphire, colors.gold, style, quality]);
  useEffect(() => () => {
    const all = new Set([...Object.values(mats.body), ...Object.values(mats.trim), mats.plinth]);
    all.forEach((m) => m.dispose());
  }, [mats]);
  return mats;
}

// A pill-shaped badge (gold hairline on a deep sapphire ground) with centered text; used for "× quantity" tags.
export function useBadgeTexture(text, { color, border, fill, width = 256, height = 96, size = 50 }) {
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = width; canvas.height = height;
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, width, height);
    const r = height / 2 - 4;
    ctx.beginPath();
    ctx.moveTo(4 + r, 4); ctx.lineTo(width - 4 - r, 4); ctx.arc(width - 4 - r, height / 2, r, -Math.PI / 2, Math.PI / 2);
    ctx.lineTo(4 + r, height - 4); ctx.arc(4 + r, height / 2, r, Math.PI / 2, -Math.PI / 2); ctx.closePath();
    ctx.fillStyle = fill; ctx.globalAlpha = 0.92; ctx.fill(); ctx.globalAlpha = 1;
    ctx.lineWidth = 3; ctx.strokeStyle = border; ctx.stroke();
    ctx.fillStyle = color; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.font = `700 ${size}px ${TYPEFACE.ui}`;
    ctx.fillText(text, width / 2, height / 2 + 3);
    const tex = new CanvasTexture(canvas);
    tex.colorSpace = SRGBColorSpace;
    return tex;
  }, [text, color, border, fill, width, height, size]);
  useEffect(() => () => texture.dispose(), [texture]);
  return texture;
}

// Soft radial glow (alpha falloff built from stacked translucent discs, so no rgba literal is needed); additive sprite material.
export function useHaloTexture(color, size = 128) {
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = size; canvas.height = size;
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, size, size);
    ctx.fillStyle = color;
    const steps = 36;
    for (let i = steps; i > 0; i--) { ctx.globalAlpha = 0.045 * (1 - i / (steps + 1)) + 0.004; ctx.beginPath(); ctx.arc(size / 2, size / 2, (size / 2) * (i / steps), 0, Math.PI * 2); ctx.fill(); }
    const tex = new CanvasTexture(canvas);
    tex.colorSpace = SRGBColorSpace;
    return tex;
  }, [color, size]);
  useEffect(() => () => texture.dispose(), [texture]);
  return texture;
}

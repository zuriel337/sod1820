// The five pillars as a real hall. Reached only from the open sheet, after a press; never at the top of a screen and never by itself. Same facts, no new number.
// It uses the lab's own materials and light (RoyalSpatialMaterials2029), draws on demand, and falls back to the drawing when the canvas is lost.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Color, CylinderGeometry, MathUtils } from "three";
import { prefersReducedMotion } from "../../lib/spatial/gpuCapability.js";
import { RoyalEnvironment, resolveTokenColors } from "../gematria2029/RoyalSpatialMaterials2029.jsx";
import { he } from "./gaugeModels2029.js";

const HEIGHT = 3.2, GAP = 1.5;
// The palette's gold on a light ground is a text gold, and it is dark; metal needs the same hue with light in it. The floor is the same sapphire at night.
function metals(tokens) {
  const gold = new Color(tokens.gold), hsl = gold.getHSL({}); if (hsl.l < .5) gold.setHSL(hsl.h, Math.min(.9, hsl.s), .5);
  return { gold, sapphire: new Color(tokens.sapphire), floor: new Color(tokens.sapphire).multiplyScalar(.28) };
}
function fluted(radius, height, flutes = 18) {
  const g = new CylinderGeometry(radius, radius * 1.05, height, flutes * 6, 1), p = g.attributes.position;
  for (let i = 0; i < p.count; i += 1) { const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z); if (r < radius * .5) continue; const k = 1 - .055 * (1 + Math.cos(Math.atan2(z, x) * flutes)) / 2; p.setX(i, x * k); p.setZ(i, z * k); }
  g.computeVertexNormals(); return g;
}
function Pillar({ x, part, colors, calm }) {
  const shaft = useMemo(() => fluted(.46, HEIGHT), []), gold = useRef(null), t = useRef(calm ? 1 : 0), { invalidate } = useThree();
  useEffect(() => () => shaft.dispose(), [shaft]);
  useFrame((_, dt) => { if (t.current >= 1 && gold.current?.userData.set) return; t.current = Math.min(1, t.current + dt * 1.1); const k = Math.max(.004, part * (1 - (1 - t.current) ** 3)); gold.current.scale.y = k; gold.current.position.y = HEIGHT * k / 2; gold.current.userData.set = t.current >= 1; invalidate(); });
  return <group position={[x, 0, 0]}>
    <mesh geometry={shaft} position={[0, HEIGHT / 2, 0]}><meshPhysicalMaterial color={colors.sapphire} transparent opacity={.2} roughness={.3} metalness={.1} clearcoat={1} depthWrite={false} /></mesh>
    <mesh ref={gold}><cylinderGeometry args={[.36, .37, HEIGHT, 40]} /><meshStandardMaterial color={colors.gold} metalness={.8} roughness={.34} emissive={colors.gold} emissiveIntensity={.2} /></mesh>
    {[[-.1, .62], [-.24, .74], [HEIGHT + .09, .6], [HEIGHT + .23, .74]].map(([y, r]) => <mesh key={y} position={[0, y, 0]}><cylinderGeometry args={[r, r, .15, 48]} /><meshStandardMaterial color={colors.gold} metalness={.86} roughness={.3} /></mesh>)}
  </group>;
}
function Eye({ calm }) {
  const { camera, size, invalidate, gl } = useThree(), turn = useRef({ to: -.16, now: -.42, down: null });
  useEffect(() => {
    const el = gl.domElement, s = turn.current; if (calm) s.now = s.to;
    const down = e => { s.down = [e.clientX, s.to]; }, move = e => { if (s.down) { s.to = MathUtils.clamp(s.down[1] - (e.clientX - s.down[0]) * .005, -.8, .8); invalidate(); } }, up = () => { s.down = null; };
    el.addEventListener("pointerdown", down); window.addEventListener("pointermove", move); window.addEventListener("pointerup", up); window.addEventListener("pointercancel", up); invalidate();
    return () => { el.removeEventListener("pointerdown", down); window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); window.removeEventListener("pointercancel", up); };
  }, [gl, invalidate, calm]);
  useFrame((_, dt) => { const s = turn.current; s.now += (s.to - s.now) * Math.min(1, dt * 5); const far = Math.max(8.8, 1.2 + GAP * 3 / (Math.tan(Math.PI / 12) * Math.max(.6, size.width / size.height))); camera.position.set(Math.sin(s.now) * far, 2.7, Math.cos(s.now) * far); camera.lookAt(0, 1.52, 0); if (Math.abs(s.to - s.now) > .001) invalidate(); });
  return null;
}
export default function StagesHall3D2029({ facts, fallback }) {
  const host = useRef(null), [colors, setColors] = useState(null), [lost, setLost] = useState(false), calm = prefersReducedMotion(), { stages, total } = facts.findings;
  useEffect(() => { setColors(metals(resolveTokenColors(host.current))); }, []);
  if (lost) return fallback;
  return <div className="rg29-hall-room"><div ref={host} className="rg29-hall" role="img" aria-label={stages.map(s => `${s.label} ${s.count}`).join(", ")}>
    {colors ? <Canvas frameloop="demand" dpr={[1, 1.75]} camera={{ fov: 30, near: .1, far: 60 }} gl={{ antialias: true, alpha: true }} onCreated={({ gl }) => gl.domElement.addEventListener("webglcontextlost", () => setLost(true), { once: true })}>
      <RoyalEnvironment /><ambientLight intensity={.55} /><directionalLight position={[4, 7, 5]} intensity={1.7} /><pointLight position={[-5, 3, 4]} intensity={18} color={colors.gold} />
      {stages.map((s, i) => <Pillar key={s.id} x={(2 - i) * GAP} part={s.count / total} colors={colors} calm={calm} />)}
      <mesh position={[0, -.4, 0]}><boxGeometry args={[GAP * 5 + .3, .1, 1.9]} /><meshStandardMaterial color={colors.floor} metalness={.5} roughness={.35} /></mesh>
      <Eye calm={calm} />
    </Canvas> : null}</div>
    <div className="rg29-hall-names" aria-hidden="true">{stages.map(s => <span key={s.id}><b>{he(s.count)}</b>{s.label}</span>)}</div>
  </div>;
}

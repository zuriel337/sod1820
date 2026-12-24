// Small shared helpers for the three worlds.
import * as THREE from "three";

export const he = n => Number(n).toLocaleString("he-IL");
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const ease = t => { const x = clamp(t, 0, 1); return x * x * (3 - 2 * x); };

export function canvasSize(renderer, stage, camera) {
  const W = stage.clientWidth || 1, H = stage.clientHeight || 1;
  if (renderer) {
    const ratio = Math.min(devicePixelRatio || 1, 2), size = renderer.getSize(new THREE.Vector2());
    if (size.x !== W || size.y !== H || renderer.getPixelRatio() !== ratio) { renderer.setPixelRatio(ratio); renderer.setSize(W, H, false); }
  }
  camera.aspect = W / H; camera.updateProjectionMatrix();
  return [W, H];
}

// HTML labels pinned to points of the model, kept inside the stage.
export function tags(host) {
  const v = new THREE.Vector3();
  return {
    add(cls, tag = "span") { const el = document.createElement(tag); el.className = cls; if (tag === "button") el.type = "button"; host.appendChild(el); return el; },
    clear() { host.textContent = ""; },
    place(el, point, camera, W, H) {
      v.copy(point).project(camera);
      const w = el.offsetWidth, h = el.offsetHeight;
      el.style.transform = `translate(${Math.round(clamp((v.x + 1) / 2 * W - w / 2, 2, W - w - 2))}px,${Math.round(clamp((1 - v.y) / 2 * H - h / 2, 2, H - h - 2))}px)`;
    },
  };
}

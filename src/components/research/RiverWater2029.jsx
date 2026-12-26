// 337 · המים של נהר הרמזים, מאחורי התיעודים. הנהר הקבוע (SVG) נראה מיד; המים החיים מצוירים מעליו כשהמכשיר מאפשר.
// הקנבס גבוה מהמסך וזז רק כשמתקרבים לקצה שלו, ולכן הגלילה עצמה היא של הדפדפן והמדליונים לא מחליקים על המים.
import React, { useEffect, useRef } from "react";
import { riverCourse2029, riverPainter2029, riverPath2029 } from "../../lib/research/riverWater2029.js";

const FRAME_MS = 34, FRAME_MS_TOUCH = 42;

function tokenColour(node, name) {
  node.style.color = `var(${name})`;
  const dot = document.createElement("canvas"); dot.width = dot.height = 1;
  const pen = dot.getContext("2d", { willReadFrequently: true });
  pen.fillStyle = getComputedStyle(node).color; pen.fillRect(0, 0, 1, 1);
  return [...pen.getImageData(0, 0, 1, 1).data].slice(0, 3).map((part) => part / 255);
}

export default function RiverWater2029() {
  const layer = useRef(null), canvas = useRef(null), drawing = useRef(null), probe = useRef(null);
  useEffect(() => {
    const river = layer.current.parentElement, svg = drawing.current, picture = canvas.current;
    const root = river.closest(".sod29-root"), html = document.documentElement;
    const motion = matchMedia("(prefers-reduced-motion: reduce)"), touch = matchMedia("(pointer: coarse)").matches;
    let scene = null, painter, frame = 0, last = 0, slow = 0, frozen = false, visible = false, alive = true, arranged = 0;

    const look = () => ({
      sapphire: tokenColour(probe.current, "--r29-sapphire"), azure: tokenColour(probe.current, "--tr29-water-light"), gold: tokenColour(probe.current, "--r29-gold"),
      day: (root?.dataset.frameThemePreset || "dark") !== "dark", calm: html.dataset.experience2029 === "observatory",
    });
    const still = () => frozen || motion.matches || navigator.connection?.saveData === true || root?.dataset.frameReducedMotion === "true";
    const window2029 = () => { const top = -river.getBoundingClientRect().top; return [top, top + innerHeight]; };
    // הקנבס מכסה את המסך ועוד שוליים; כשהמסך יוצא מהשוליים הוא עובר בבת אחת למקום החדש, ומצויר באותו רגע.
    const settle = () => {
      const [from, to] = window2029().map((y) => Math.max(0, Math.min(scene.total, y)));
      if (scene.top != null && (from >= to || (from >= scene.top && to <= scene.top + scene.height))) return false;
      scene.top = Math.max(0, Math.min(scene.total - scene.height, Math.round(from - (scene.height - innerHeight) / 2)));
      picture.style.transform = `translate3d(0,${scene.top}px,0)`;
      return true;
    };
    const draw = (now, all) => {
      const [from, to] = window2029();
      painter.paint(scene, now / 1000, all ? null : [from - 140, to + 140]);
    };
    const loop = (now) => {
      frame = 0;
      if (!alive || !visible || document.hidden || !scene || !painter) return;
      const moved = settle();
      if (moved) { draw(now, true); last = now; }
      else if (!still() && now - last >= (touch ? FRAME_MS_TOUCH : FRAME_MS)) {
        // מכשיר שלא עומד בקצב: קודם פחות נקודות, ואז תמונה עומדת. הגלילה תמיד קודמת למים.
        if (last && now - last > 110) slow += 1; else slow = Math.max(0, slow - 0.25);
        if (slow > 8) { slow = 0; if (scene.density > 1) scene.density = 1; else frozen = true; }
        draw(now, false); last = now;
      }
      if (!still()) frame = requestAnimationFrame(loop);
    };
    const wake = () => { if (!frame && alive) { last = 0; frame = requestAnimationFrame(loop); } };

    const arrange = () => {
      arranged = 0;
      const width = river.clientWidth, total = river.offsetHeight;
      if (!width || !total) return;
      const mouths = [...river.querySelectorAll("[data-river-mouth]")].map((node) => { const box = node.getBoundingClientRect(), here = river.getBoundingClientRect(); return { x: box.left - here.left + box.width / 2, y: box.bottom - here.top - box.width / 2 }; });
      const origin = river.getBoundingClientRect(), falls = [];
      const stops = [...river.querySelectorAll("[data-river-stop]")].flatMap((node) => {
        // gap = המעבר שבין התמונה לטקסט שלה. לאורך תחנה גבוהה המים יורדים ישר, ולכן יש לו ראש וסוף.
        if (["gap", "fall"].includes(node.dataset.riverStop)) {
          const box = node.getBoundingClientRect(), x = box.left - origin.left + box.width / 2, top = box.top - origin.top, end = top + box.height;
          if (node.dataset.riverStop === "fall") falls.push({ from: top, to: end });
          else if (box.height < 240) return { y: (top + end) / 2, x };
          const inset = node.dataset.riverStop === "fall" ? 0 : 60;
          return [{ y: top + inset, x }, { y: end - inset, x }];
        }
        const y = node.offsetTop + node.offsetHeight / 2;
        if (node.dataset.riverStop === "fork") return { y: mouths[0]?.y ?? y, x: width / 2 };
        return node.dataset.riverStop === "centre" ? { y, x: width / 2 } : { y, left: node.offsetLeft, right: node.offsetLeft + node.offsetWidth };
      });
      if (!stops.length) return;
      const half = Math.max(28, Math.min(84, width * (width < 720 ? 0.088 : 0.1))), knots = riverCourse2029(stops, width);
      const span = [knots[0].y, total];
      const fork = mouths.length === 2 && knots.length > 1 ? { from: mouths[0].y, to: knots[1].y, reach: Math.abs(mouths[0].x - mouths[1].x) / 2 } : null;
      svg.setAttribute("viewBox", `0 0 ${width} ${total}`);
      const line = fork ? `${riverPath2029(knots, span[0], fork.to, { fork })}${riverPath2029(knots, span[0], total - 90, { fork, side: -1 })}` : riverPath2029(knots, span[0], total - 90);
      svg.querySelectorAll("path").forEach((path) => { path.setAttribute("d", line); path.setAttribute("stroke-width", (half * Number(path.dataset.wide)).toFixed(1)); });
      const drops = falls.map((fall) => riverPath2029(knots, fall.from, fall.to)).join("");
      svg.querySelectorAll("path[data-fall]").forEach((path) => path.setAttribute("d", drops || "M0 0"));
      scene = { width, total, height: Math.min(total, Math.round(innerHeight * 1.7)), density: scene?.density ?? Math.min(devicePixelRatio || 1, 1.5), top: null, half, knots, span, fork, falls, look: look() };
      picture.style.width = `${width}px`; picture.style.height = `${scene.height}px`;
      if (painter === undefined) { painter = riverPainter2029(picture); layer.current.dataset.water = painter ? "live" : "still"; }
      if (!painter) return;
      settle(); draw(performance.now(), true); wake();
    };
    const again = () => { if (!arranged) arranged = requestAnimationFrame(() => alive && arrange()); };

    const size = new ResizeObserver(again); size.observe(river);
    river.addEventListener("load", again, true);
    const near = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; if (visible) wake(); }, { rootMargin: "200px" }); near.observe(river);
    const onScroll = () => { if (still()) wake(); };
    addEventListener("scroll", onScroll, { passive: true });
    const shown = () => { if (!document.hidden) wake(); };
    document.addEventListener("visibilitychange", shown); motion.addEventListener("change", wake);
    const dress = new MutationObserver(again);
    dress.observe(html, { attributes: true, attributeFilter: ["data-experience-2029", "data-theme-2029"] });
    if (root) dress.observe(root, { attributes: true, attributeFilter: ["data-frame-theme-preset", "data-frame-reduced-motion"] });
    const lost = (event) => { event.preventDefault(); painter = null; if (layer.current) layer.current.dataset.water = "still"; };
    picture.addEventListener("webglcontextlost", lost);
    arrange();
    return () => {
      alive = false; cancelAnimationFrame(frame); cancelAnimationFrame(arranged);
      size.disconnect(); near.disconnect(); dress.disconnect(); river.removeEventListener("load", again, true);
      removeEventListener("scroll", onScroll); document.removeEventListener("visibilitychange", shown); motion.removeEventListener("change", wake);
      picture.removeEventListener("webglcontextlost", lost); painter?.close();
    };
  }, []);
  return (
    <div ref={layer} className="tr29-water" aria-hidden="true">
      <svg ref={drawing} preserveAspectRatio="none" fill="none" strokeLinejoin="round" strokeLinecap="round">
        <path data-wide="3.3" className="is-glow" /><path data-wide="2.2" className="is-bank" /><path data-wide="1.92" className="is-water" /><path data-wide=".5" className="is-light" />
        <path data-wide="2.5" data-fall="" className="is-water" /><path data-wide="1.1" data-fall="" className="is-light" />
      </svg>
      <canvas ref={canvas} /><i ref={probe} />
    </div>
  );
}

// OWNER PREVIEW ONLY. Built by scripts/royal-foundation-preview.vite.config.mjs, never by a product build: the real 2029 app opens on the library.
// The hosted copy has no server and no database, so links to the other rooms stay here instead of opening an empty room.
if (!location.hash.startsWith("#/start")) history.replaceState(null, "", "#/start");
try { localStorage.setItem("sod2029:install-offer", "closed"); } catch { /* storage is optional */ }
window.addEventListener("click", event => {
  const link = event.target.closest?.("a[href]");
  if (!link || event.defaultPrevented || link.href.startsWith("https://claude.ai/artifact/")) return;
  event.preventDefault(); event.stopPropagation();
  let note = document.getElementById("rfl-preview-note");
  if (!note) {
    note = document.createElement("p"); note.id = "rfl-preview-note"; note.setAttribute("role", "status"); note.dir = "rtl";
    note.style.cssText = "position:fixed;inset-inline:0;bottom:92px;z-index:3000;margin:0 auto;width:fit-content;max-width:86vw;padding:10px 18px;border-radius:12px;background:#0b1730;color:#fff;font:500 16px/1.5 Rubik,sans-serif;box-shadow:0 8px 30px #0008";
    document.body.append(note);
  }
  note.hidden = false; note.textContent = "הפריוויו מציג את הספרייה בלבד. באתר עצמו הקישור הזה פותח חדר.";
  clearTimeout(note.timer); note.timer = setTimeout(() => { note.hidden = true; }, 3200);
}, true);
await import("../../main2029.jsx");

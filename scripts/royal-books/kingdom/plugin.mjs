// The preview of the gates of the kingdom (KINGDOM_REVIEW=1 in build-review.mjs). The product's files stay as they are: only in this build the menu of the
// frame, the name in its bar and the line of the place are taken from this folder.
import { fileURLToPath } from "node:url";
const here = name => fileURLToPath(new URL(name, import.meta.url)).replaceAll("\\", "/");
const swap = (code, from, to, id) => { if (!code.includes(from)) throw new Error(`the kingdom preview: "${from.slice(0, 50)}" is no longer in ${id}`); return code.replaceAll(from, to); };
export const kingdom = {
  name: "royal-books-kingdom", enforce: "pre",
  transform(code, id) {
    if (/experience2029\/SystemFrame2029\.jsx$/.test(id)) {
      let next = `import { KingdomMenu, KingdomName, KingdomThread } from "${here("Frame.jsx")}";\n${code}`;
      next = swap(next, "<FrameNavigation treeControl={treeControl} home={rooms} direct={directNav} expanded preserveReturnFor", "<KingdomMenu onClose={() => closeMobileNav(true)} fallback={<FrameNavigation treeControl={treeControl} home={rooms} direct={directNav} expanded preserveReturnFor={preserveReturnFor} onNavigate={() => closeMobileNav(false)} onAction={handleGlobalNavAction} />} preserveReturnFor", id);
      next = swap(next, "<FrameNavigation treeControl={treeControl} home={rooms} direct={directNav} expanded={!sidebarCollapsed || railPeek} preserveReturnFor={preserveReturnFor} onAction={handleGlobalNavAction} />", "<KingdomMenu rail expanded={!sidebarCollapsed || railPeek} preserveReturnFor={preserveReturnFor} fallback={<FrameNavigation treeControl={treeControl} home={rooms} direct={directNav} expanded={!sidebarCollapsed || railPeek} preserveReturnFor={preserveReturnFor} onAction={handleGlobalNavAction} />} />", id);
      next = swap(next, "<i className=\"sod29-header-rail\" aria-hidden=\"true\" />\n            </div>\n            <Link to=\"/2029\"", "<KingdomName /><i className=\"sod29-header-rail\" aria-hidden=\"true\" />\n            </div>\n            <Link to=\"/2029\"", id);
      return swap(next, "<main className={`sod29-content${wide ? \" wide\" : \"\"}`}>", "<main className={`sod29-content${wide ? \" wide\" : \"\"}`}><KingdomThread preserveReturnFor={preserveReturnFor} />", id);
    }
    if (/royal-books\/review\.jsx$/.test(id)) return swap(`import "${here("apart.js")}";\nimport { KingdomPages, KingdomShell } from "${here("Pages.jsx")}";\n${code}`, "<Rooms /></ResearchProvider>", "<KingdomShell><Rooms /></KingdomShell></ResearchProvider>", id).replace("<Route path=\"*\" element={<Outside />} />", "{KingdomPages()}<Route path=\"*\" element={<Outside />} />");
    return null;
  },
  transformIndexHtml: { order: "post", handler: html => html.replace(/<title>[^<]*<\/title>/, "<title>שערי הממלכה</title>").replace(/(name="claude:search" content=")[^"]*/, "$1פריוויו פרטי של הניווט בארמון: עץ הממלכה, הארמון החי וצעד אחורה, על מפה אחת ועל הדפים האמיתיים.") },
};

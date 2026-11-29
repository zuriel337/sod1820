// Standalone classic script: keep recovery visible even if the module cannot load or parse.
(function () {
  var settled = false;
  var timer;
  function element(id) { return document.getElementById(id); }
  function fail(code) {
    if (settled) return;
    clearTimeout(timer);
    var panel = element('atlas-startup');
    if (!panel) return;
    panel.hidden = false;
    element('atlas-startup-title').textContent = 'הפריוויו לא השלים את הטעינה';
    element('atlas-startup-message').textContent = 'אפשר לנסות טעינה מחדש. אם פתחת מתוך יישומון, פתח את הקישור בדפדפן חיצוני. הכניסה לחשבון תיעשה במסך ההתחברות הקיים.';
    var marker = element('atlas-startup-code');
    marker.textContent = 'אסמכתת טעינה: 337 / ' + code;
    marker.hidden = false;
  }
  function ready() {
    settled = true;
    clearTimeout(timer);
    var panel = element('atlas-startup');
    if (panel) panel.hidden = true;
  }
  window.__atlas337Boot = { fail: fail, ready: ready };
  window.addEventListener('error', function (event) {
    var tag = event.target && event.target.tagName;
    if (tag === 'SCRIPT' || tag === 'LINK') fail('קובץ_ממשק');
    else if (event.target === window) fail('אתחול');
  }, true);
  window.addEventListener('unhandledrejection', function () { fail('טעינת_ממשק'); });
  window.addEventListener('vite:preloadError', function () { fail('קובץ_ממשק'); });
  function bind() {
    var retry = element('atlas-startup-retry');
    if (retry) retry.addEventListener('click', function (event) { event.preventDefault(); window.location.reload(); });
    var external = element('atlas-startup-external');
    if (external) external.href = window.location.href;
    timer = setTimeout(function () { fail('זמן_טעינה'); }, 15000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bind);
  else bind();
}());

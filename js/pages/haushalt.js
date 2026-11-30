// js/pages/haushalt.js – Dashboard-Seite Haushalt: Anmeldung prüfen, Navigation, dann den gemeinsamen Baustein (js/haushalt*.js) einhängen.
let hhStarted = false;
initAuthGuard(user => {
    if (!user || hhStarted) return;
    hhStarted = true; renderDrawer();
    const root = document.getElementById('hh-root');
    if (!can(currentUser, 'haushalt')) { root.innerHTML = '<div class="ux-card ux-empty"><i class="fa-solid fa-lock"></i>Für den Haushalt fehlt die Berechtigung.</div>'; return; }
    const tab = location.hash.slice(1);
    const app = HH.mount(root, { db, U: currentUser, os: false, tab, toast: (m, bad) => UX.toast(m, bad), log: (a, d) => logSystemEvent('data', a, d) });
    window.addEventListener('hashchange', () => { const t = location.hash.slice(1); if (t) app.go(t); });
});

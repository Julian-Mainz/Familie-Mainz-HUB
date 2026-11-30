// js/pages/gewohnheiten.js – Dashboard-Seite Gewohnheiten: Anmeldung prüfen, Navigation, dann den gemeinsamen Baustein (js/gewohnheiten.js) einhängen.
let gwStarted = false;
initAuthGuard(user => {
    if (!user || gwStarted) return;
    gwStarted = true; renderDrawer();
    const root = document.getElementById('gw-root');
    if (!can(currentUser, 'gewohnheiten')) { root.innerHTML = '<div class="ux-card ux-empty"><i class="fa-solid fa-lock"></i>Für Gewohnheiten fehlt die Berechtigung.</div>'; return; }
    const app = GW.mount(root, { db, U: currentUser, os: false, tab: location.hash.slice(1), toast: (m, bad) => UX.toast(m, bad), log: (a, d) => logSystemEvent('data', a, d) });
    window.addEventListener('hashchange', () => { const t = location.hash.slice(1); if (t) app.go(t); });
});

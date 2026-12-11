// js/pages/projekte.js – Dashboard-Seite Projekte: Anmeldung prüfen, Navigation, dann den gemeinsamen Baustein (js/projekte.js) einhängen.
let prjStarted = false;
initAuthGuard(user => {
    if (!user || prjStarted) return;
    prjStarted = true; renderDrawer();
    const root = document.getElementById('prj-root');
    if (!can(currentUser, 'projekte')) { root.innerHTML = '<div class="ux-card ux-empty"><i class="fa-solid fa-lock"></i>Für Projekte fehlt die Berechtigung.</div>'; return; }
    PRJ.mount(root, { db, U: currentUser, os: false, toast: (m, bad) => UX.toast(m, bad), log: (a, d) => logSystemEvent('data', a, d) });
});

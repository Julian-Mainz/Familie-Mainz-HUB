// OS/app-gewohnheiten.js – Gewohnheiten im OS: hängt den gemeinsamen Baustein (js/gewohnheiten.js, wie auf der Dashboard-Seite) ins Fenster.
(function () {
    'use strict';
    let U = null;
    function ui(body, win) {
        if (!can(U, 'gewohnheiten')) { body.innerHTML = '<div class="oa"><p class="oa-empty"><i class="fa-solid fa-lock"></i>Für Gewohnheiten fehlt die Berechtigung.</p></div>'; return; }
        const app = GW.mount(body, { db, U, os: true, tab: (win.params || {}).tab, toast: (m, bad) => OAK.toast(body.querySelector('.hh'), m, bad), log: (a, d) => { if (typeof logSystemEvent === 'function') logSystemEvent('data', a, d); } });
        win.onParams = p => { if (p && p.tab) app.go(p.tab); };
        win.onClose = () => app.destroy();
    }
    JMOS_LAZY.register('gewohnheiten', { ui, init(api, user) { U = user; } });
})();

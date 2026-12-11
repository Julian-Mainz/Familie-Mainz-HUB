// OS/app-projekte.js – Projekte im OS: hängt den gemeinsamen Baustein (js/projekte.js, wie auf der Dashboard-Seite) ins Fenster.
(function () {
    'use strict';
    let U = null;
    function ui(body, win) {
        if (!can(U, 'projekte')) { body.innerHTML = '<div class="oa"><p class="oa-empty"><i class="fa-solid fa-lock"></i>Für Projekte fehlt die Berechtigung.</p></div>'; return; }
        const app = PRJ.mount(body, { db, U, os: true, toast: (m, bad) => OAK.toast(body.querySelector('.hh'), m, bad), log: (a, d) => { if (typeof logSystemEvent === 'function') logSystemEvent('data', a, d); } });
        win.onClose = () => app.destroy();
    }
    JMOS_LAZY.register('projekte', { ui, init(api, user) { U = user; } });
})();

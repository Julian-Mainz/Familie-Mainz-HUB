// OS/app-haushalt.js – Haushalt im OS: hängt den gemeinsamen Baustein (js/haushalt*.js, wie auf der Dashboard-Seite) ins Fenster.
(function () {
    'use strict';
    let U = null, API = null;
    function ui(body, win) {
        if (!can(U, 'haushalt')) { body.innerHTML = '<div class="oa"><p class="oa-empty"><i class="fa-solid fa-lock"></i>Für den Haushalt fehlt die Berechtigung.</p></div>'; return; }
        const app = HH.mount(body, { db, U, os: true, tab: (win.params || {}).tab, toast: (m, bad) => OAK.toast(body.querySelector('.hh'), m, bad), log: (a, d) => { if (typeof logSystemEvent === 'function') logSystemEvent('data', a, d); } });
        win.onParams = p => { if (p && p.tab) app.go(p.tab); };
        win.onClose = () => app.destroy();
    }
    JMOS_LAZY.register('haushalt', { ui, init(api, user) { API = api; U = user; } });
})();

// OS/widget.js – ein OS-Widget als eigenes Fenster auf dem Windows-Desktop (nur im Windows-Programm, siehe desktop/pc.js).
// Nutzt dieselben Widgets wie der OS-Desktop (OS/widgets.js, OS/apps.js) mit einer kleinen Ersatz-Schnittstelle.
(function () {
    'use strict';
    const P = window.JMDesktop && window.JMDesktop.pc;
    const qs = new URLSearchParams(location.search);
    const e = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const NAMES = { zeiterfassung: 'Zeiterfassung', menu: 'Dashboard', haushalt: 'Haushalt', gewohnheiten: 'Gewohnheiten', finanzen: 'Finanzen', spotify: 'Spotify', messenger: 'Messenger', kalender: 'Kalender' };
    const root = document.getElementById('wd');
    let W = { id: qs.get('id') || '', type: qs.get('type') || 'clock', size: qs.get('size') || 'm' }, off = null, user = null;
    window.JMOS_LOAD = src => new Promise((res, rej) => { const s = document.createElement('script'); s.src = (window.assetUrl || (x => x))(src); s.onload = res; s.onerror = () => rej(new Error('Laden fehlgeschlagen')); document.head.appendChild(s); });

    const head = (icon, name, app) => `<header><i class="fa-solid ${icon}"></i><span>${e(name)}</span>${app ? `<button type="button" class="wg-b" data-a="open" title="${e(NAMES[app] || 'App')} öffnen" aria-label="App öffnen"><i class="fa-solid fa-up-right-from-square"></i></button>` : ''}<button type="button" class="wg-b" data-a="menu" title="Optionen" aria-label="Widget-Optionen"><i class="fa-solid fa-ellipsis"></i></button></header>`;
    function msg(icon, text) { root.innerHTML = `<section class="wg">${head('fa-circle-info', 'J.Mainz')}<div class="wg-body"><div class="wg-empty"><i class="fa-solid ${icon}"></i>${e(text)}</div></div></section>`; }
    function mount() {
        const T = (window.JMOS_WIDGETS && JMOS_WIDGETS.TYPES || {})[W.type];
        try { if (off) off(); } catch (x) { /* egal */ } off = null;
        if (!T) return msg('fa-circle-question', 'Dieses Widget gibt es nicht mehr.');
        if (T.perm && typeof can === 'function' && !can(user, T.perm)) return msg('fa-lock', 'Dafür hast du keine Berechtigung.');
        if (!T.sizes[W.size]) W.size = 'm';
        const [ww, wh] = T.sizes[W.size]; if (P) P.widgetSize(ww, wh);
        root.innerHTML = `<section class="wg wgt-${W.type}${T.bare ? ' bare' : ''}" style="--c:${T.c}" aria-label="${e(T.name)}">${head(T.icon, T.name, T.app)}<div class="wg-body"></div></section>`;
        off = T.mount(root.querySelector('.wg-body'), W);
        document.title = T.name + ' – J.Mainz';
    }
    root.addEventListener('click', ev => {
        const b = ev.target.closest('[data-a]'); if (!b) return;
        const T = (JMOS_WIDGETS.TYPES || {})[W.type];
        if (b.dataset.a === 'open' && T && T.app && P) P.openApp(T.app);
        if (b.dataset.a === 'menu' && P) P.widgetMenu();
    });
    // Ersatz für die OS-Schnittstelle: Apps öffnen im Hauptfenster, sonst passiert nichts
    const S = { widgets: [] };
    const api = { state: () => S, save() {}, esc: e, openApp: (id, o) => (P ? P.openApp(id, o) : null), hasApp: id => !!id, appName: id => NAMES[id] || 'App', ctx() {}, closePops() {}, renderIcons() {} };

    auth.onAuthStateChanged(async u => {
        if (!u) return msg('fa-right-to-bracket', 'Bitte zuerst im J.Mainz OS anmelden.');
        try {
            const d = await db.collection('users').doc(u.uid).get(), x = d.exists ? d.data() : {};
            if ((x.status || 'active') !== 'active') return msg('fa-lock', 'Konto nicht freigegeben.');
            user = { uid: u.uid, email: u.email, name: x.firstName ? `${x.firstName} ${x.lastName || ''}`.trim() : u.email.split('@')[0], firstName: x.firstName || '', lastName: x.lastName || '', role: x.role || 'user', status: 'active', permissions: x.permissions || {}, userPrefs: x.userPrefs || {} };
            try { currentUser = user; } catch (z) { /* egal */ }
            if (P) { const i = await P.widgetInfo(); if (i) W = { ...W, ...i }; P.onWidget(w => { W = { ...W, ...w }; mount(); }); }
            JMOS_WIDGETS.init(api, user);
            (window.JMOS_EXT || []).forEach(m => { try { m.init(api, user); } catch (z) { console.warn(z); } });
            mount();
        } catch (z) { msg('fa-triangle-exclamation', 'Konnte nicht laden: ' + (z.message || z)); }
    });
})();

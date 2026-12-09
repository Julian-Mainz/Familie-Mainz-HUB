/* J.Mainz OS – Einstellungen wie bei Windows 11: links Konto, Suche und Kategorien, rechts die Seite mit gruppierten Einträgen.
   Die anderen Module hängen ihre Bereiche wie bisher an .app-set an; dieses Modul läuft zuletzt und sortiert die Zeilen in Seiten ein. */
(function () {
    'use strict';
    let API, U, S, e;
    let lastPage = 'home';

    const PAGES = [
        { id: 'home', name: 'Startseite', icon: 'fa-house', c: '#60a5fa' },
        { id: 'system', name: 'System', icon: 'fa-display', c: '#38bdf8', groups: [['Benachrichtigungen', ['Chat-Blasen']], ['Ton', ['Systemklänge', 'Lautstärke der Klänge']], ['Bildschirm', ['Bildschirmschoner', 'Leistungsmodus']], ['Fenster', ['Links als neues Fenster öffnen']], ['Desktop', ['Symbole neu anordnen', 'Ausgeblendete Desktop-Symbole', 'Alle Fenster schließen']]] },
        { id: 'pers', name: 'Personalisierung', icon: 'fa-paintbrush', c: '#f472b6', hero: 'pers', groups: [['Hintergrund', ['walls', 'Eigenes Hintergrundbild']], ['Farben', ['Akzentfarbe']], ['Lebendiger Hintergrund', ['Sternschnuppen', 'Tageszeit', 'Wetter']], ['Jahreszeiten', ['Jahreszeiten-Themen']], ['Desktop-Symbole', ['Symbolgröße']]] },
        { id: 'task', name: 'Taskleiste & Start', icon: 'fa-border-all', c: '#818cf8', groups: [['Taskleiste', ['Taskleiste', 'Musik in der Taskleiste']], ['Start', ['Nach der Anmeldung']], ['Widgets', ['Widgets']]] },
        { id: 'astro', name: 'Astro', icon: 'fa-user-astronaut', c: '#a78bfa', hero: 'astro', groups: [['Astro', ['Astro, der kleine Astronaut', 'Astro in 3D', 'Outfit für Astro', 'Astro sagt Bescheid']], ['Spielen', ['Minispiel „Sterne sammeln“']]] },
        { id: 'konto', name: 'Konto', icon: 'fa-user', c: '#34d399', hero: 'konto', groups: [['Anmeldeoptionen', ['PIN zum Entsperren', 'Automatisch sperren', 'Jetzt sperren']], ['Konto', ['Profil bearbeiten', 'Abmelden']]] },
        { id: 'privacy', name: 'Datenschutz & Sicherheit', icon: 'fa-shield-halved', c: '#fbbf24', groups: [['Zwischenablage', ['Zwischenablage-Verlauf', 'Zwischenablage leeren']], ['Verlauf', ['Zuletzt geöffnet leeren']], ['Erinnerungen', ['Geplante Erinnerungen']]] },
        { id: 'pc', name: 'Windows-PC', icon: 'fa-computer', c: '#a78bfa', hero: 'pc', groups: [] },
        { id: 'update', name: 'Update', icon: 'fa-arrows-rotate', c: '#38bdf8', hero: 'update', groups: [['Programm', ['Windows-Programm', 'Neu laden']]] },
        { id: 'info', name: 'Info', icon: 'fa-circle-info', c: '#94a3b8', hero: 'info', groups: [['Hilfe', ['Tastenkürzel anzeigen', 'Was ist neu?', 'Datenschutz und Impressum']], ['App', ['Als App installieren', 'Normales Dashboard']]] },
    ];
    const HIDE = ['Tastenkürzel'];          // alte Textzeile, ersetzt durch „Tastenkürzel anzeigen“
    const ICONS = {
        'walls': ['fa-image', '#f472b6'], 'Eigenes Hintergrundbild': ['fa-image', '#f472b6'], 'Akzentfarbe': ['fa-palette', '#a78bfa'], 'Symbolgröße': ['fa-table-cells-large', '#60a5fa'], 'Taskleiste': ['fa-border-all', '#818cf8'],
        'Sternschnuppen': ['fa-wand-magic-sparkles', '#fde68a'], 'Tageszeit': ['fa-sun', '#fbbf24'], 'Wetter': ['fa-cloud-sun', '#38bdf8'], 'Astro, der kleine Astronaut': ['fa-user-astronaut', '#a78bfa'], 'Astro in 3D': ['fa-cube', '#a78bfa'],
        'Bildschirmschoner': ['fa-moon', '#818cf8'], 'Systemklänge': ['fa-volume-high', '#f472b6'], 'Lautstärke der Klänge': ['fa-sliders', '#f472b6'], 'Leistungsmodus': ['fa-gauge-high', '#4ade80'], 'Als App installieren': ['fa-download', '#34d399'], 'Jahreszeiten-Themen': ['fa-snowflake', '#7dd3fc'], 'Outfit für Astro': ['fa-shirt', '#f472b6'],
        'Astro sagt Bescheid': ['fa-comment', '#a78bfa'], 'Minispiel „Sterne sammeln“': ['fa-star', '#facc15'], 'Nach der Anmeldung': ['fa-desktop', '#38bdf8'], 'Widgets': ['fa-table-cells-large', '#34d399'],
        'Chat-Blasen': ['fa-comments', '#f472b6'], 'Musik in der Taskleiste': ['fa-music', '#4ade80'], 'Automatisch sperren': ['fa-clock', '#94a3b8'], 'PIN zum Entsperren': ['fa-lock', '#fbbf24'],
        'Jetzt sperren': ['fa-lock', '#94a3b8'], 'Links als neues Fenster öffnen': ['fa-window-restore', '#60a5fa'], 'Symbole neu anordnen': ['fa-table-cells-large', '#94a3b8'], 'Ausgeblendete Desktop-Symbole': ['fa-eye-slash', '#94a3b8'], 'Alle Fenster schließen': ['fa-xmark', '#f87171'],
        'Normales Dashboard': ['fa-border-all', '#818cf8'], 'Windows-Programm': ['fa-desktop', '#38bdf8'], 'Profil bearbeiten': ['fa-user-pen', '#34d399'], 'Abmelden': ['fa-arrow-right-from-bracket', '#f87171'], 'Zwischenablage-Verlauf': ['fa-clipboard', '#fbbf24'],
        'Zwischenablage leeren': ['fa-broom', '#fbbf24'], 'Zuletzt geöffnet leeren': ['fa-clock-rotate-left', '#94a3b8'], 'Geplante Erinnerungen': ['fa-bell', '#f472b6'], 'Tastenkürzel anzeigen': ['fa-keyboard', '#a5b4fc'],
        'Was ist neu?': ['fa-wand-magic-sparkles', '#f472b6'], 'Datenschutz und Impressum': ['fa-shield-halved', '#818cf8'], 'Neu laden': ['fa-arrows-rotate', '#94a3b8'],
    };
    const TILES = [['pers', 'Hintergrund', 'fa-image', '#f472b6', 'Weltall, Planet, Nebel oder eigenes Foto'], ['pers', 'Akzentfarbe', 'fa-palette', '#a78bfa', 'Farbe für Knöpfe und Fenster'],
        ['astro', 'Astro', 'fa-user-astronaut', '#a78bfa', 'Outfit, Ansagen und Minispiel'], ['konto', 'Sperrbildschirm', 'fa-lock', '#fbbf24', 'PIN und automatisch sperren'],
        ['task', 'Widgets', 'fa-table-cells-large', '#34d399', 'Uhr, Wetter, Mein Tag und mehr'], ['system', 'Bildschirmschoner', 'fa-moon', '#818cf8', 'Flug durch die Sterne']];

    const clipKey = () => 'jmos-clip-' + U.uid;
    // Eigene Zeilen (Konto, Datenschutz, Info)
    function ownRows() {
        const rems = (S.reminders || []).length;
        return `<section data-h="__own">
            <div class="set-row" data-own="profil"><div><b>Profil bearbeiten</b><small>Name, Profilbild und Farbe ändern.</small></div><button type="button" class="btn" data-ow="profil"><i class="fa-solid fa-user-pen"></i>Öffnen</button></div>
            <div class="set-row"><div><b>Abmelden</b><small>Vom J.Mainz Dashboard auf diesem Gerät abmelden.</small></div><button type="button" class="btn" data-ow="logout"><i class="fa-solid fa-arrow-right-from-bracket"></i>Abmelden</button></div>
            <label class="set-row"><div><b>Zwischenablage-Verlauf</b><small>Merkt sich, was du im OS kopierst (Alt+V). Nur in diesem Browser, nie aus dem Passwort-Safe.</small></div><input type="checkbox" class="tgl" data-ow="clip" ${S.clipOff ? '' : 'checked'}></label>
            <div class="set-row"><div><b>Zwischenablage leeren</b><small>Löscht alle gemerkten Einträge.</small></div><button type="button" class="btn" data-ow="clipclear"><i class="fa-solid fa-broom"></i>Leeren</button></div>
            <div class="set-row"><div><b>Zuletzt geöffnet leeren</b><small>Leert die Liste im Startmenü (Apps und Dateien).</small></div><button type="button" class="btn" data-ow="recent"><i class="fa-solid fa-broom"></i>Leeren</button></div>
            <div class="set-row"><div><b>Geplante Erinnerungen</b><small>${rems ? rems + (rems === 1 ? ' Erinnerung ist' : ' Erinnerungen sind') + ' geplant.' : 'Keine Erinnerungen geplant. Neue über die Suche („erinnere mich in 20 min an …“) oder Alt+A.'}</small></div>${rems ? '<button type="button" class="btn" data-ow="rems"><i class="fa-solid fa-trash-can"></i>Alle löschen</button>' : ''}</div>
            <div class="set-row"><div><b>Tastenkürzel anzeigen</b><small>Alle Kürzel auf einen Blick (auch mit Alt+? oder F1).</small></div><button type="button" class="btn" data-ow="keys"><i class="fa-solid fa-keyboard"></i>Anzeigen</button></div>
            <div class="set-row"><div><b>Was ist neu?</b><small>Alle Änderungen am Dashboard und am OS im Changelog.</small></div><button type="button" class="btn" data-ow="news"><i class="fa-solid fa-wand-magic-sparkles"></i>Changelog</button></div>
            <div class="set-row"><div><b>Datenschutz und Impressum</b><small>Wie Dashboard, OS und Windows-Programm mit deinen Daten umgehen.</small></div><div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end"><button type="button" class="btn" data-ow="privacy"><i class="fa-solid fa-shield-halved"></i>Datenschutz</button><button type="button" class="btn" data-ow="imprint"><i class="fa-solid fa-scale-balanced"></i>Impressum</button></div></div>
            <div class="set-row"><div><b>Neu laden</b><small>Lädt das OS neu, z. B. nach einem Update. Offene Fenster kommen wieder.</small></div><button type="button" class="btn" data-ow="reload"><i class="fa-solid fa-arrows-rotate"></i>Neu laden</button></div>
        </section>`;
    }
    // ---------- Update (wie Windows Update) ----------
    // Im Windows-Programm: Zustand kommt vom Programm (sucht selbst beim Start und alle 4 Stunden, lädt still, installiert beim Neustart).
    // Im Browser gibt es nichts zu tun: Das OS kommt direkt von der Website, jedes Update ist sofort da.
    const DU = () => window.JMDesktop && window.JMDesktop.update;
    let UPS = null, lastSite = '', oldVer = '';
    const when = t => { if (!t) return ''; const d = new Date(t), today = new Date().toDateString() === d.toDateString(); return (today ? 'heute' : d.toLocaleDateString('de-DE', { day: 'numeric', month: 'short' })) + ', ' + d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }); };
    function upInner() {
        const site = lastSite ? `<em>Website-Stand: ${e(lastSite)}</em>` : '';
        // Windows-Programm vor 1.1.0: kann sich noch nicht selbst aktualisieren → einmal von Hand neu installieren
        if (window.JMDesktop && !DU()) return `<span class="ws-upi bad"><i class="fa-solid fa-triangle-exclamation"></i></span><div class="ws-hero-t"><b>Einmal neu installieren</b><small>Dein Windows-Programm${oldVer ? ' (Version ' + e(oldVer) + ')' : ''} ist älter als 1.1.0 und kann sich noch nicht selbst aktualisieren. Lade die neue Version herunter und installiere sie über die alte – deine Einstellungen bleiben. Danach kommen Updates von selbst.</small>${site}</div><div class="ws-upact"><a class="btn pri" style="color:#fff;text-decoration:none" href="https://github.com/Julian-Mainz/Familie-Mainz-HUB/releases/latest/download/JMainz-OS-Setup.exe" rel="noopener"><i class="fa-solid fa-download"></i>Neue Version laden</a></div>`;
        if (!DU()) return `<span class="ws-upi ok"><i class="fa-solid fa-circle-check"></i></span><div class="ws-hero-t"><b>Du bist auf dem neuesten Stand</b><small>Im Browser ist jedes Update sofort da, weil das OS direkt von julian-mainz.de geladen wird.</small>${site}</div>`;
        const u = UPS || { state: 'idle', current: '' }, cur = u.current ? `Installiert: Version ${e(u.current)}` : '';
        const V = {
            idle: ['fa-arrows-rotate', '', 'Updates', 'Das Programm sucht kurz nach dem Start von selbst.'],
            checking: ['fa-arrows-rotate fa-spin', '', 'Suche nach Updates …', 'Einen Moment.'],
            current: ['fa-circle-check', 'ok', 'Du bist auf dem neuesten Stand', 'Zuletzt gesucht: ' + when(u.checked)],
            downloading: ['fa-cloud-arrow-down', '', 'Update wird heruntergeladen', `Version ${e(u.next || '')} · ${u.percent || 0} %`],
            ready: ['fa-rotate-right', 'go', 'Neustart erforderlich', `Version ${e(u.next || '')} ist geladen. Beim Neustart wird sie in ein paar Sekunden installiert. Offene Fenster im OS kommen danach wieder.`],
            error: ['fa-triangle-exclamation', 'bad', 'Update-Suche hat nicht geklappt', (u.error ? e(u.error) + ' · ' : '') + 'Später noch einmal versuchen.'],
            unavailable: ['fa-circle-info', '', 'Automatische Updates nicht verfügbar', e(u.error || '')],
        }[u.state] || ['fa-arrows-rotate', '', 'Updates', ''];
        const btn = u.state === 'ready' ? '<button type="button" class="btn pri" data-upd="install"><i class="fa-solid fa-rotate-right"></i>Jetzt neu starten</button>'
            : u.state === 'unavailable' ? '' : `<button type="button" class="btn" data-upd="check" ${['checking', 'downloading'].includes(u.state) ? 'disabled' : ''}><i class="fa-solid fa-arrows-rotate"></i>Nach Updates suchen</button>`;
        const bar = u.state === 'downloading' ? `<span class="ws-upbar"><i style="width:${u.percent || 0}%"></i></span>` : '';
        return `<span class="ws-upi ${V[1]}"><i class="fa-solid ${V[0]}"></i></span><div class="ws-hero-t"><b>${V[2]}</b><small>${V[3]}</small>${bar}<em>${[cur, lastSite && 'Website-Stand: ' + e(lastSite)].filter(Boolean).join(' · ')}</em></div><div class="ws-upact">${btn}</div>`;
    }
    const upHero = () => `<div class="ws-hero ws-upd">${upInner()}</div>
        <p class="ws-upnote"><i class="fa-solid fa-circle-info"></i>${window.JMDesktop && !DU() ? 'Nach der Installation einmal das Programm über das Symbol neben der Uhr beenden und neu starten, falls es noch läuft.' : DU() ? 'Das Windows-Programm sucht beim Start und alle 4 Stunden selbst nach Updates, lädt sie im Hintergrund und installiert sie beim nächsten Neustart oder Beenden. Neue Funktionen im OS und Dashboard kommen ohnehin direkt von der Website.' : 'Im Windows-Programm findest du hier die Updates für das Programm selbst. Es aktualisiert sich ab Version 1.1.0 automatisch.'}</p>`;
    function paintUpd() { document.querySelectorAll('.ws-upd').forEach(h => { h.innerHTML = upInner(); }); }
    function upNotify() {
        if (!window.JMOS_NOTIFY) return;
        const u = UPS || {};
        JMOS_NOTIFY('update', u.state === 'ready' ? [{ id: 'update:' + u.next, icon: 'fa-rotate-right', c: '#38bdf8', prio: 3, time: Date.now(), title: 'Update bereit', text: `J.Mainz OS ${u.next} ist geladen. Zum Installieren neu starten.`, appName: 'Update', run: () => API.openApp('einstellungen', { params: { page: 'update' } }) }] : []);
    }
    function wireUpdate() {
        fetch('/CHANGELOG.md', { cache: 'no-store' }).then(r => r.text()).then(t => { const m = t.match(/^## (.+)$/m); lastSite = m ? m[1] : ''; paintUpd(); }).catch(() => {});
        const d = DU(); if (!d) { if (window.JMDesktop && JMDesktop.info) JMDesktop.info().then(i => { oldVer = (i && i.version) || ''; paintUpd(); }).catch(() => {}); return; }
        d.state().then(st => { UPS = st; paintUpd(); upNotify(); }).catch(() => {});
        d.on(st => { const was = UPS && UPS.state; UPS = st; paintUpd(); if (st.state !== was) upNotify(); });
        if (d.onOpen) d.onOpen(() => API.openApp('einstellungen', { params: { page: 'update' } }));
        document.addEventListener('click', ev => {
            const b = ev.target.closest('[data-upd]'); if (!b) return;
            if (b.dataset.upd === 'install') d.install();
            else { b.disabled = true; d.check().then(st => { if (st) { UPS = { ...UPS, ...st }; paintUpd(); } }).catch(() => {}); }
        });
    }

    // ---------- Windows-PC: Funktionen, die nur das Windows-Programm kann (desktop/pc.js, js/desktop-pc.js) ----------
    const PCD = () => window.JMDesktop && window.JMDesktop.pc;
    let PCC = null;
    const DAYS = n => n === 1 ? 'jeden Tag' : `alle ${n} Tage`;
    function pcFolder(kind, title, desc, extra) {
        const d = PCC[kind];
        return `<div class="set-row ws-pcr"><div><b>${title}</b><small>${desc}</small>${d ? `<small class="ws-pcp"><i class="fa-solid fa-folder-open"></i>${e(d)}</small>` : ''}${extra || ''}</div>
            <div class="ws-pca">${d ? `<button type="button" class="btn" data-pc="open" data-k="${kind}" title="Im Explorer öffnen" aria-label="Ordner im Explorer öffnen"><i class="fa-solid fa-up-right-from-square"></i></button><button type="button" class="btn" data-pc="clear" data-k="${kind}">Aus</button>` : ''}<button type="button" class="btn${d ? '' : ' pri'}" data-pc="pick" data-k="${kind}">${d ? 'Ändern' : 'Ordner wählen'}</button></div></div>`;
    }
    function pcHtml() {
        if (window.JMDesktop && !PCD()) return '<p class="ws-upnote"><i class="fa-solid fa-circle-info"></i>Dein Windows-Programm ist zu alt für die PC-Funktionen. Unter „Update“ siehst du, wie du auf die neue Version kommst.</p>';
        if (!PCD()) return `<div class="ws-hero"><span class="ws-upi"><i class="fa-solid fa-computer"></i></span><div class="ws-hero-t"><b>Nur im Windows-Programm</b><small>Widgets auf dem echten Windows-Desktop, Zeiterfassung beim Sperren des PCs, Scanner-Ordner, feste Ablage für Stundenzettel, automatische Sicherung und Medientasten für Spotify gibt es nur im Windows-Programm.</small></div><div class="ws-upact"><a class="btn pri" style="color:#fff;text-decoration:none" href="https://github.com/Julian-Mainz/Familie-Mainz-HUB/releases/latest/download/JMainz-OS-Setup.exe" rel="noopener"><i class="fa-solid fa-download"></i>Herunterladen</a></div></div>`;
        if (!PCC) return '<p class="ws-upnote"><i class="fa-solid fa-circle-info"></i>Dein Windows-Programm ist zu alt für die PC-Funktionen. Unter „Update“ siehst du, wie du auf die neue Version kommst.</p>';
        const T = (window.JMOS_WIDGETS && JMOS_WIDGETS.TYPES) || {}, ok = ((window.JMOS_WIDGETS && JMOS_WIDGETS.DESK_OK) || []).filter(t => T[t] && (!T[t].perm || typeof can !== 'function' || can(U, T[t].perm)));
        const SZ = { s: 'Klein', m: 'Mittel', l: 'Groß' };
        const wl = PCC.widgets.map(w => { const t = T[w.type] || { name: w.type, icon: 'fa-square', c: '#94a3b8' };
            return `<div class="ws-pcw"><span class="ws-ni" style="--c:${t.c}"><i class="fa-solid ${t.icon}"></i></span><span><b>${e(t.name)}</b><small>${SZ[w.size] || ''}${w.top ? ' · immer im Vordergrund' : ''}</small></span>
                <label class="ws-pct" title="Immer im Vordergrund"><input type="checkbox" class="tgl" data-pc="top" data-id="${e(w.id)}" ${w.top ? 'checked' : ''} aria-label="Immer im Vordergrund"></label>
                <button type="button" class="mx-ib bad" data-pc="wdel" data-id="${e(w.id)}" title="Entfernen" aria-label="Widget vom Windows-Desktop entfernen"><i class="fa-solid fa-xmark"></i></button></div>`; }).join('');
        const zt = typeof can !== 'function' || can(U, 'zeit'), dk = typeof can !== 'function' || can(U, 'dokumente'), spf = typeof can !== 'function' || can(U, 'spotify');
        return `<p class="ws-upnote"><i class="fa-solid fa-circle-info"></i>Alles hier gilt nur für diesen PC und ist einzeln abschaltbar.</p>
          <section class="ws-g"><h3 class="ws-gt">Widgets auf dem Windows-Desktop</h3>
            <div class="set-row ws-pcr"><div><b>Widget hinzufügen</b><small>Liegt als eigenes kleines Fenster auf dem Desktop, auch wenn das OS zu ist. Verschieben am Kopf, Größe über ⋯. Geht auch über ⋯ an einem Widget im OS.</small></div>
                <div class="ws-pca"><select class="sh-sel" data-pc="wtype" aria-label="Widget">${ok.map(t => `<option value="${t}">${e(T[t].name)}</option>`).join('')}</select><select class="sh-sel" data-pc="wsize" aria-label="Größe"><option value="s">Klein</option><option value="m" selected>Mittel</option><option value="l">Groß</option></select><button type="button" class="btn pri" data-pc="wadd"><i class="fa-solid fa-plus"></i>Hinzufügen</button></div></div>
            ${wl ? `<div class="ws-pcwl">${wl}</div>` : ''}</section>
          ${zt ? `<section class="ws-g"><h3 class="ws-gt">Zeiterfassung beim Sperren</h3>
            <div class="set-row"><div><b>Kommen und Gehen am PC erkennen</b><small>Entsperrst du morgens den PC, wird Kommen vorgeschlagen. War er lange gesperrt oder über Nacht aus, wird Gehen zur Sperrzeit vorgeschlagen. „Nachfragen“ zeigt eine Windows-Mitteilung zum Anklicken, „Automatisch“ trägt direkt ein. Nur an Werktagen ohne Urlaub/Krank, zwischen 5 und 20 Uhr.</small></div>
                <select class="sh-sel" data-pc="zeit" aria-label="Zeiterfassung beim Sperren">${[['off', 'Aus'], ['ask', 'Nachfragen'], ['auto', 'Automatisch']].map(([v, n]) => `<option value="${v}" ${PCC.zeit === v ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
            ${PCC.zeit !== 'off' ? `<div class="set-row"><div><b>Als Feierabend zählt</b><small>Kürzere Sperren (Mittagspause, Kaffee) ändern nichts.</small></div><select class="sh-sel" data-pc="gap" aria-label="Feierabend ab">${[1, 2, 3, 4, 5, 6].map(h => `<option value="${h}" ${PCC.endGapH === h ? 'selected' : ''}>ab ${h} Std. Sperre</option>`).join('')}</select></div>` : ''}</section>` : ''}
          <section class="ws-g"><h3 class="ws-gt">Ordner auf dem PC</h3>
            ${dk ? pcFolder('scanDir', 'Scanner-Ordner', 'Neue Dateien darin (PDF, Bilder, Office, bis 3 MB) landen automatisch in Dokumente → Scanner. Danach werden sie in den Unterordner „Hochgeladen“ verschoben.') : ''}
            ${pcFolder('saveDir', 'Ablage für Stundenzettel', 'Stundenzettel, Urlaubsanträge und Arbeitszeit-Exporte werden ohne Nachfrage hier gespeichert.', PCC.saveDir ? `<label class="ws-pcc"><input type="checkbox" data-pc="saveAll" ${PCC.saveAll ? 'checked' : ''}> Alle Downloads hier speichern</label>` : '')}
            ${pcFolder('backupDir', 'Automatische Sicherung', `Sichert alle deine Daten mit Dateien als ZIP in diesen Ordner (wie „Speicher & Sicherung“), ${DAYS(PCC.backupEvery)}, die letzten ${PCC.backupKeep} bleiben. Läuft, während das OS offen ist.`, PCC.backupDir ? `<span class="ws-pcc">Letzte: ${PCC.lastBackup ? when(PCC.lastBackup) : 'noch keine'} · <select class="sh-sel sm" data-pc="every" aria-label="Wie oft">${[1, 3, 7, 14, 30].map(n => `<option value="${n}" ${PCC.backupEvery === n ? 'selected' : ''}>${DAYS(n)}</option>`).join('')}</select> <select class="sh-sel sm" data-pc="keep" aria-label="Wie viele behalten">${[3, 5, 8, 12, 20].map(n => `<option value="${n}" ${PCC.backupKeep === n ? 'selected' : ''}>${n} behalten</option>`).join('')}</select> <button type="button" class="btn sm" data-pc="bnow"><i class="fa-solid fa-box-archive"></i>Jetzt sichern</button></span>` : '')}</section>
          ${spf ? `<section class="ws-g"><h3 class="ws-gt">Tastatur</h3>
            <div class="set-row"><div><b>Medientasten steuern Spotify</b><small>Play/Pause, Weiter und Zurück auf der Tastatur steuern Spotify über deine Verbindung im OS, auch auf dem Handy oder der Box. ${PCC.spotifyApp ? '<b class="ws-pcwarn">Die Spotify-App läuft gerade – solange gehören die Tasten ihr.</b>' : 'Läuft die Spotify-App selbst, gehören die Tasten ihr.'}</small></div><input type="checkbox" class="tgl" data-pc="media" ${PCC.media ? 'checked' : ''} aria-label="Medientasten steuern Spotify"></div></section>` : ''}`;
    }
    async function paintPc() {
        const box = () => document.querySelector('.ws-pc'); if (!box()) return;
        if (PCD()) { try { PCC = await PCD().config(); } catch (x) { PCC = null; } }
        if (box()) box().innerHTML = pcHtml();
    }
    async function pcAct(el, ev) {
        const P = PCD(), k = el.dataset.pc; if (!P) return;
        const set = async p => { PCC = await P.set(p); paintPc(); };
        if (ev.type === 'click') {
            if (k === 'pick') { const r = await P.pick(el.dataset.k); if (r) { PCC = r; paintPc(); } }
            else if (k === 'clear') set({ [el.dataset.k]: '' });
            else if (k === 'open') P.openFolder(el.dataset.k);
            else if (k === 'wadd') { const t = document.querySelector('[data-pc="wtype"]').value, sz = document.querySelector('[data-pc="wsize"]').value, T = JMOS_WIDGETS.TYPES[t]; if (!T) return; const [w, h] = T.sizes[sz] || T.sizes.m; PCC = await P.widgetAdd({ type: t, size: sz, w, h }); paintPc(); }
            else if (k === 'wdel') { PCC = await P.widgetRemove(el.dataset.id); paintPc(); }
            else if (k === 'bnow') { el.disabled = true; el.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i>Sichert …'; const ok = window.JMPC && await JMPC.backupNow(); if (!ok) { el.disabled = false; el.innerHTML = '<i class="fa-solid fa-box-archive"></i>Jetzt sichern'; } }
        } else if (ev.type === 'change') {
            if (k === 'zeit') set({ zeit: el.value }); else if (k === 'gap') set({ endGapH: +el.value }); else if (k === 'every') set({ backupEvery: +el.value }); else if (k === 'keep') set({ backupKeep: +el.value });
            else if (k === 'saveAll') set({ saveAll: el.checked }); else if (k === 'media') set({ media: el.checked });
            else if (k === 'top') { PCC = await P.widgetSet(el.dataset.id, { top: el.checked }); paintPc(); }
        }
    }
    ['click', 'change'].forEach(t => document.addEventListener(t, ev => { const el = ev.target.closest('.ws-pc [data-pc]'); if (!el) return; if (t === 'click' && (el.tagName === 'SELECT' || el.type === 'checkbox')) return; pcAct(el, ev); }));
    if (PCD()) { PCD().onConfig(c => { PCC = c; paintPc(); }); PCD().onBackup(() => setTimeout(paintPc, 300)); }

    // Astro-Vorschau oben auf der Seite „Astro“: in 3D zum Drehen mit der Maus, sonst flach
    let prev3d = null;
    async function astroPreview() {
        const a = document.querySelector('#ws-astro-a'); if (!a || !window.JMOS_ASTRO) return;
        if (prev3d) { prev3d.destroy(); prev3d = null; }
        a.classList.remove('a3d'); a.innerHTML = JMOS_ASTRO.svg;
        const fake = { querySelector: s => a.querySelector(s), classList: a.classList, a3d: null };
        if (window.JMOS_ASTRO_DRESS) JMOS_ASTRO_DRESS(fake);
        if (!JMOS_ASTRO.want3d || !JMOS_ASTRO.want3d()) return;
        try {
            await JMOS_ASTRO.load3d(); if (!JMOS_A3D.supported() || !a.isConnected) return;
            const inst = await JMOS_A3D.create(a, { interactive: true, zoom: 1.05 }); if (!a.isConnected) return inst.destroy();
            prev3d = inst; fake.a3d = inst; a.classList.add('a3d'); a.title = 'Mit der Maus drehen'; if (window.JMOS_ASTRO_DRESS) JMOS_ASTRO_DRESS(fake);
            const mo = new MutationObserver(() => { if (!a.isConnected && prev3d === inst) { inst.destroy(); prev3d = null; mo.disconnect(); } }); mo.observe(document.body, { childList: true, subtree: true });
        } catch (e) { /* bleibt flach */ }
    }
    window.JMOS_ASTRO_PREVIEW = astroPreview;

    const titleOf = r => r.classList.contains('walls') ? 'walls' : ((r.querySelector('b') || {}).textContent || '').trim();

    function hero(kind) {
        const name = [U.firstName, U.lastName].filter(Boolean).join(' ') || U.email;
        if (kind === 'pers') return `<div class="ws-hero ws-pv"><div class="pv-scr"><div class="pv-wall"></div><div class="pv-win"><i></i><i></i><i></i></div><div class="pv-bar"><span></span><i></i><i></i><i></i></div></div><div class="ws-hero-t"><b>Dein Desktop</b><small>Hintergrund, Farben und lebendige Effekte</small></div></div>`;
        if (kind === 'konto') return `<div class="ws-hero"><span class="ws-av big">${typeof avatarInner === 'function' ? avatarInner({ ...U, name }) : e(name[0])}</span><div class="ws-hero-t"><b>${e(name)}</b><small>${e(U.email || '')}</small><em>${isAdmin(U) ? 'Administrator' : 'Mitglied'}</em></div></div>`;
        if (kind === 'astro') return `<div class="ws-hero ws-astro"><div class="ws-astro-a" id="ws-astro-a"></div><div class="ws-hero-t"><b>Astro</b><small>Dein kleiner Begleiter auf dem Desktop. Bestwert im Minispiel: ${+S.astroBest || 0} Punkte.</small></div></div>`;
        if (kind === 'update') return upHero();
        if (kind === 'pc') return '<div class="ws-pc"><p class="ws-upnote"><i class="fa-solid fa-spinner fa-spin"></i>Lädt …</p></div>';
        if (kind === 'info') return `<div class="ws-hero"><div class="boot-logo ws-logo"><span></span><span></span><span></span><span></span></div><div class="ws-hero-t"><b>J.Mainz <span class="ws-grad">OS</span></b><small class="ws-ver">Stand wird geladen …</small><em>Desktop-Modus des J.Mainz Dashboards</em></div></div>`;
        return '';
    }
    function home() {
        const name = U.firstName || '';
        return `<div class="ws-hero ws-pv"><div class="pv-scr"><div class="pv-wall"></div><div class="pv-win"><i></i><i></i><i></i></div><div class="pv-bar"><span></span><i></i><i></i><i></i></div></div><div class="ws-hero-t"><b>Hallo${name ? ', ' + e(name) : ''}</b><small>Hier stellst du dein J.Mainz OS ein.</small></div></div>
            <h3 class="ws-gt">Empfohlen</h3><div class="ws-tiles">${TILES.map(([pg, t, ic, c, d]) => `<button type="button" class="ws-tile" data-go="${pg}" data-hl="${e(t)}"><span class="ws-ri" style="--c:${c}"><i class="fa-solid ${ic}"></i></span><span><b>${e(t)}</b><small>${e(d)}</small></span><i class="fa-solid fa-chevron-right"></i></button>`).join('')}</div>`;
    }
    function paintPreview(root) {
        root.querySelectorAll('.pv-wall').forEach(pv => {
            const w = document.getElementById('wall'), img = document.querySelector('#wall .wall-img'), bi = img ? getComputedStyle(img) : null;
            pv.style.background = getComputedStyle(w).background;
            if (bi && bi.backgroundImage !== 'none' && +bi.opacity > 0) { pv.style.backgroundImage = bi.backgroundImage; pv.style.backgroundSize = 'cover'; pv.style.backgroundPosition = 'center'; pv.style.filter = bi.filter; } else pv.style.filter = '';
        });
    }

    function build(body) {
        const set = body.querySelector('.app-set'); if (!set || set.dataset.ws) return; set.dataset.ws = '1';
        set.insertAdjacentHTML('beforeend', ownRows());
        // alle Zeilen einsammeln, mit Symbol versehen und im Lager parken
        const store = document.createElement('div'); store.className = 'ws-store'; store.hidden = true;
        const rows = {};
        set.querySelectorAll(':scope > section').forEach(sec => {
            sec.querySelectorAll(':scope > .set-row, :scope > .walls').forEach(r => {
                const t = titleOf(r); if (!t) return; r.dataset.t = t;
                if (r.classList.contains('set-row') && !r.querySelector('.ws-ri')) { const ic = ICONS[t] || ['fa-sliders', '#94a3b8']; r.insertAdjacentHTML('afterbegin', `<span class="ws-ri" style="--c:${ic[1]}"><i class="fa-solid ${ic[0]}"></i></span>`); }
                rows[t] = r; store.appendChild(r);
            });
            sec.remove();
        });
        HIDE.forEach(t => { if (rows[t]) { rows[t].remove(); delete rows[t]; } });
        const used = new Set(PAGES.flatMap(p => (p.groups || []).flatMap(g => g[1])));
        const extra = Object.keys(rows).filter(t => !used.has(t));
        const pages = PAGES.slice(); if (extra.length) pages.push({ id: 'more', name: 'Weitere', icon: 'fa-sliders', c: '#94a3b8', groups: [['Weitere Einstellungen', extra]] });

        // Grundgerüst
        const name = [U.firstName, U.lastName].filter(Boolean).join(' ') || U.email;
        const ws = document.createElement('div'); ws.className = 'ws';
        ws.innerHTML = `<nav class="ws-nav" aria-label="Einstellungen"><button type="button" class="ws-me" data-go="konto"><span class="ws-av">${typeof avatarInner === 'function' ? avatarInner({ ...U, name }) : e(name[0])}</span><span><b>${e(name)}</b><small>${e(U.email || '')}</small></span></button>
            <label class="ws-q"><input type="search" placeholder="Einstellung suchen" aria-label="Einstellung suchen" autocomplete="off"><i class="fa-solid fa-magnifying-glass"></i></label>
            <div class="ws-list">${pages.map(p => `<button type="button" class="ws-nb" data-go="${p.id}"><span class="ws-ni" style="--c:${p.c}"><i class="fa-solid ${p.icon}"></i></span><span>${e(p.name)}</span></button>`).join('')}</div></nav>
            <div class="ws-main"><div class="ws-head"><h2></h2></div></div>`;
        body.insertBefore(ws, set); ws.querySelector('.ws-main').appendChild(set); set.appendChild(store);
        const head = ws.querySelector('.ws-head h2'), q = ws.querySelector('.ws-q input');

        const clear = () => { set.querySelectorAll('.ws-g, .ws-page').forEach(g => { g.querySelectorAll('[data-t]').forEach(r => store.appendChild(r)); g.remove(); }); };
        const groupEl = (title, list) => { const g = document.createElement('section'); g.className = 'ws-g'; g.innerHTML = `<h3 class="ws-gt">${e(title)}</h3>`; list.forEach(r => g.appendChild(r)); return g; };
        function show(id, hl) {
            const p = pages.find(x => x.id === id) || pages[0]; lastPage = p.id; clear();
            ws.querySelectorAll('.ws-nb').forEach(b => b.classList.toggle('on', b.dataset.go === p.id));
            head.innerHTML = p.id === 'home' ? 'Startseite' : `<span class="ws-crumb">Einstellungen</span><i class="fa-solid fa-chevron-right"></i>${e(p.name)}`;
            const top = document.createElement('div'); top.className = 'ws-page';
            top.innerHTML = p.id === 'home' ? home() : hero(p.hero || '');
            set.insertBefore(top, store);
            (p.groups || []).forEach(([t, list]) => { const rs = list.map(x => rows[x]).filter(Boolean); if (rs.length) set.insertBefore(groupEl(t, rs), store); });
            if (p.id === 'astro') astroPreview();
            if (p.id === 'pc') paintPc();
            if (p.id === 'info') fetch('/CHANGELOG.md', { cache: 'no-store' }).then(r => r.text()).then(t => { const m = t.match(/^## (.+)$/m), v = ws.querySelector('.ws-ver'); if (v) v.textContent = m ? 'Letztes Update: ' + m[1] : ''; }).catch(() => {});
            paintPreview(set); set.scrollTop = 0;
            if (hl) { const r = rows[hl] || (hl === 'Hintergrund' ? rows.walls : hl === 'Sperrbildschirm' ? rows['PIN zum Entsperren'] : null); if (r) { r.classList.add('ws-hl'); setTimeout(() => r.scrollIntoView({ block: 'center', behavior: 'smooth' }), 30); setTimeout(() => r.classList.remove('ws-hl'), 1800); } }
        }
        function search(v) {
            v = v.trim().toLowerCase(); if (!v) return show(lastPage === 'search' ? 'home' : lastPage);
            clear(); ws.querySelectorAll('.ws-nb').forEach(b => b.classList.remove('on'));
            head.innerHTML = `Suchergebnisse für „${e(v)}“`;
            let n = 0;
            pages.forEach(p => { const rs = (p.groups || []).flatMap(g => g[1]).map(x => rows[x]).filter(r => r && r.textContent.toLowerCase().includes(v)); if (rs.length) { n += rs.length; set.insertBefore(groupEl(p.name, rs), store); } });
            if (!n) { const d = document.createElement('div'); d.className = 'ws-page'; d.innerHTML = `<div class="ws-none"><i class="fa-solid fa-magnifying-glass"></i><b>Nichts gefunden</b><span>Versuch es mit einem anderen Begriff, z. B. „Hintergrund“, „PIN“ oder „Astro“.</span></div>`; set.insertBefore(d, store); }
            lastPage = lastPage === 'search' ? 'home' : lastPage;
        }
        ws.addEventListener('click', ev => {
            const g = ev.target.closest('[data-go]'); if (g) { q.value = ''; show(g.dataset.go, g.dataset.hl); return; }
            const o = ev.target.closest('[data-ow]'); if (!o || o.type === 'checkbox') return;
            ({
                profil: () => { if (!API.hasApp('profil')) API.registerApp({ id: 'profil', name: 'Profil', icon: 'fa-user', c: '#34d399', url: '/profil.html', hidden: true }); API.openApp('profil'); },
                logout: () => handleLogout(),
                clipclear: () => { try { localStorage.removeItem(clipKey()); } catch (x) { } o.innerHTML = '<i class="fa-solid fa-check"></i>Geleert'; },
                recent: () => { S.recent = []; S.recentFiles = []; API.save(); o.innerHTML = '<i class="fa-solid fa-check"></i>Geleert'; },
                rems: async () => { if (!(await uiConfirm('Alle geplanten Erinnerungen löschen?', { danger: true, ok: 'Löschen' }))) return; S.reminders = []; API.save(); o.closest('.set-row').querySelector('small').textContent = 'Keine Erinnerungen geplant.'; o.remove(); },
                keys: () => window.JMOS_KEYS_HELP && JMOS_KEYS_HELP(),
                news: () => API.openApp('changelog'),
                privacy: () => { if (!API.hasApp('datenschutz')) API.registerApp({ id: 'datenschutz', name: 'Datenschutz', icon: 'fa-shield-halved', c: '#818cf8', url: '/datenschutz.html', hidden: true }); API.openApp('datenschutz'); },
                imprint: () => { if (!API.hasApp('impressum')) API.registerApp({ id: 'impressum', name: 'Impressum', icon: 'fa-scale-balanced', c: '#94a3b8', url: '/impressum.html', hidden: true }); API.openApp('impressum'); },
                reload: () => location.reload(),
            })[o.dataset.ow]?.();
        });
        ws.addEventListener('change', ev => { if (ev.target.dataset.ow === 'clip') { S.clipOff = !ev.target.checked; API.save(); } });
        set.addEventListener('click', () => setTimeout(() => paintPreview(set), 80));
        let qt = 0; q.addEventListener('input', () => { clearTimeout(qt); qt = setTimeout(() => search(q.value), 120); });
        q.addEventListener('keydown', ev => { if (ev.key === 'Escape' && q.value) { ev.stopPropagation(); q.value = ''; search(''); } });
        body._wsShow = show;
        show(body._wsPage || lastPage);
    }

    (window.JMOS_EXT = window.JMOS_EXT || []).push({
        init(api, user) {
            API = api; U = user; e = api.esc; S = api.state();
            setTimeout(wireUpdate, 0);              // nach den anderen Modulen, damit die Mitteilungen bereitstehen
            const base0 = window.JMOS_NATIVE_UI.set;
            window.JMOS_NATIVE_UI.set = (b, w) => {
                base0(b, w); build(b);
                if (w) w.onParams = p => { if (p && p.page && b._wsShow) b._wsShow(p.page, p.hl); };
                if (w && w.params && w.params.page) b._wsShow(w.params.page, w.params.hl);
            };
        },
    });
})();

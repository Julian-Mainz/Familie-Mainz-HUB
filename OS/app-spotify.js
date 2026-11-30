// OS/app-spotify.js – Spotify als eigene OS-App, inhaltlich wie /spotify.html: Fernbedienung (Titel, Fortschritt, Lautstärke, Geräte, „Dieser Browser“),
// Lieblingssongs (Herz) und „Zur Playlist“, Warteschlange, Schlaf-Timer, Suche, Bibliothek, Für dich, Zuletzt gehört, Detailseiten.
// Nutzt dieselbe Spotify-Anmeldung wie die Dashboard-Seite (Token im Browser) und die Web-API-Endpunkte seit Februar 2026 (/me/library, /playlists/{id}/items).
(function () {
    'use strict';
    const { esc, toast } = OAK;
    const SP = 'https://api.spotify.com/v1';
    const mmss = ms => { const s = Math.max(0, Math.floor(ms / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
    const store = () => { try { return localStorage.getItem('sp_persist') === '1' ? localStorage : sessionStorage; } catch (x) { return sessionStorage; } };
    const tok = () => { try { return JSON.parse(store().getItem('sp_tok') || localStorage.getItem('sp_tok') || sessionStorage.getItem('sp_tok') || 'null'); } catch (x) { return null; } };
    let U = null, API = null;
    const cid = () => (U.userPrefs && U.userPrefs.spotify && U.userPrefs.spotify.clientId) || (() => { try { return localStorage.getItem('sp_client_id') || ''; } catch (x) { return ''; } })();
    async function access() {
        let t = tok(); if (!t || !t.access) return null;
        if (Date.now() > t.exp - 60000 && t.refresh) {
            const r = await fetch('https://accounts.spotify.com/api/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: t.refresh, client_id: cid() }) });
            if (!r.ok) return null; const j = await r.json(); t = { access: j.access_token, refresh: j.refresh_token || t.refresh, exp: Date.now() + j.expires_in * 1000, scope: j.scope || t.scope || '' };
            try { store().setItem('sp_tok', JSON.stringify(t)); } catch (x) { /* privater Modus */ }
        }
        return t.access;
    }
    async function api(path, method = 'GET', body) {
        const a = await access(); if (!a) throw Object.assign(new Error('Nicht mit Spotify verbunden.'), { auth: true });
        const r = await fetch(SP + path, { method, headers: { Authorization: 'Bearer ' + a, ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined });
        if (r.status === 401) throw Object.assign(new Error('Die Verbindung zu Spotify ist abgelaufen.'), { auth: true });
        if (r.status === 204 || r.status === 202) return null;
        const t = await r.text(); let j = null; try { j = t ? JSON.parse(t) : null; } catch (x) { /* kein JSON */ }
        if (!r.ok) { const e = new Error((j && j.error && j.error.message) || r.statusText); e.status = r.status; e.reason = j && j.error && j.error.reason; throw e; }
        return j;
    }
    const explain = e => e.reason === 'PREMIUM_REQUIRED' ? 'Für die Fernsteuerung ist Spotify Premium nötig.' : e.status === 404 || e.reason === 'NO_ACTIVE_DEVICE' ? 'Kein aktives Gerät. Wähle links ein Gerät oder „Dieser Browser“.' : e.status === 403 ? 'Das erlaubt Spotify für diese App nicht (Rechte fehlen – einmal trennen und neu verbinden).' : e.status === 429 ? 'Spotify bremst gerade – gleich nochmal.' : e.message;
    const thumb = im => im && im.length ? im[im.length > 1 ? im.length - 1 : 0].url : '', big = im => im && im.length ? im[0].url : '';
    const names = a => (a || []).map(x => x.name).join(', ');
    const KIND = { track: 'Titel', episode: 'Folge', album: 'Album', playlist: 'Playlist', artist: 'Künstler', show: 'Podcast', audiobook: 'Hörbuch', chapter: 'Kapitel' };
    const PLAYABLE = t => t === 'track' || t === 'episode' || t === 'chapter';
    const QT = [['all', 'Alles'], ['track', 'Titel'], ['artist', 'Künstler'], ['album', 'Alben'], ['playlist', 'Playlists'], ['show', 'Podcasts'], ['audiobook', 'Hörbücher']];
    const LT = [['playlists', 'Playlists'], ['tracks', 'Lieblingssongs'], ['albums', 'Alben'], ['artists', 'Künstler'], ['shows', 'Podcasts'], ['episodes', 'Folgen'], ['audiobooks', 'Hörbücher']];
    const TT = [['short_term', '4 Wochen'], ['medium_term', '6 Monate'], ['long_term', 'Seit Beginn']];
    const NAV = [['home', 'fa-house', 'Start'], ['search', 'fa-magnifying-glass', 'Suchen'], ['lib', 'fa-book-bookmark', 'Bibliothek'], ['liked', 'fa-heart', 'Lieblingssongs'], ['top', 'fa-star', 'Für dich'], ['recent', 'fa-clock-rotate-left', 'Zuletzt gehört'], ['queue', 'fa-list-ol', 'Warteschlange']];
    const ls = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* privater Modus */ } } };
    // Im Browser abspielen (Spotify Web Playback SDK, Premium nötig) – einmal pro Seite
    const web = { id: '', ready: false, player: null, loading: null, err: '', on: () => {} };
    function webPlayer() {
        if (web.loading) return web.loading;
        web.loading = new Promise((ok, bad) => {
            window.onSpotifyWebPlaybackSDKReady = () => {
                const pl = new Spotify.Player({ name: 'J.Mainz OS (Browser)', volume: 0.7, getOAuthToken: async cb => { try { cb((await access()) || ''); } catch (e) { cb(''); } } });
                const fail = m => { web.err = m; web.ready = false; web.on(); bad(new Error(m)); };
                pl.addListener('ready', ({ device_id }) => { web.id = device_id; web.ready = true; web.err = ''; web.on('ready'); ok(device_id); });
                pl.addListener('not_ready', () => { web.ready = false; web.on(); });
                pl.addListener('initialization_error', ({ message }) => fail('Dieser Browser kann Spotify nicht direkt abspielen (' + message + ').'));
                pl.addListener('authentication_error', () => fail('Für das Hören im Browser bitte einmal neu mit Spotify verbinden.'));
                pl.addListener('account_error', () => fail('Hören im Browser geht nur mit Spotify Premium.'));
                pl.addListener('player_state_changed', () => web.on('state'));
                web.player = pl; pl.connect().then(c => { if (!c) fail('Der Browser-Player konnte nicht starten.'); });
            };
            const s = document.createElement('script'); s.src = 'https://sdk.scdn.co/spotify-player.js'; s.onerror = () => { web.loading = null; bad(new Error('Der Spotify-Player konnte nicht geladen werden (Netz oder Firewall).')); }; document.head.appendChild(s);
        });
        return web.loading;
    }

    function ui(body, win) {
        let st = null, at = 0, devices = [], tab = 'home', seeking = false, lastVol = 0, poll = null, q = '', qType = 'all', qOff = 0, libType = ls.get('sp_lib') || 'playlists', topRange = 'short_term', stack = [], rows = [], lastPayload = null;
        let sleepT = 0, sleepAt = 0, sleepEnd = false, likeUri = '', meP = null;
        const liked = new Map(), libCache = {};
        body.innerHTML = `<div class="oa oa-spot" style="--m:#1ed760;--mr:30,215,96"><div class="sp-wrap"></div></div>`;
        const root = body.querySelector('.oa'), wrap = body.querySelector('.sp-wrap'), $ = s => body.querySelector(s);
        function connectView() {
            clearInterval(poll); poll = null;
            wrap.innerHTML = `<div class="oa-card sp-conn"><span class="sp-logo"><i class="fa-solid fa-headphones"></i></span><h3>Mit Spotify verbinden</h3>
                <p class="oa-note">${cid() ? 'Ein kleines Anmeldefenster von Spotify öffnet sich. Danach steuerst du hier Musik, Geräte und Playlists.' : 'Zuerst muss einmal eine Spotify-App (Client ID) eingerichtet werden. Das geht auf der Spotify-Seite im Dashboard – das Fenster führt dich hin.'}</p>
                <button type="button" class="btn pri" data-k="connect"><i class="fa-solid fa-plug"></i>${cid() ? 'Verbinden' : 'Einrichten'}</button><p class="oa-note sp-wait" hidden><i class="fa-solid fa-spinner fa-spin"></i> Warte auf die Anmeldung im anderen Fenster …</p></div>`;
        }
        function shell() {
            wrap.innerHTML = `<div class="sp-grid"><aside class="sp-nav">${NAV.map(([k, i, t]) => `<button type="button" class="oa-row" data-tab="${k}"><i class="fa-solid ${i}"></i><span>${t}</span></button>`).join('')}
                <div class="sp-devs"><h4>Geräte<button type="button" class="mx-ib" data-k="devs" title="Aktualisieren" aria-label="Geräte aktualisieren"><i class="fa-solid fa-rotate"></i></button></h4><div class="sp-dl"></div><button type="button" class="btn sp-dis" data-k="disconnect"><i class="fa-solid fa-link-slash"></i>Trennen</button></div></aside>
                <section class="sp-main"></section></div>
                <footer class="sp-bar"><span class="sp-cov"></span><span class="sp-tiw"><span class="sp-ti"><b>–</b><small></small></span><button type="button" class="mx-ib sp-lk" data-k="like" hidden title="Zu Lieblingssongs hinzufügen" aria-label="Zu Lieblingssongs hinzufügen" aria-pressed="false"><i class="fa-regular fa-heart"></i></button><button type="button" class="mx-ib" data-k="addpl" hidden title="Zur Playlist hinzufügen" aria-label="Zur Playlist hinzufügen"><i class="fa-solid fa-plus"></i></button></span>
                    <div class="sp-ctl"><div class="sp-btns"><button type="button" class="mx-ib" data-c="shuffle" title="Zufall"><i class="fa-solid fa-shuffle"></i></button><button type="button" class="mx-ib" data-c="prev" title="Zurück"><i class="fa-solid fa-backward-step"></i></button><button type="button" class="sp-pp" data-c="pp" title="Wiedergabe/Pause (Leertaste)"><i class="fa-solid fa-play"></i></button><button type="button" class="mx-ib" data-c="next" title="Weiter"><i class="fa-solid fa-forward-step"></i></button><button type="button" class="mx-ib" data-c="repeat" title="Wiederholen"><i class="fa-solid fa-repeat"></i></button></div>
                        <div class="sp-prog"><small class="sp-pos">0:00</small><input type="range" class="sp-seek" min="0" max="1000" value="0" aria-label="Position"><small class="sp-dur">0:00</small></div></div>
                    <div class="sp-vol"><button type="button" class="mx-ib" data-k="queue" title="Warteschlange" aria-label="Warteschlange"><i class="fa-solid fa-list-ol"></i></button><button type="button" class="mx-ib sp-sl" data-k="sleep" title="Schlaf-Timer" aria-label="Schlaf-Timer"><i class="fa-solid fa-moon"></i><small></small></button><i class="fa-solid fa-volume-high"></i><input type="range" min="0" max="100" value="50" aria-label="Lautstärke"></div></footer>`;
            const seek = $('.sp-seek'); seek.addEventListener('input', () => { seeking = true; const it = st && st.item; if (it) $('.sp-pos').textContent = mmss(seek.value / 1000 * it.duration_ms); });
            seek.addEventListener('change', () => { const it = st && st.item; seeking = false; if (it) cmd('/me/player/seek?position_ms=' + Math.round(seek.value / 1000 * it.duration_ms)); });
            $('.sp-vol input').addEventListener('change', ev => { lastVol = Date.now(); cmd('/me/player/volume?volume_percent=' + ev.target.value); });
            startPoll(); showTab(tab); paintSleep();
        }
        const cur = () => { const p = st && st.progress_ms != null ? st.progress_ms : 0; return st && st.is_playing ? p + (performance.now() - at) : p; };
        const nowUri = () => (st && st.item && st.item.uri) || '';
        async function refresh() { if (document.hidden && st) return; try { st = await api('/me/player?additional_types=episode'); at = performance.now(); paint(); } catch (e) { if (e.auth) return connectView(); } }
        async function loadDevices() { try { devices = ((await api('/me/player/devices')) || {}).devices || []; } catch (e) { devices = []; } paintDevices(); }
        function startPoll() { refresh(); loadDevices(); clearInterval(poll); let n = 0; poll = setInterval(() => { if (!win.el.isConnected) return clearInterval(poll); refresh(); if (++n % 4 === 0) loadDevices(); }, 3000); }
        async function cmd(path, method = 'PUT', b) { try { await api(path, method, b); setTimeout(refresh, 350); return true; } catch (e) { toast(root, explain(e), true); if (e.status === 404) loadDevices(); return false; } }
        const target = () => (st && st.device && st.device.id) ? '' : (devices[0] ? '?device_id=' + encodeURIComponent(devices[0].id) : web.ready ? '?device_id=' + encodeURIComponent(web.id) : '');
        const play = payload => { lastPayload = payload; return cmd('/me/player/play' + target(), 'PUT', payload); };
        function paint() {
            if (!$('.sp-bar')) return; const it = st && st.item, playing = !!(st && st.is_playing), img = it && ((it.album && it.album.images && it.album.images[0]) || (it.images && it.images[0]));
            $('.sp-cov').style.backgroundImage = img ? `url("${img.url}")` : ''; $('.sp-ti b').textContent = it ? it.name : 'Nichts läuft';
            const dn = st && st.device ? (st.device.id === web.id ? 'Dieser Browser' : st.device.name) : '';
            $('.sp-ti small').textContent = it ? (it.artists ? names(it.artists) : (it.show && it.show.name) || '') + (dn ? ' · auf ' + dn : '') : (dn ? 'auf ' + dn : 'Kein aktives Gerät');
            $('[data-c="pp"] i').className = 'fa-solid ' + (playing ? 'fa-pause' : 'fa-play'); $('[data-c="shuffle"]').classList.toggle('on', !!(st && st.shuffle_state)); $('[data-c="repeat"]').classList.toggle('on', !!(st && st.repeat_state && st.repeat_state !== 'off'));
            $('.sp-dur').textContent = it ? mmss(it.duration_ms) : '0:00'; const dv = st && st.device; if (dv && dv.volume_percent != null && Date.now() - lastVol > 2500) $('.sp-vol input').value = dv.volume_percent;
            win.el.querySelector('.wt-title').textContent = it ? (playing ? '▶ ' : '') + it.name + ' – Spotify' : 'Spotify'; prog(); checkLike();
            body.querySelectorAll('.sp-tr[data-uri]').forEach(r => r.classList.toggle('on', r.dataset.uri === nowUri()));
            if (sleepEnd && it && playing && it.duration_ms - cur() < 4000) { sleepEnd = false; setTimeout(() => { cmd('/me/player/pause'); toast(root, 'Schlaf-Timer: Wiedergabe angehalten'); paintSleep(); }, Math.max(0, it.duration_ms - cur() - 400)); }
            if (tab === 'home' && !stack.length) home();
        }
        function prog() { const it = st && st.item; if (!it || seeking || !$('.sp-seek')) return; const c = Math.min(cur(), it.duration_ms); $('.sp-pos').textContent = mmss(c); $('.sp-seek').value = Math.round(c / it.duration_ms * 1000); }
        const progIv = setInterval(() => { if (!win.el.isConnected) return clearInterval(progIv); prog(); if (sleepAt) paintSleep(); }, 500);
        function paintDevices() {
            const ic = { Smartphone: 'fa-mobile-screen', Computer: 'fa-laptop', TV: 'fa-tv', Tablet: 'fa-tablet-screen-button', Speaker: 'fa-volume-high' }, el = $('.sp-dl'); if (!el) return;
            const webRow = devices.some(d => d.id === web.id) ? '' : `<button type="button" class="oa-row sp-web" data-web="1"${web.err ? ' disabled' : ''}><i class="fa-solid fa-globe"></i><span>Dieser Browser<small>${web.err ? esc(web.err) : web.loading && !web.ready ? 'Wird verbunden …' : 'Direkt hier hören (Premium)'}</small></span></button>`;
            el.innerHTML = webRow + (devices.map(d => `<button type="button" class="oa-row${d.is_active ? ' on' : ''}" data-dev="${esc(d.id)}"><i class="fa-solid ${d.id === web.id ? 'fa-globe' : ic[d.type] || 'fa-volume-high'}"></i><span>${esc(d.id === web.id ? 'Dieser Browser' : d.name)}<small>${d.is_active ? 'aktiv' : 'hierher wechseln'}</small></span></button>`).join('') || '<p class="oa-note">Kein weiteres Gerät gefunden. Öffne Spotify am Handy oder PC.</p>');
        }
        web.on = ev => { if (!win.el.isConnected) return; paintDevices(); if (ev === 'ready') setTimeout(loadDevices, 800); if (ev === 'state') setTimeout(refresh, 300); };
        async function useBrowser() {
            try {
                if (web.player && web.player.activateElement) web.player.activateElement();         // Browser verlangen einen Klick, bevor Ton abgespielt wird
                paintDevices(); const id = await webPlayer(); ls.set('sp_web', '1');
                if (lastPayload && !(st && st.item)) await api('/me/player/play?device_id=' + encodeURIComponent(id), 'PUT', lastPayload); else await api('/me/player', 'PUT', { device_ids: [id], play: true });
                setTimeout(refresh, 600); setTimeout(loadDevices, 900);
            } catch (e) { toast(root, e.message && !e.status ? e.message : explain(e), true); paintDevices(); }
        }

        // ---------- Gefällt mir, Zur Playlist, Warteschlange, Schlaf-Timer ----------
        function setLiked(uri, v) {
            liked.set(uri, v);
            body.querySelectorAll('.sp-lk').forEach(b => { const u = b.dataset.like || (b.dataset.k === 'like' ? nowUri() : ''); if (u !== uri) return; b.classList.toggle('on', v); b.setAttribute('aria-pressed', String(v)); b.title = v ? 'Aus Lieblingssongs entfernen' : 'Zu Lieblingssongs hinzufügen'; b.setAttribute('aria-label', b.title); b.firstElementChild.className = (v ? 'fa-solid' : 'fa-regular') + ' fa-heart'; });
        }
        async function checkLike() {
            const it = st && st.item, lb = $('[data-k="like"]'), ab = $('[data-k="addpl"]'); if (!lb) return;
            const isTrack = !!(it && it.uri && it.type !== 'episode'); lb.hidden = !isTrack; ab.hidden = !isTrack; if (!isTrack || it.uri === likeUri) return; likeUri = it.uri;
            if (liked.has(it.uri)) return setLiked(it.uri, liked.get(it.uri));
            try { const j = await api('/me/library/contains?uris=' + encodeURIComponent(it.uri)); if (Array.isArray(j)) setLiked(it.uri, !!j[0]); } catch (e) { /* unbekannt: Herz bleibt leer */ }
        }
        // Herzen in Listen: Status für sichtbare Titel nachladen (bis zu 40 je Anfrage)
        async function syncLikes() {
            const todo = [...new Set([...body.querySelectorAll('.sp-main [data-like]')].map(b => b.dataset.like))].filter(u => !liked.has(u));
            for (let i = 0; i < todo.length; i += 40) { const part = todo.slice(i, i + 40); try { const j = await api('/me/library/contains?uris=' + part.map(encodeURIComponent).join(',')); if (Array.isArray(j)) part.forEach((u, k) => setLiked(u, !!j[k])); } catch (e) { return; } }
            body.querySelectorAll('.sp-main [data-like]').forEach(b => { if (liked.has(b.dataset.like)) setLiked(b.dataset.like, liked.get(b.dataset.like)); });
        }
        async function toggleLike(uri) {
            if (!uri) return; const was = !!liked.get(uri); setLiked(uri, !was);
            try { await api('/me/library?uris=' + encodeURIComponent(uri), was ? 'DELETE' : 'PUT'); }
            catch (e) { try { await api('/me/library', was ? 'DELETE' : 'PUT', { uris: [uri] }); } catch (e2) { setLiked(uri, was); return toast(root, explain(e2), true); } }
            toast(root, was ? 'Aus Lieblingssongs entfernt' : 'Zu Lieblingssongs hinzugefügt'); libCache.tracks = null;
        }
        const getMe = () => meP || (meP = api('/me').catch(e => { meP = null; throw e; }));
        async function addToPlaylist(x, el) {
            if (!x || !x.uri) return toast(root, 'Gerade läuft nichts.', true);
            try {
                const me = await getMe(), j = await api('/me/playlists?limit=50'), own = ((j && j.items) || []).filter(p => p && ((p.owner && p.owner.id === me.id) || p.collaborative));
                if (!own.length) return toast(root, 'Du hast noch keine eigene Playlist.', true);
                const r = el.getBoundingClientRect(), up = r.top > innerHeight / 2;
                API.ctx(r.left, up ? r.top - 4 : r.bottom + 4, own.map(p => ['fa-list', p.name, async () => { try { await api('/playlists/' + p.id + '/items', 'POST', { uris: [x.uri] }); toast(root, `„${x.name}“ zu „${p.name}“ hinzugefügt`); } catch (e) { toast(root, explain(e), true); } }]), up);
            } catch (e) { toast(root, explain(e), true); }
        }
        async function addQueue(x) { try { await api('/me/player/queue?uri=' + encodeURIComponent(x.uri), 'POST'); toast(root, `„${x.name}“ kommt als Nächstes dran`); if (tab === 'queue' && !stack.length) showTab('queue'); } catch (e) { toast(root, explain(e), true); if (e.status === 404) loadDevices(); } }
        function setSleep(min, endOfTrack) {
            clearTimeout(sleepT); sleepAt = 0; sleepEnd = !!endOfTrack;
            if (min) { sleepAt = Date.now() + min * 60000; sleepT = setTimeout(() => { cmd('/me/player/pause'); toast(root, 'Schlaf-Timer: Wiedergabe angehalten'); setSleep(0); }, min * 60000); toast(root, 'Schlaf-Timer: Pause in ' + min + ' Minuten'); }
            else if (endOfTrack) toast(root, 'Schlaf-Timer: Pause am Ende dieses Titels');
            paintSleep();
        }
        function paintSleep() { const b = $('.sp-sl'); if (!b) return; const on = !!(sleepAt || sleepEnd); b.classList.toggle('on', on); b.lastElementChild.textContent = sleepAt ? Math.max(1, Math.ceil((sleepAt - Date.now()) / 60000)) + ' Min' : sleepEnd ? 'Titel' : ''; b.title = sleepAt ? 'Schlaf-Timer: Pause in ' + b.lastElementChild.textContent : sleepEnd ? 'Schlaf-Timer: Pause nach diesem Titel' : 'Schlaf-Timer'; }
        function sleepMenu(el) { const r = el.getBoundingClientRect(); API.ctx(r.left - 120, r.top - 4, [...[15, 30, 45, 60].map(m => ['fa-moon', m + ' Minuten', () => setSleep(m)]), ['fa-forward-step', 'Am Ende dieses Titels', () => setSleep(0, true)], (sleepAt || sleepEnd) && null, (sleepAt || sleepEnd) && ['fa-xmark', 'Schlaf-Timer aus', () => { setSleep(0); toast(root, 'Schlaf-Timer aus'); }]], true); }

        // ---------- Listen: Titel als Zeilen, alles andere als Karten ----------
        function trackRow(x, o = {}) {
            if (!x || !x.uri) return ''; const i = rows.push({ x, o }) - 1, img = thumb(x.images || (x.album && x.album.images) || (x.show && x.show.images) || o.img), lk = liked.get(x.uri), isT = x.type === 'track';
            const sub = o.sub || (isT ? names(x.artists) : x.type === 'episode' ? (x.show ? x.show.name : 'Folge') : x.type === 'chapter' ? 'Kapitel' : KIND[x.type] || '');
            return `<div class="sp-tr${nowUri() === x.uri ? ' on' : ''}" role="button" tabindex="0" data-r="${i}" data-uri="${esc(x.uri)}"><span class="sp-n">${o.idx || ''}</span>${img ? `<img src="${esc(img)}" alt="" loading="lazy">` : '<span class="sp-ph"><i class="fa-solid fa-music"></i></span>'}<span class="sp-tt"><b>${esc(x.name)}</b><small>${esc(sub)}</small></span><small class="sp-al">${esc(o.noAlbum ? '' : (x.album || {}).name || '')}</small>`
                + `<span class="sp-ra">${isT ? `<button type="button" class="mx-ib sp-lk${lk ? ' on' : ''}" data-like="${esc(x.uri)}" title="${lk ? 'Aus Lieblingssongs entfernen' : 'Zu Lieblingssongs hinzufügen'}" aria-label="${lk ? 'Aus Lieblingssongs entfernen' : 'Zu Lieblingssongs hinzufügen'}" aria-pressed="${!!lk}"><i class="fa-${lk ? 'solid' : 'regular'} fa-heart"></i></button><button type="button" class="mx-ib" data-addpl="${i}" title="Zur Playlist hinzufügen" aria-label="Zur Playlist hinzufügen"><i class="fa-solid fa-plus"></i></button>` : ''}<button type="button" class="mx-ib" data-q="${i}" title="Als Nächstes abspielen" aria-label="Zur Warteschlange"><i class="fa-solid fa-list-ol"></i></button></span><small class="sp-du">${o.when || mmss(x.duration_ms || 0)}</small></div>`;
        }
        const cardSub = x => x.type === 'artist' ? 'Künstler' : x.type === 'playlist' ? (x.owner && x.owner.display_name ? 'von ' + x.owner.display_name : 'Playlist') : x.type === 'album' ? (x.album_type === 'single' ? 'Single' : 'Album') + ' · ' + (names(x.artists) || (x.release_date || '').slice(0, 4)) : x.type === 'show' ? 'Podcast · ' + (x.publisher || '') : x.type === 'audiobook' ? 'Hörbuch · ' + names(x.authors) : KIND[x.type] || '';
        function card(x, sub) {
            if (!x || !x.uri) return ''; const i = rows.push({ x, o: {} }) - 1, img = big(x.images);
            return `<div class="sp-card" role="button" tabindex="0" data-r="${i}" title="${esc(x.name)}"><span class="sp-ci${x.type === 'artist' ? ' rnd' : ''}" style="${img ? `background-image:url('${esc(img)}')` : ''}">${img ? '' : `<i class="fa-solid ${x.type === 'artist' ? 'fa-user' : x.type === 'show' || x.type === 'episode' ? 'fa-podcast' : 'fa-music'}"></i>`}<button type="button" class="sp-cp" data-p="${i}" title="Abspielen" aria-label="${esc(x.name)} abspielen"><i class="fa-solid fa-circle-play"></i></button></span><b>${esc(x.name)}</b><small>${esc(sub || cardSub(x))}</small></div>`;
        }
        const tl = arr => arr.filter(Boolean).length ? `<div class="sp-tl">${arr.join('')}</div>` : '';
        const cards = arr => arr.filter(Boolean).length ? `<div class="sp-cards">${arr.join('')}</div>` : '';
        const sec = (t, html, extra) => html ? `<h3 class="sp-h">${t}${extra || ''}</h3>${html}` : '';
        const chips = (list, cur, attr) => `<div class="oa-chips sp-chips">${list.map(([k, t]) => `<button type="button" class="oa-chip${k === cur ? ' on' : ''}" ${attr}="${k}">${t}</button>`).join('')}</div>`;
        const empty = t => `<p class="oa-empty">${t}</p>`;
        const main = () => $('.sp-main');
        function load(html, keep) { if (!keep) rows = []; main().innerHTML = html || '<p class="oa-empty"><i class="fa-solid fa-spinner fa-spin"></i>Lädt …</p>'; if (html) syncLikes(); }
        function playRow(i) {
            const { x, o } = rows[i] || {}; if (!x) return;
            if (o.ctx) return play({ context_uri: o.ctx, offset: { uri: x.uri } });
            if (o.uris) return play({ uris: o.uris, offset: { position: Math.max(0, o.uris.indexOf(x.uri)) } });
            return play(PLAYABLE(x.type) ? { uris: [x.uri] } : { context_uri: x.uri });
        }
        function openRow(i) { const { x } = rows[i] || {}; if (!x) return; if (PLAYABLE(x.type)) return playRow(i); open({ k: x.type, id: x.id, uri: x.uri }); }

        // ---------- Reiter ----------
        function home() {
            const it = st && st.item, img = it && ((it.album && it.album.images && it.album.images[0]) || (it.images && it.images[0]));
            const box = main().querySelector('.sp-now'), h = `<div class="sp-now">${img ? `<img src="${esc(img.url)}" alt="">` : '<span class="sp-big"><i class="fa-solid fa-music"></i></span>'}<div><small>${st ? (st.is_playing ? 'Läuft gerade' : 'Pausiert') : 'Nichts läuft'}</small><h2>${esc(it ? it.name : 'Wähle eine Playlist oder suche einen Titel')}</h2><p>${esc(it ? names(it.artists) : '')}</p>${it && it.album ? `<p class="oa-note">${esc(it.album.name)}</p>` : ''}</div></div>`;
            if (box) { if (box._h !== h) { box.outerHTML = h; main().querySelector('.sp-now')._h = h; } } else { rows = []; main().innerHTML = h + '<div class="sp-home-more"></div>'; main().querySelector('.sp-now')._h = h; homeMore(); }
        }
        async function homeMore() {
            try { const [pl, rec] = await Promise.all([api('/me/playlists?limit=12'), api('/me/player/recently-played?limit=10').catch(() => null)]); const m = main().querySelector('.sp-home-more'); if (!m) return;
                const seen = new Set(), rl = ((rec && rec.items) || []).filter(x => x && x.track && !seen.has(x.track.uri) && seen.add(x.track.uri));
                m.innerHTML = sec('Deine Playlists', cards(((pl && pl.items) || []).map(x => card(x)))) + sec('Zuletzt gehört', tl(rl.map(x => trackRow(x.track)))); syncLikes();
            } catch (e) { /* Start bleibt ohne Listen */ }
        }
        async function showTab(t, sub) {
            tab = t; stack = []; body.querySelectorAll('[data-tab]').forEach(b => b.classList.toggle('on', b.dataset.tab === t));
            try {
                if (t === 'home') { main().innerHTML = ''; home(); }
                else if (t === 'search') { rows = []; main().innerHTML = `<input class="oa-in sp-q" type="search" placeholder="Was möchtest du hören?" value="${esc(q)}" aria-label="Spotify durchsuchen">${chips(QT, qType, 'data-qt')}<div class="sp-res"></div>`; const i = main().querySelector('.sp-q'); i.focus(); let tm = 0; i.addEventListener('input', () => { clearTimeout(tm); tm = setTimeout(() => { q = i.value.trim(); search(); }, 400); }); search(); }
                else if (t === 'lib' || t === 'liked') { if (t === 'liked') libType = 'tracks'; else if (sub) libType = sub; ls.set('sp_lib', libType); await lib(); }
                else if (t === 'top') { load(); topRange = sub || topRange; const [a, tr] = await Promise.all([api('/me/top/artists?limit=12&time_range=' + topRange), api('/me/top/tracks?limit=20&time_range=' + topRange)]); if (tab !== 'top') return;
                    const list = ((tr && tr.items) || []).filter(Boolean), uris = list.map(x => x.uri); rows = [];
                    load(chips(TT, topRange, 'data-tt') + (sec('Deine meistgehörten Titel', tl(list.map((x, i) => trackRow(x, { idx: i + 1, uris }))), list.length ? `<button type="button" class="btn pri sp-all" data-all="${esc(JSON.stringify(uris))}"><i class="fa-solid fa-play"></i>Alle abspielen</button>` : '') + sec('Deine Lieblingskünstler', cards(((a && a.items) || []).map(x => card(x)))) || empty('Dafür hast du noch nicht genug gehört.')), true); }
                else if (t === 'recent') { load(); const j = await api('/me/player/recently-played?limit=50'); if (tab !== 'recent') return; const seen = new Set(), list = ((j && j.items) || []).filter(x => x && x.track && !seen.has(x.track.uri) && seen.add(x.track.uri));
                    const when = s => { const d = new Date(s), m = Math.round((Date.now() - d) / 60000); return m < 60 ? 'vor ' + Math.max(1, m) + ' Min' : m < 1440 ? 'vor ' + Math.round(m / 60) + ' Std' : d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' }); };
                    rows = []; load(sec('Zuletzt gehört', tl(list.map(x => trackRow(x.track, { when: when(x.played_at) })))) || empty('Noch nichts gehört.'), true); }
                else if (t === 'queue') { load(); const j = await api('/me/player/queue'); if (tab !== 'queue') return; const c = j && j.currently_playing, ql = ((j && j.queue) || []).filter(Boolean).slice(0, 30); rows = [];
                    load((c ? sec('Läuft gerade', tl([trackRow(c)])) : '') + (sec('Als Nächstes', tl(ql.map((x, i) => trackRow(x, { idx: i + 1 })))) || (c ? empty('Danach ist nichts eingereiht.') : empty('Gerade läuft nichts.'))), true); }
            } catch (e) { if (e.auth) return connectView(); load(empty(e.status === 404 && t === 'queue' ? 'Kein aktives Gerät.' : esc(explain(e))), true); }
        }
        async function lib() {
            load(); const k = libType;
            try {
                const P = { playlists: ['/me/playlists?limit=50', j => j.items], tracks: ['/me/tracks?limit=50', j => j.items.map(x => x.track)], albums: ['/me/albums?limit=50', j => j.items.map(x => x.album)], artists: ['/me/following?type=artist&limit=50', j => j.artists.items], shows: ['/me/shows?limit=50', j => j.items.map(x => x.show)], episodes: ['/me/episodes?limit=50', j => j.items.map(x => x.episode)], audiobooks: ['/me/audiobooks?limit=50', j => j.items] }[k];
                const list = (libCache[k] || (libCache[k] = P[1](await api(P[0])) || [])).filter(Boolean); if (libType !== k || (tab !== 'lib' && tab !== 'liked')) return;
                if (k === 'tracks') list.forEach(x => liked.set(x.uri, true));
                const uris = k === 'tracks' ? list.map(x => x.uri) : null; rows = [];
                const html = k === 'tracks' || k === 'episodes' ? tl(list.map((x, i) => trackRow(x, uris ? { uris, idx: i + 1 } : { idx: i + 1 }))) : cards(list.map(x => card(x)));
                load(chips(LT, k, 'data-lt') + (list.length ? (uris ? `<div class="sp-acts"><button type="button" class="btn pri" data-all="${esc(JSON.stringify(uris))}"><i class="fa-solid fa-play"></i>Alle abspielen</button></div>` : '') + html : empty('Hier ist noch nichts.')), true);
            } catch (e) { libCache[k] = null; if (e.auth) return connectView(); load(chips(LT, k, 'data-lt') + empty(esc(explain(e))), true); }
        }
        async function search(more) {
            const box = main().querySelector('.sp-res'); if (!box) return; if (q.length < 2) { box.innerHTML = empty('Tippe mindestens zwei Buchstaben.'); return; }
            if (!more) { qOff = 0; rows = []; }
            try {
                const types = qType === 'all' ? 'track,artist,album,playlist,show,audiobook' : qType, lim = qType === 'all' ? 5 : 10;
                const j = await api('/search?type=' + types + '&limit=' + lim + '&offset=' + qOff + '&market=from_token&q=' + encodeURIComponent(q)), L = k => ((j[k + 's'] && j[k + 's'].items) || []).filter(Boolean);
                if (qType === 'all') box.innerHTML = (sec('Titel', tl(L('track').map(x => trackRow(x)))) + ['artist', 'album', 'playlist', 'show', 'audiobook'].map(k => sec({ artist: 'Künstler', album: 'Alben', playlist: 'Playlists', show: 'Podcasts', audiobook: 'Hörbücher' }[k], cards(L(k).map(x => card(x))))).join('')) || empty('Nichts gefunden.');
                else {
                    const items = L(qType), tot = (j[qType + 's'] || {}).total || 0, isT = qType === 'track', html = items.map(x => isT ? trackRow(x) : card(x)).join(''), old = more ? box.querySelector(isT ? '.sp-tl' : '.sp-cards') : null;
                    if (old) { old.insertAdjacentHTML('beforeend', html); const mb = box.querySelector('.sp-more'); if (mb) mb.remove(); } else box.innerHTML = items.length ? `<div class="${isT ? 'sp-tl' : 'sp-cards'}">${html}</div>` : empty('Nichts gefunden.');
                    qOff += items.length; if (items.length && qOff < tot && qOff < 200) box.insertAdjacentHTML('beforeend', '<button type="button" class="btn sp-more" data-k="more">Mehr laden</button>');
                }
                syncLikes();
            } catch (e) { if (e.auth) return connectView(); box.innerHTML = empty(esc(explain(e))); }
        }
        // Detailseiten (Album, Playlist, Künstler, Podcast, Hörbuch) mit „Zurück“
        async function open(v) {
            stack.push(v); load('<button type="button" class="btn sp-back" data-k="back"><i class="fa-solid fa-arrow-left"></i>Zurück</button><p class="oa-empty"><i class="fa-solid fa-spinner fa-spin"></i>Lädt …</p>');
            const head = (img, kind, title, sub, round) => `<button type="button" class="btn sp-back" data-k="back"><i class="fa-solid fa-arrow-left"></i>Zurück</button><div class="sp-dh">${img ? `<img src="${esc(img)}" alt=""${round ? ' class="rnd"' : ''}>` : '<span class="sp-big sm"><i class="fa-solid fa-music"></i></span>'}<div><small>${kind}</small><h2>${esc(title)}</h2><p class="oa-note">${esc(sub)}</p><div class="sp-acts"><button type="button" class="btn pri" data-ctxplay="${esc(v.uri)}"><i class="fa-solid fa-play"></i>Abspielen</button><button type="button" class="btn" data-shuf="${esc(v.uri)}"><i class="fa-solid fa-shuffle"></i>Zufällig</button></div></div></div>`;
            try {
                let html = ''; rows = []; const ctx = v.uri;
                if (v.k === 'album') { const a = await api('/albums/' + v.id), tr = ((a.tracks && a.tracks.items) || []).filter(Boolean);
                    html = head(big(a.images), 'Album', a.name, names(a.artists) + ' · ' + (a.release_date || '').slice(0, 4) + ' · ' + tr.length + ' Titel') + tl(tr.map((x, i) => trackRow(x, { idx: i + 1, ctx, noAlbum: true, img: a.images }))); }
                else if (v.k === 'playlist') { const pl = await api('/playlists/' + v.id), bx = pl.items || pl.tracks, list = ((bx && bx.items) || []).map(x => x && (x.item || x.track)).filter(x => x && x.uri);
                    html = head(big(pl.images), 'Playlist', pl.name, (pl.owner && pl.owner.display_name ? pl.owner.display_name : '') + (list.length ? ' · ' + list.length + ' Titel' : '')) + (list.length ? tl(list.map((x, i) => trackRow(x, { idx: i + 1, ctx }))) : empty('Spotify zeigt den Inhalt nur bei eigenen Playlists an. Abspielen geht trotzdem.')); }
                else if (v.k === 'artist') { const [a, al] = await Promise.all([api('/artists/' + v.id), api('/artists/' + v.id + '/albums?include_groups=album,single&limit=30')]);
                    html = head(big(a.images), 'Künstler', a.name, (a.genres || []).slice(0, 3).join(', '), true) + sec('Alben und Singles', cards(((al && al.items) || []).filter(Boolean).map(x => card(x, (x.album_type === 'single' ? 'Single' : 'Album') + ' · ' + (x.release_date || '').slice(0, 4))))); }
                else if (v.k === 'show') { const [sh, ep] = await Promise.all([api('/shows/' + v.id), api('/shows/' + v.id + '/episodes?limit=30')]);
                    html = head(big(sh.images), 'Podcast', sh.name, sh.publisher || '') + tl(((ep && ep.items) || []).filter(Boolean).map(x => trackRow(x, { sub: (x.release_date || '') + ' · ' + Math.round((x.duration_ms || 0) / 60000) + ' Min', ctx }))); }
                else if (v.k === 'audiobook') { const [ab, ch] = await Promise.all([api('/audiobooks/' + v.id), api('/audiobooks/' + v.id + '/chapters?limit=50')]);
                    html = head(big(ab.images), 'Hörbuch', ab.name, names(ab.authors)) + tl(((ch && ch.items) || []).filter(Boolean).map((x, i) => trackRow(x, { idx: i + 1, sub: Math.round((x.duration_ms || 0) / 60000) + ' Min', ctx }))); }
                if (stack[stack.length - 1] !== v) return; load(html, true);
            } catch (e) { if (stack[stack.length - 1] === v) load('<button type="button" class="btn sp-back" data-k="back"><i class="fa-solid fa-arrow-left"></i>Zurück</button>' + empty(esc(explain(e))), true); }
        }
        function back() { stack.pop(); const v = stack.pop(); if (v) open(v); else showTab(tab); }

        // ---------- Bedienung ----------
        body.addEventListener('click', ev => {
            const k = ev.target.closest('[data-k]');
            if (k) { const a = k.dataset.k;
                if (a === 'connect') return connect();
                if (a === 'disconnect') { try { localStorage.removeItem('sp_tok'); sessionStorage.removeItem('sp_tok'); } catch (x) { /* egal */ } return connectView(); }
                if (a === 'like') return toggleLike(nowUri()); if (a === 'addpl') return addToPlaylist(st && st.item, k); if (a === 'sleep') return sleepMenu(k);
                if (a === 'queue') return showTab('queue'); if (a === 'devs') return loadDevices(); if (a === 'back') return back(); if (a === 'more') return search(true);
            }
            const tb = ev.target.closest('[data-tab]'); if (tb) return showTab(tb.dataset.tab);
            const ch = ev.target.closest('[data-qt], [data-lt], [data-tt]'); if (ch) { if (ch.dataset.qt) { qType = ch.dataset.qt; body.querySelectorAll('[data-qt]').forEach(b => b.classList.toggle('on', b === ch)); return search(); } if (ch.dataset.lt) return showTab('lib', ch.dataset.lt); return showTab('top', ch.dataset.tt); }
            const lk = ev.target.closest('[data-like]'); if (lk) return toggleLike(lk.dataset.like);
            const ap = ev.target.closest('[data-addpl]'); if (ap) return addToPlaylist((rows[+ap.dataset.addpl] || {}).x, ap);
            const qu = ev.target.closest('[data-q]'); if (qu) { const r = rows[+qu.dataset.q]; return r && addQueue(r.x); }
            const pb = ev.target.closest('[data-p]'); if (pb) return playRow(+pb.dataset.p);
            const all = ev.target.closest('[data-all]'); if (all) return play({ uris: JSON.parse(all.dataset.all) });
            const cp = ev.target.closest('[data-ctxplay]'); if (cp) return play({ context_uri: cp.dataset.ctxplay });
            const sh = ev.target.closest('[data-shuf]'); if (sh) return api('/me/player/shuffle?state=true', 'PUT').catch(() => {}).then(() => play({ context_uri: sh.dataset.shuf }));
            const rw = ev.target.closest('[data-r]'); if (rw) return openRow(+rw.dataset.r);
            if (ev.target.closest('[data-web]')) { if (!web.err) useBrowser(); return; }
            const dv = ev.target.closest('[data-dev]'); if (dv) return cmd('/me/player', 'PUT', { device_ids: [dv.dataset.dev], play: !!(st && st.is_playing) }).then(loadDevices);
            const c = ev.target.closest('[data-c]'); if (!c) return; const playing = !!(st && st.is_playing);
            ({ pp: () => (playing ? cmd('/me/player/pause') : cmd('/me/player/play' + target())), next: () => cmd('/me/player/next', 'POST'), prev: () => cmd('/me/player/previous', 'POST'), shuffle: () => cmd('/me/player/shuffle?state=' + !(st && st.shuffle_state)),
                repeat: () => cmd('/me/player/repeat?state=' + ({ off: 'context', context: 'track', track: 'off' }[(st && st.repeat_state) || 'off'])) }[c.dataset.c] || (() => {}))();
        });
        body.addEventListener('keydown', ev => {
            const rw = ev.target.closest && ev.target.closest('[data-r]'); if (rw && (ev.key === 'Enter' || ev.key === ' ') && ev.target === rw) { ev.preventDefault(); return openRow(+rw.dataset.r); }
            if (ev.target.closest('input, textarea, button, [role="button"]')) return; if (ev.code === 'Space') { ev.preventDefault(); const b = $('[data-c="pp"]'); if (b) b.click(); }
        });
        body.addEventListener('contextmenu', ev => {
            const rw = ev.target.closest('[data-r]'); if (!rw) return; const r = rows[+rw.dataset.r]; if (!r) return; ev.preventDefault(); const x = r.x, isT = x.type === 'track', lk = liked.get(x.uri);
            API.ctx(ev.clientX, ev.clientY, [['fa-play', 'Abspielen', () => playRow(+rw.dataset.r)], PLAYABLE(x.type) && ['fa-list-ol', 'Als Nächstes abspielen', () => addQueue(x)], !PLAYABLE(x.type) && ['fa-up-right-from-square', 'Öffnen', () => open({ k: x.type, id: x.id, uri: x.uri })],
                isT && null, isT && ['fa-heart', lk ? 'Aus Lieblingssongs entfernen' : 'Zu Lieblingssongs hinzufügen', () => toggleLike(x.uri)], isT && ['fa-plus', 'Zur Playlist hinzufügen …', () => addToPlaylist(x, rw)]]);
        });
        function connect() {
            try { localStorage.setItem('sp_persist', '1'); } catch (x) { /* egal */ }
            const w = window.open('/spotify.html', 'jmspotify', 'width=520,height=760'); if (!w) return toast(root, 'Bitte Pop-ups für diese Seite erlauben.', true);
            const wt = $('.sp-wait'); if (wt) wt.hidden = false;
            const iv = setInterval(() => { if (tok()) { clearInterval(iv); try { w.close(); } catch (x) { /* egal */ } shell(); } else if (w.closed) { clearInterval(iv); if (wt) wt.hidden = true; } }, 1500);
        }
        win.onClose = () => { clearInterval(poll); clearInterval(progIv); clearTimeout(sleepT); web.on = () => {}; };
        if (tok()) { shell(); if (ls.get('sp_web') === '1') webPlayer().catch(() => {}); } else connectView();
    }
    JMOS_LAZY.register('spotify', { ui, init(api, user) { API = api; U = user; } });
})();

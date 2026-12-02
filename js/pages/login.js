// js/pages/login.js - Seiten-Code von /index.html (ausgelagert, damit der Browser ihn zwischenspeichern kann)
window.signingUp = false;

// Meldungen wie "Konto gesperrt" oder "wartet auf Freigabe" nach einer Weiterleitung anzeigen
showFlash();

// Wartungsmodus (Admin-Bereich): Anmeldung nur für Admins, Formulare ausgeblendet
let loginMaint = false;
function renderLoginMaint(m) {
    loginMaint = maintOn('/', m);
    $('lg-card').classList.toggle('maint', loginMaint);
    $('lg-maint-msg').innerText = (m && m.msg) || MAINT_DEFAULT_MSG;
    const u = maintUntilText(m); $('lg-maint-until').classList.toggle('hidden', !u); $('lg-maint-until').querySelector('span').innerText = u;
    if (!loginMaint) $('lg-card').classList.remove('adm');
}
function maintAdminLogin(on) { $('lg-card').classList.toggle('adm', on); $('auth-alert').classList.add('hidden'); if (on) setTimeout(() => $('login-email').focus(), 50); }
const maintReady = watchMaint().then(renderLoginMaint);
document.addEventListener('maint-change', e => renderLoginMaint(e.detail));

// ---------- Bekannte Konten auf diesem Gerät ----------
// Nur E-Mail, Name und Farbe, nie ein Passwort. Gespeichert wird nur mit "Angemeldet bleiben".
const KNOWN_KEY = 'jm_known', KNOWN_MAX = 4;
const AV_COLORS = ['#8b5cf6', '#0ea5e9', '#10b981', '#f59e0b', '#ef4444', '#ec4899', '#6366f1', '#14b8a6'];
const avColor = e => { let h = 0; for (const c of (e || '')) h = (h * 31 + c.charCodeAt(0)) >>> 0; return AV_COLORS[h % AV_COLORS.length]; };
const initials = (name, email) => { const p = (name || '').trim().split(/\s+/).filter(Boolean); return ((p.length ? p[0][0] + (p.length > 1 ? p[p.length - 1][0] : '') : (email || '?')[0]) || '?').toUpperCase(); };
function getKnown() { try { const a = JSON.parse(localStorage.getItem(KNOWN_KEY) || '[]'); return Array.isArray(a) ? a.filter(k => k && typeof k.email === 'string').slice(0, KNOWN_MAX) : []; } catch (e) { return []; } }
function setKnown(a) { try { a.length ? localStorage.setItem(KNOWN_KEY, JSON.stringify(a.slice(0, KNOWN_MAX))) : localStorage.removeItem(KNOWN_KEY); } catch (e) {} }
function rememberAccount(email, name) {
    email = (email || '').trim().toLowerCase(); if (!email) return;
    setKnown([{ email, name: name || '' }, ...getKnown().filter(k => k.email !== email)]);
}
let selAcct = null;                                        // gewählte E-Mail aus der Liste, null = andere Adresse eingeben
function renderKnown() {
    const list = getKnown(), box = $('known');
    if (selAcct && !list.some(k => k.email === selAcct)) selAcct = null;
    box.classList.toggle('hidden', !list.length);
    $('email-wrap').classList.toggle('hidden', !!selAcct);
    $('login-sub').textContent = selAcct ? 'Schön, dass du wieder da bist. Nur noch dein Passwort.' : list.length ? 'Wähle dein Konto oder melde dich mit einem anderen an.' : 'Schön, dass du wieder da bist.';
    if (selAcct) $('login-email').value = selAcct;
    box.innerHTML = '';
    list.forEach(k => {
        const b = document.createElement('div'); b.className = 'nb-acct' + (k.email === selAcct ? ' on' : ''); b.setAttribute('role', 'button'); b.tabIndex = 0;
        b.setAttribute('aria-pressed', k.email === selAcct ? 'true' : 'false');
        b.innerHTML = '<span class="nb-av"></span><span><b></b><small></small></span><button type="button" class="nb-x" title="Von diesem Gerät entfernen" aria-label="Konto von diesem Gerät entfernen"><i class="fa-solid fa-xmark"></i></button>';
        const av = b.querySelector('.nb-av'); av.textContent = initials(k.name, k.email); av.style.setProperty('--c', avColor(k.email));
        b.querySelector('b').textContent = k.name || k.email.split('@')[0]; b.querySelector('small').textContent = k.email;
        const pick = () => { selAcct = k.email; renderKnown(); $('login-password').focus(); };
        b.addEventListener('click', e => { if (!e.target.closest('.nb-x')) pick(); });
        b.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target === b) { e.preventDefault(); pick(); } });
        b.querySelector('.nb-x').addEventListener('click', () => { setKnown(getKnown().filter(x => x.email !== k.email)); if (selAcct === k.email) { selAcct = null; $('login-email').value = ''; } renderKnown(); });
        box.appendChild(b);
    });
    if (list.length) {
        const o = document.createElement('button'); o.type = 'button'; o.className = 'nb-acct other' + (selAcct ? '' : ' on');
        o.innerHTML = '<span class="nb-av"><i class="fa-solid fa-user-plus"></i></span><span><b>Anderes Konto</b><small>Mit einer anderen E-Mail anmelden</small></span>';
        o.addEventListener('click', () => { selAcct = null; $('login-email').value = ''; renderKnown(); $('login-email').focus(); });
        box.appendChild(o);
    }
}
selAcct = (getKnown()[0] || {}).email || null;
renderKnown();
if (matchMedia('(pointer: fine)').matches) $(selAcct ? 'login-password' : 'login-email').focus();   // gleich lostippen (nicht am Handy, sonst springt die Tastatur auf)

// "Angemeldet bleiben": Auswahl pro Gerät merken
try { const r = localStorage.getItem('jm_remember'); if (r !== null) $('login-remember').checked = r === '1'; } catch (e) {}

// ---------- Nach der Anmeldung ----------
// Eingeloggt: weiter. Während der Registrierung nicht, sonst fehlt das Profil noch.
// In der Wartung kommen nur Admins weiter, alle anderen werden gleich wieder abgemeldet.
let justSignedIn = false, pickUser = null;
auth.onAuthStateChanged(async user => {
    if (!user || window.signingUp) return;
    await maintReady;
    let data = null;
    try { const d = await db.collection('users').doc(user.uid).get(); if (d.exists) data = d.data(); } catch (e) {}
    if (loginMaint && !(data && isAdmin(data) && (data.status || 'active') === 'active')) {
        await auth.signOut();
        $('lg-card').classList.add('adm');
        showAuthAlert('Wegen Wartungsarbeiten können sich gerade nur Admins anmelden.');
        const b = $('btn-login'); b.disabled = false; b.innerText = 'Anmelden';
        return;
    }
    if (justSignedIn && data && (data.status || 'active') === 'active' && $('login-remember').checked)
        rememberAccount(user.email, data.displayName || [data.firstName, data.lastName].filter(Boolean).join(' '));
    // Am Handy immer das Dashboard. Gesperrte oder nicht freigegebene Konten fängt die Zielseite ab.
    if (!bigScreen() || !data || (data.status || 'active') !== 'active') return go('/menu.html');
    const url = entryUrl(data.userPrefs);
    if (url !== '/start.html') return go(url);
    showPick(user, data);                                   // am PC und noch nichts gemerkt: hier fragen
});
function go(url) { showView('wait'); window.location.href = url; }

function showPick(user, data) {
    pickUser = user;
    const name = data.firstName || (data.displayName || '').split(' ')[0] || '';
    $('pick-hi').textContent = name ? `Hallo ${name}, wohin?` : 'Hallo, wohin?';
    const av = $('pick-av'); av.textContent = initials(data.displayName || [data.firstName, data.lastName].join(' '), user.email); av.style.setProperty('--c', avColor((user.email || '').toLowerCase()));
    $('lg-card').classList.add('picking');
    showView('pick');
    setTimeout(() => document.querySelector('.nb-pick').focus(), 30);
}
async function pickGo(v) {
    if (!pickUser) return;
    if ($('pick-remember').checked) { try { await db.collection('users').doc(pickUser.uid).update({ 'userPrefs.entry': v }); } catch (e) { console.warn('Auswahl merken:', e); } }
    go(v === 'os' ? '/OS/' : '/menu.html');
}
document.querySelectorAll('.nb-pick').forEach(b => b.addEventListener('click', () => pickGo(b.dataset.go)));
document.addEventListener('keydown', e => {
    if ($('form-pick').classList.contains('hidden') || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === '1') pickGo('os'); else if (e.key === '2') pickGo('dash');
});

function setNet() { $('nb-net').classList.toggle('hidden', navigator.onLine); }
window.addEventListener('online', setNet); window.addEventListener('offline', setNet); setNet();

function showAuthAlert(msg, ok = false) {
    $('auth-alert-text').innerText = msg;
    $('auth-alert').className = 'nb-alert ' + (ok ? 'ok' : 'bad');
    $('auth-alert').querySelector('i').className = 'fa-solid ' + (ok ? 'fa-circle-check' : 'fa-circle-exclamation');
}

function showView(v) {
    $('auth-alert').classList.add('hidden');
    ['login', 'register', 'reset', 'pick', 'wait'].forEach(k => $('form-' + k).classList.toggle('hidden', k !== v));
    if (v === 'reset' && !$('reset-email').value) $('reset-email').value = $('login-email').value;
    const f = $('form-' + v); f.classList.remove('nb-enter'); void f.offsetWidth; f.classList.add('nb-enter');   // Formular gleitet beim Wechsel ein
    const first = { login: selAcct ? 'login-password' : 'login-email', register: 'reg-code', reset: 'reset-email' }[v];
    if (first && matchMedia('(pointer: fine)').matches) setTimeout(() => { const i = $(first); if (i && !i.value) i.focus(); }, 30);
}
function showRegisterView(show) { showView(show ? 'register' : 'login'); }

async function sendReset(e) {
    e.preventDefault();
    const email = $('reset-email').value.trim(), btn = $('btn-reset');
    btn.disabled = true; btn.innerText = 'Wird gesendet …';
    try {
        await auth.sendPasswordResetEmail(email);
    } catch (err) {
        const hint = { 'auth/invalid-email': 'Bitte eine gültige E-Mail-Adresse eingeben.', 'auth/too-many-requests': 'Zu viele Versuche. Bitte später erneut versuchen.', 'auth/network-request-failed': 'Netzwerkfehler. Bitte später erneut versuchen.' }[err.code];
        if (hint) { showAuthAlert(hint); btn.disabled = false; btn.innerText = 'Link senden'; return; }
        // Alle anderen Fälle (z. B. unbekannte Adresse) bewusst neutral beantworten, damit niemand Adressen ausprobieren kann
    }
    logSystemEvent('auth', 'Passwort-Reset angefordert', { attemptedEmail: email });
    btn.disabled = false; btn.innerText = 'Link senden';
    showView('login');
    showAuthAlert('Falls es ein Konto mit dieser Adresse gibt, ist der Link unterwegs. Schau auch im Spam-Ordner nach.', true);
}

async function handleSignIn(e) {
    e.preventDefault();
    $('auth-alert').classList.add('hidden');
    const email = (selAcct || $('login-email').value).trim(), password = $('login-password').value;
    const btn = $('btn-login'), remember = $('login-remember').checked;
    if (!email) { showAuthAlert('Bitte deine E-Mail-Adresse eingeben.'); $('login-email').focus(); return; }
    if (!password) { showAuthAlert('Bitte dein Passwort eingeben.'); $('login-password').focus(); return; }
    btn.disabled = true; btn.innerText = 'Wird angemeldet …';
    try { localStorage.setItem('jm_remember', remember ? '1' : '0'); } catch (x) {}
    try {
        // Angemeldet bleiben: Sitzung bleibt nach dem Schließen erhalten. Sonst endet sie mit dem Tab.
        try { const P = firebase.auth.Auth.Persistence; await auth.setPersistence(remember ? P.LOCAL : P.SESSION); } catch (x) {}
        justSignedIn = true;
        await auth.signInWithEmailAndPassword(email, password);   // Weiterleitung übernimmt onAuthStateChanged
    } catch (err) {
        logSystemEvent('auth', 'Fehlgeschlagener Login-Versuch', { attemptedEmail: email, reason: err.code || err.message });
        justSignedIn = false;
        showAuthAlert(err.code === 'auth/too-many-requests' ? 'Zu viele Versuche. Bitte warte kurz und versuch es dann noch einmal.'
            : err.code === 'auth/network-request-failed' ? 'Keine Verbindung zum Server. Bitte prüfe dein Internet.'
            : 'E-Mail oder Passwort stimmt nicht.');
        btn.disabled = false; btn.innerText = 'Anmelden';
        $('login-password').select();
    }
}

const normCode = v => (v || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
async function handleSignUp(e) {
    e.preventDefault();
    $('auth-alert').classList.add('hidden');
    const firstName = $('reg-firstname').value.trim(), lastName = $('reg-lastname').value.trim();
    const email = $('reg-email').value.trim(), password = $('reg-password').value, code = normCode($('reg-code').value);
    const btn = $('btn-register');
    if (code.length < 8) return showAuthAlert('Bitte den Einladungscode eingeben.');
    btn.disabled = true; btn.innerText = 'Code wird geprüft …';
    window.signingUp = true;
    let cred = null;
    try {
        // 1) Code prüfen, bevor ein Konto angelegt wird
        let inv; try { inv = await db.collection('invites').doc(code).get(); } catch (x) { throw Object.assign(new Error('Der Einladungscode konnte nicht geprüft werden. Bitte später erneut versuchen.'), { friendly: true }); }
        const d = inv.exists ? inv.data() : null, exp = d && d.expiresAt && d.expiresAt.toDate ? d.expiresAt.toDate() : null;
        if (!d) throw Object.assign(new Error('Dieser Einladungscode ist nicht gültig.'), { friendly: true });
        if (d.used) throw Object.assign(new Error('Dieser Einladungscode wurde bereits verwendet.'), { friendly: true });
        if (exp && exp < new Date()) throw Object.assign(new Error('Dieser Einladungscode ist abgelaufen.'), { friendly: true });
        btn.innerText = 'Konto wird angelegt …';
        cred = await auth.createUserWithEmailAndPassword(email, password);
        // 2) Profil anlegen und Code einlösen in EINEM Schreibvorgang. Die Datenbank-Regeln prüfen beides gemeinsam.
        const batch = db.batch();
        batch.set(db.collection('users').doc(cred.user.uid), {
            firstName, lastName, displayName: `${firstName} ${lastName}`, email, inviteCode: code,
            role: 'user', status: 'pending',
            permissions: { termine: true, pinnwand: true, aufgaben: true, zeit: false, finanzen: false, haushalt: false, gewohnheiten: false, tresor: false, wand: false, spotify: false, webapps: false, messenger: false, gruppen: false, admin: false },   // Standard für neue Konten: nur Startseite; mehr vergibt der Admin
            userPrefs: { notifyWork: true, notifyEvents: true },
            createdAt: TS()
        });
        batch.update(db.collection('invites').doc(code), { used: true, usedBy: cred.user.uid, usedAt: TS() });
        await batch.commit();
        logSystemEvent('auth', 'Registrierung per Einladung', { email, code: code.slice(0, 4) + '…' });
        await auth.signOut();
        $('form-register').reset();
        showRegisterView(false);
        showAuthAlert('Geschafft. Sobald ein Admin dein Konto freigibt, kannst du dich anmelden.', true);
    } catch (err) {
        if (cred?.user) await cred.user.delete().catch(() => {});
        showAuthAlert(err.friendly ? err.message
            : err.code === 'auth/email-already-in-use' ? 'Diese E-Mail ist bereits registriert.'
            : err.code === 'auth/weak-password' ? 'Passwort zu schwach (mindestens 8 Zeichen).'
            : err.code === 'permission-denied' ? 'Der Einladungscode konnte nicht eingelöst werden (bereits verwendet oder abgelaufen).'
            : 'Registrierung fehlgeschlagen: ' + err.message);
    } finally {
        window.signingUp = false;
        btn.disabled = false; btn.innerText = 'Zugang anfragen';
    }
}

// ---------- Kontaktformular ----------
let contactFrom = null;
function openContact() { contactFrom = document.activeElement; $('c-sent').classList.add('hidden'); $('c-form').classList.remove('hidden'); $('c-error').classList.add('hidden'); $('modal-contact').classList.remove('hidden'); setTimeout(() => $('c-name').focus(), 30); }
function closeContact() { $('modal-contact').classList.add('hidden'); if (contactFrom && contactFrom.focus) contactFrom.focus(); }
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('modal-contact').classList.contains('hidden')) closeContact(); });
$('modal-contact').addEventListener('click', e => { if (e.target === $('modal-contact')) closeContact(); });
async function sendContact(e) {
    e.preventDefault();
    const done = () => { $('c-form').reset(); $('c-count').innerText = '0 / 1500'; $('c-form').classList.add('hidden'); $('c-sent').classList.remove('hidden'); };
    if ($('c-web').value) return done();                                  // Lockfeld: Bots bekommen scheinbar Erfolg
    const err = m => { $('c-error').innerText = m; $('c-error').classList.remove('hidden'); };
    let last = 0; try { last = +localStorage.getItem('contact_last') || 0; } catch (x) {}
    if (Date.now() - last < 60000) return err('Bitte warte kurz, bevor du eine weitere Nachricht sendest.');
    const name = $('c-name').value.trim(), email = $('c-email').value.trim(), message = $('c-msg').value.trim();
    if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return err('Bitte eine gültige E-Mail-Adresse eingeben oder das Feld leer lassen.');
    const btn = $('c-btn'); btn.disabled = true; btn.innerText = 'Wird gesendet …';
    try {
        const sent = await limitedAdd('contact', 'contact_messages', { name, email, message, read: false, createdAt: TS() });
        if (!sent) return err('Heute können leider keine weiteren Nachrichten angenommen werden. Bitte versuche es morgen noch einmal.');
        try { localStorage.setItem('contact_last', String(Date.now())); } catch (x) {}
        done();
    } catch (ex) { console.error('Kontakt senden:', ex); err('Senden fehlgeschlagen (' + (ex.code || ex.message) + '). Bitte später erneut versuchen.'); }
    finally { btn.disabled = false; btn.innerText = 'Senden'; }
}

// Einladungslink: /?code=ABCDE12345 öffnet direkt die Registrierung mit eingetragenem Code
(function () {
    const c = normCode(new URLSearchParams(location.search).get('code'));
    if (c) { showView('register'); $('reg-code').value = c; history.replaceState(null, '', location.pathname); }
})();

// ---------- Bedienkomfort ----------
function togglePw(id, btn) {
    const i = $(id), show = i.type === 'password'; i.type = show ? 'text' : 'password';
    btn.querySelector('i').className = 'fa-solid ' + (show ? 'fa-eye-slash' : 'fa-eye'); btn.setAttribute('aria-label', show ? 'Passwort verbergen' : 'Passwort anzeigen'); i.focus();
}
// Hinweis, wenn die Feststelltaste aktiv ist
[['login-password', 'caps-login'], ['reg-password', 'caps-reg']].forEach(([inp, hint]) => {
    const f = e => { if (e.getModifierState) $(hint).classList.toggle('hidden', !e.getModifierState('CapsLock')); };
    $(inp).addEventListener('keydown', f); $(inp).addEventListener('keyup', f); $(inp).addEventListener('blur', () => $(hint).classList.add('hidden'));
});
function regMeter() {
    const p = $('reg-password').value; let s = 0;
    if (p.length >= 8) s++; if (p.length >= 12) s++; if (/[a-z]/.test(p) && /[A-Z]/.test(p)) s++; if (/\d/.test(p)) s++; if (/[^A-Za-z0-9]/.test(p)) s++;
    s = p ? Math.max(1, Math.min(4, s)) : 0;
    const L = [['', '#475569'], ['Schwach', '#ef4444'], ['Geht so', '#f59e0b'], ['Gut', '#84cc16'], ['Stark', '#22c55e']][s];
    $('reg-bar').style.width = (p ? Math.max(12, s * 25) : 0) + '%'; $('reg-bar').style.background = L[1]; $('reg-meter-txt').textContent = L[0];
}

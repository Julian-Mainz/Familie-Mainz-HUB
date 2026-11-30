// js/theme.js - wird als erstes Skript im <head> geladen (ohne defer), damit nichts aufblitzt:
// helles oder dunkles Design, Karten-Raster bis zum Sortieren verstecken und die Dateiversionen für nachgeladene Skripte.
// Alles andere (Firebase, Seiten-Code) kommt mit "defer" und blockiert das erste Anzeigen nicht mehr.
(function () {
    const safe = fn => { try { return fn(); } catch (e) { return null; } };
    window.safeStore = window.safeStore || safe;
    // Versionsnummern der Dateien (trägt die GitHub-Action ein). assetUrl('/js/settings.js') -> '/js/settings.js?v=ab12cd34'
    window.ASSET_V = {"/OS/app-admin.js":"b292404a","/OS/app-changelog.js":"450d2b4b","/OS/app-finanzen.js":"b82e34d1","/OS/app-haushalt.js":"d5916fa7","/OS/app-kalender.js":"21688919","/OS/app-kit.js":"5d2342d4","/OS/app-speicher.js":"88e8f83d","/OS/app-spotify.js":"5b5ea06d","/OS/app-tresor.js":"541ed744","/OS/app-vertraege.js":"a5194f02","/OS/app-wetter.js":"feee7980","/OS/app-zeichnen.js":"8d6783e2","/OS/app-zeit.js":"6ecbafd0","/OS/apps.js":"3a9efc75","/OS/calc.js":"26b0e403","/OS/chart.js":"e0093e54","/OS/contacts.js":"cee5be90","/OS/docx.js":"1d432796","/OS/editor.js":"966d4a62","/OS/explorer.js":"f8aadb8d","/OS/extras.js":"c66d2f03","/OS/live.js":"b8c746dd","/OS/messenger.js":"5789e281","/OS/more.js":"e35b151a","/OS/office.js":"ac6dfa8e","/OS/officekit.js":"beb9d3e7","/OS/os-icons.css":"9aa4d9c7","/OS/os.css":"60f2f9e5","/OS/os.js":"ba6e0051","/OS/plus.js":"abec4224","/OS/pptx.js":"1e0f22b5","/OS/season.js":"1a6bd43b","/OS/setwin.js":"daa9de54","/OS/sheetcore.js":"556a4d5e","/OS/shell.js":"e72c727d","/OS/slides.js":"6c676d46","/OS/social.js":"167105eb","/OS/sound.js":"003189d2","/OS/taskman.js":"61874436","/OS/tools.js":"f9704f22","/OS/widgets.js":"26644237","/OS/writer.js":"6fb1d668","/OS/zip.js":"ec5ca428","/assets/css/wand.css":"362c63f7","/assets/haushalt.css":"e5242fda","/assets/icons.css":"172b4aef","/assets/layout.css":"af1abb40","/assets/light.css":"3ab881b3","/assets/space.css":"6a03cf86","/assets/ui.css":"e86af0ba","/assets/ux.css":"5dadaea8","/js/cal-remind.js":"a3dc3fc0","/js/calendar-core.js":"205fb9b3","/js/drawer.js":"35b38d02","/js/emoji-data.js":"cd8b4940","/js/emoji-picker.js":"c51a2242","/js/firebase-init.js":"5243cd4a","/js/gamesave.js":"b3e8bf75","/js/haushalt-med.js":"c67427cd","/js/haushalt-more.js":"45d232a9","/js/haushalt.js":"478bb04b","/js/layout.js":"65577de7","/js/messenger-core.js":"793776e2","/js/pages/admin.js":"e8b8e8da","/js/pages/changelog.js":"5d68bdcb","/js/pages/dokumente.js":"8b1ef28d","/js/pages/finanzen.js":"1379bc06","/js/pages/haushalt.js":"111e9f58","/js/pages/login.js":"8ce85038","/js/pages/menu.js":"9b60e5b2","/js/pages/messenger.js":"8ee28a51","/js/pages/passwort.js":"be5b294b","/js/pages/profil.js":"fa5e4b93","/js/pages/spotify.js":"8f505b22","/js/pages/start.js":"4c9b4301","/js/pages/wand.js":"e29f01c8","/js/pages/zeiterfassung.js":"96a8ffd2","/js/search.js":"81234adf","/js/settings.js":"b3e3053f","/js/space.js":"6b19e834","/js/timesheet-pdf.js":"0ca24e09","/js/timesheet.js":"505b6dd4","/js/update.js":"913a3f5e","/js/ux.js":"34deac13","/js/vendor/firebase-app-compat.js":"c066068f","/js/vendor/firebase-auth-compat.js":"4d9f6e50","/js/vendor/firebase-firestore-compat.js":"53cdabb9"}; /*ASSET_V*/
    window.assetUrl = p => (ASSET_V[p] ? p + '?v=' + ASSET_V[p] : p);
    // Seiten mit frei anpassbaren Karten: Raster bleibt unsichtbar, bis js/layout.js die Karten sortiert hat
    if (document.querySelector('link[href*="/assets/layout.css"]')) document.documentElement.classList.add('lay-js');
})();

// Seiten mit /assets/light.css bekommen ein echtes helles Design (Klasse "hell" an <html>).
// Seiten ohne light.css nutzen weiter den Farbfilter als Notlösung.
// Seiten, die immer dunkel bleiben sollen (Wandkalender), setzen <html data-theme-lock="dark">.
(function () {
    const css = document.createElement('style');
    css.textContent = 'html.light:not(.hell){filter:invert(.94) hue-rotate(180deg)}html.light:not(.hell) img,html.light:not(.hell) video,html.light:not(.hell) iframe{filter:invert(1) hue-rotate(180deg)}';
    document.head.appendChild(css);
})();
window.applyTheme = function () {
    const lock = document.documentElement.dataset.themeLock;
    const pref = lock || window.safeStore(() => localStorage.getItem('theme')) || 'dark';
    const light = pref === 'light' || (pref === 'auto' && window.matchMedia && matchMedia('(prefers-color-scheme: light)').matches);
    const own = !!document.querySelector('link[href*="/assets/light.css"]');       // Seite hat ein echtes helles Design
    document.documentElement.classList.toggle('light', light);
    document.documentElement.classList.toggle('hell', light && own);
    const m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = light ? (own ? '#eef1f6' : '#f1f5f9') : '#080c14';
    window.updateThemeButtons();
};
window.updateThemeButtons = function () {
    const light = document.documentElement.classList.contains('light');
    document.querySelectorAll('[data-theme-icon]').forEach(el => { el.classList.toggle('fa-sun', light); el.classList.toggle('fa-moon', !light); });
    document.querySelectorAll('[data-theme-text]').forEach(el => { el.textContent = light ? 'Hell' : 'Dunkel'; });
};
window.toggleTheme = function () {
    window.safeStore(() => localStorage.setItem('theme', document.documentElement.classList.contains('light') ? 'dark' : 'light'));
    applyTheme();
};
applyTheme();
document.addEventListener('DOMContentLoaded', () => updateThemeButtons());

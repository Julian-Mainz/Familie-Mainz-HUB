// OS/app-wetter.js – Wetter als eigene OS-App: aktuelle Lage, Regen in den nächsten 2 Stunden, Verlauf über 48 Stunden, 10 Tage,
// Luftqualität und Pollen sowie amtliche Unwetterwarnungen. Daten: Open-Meteo (kostenlos, ohne Schlüssel), Warnungen: Deutscher Wetterdienst über Bright Sky.
// Orte liegen im eigenen Profil (userPrefs.wetter); „Als Startort“ setzt userPrefs.home.weather, den Ort von Startseite und Wetter-Widget.
(function () {
    'use strict';
    const { esc, toast } = OAK;
    let API = null, U = null;
    const DEF = { name: 'Düren', sub: 'Nordrhein-Westfalen, Deutschland', lat: 50.8021, lon: 6.4836 };
    const COL = 52;                                         // Breite einer Stunde im Verlauf (px)
    const cache = new Map();                                // Wetterdaten je Ort (15 Minuten gültig)

    // ---------- Wetterschlüssel (WMO) → Text, Symbol, Farbe ----------
    const TXT = { 0: 'Klar', 1: 'Überwiegend klar', 2: 'Teilweise bewölkt', 3: 'Bedeckt', 45: 'Nebel', 48: 'Nebel mit Reif', 51: 'Leichter Nieselregen', 53: 'Nieselregen', 55: 'Starker Nieselregen',
        56: 'Gefrierender Nieselregen', 57: 'Gefrierender Nieselregen', 61: 'Leichter Regen', 63: 'Regen', 65: 'Starker Regen', 66: 'Gefrierender Regen', 67: 'Gefrierender Regen',
        71: 'Leichter Schneefall', 73: 'Schneefall', 75: 'Starker Schneefall', 77: 'Schneegriesel', 80: 'Leichte Regenschauer', 81: 'Regenschauer', 82: 'Heftige Regenschauer',
        85: 'Leichte Schneeschauer', 86: 'Starke Schneeschauer', 95: 'Gewitter', 96: 'Gewitter mit Hagel', 99: 'Schweres Gewitter mit Hagel' };
    const txt = c => TXT[c] || (c >= 95 ? 'Gewitter' : c >= 80 ? 'Schauer' : c >= 71 ? 'Schnee' : c >= 51 ? 'Regen' : c >= 45 ? 'Nebel' : 'Bewölkt');
    function ic(c, day = 1) {
        if (c <= 1) return day ? ['fa-sun', '#fbbf24'] : ['fa-moon', '#c7d2fe'];
        if (c === 2) return day ? ['fa-cloud-sun', '#fcd34d'] : ['fa-cloud-moon', '#a5b4fc'];
        if (c === 3) return ['fa-cloud', '#94a3b8'];
        if (c <= 48) return ['fa-smog', '#94a3b8'];
        if (c <= 57) return ['fa-cloud-rain', '#7dd3fc'];
        if (c === 65 || c === 67 || c === 82) return ['fa-cloud-showers-heavy', '#38bdf8'];
        if (c <= 67) return ['fa-cloud-rain', '#38bdf8'];
        if (c <= 77 || c === 85 || c === 86) return ['fa-snowflake', '#c7d2fe'];
        if (c <= 81) return day ? ['fa-cloud-sun-rain', '#38bdf8'] : ['fa-cloud-moon-rain', '#38bdf8'];
        return ['fa-cloud-bolt', '#f59e0b'];
    }
    const icon = (c, day, cls = '') => { const [i, col] = ic(c, day); return `<i class="fa-solid ${i} ${cls}" style="color:${col}" aria-hidden="true"></i>`; };
    // Hintergrund der großen Karte je nach Wetter und Tageszeit
    function sky(c, day) {
        if (!day) return c >= 95 ? ['#1e1b2e', '#4c1d95'] : c >= 51 ? ['#0b1220', '#1e3a5f'] : ['#0b1026', '#312e81'];
        if (c >= 95) return ['#1f2937', '#7c2d12'];
        if (c >= 71 && c <= 77 || c === 85 || c === 86) return ['#334155', '#64748b'];
        if (c >= 51) return ['#1e293b', '#0e7490'];
        if (c >= 45) return ['#334155', '#475569'];
        if (c === 3) return ['#334155', '#52637a'];
        return ['#1d4ed8', '#0ea5e9'];
    }
    const DIRS = ['N', 'NO', 'O', 'SO', 'S', 'SW', 'W', 'NW'];
    const dir = d => DIRS[Math.round(((d % 360) + 360) % 360 / 45) % 8];
    const r0 = n => n == null || isNaN(n) ? '–' : Math.round(n);
    const dec1 = n => (Number(n) || 0).toLocaleString('de-DE', { maximumFractionDigits: 1 });
    const hm = s => s ? s.slice(11, 16) : '–';
    const pD = s => new Date(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10));
    const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
    const dayName = (s, long) => { const t = today(), tm = new Date(); tm.setDate(tm.getDate() + 1); const tms = `${tm.getFullYear()}-${String(tm.getMonth() + 1).padStart(2, '0')}-${String(tm.getDate()).padStart(2, '0')}`;
        return s === t ? 'Heute' : s === tms ? 'Morgen' : pD(s).toLocaleDateString('de-DE', long ? { weekday: 'long', day: 'numeric', month: 'long' } : { weekday: 'short', day: '2-digit', month: '2-digit' }); };
    const uvTxt = u => u == null ? '' : u < 3 ? 'niedrig' : u < 6 ? 'mäßig' : u < 8 ? 'hoch' : u < 11 ? 'sehr hoch' : 'extrem';
    const AQI = [[20, 'Gut', '#4ade80'], [40, 'Ziemlich gut', '#a3e635'], [60, 'Mäßig', '#facc15'], [80, 'Schlecht', '#fb923c'], [100, 'Sehr schlecht', '#f87171'], [1e9, 'Extrem schlecht', '#c084fc']];
    const aqi = v => AQI.find(a => v <= a[0]);
    // Pollen (Körner/m³) → 0 keine, 1 gering, 2 mittel, 3 hoch – grobe Schwellen je Pflanze
    const POLLEN = [['birch_pollen', 'Birke', [1, 15, 90]], ['alder_pollen', 'Erle', [1, 15, 90]], ['grass_pollen', 'Gräser', [1, 10, 50]], ['mugwort_pollen', 'Beifuß', [1, 5, 30]], ['ragweed_pollen', 'Ambrosia', [1, 5, 20]]];
    const PLV = ['keine', 'gering', 'mittel', 'hoch'];
    const SEV = { minor: ['Wetterwarnung', '#facc15'], moderate: ['Markante Wetterwarnung', '#fb923c'], severe: ['Unwetterwarnung', '#f87171'], extreme: ['Extremes Unwetter', '#c084fc'] };
    const inDE = p => p.lat > 47.2 && p.lat < 55.1 && p.lon > 5.8 && p.lon < 15.1;
    const key = p => `${(+p.lat).toFixed(3)},${(+p.lon).toFixed(3)}`;

    // ---------- Daten holen ----------
    const getJSON = async (url, ms = 12000) => { const c = new AbortController(), t = setTimeout(() => c.abort(), ms); try { const r = await fetch(url, { signal: c.signal }); if (!r.ok) throw new Error('HTTP ' + r.status); return await r.json(); } finally { clearTimeout(t); } };
    const FC = 'current=temperature_2m,apparent_temperature,relative_humidity_2m,dew_point_2m,is_day,weather_code,cloud_cover,pressure_msl,wind_speed_10m,wind_direction_10m,wind_gusts_10m,precipitation'
        + '&hourly=temperature_2m,precipitation_probability,precipitation,weather_code,is_day,wind_speed_10m'
        + '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,sunrise,sunset,uv_index_max,wind_speed_10m_max,wind_gusts_10m_max,wind_direction_10m_dominant'
        + '&minutely_15=precipitation&forecast_minutely_15=8&forecast_days=10&timezone=auto&wind_speed_unit=kmh';
    async function load(p, force) {
        const k = key(p), c = cache.get(k);
        if (!force && c && Date.now() - c.at < 15 * 60000) return c;
        const [fc, air, warn] = await Promise.all([
            getJSON(`https://api.open-meteo.com/v1/forecast?latitude=${p.lat}&longitude=${p.lon}&${FC}`),
            getJSON(`https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${p.lat}&longitude=${p.lon}&current=european_aqi,pm2_5,pm10,ozone,nitrogen_dioxide,${POLLEN.map(x => x[0]).join(',')}&hourly=${POLLEN.map(x => x[0]).join(',')}&forecast_days=2&timezone=auto`).catch(() => null),
            inDE(p) ? getJSON(`https://api.brightsky.dev/alerts?lat=${p.lat}&lon=${p.lon}&tz=Europe/Berlin`).catch(() => null) : Promise.resolve(null),
        ]);
        const v = { fc, air, warn, at: Date.now() }; cache.set(k, v);
        try { localStorage.setItem('wx_last', JSON.stringify({ k, fc, at: v.at })); } catch (x) {}
        return v;
    }
    async function search(q) {
        const j = await getJSON(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=8&language=de&format=json`);
        return (j.results || []).map(r => ({ name: r.name, sub: [r.admin1, r.country].filter(Boolean).join(', '), lat: r.latitude, lon: r.longitude }));
    }

    function ui(body, win) {
        const P0 = (U.userPrefs || {}).wetter || {}, home = ((U.userPrefs || {}).home || {}).weather;
        let orte = Array.isArray(P0.orte) && P0.orte.length ? P0.orte.slice(0, 12) : [home && isFinite(home.lat) ? { name: home.name || 'Startort', sub: home.sub || '', lat: +home.lat, lon: +home.lon } : DEF];
        let sel = Math.min(Math.max(0, +P0.sel || 0), orte.length - 1), cur = null, day = '', timer = 0, sideWx = {};
        body.innerHTML = `<div class="oa oa-we" style="--m:#38bdf8;--mr:56,189,248"><div class="oa-h"><span class="oa-ico"><i class="fa-solid fa-cloud-sun"></i></span><div><h2>Wetter</h2><small class="we-sub">Lädt …</small></div><span class="oa-sp"></span>
                <div class="we-find"><i class="fa-solid fa-magnifying-glass"></i><input class="oa-in" type="search" placeholder="Ort suchen, z. B. Köln" aria-label="Ort suchen" autocomplete="off"><div class="we-res" hidden></div></div>
                <button type="button" class="mx-ib" data-a="gps" title="Meinen Standort verwenden" aria-label="Meinen Standort verwenden"><i class="fa-solid fa-location-crosshairs"></i></button>
                <button type="button" class="mx-ib" data-a="reload" title="Aktualisieren" aria-label="Aktualisieren"><i class="fa-solid fa-rotate"></i></button></div>
            <div class="we-wrap"><aside class="we-side"><div class="we-sh">Meine Orte</div><div class="we-list"></div><p class="oa-note">Ort oben suchen, um ihn hinzuzufügen. Der Stern macht ihn zum Startort für Startseite und Widget.</p></aside>
                <div class="we-main"><div class="we-chips"></div><div class="we-body"><p class="oa-empty"><i class="fa-solid fa-spinner fa-spin"></i>Wetter wird geladen …</p></div></div></div></div>`;
        const $ = s => body.querySelector(s), root = $('.oa'), main = $('.we-body');
        const isHome = p => { const h = ((U.userPrefs || {}).home || {}).weather; return !!h && Math.abs(h.lat - p.lat) < .01 && Math.abs(h.lon - p.lon) < .01; };

        async function persist() {
            const v = { orte: orte.map(o => ({ name: String(o.name).slice(0, 60), sub: String(o.sub || '').slice(0, 80), lat: +(+o.lat).toFixed(4), lon: +(+o.lon).toFixed(4), ...(o.gps ? { gps: true } : {}) })), sel };
            U.userPrefs = U.userPrefs || {}; U.userPrefs.wetter = v;
            try { await db.collection('users').doc(U.uid).update({ 'userPrefs.wetter': v }); } catch (x) { console.warn('Wetter-Orte nicht gespeichert:', x); }
        }
        async function setHome(p) {
            const v = { name: p.name, lat: +p.lat, lon: +p.lon };
            U.userPrefs = U.userPrefs || {}; U.userPrefs.home = U.userPrefs.home || {}; U.userPrefs.home.weather = v;
            try { await db.collection('users').doc(U.uid).update({ 'userPrefs.home.weather': v }); toast(root, `${p.name} ist jetzt dein Startort.`); } catch (x) { toast(root, 'Speichern fehlgeschlagen: ' + x.message, true); }
            side();
        }
        // ---------- Seitenleiste: gespeicherte Orte mit aktueller Temperatur ----------
        function side() {
            const row = (o, i) => { const w = sideWx[key(o)]; return `<div class="we-pl${i === sel ? ' on' : ''}" data-i="${i}" role="button" tabindex="0"><span class="we-pli">${w ? icon(w.c, w.d) : '<i class="fa-solid fa-location-dot" style="color:#64748b"></i>'}</span>
                <span class="we-pln"><b>${o.gps ? '<i class="fa-solid fa-location-arrow" title="Dein Standort"></i> ' : ''}${esc(o.name)}</b><small>${esc(o.sub || '')}</small></span><span class="we-plt">${w ? r0(w.t) + '°' : ''}</span>
                <button type="button" class="we-star${isHome(o) ? ' on' : ''}" data-home="${i}" title="${isHome(o) ? 'Startort' : 'Als Startort festlegen'}" aria-label="Als Startort festlegen"><i class="fa-${isHome(o) ? 'solid' : 'regular'} fa-star"></i></button>
                ${orte.length > 1 ? `<button type="button" class="we-x" data-rm="${i}" title="Entfernen" aria-label="${esc(o.name)} entfernen"><i class="fa-solid fa-xmark"></i></button>` : ''}</div>`; };
            $('.we-list').innerHTML = orte.map(row).join('');
            $('.we-chips').innerHTML = orte.map((o, i) => `<button type="button" class="oa-chip${i === sel ? ' on' : ''}" data-i="${i}">${esc(o.name)}</button>`).join('');
        }
        async function sideTemps() {
            try {
                const j = await getJSON(`https://api.open-meteo.com/v1/forecast?latitude=${orte.map(o => o.lat).join(',')}&longitude=${orte.map(o => o.lon).join(',')}&current=temperature_2m,weather_code,is_day&timezone=auto`);
                (Array.isArray(j) ? j : [j]).forEach((r, i) => { if (orte[i] && r && r.current) sideWx[key(orte[i])] = { t: r.current.temperature_2m, c: r.current.weather_code, d: r.current.is_day }; });
                side();
            } catch (x) { /* nur Zusatz */ }
        }

        // ---------- Hauptansicht ----------
        async function show(force) {
            const p = orte[sel]; if (!p) return; clearTimeout(timer);
            $('.we-sub').textContent = p.name + ' · lädt …'; root.classList.add('busy');
            if (!cache.get(key(p))) { try { const l = JSON.parse(localStorage.getItem('wx_last') || 'null'); if (l && l.k === key(p) && l.fc) { cur = { fc: l.fc, air: null, warn: null, at: l.at, old: true }; render(); } } catch (x) {} }
            try { cur = await load(p, force); render(); }
            catch (x) { if (!cur || cur.old === undefined) main.innerHTML = `<div class="oa-empty"><i class="fa-solid fa-cloud-sun"></i>Das Wetter ist gerade nicht erreichbar.<br><small>${esc(x.message === 'The user aborted a request.' ? 'Zeitüberschreitung' : x.message)}</small><br><button type="button" class="btn" data-a="reload" style="margin-top:12px"><i class="fa-solid fa-rotate"></i>Nochmal versuchen</button></div>`;
                $('.we-sub').textContent = p.name + ' · nicht erreichbar'; }
            root.classList.remove('busy');
            timer = setTimeout(() => show(true), 15 * 60000);
        }
        function render() {
            const p = orte[sel], { fc, air, warn } = cur, c = fc.current || {}, H = fc.hourly || {}, D = fc.daily || {}, M = fc.minutely_15 || {};
            const at = new Date(cur.at).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
            $('.we-sub').textContent = `${p.name} · Stand ${at} Uhr${cur.old ? ' (gespeichert)' : ''}`;
            const t0 = today(), di = Math.max(0, (D.time || []).indexOf(t0)), now = (c.time || '').slice(0, 13);
            let hi = (H.time || []).findIndex(t => t.slice(0, 13) >= now); if (hi < 0) hi = 0;
            const [g1, g2] = sky(c.weather_code, c.is_day);
            // Unwetterwarnungen
            const alerts = ((warn && warn.alerts) || []).filter(a => a.status !== 'test' && (!a.expires || Date.parse(a.expires) > Date.now())).sort((a, b) => Object.keys(SEV).indexOf(b.severity) - Object.keys(SEV).indexOf(a.severity));
            const warnHtml = alerts.map((a, i) => { const s = SEV[a.severity] || SEV.minor, from = a.onset ? new Date(a.onset) : null, to = a.expires ? new Date(a.expires) : null, f = d => d.toLocaleString('de-DE', { weekday: 'short', hour: '2-digit', minute: '2-digit' });
                return `<details class="we-warn" style="--w:${s[1]}"${a.severity === 'severe' || a.severity === 'extreme' ? ' open' : ''}><summary><i class="fa-solid fa-triangle-exclamation"></i><span><b>${esc(a.headline_de || a.event_de || s[0])}</b><small>${esc(s[0])}${from ? ' · ' + f(from) : ''}${to ? ' bis ' + f(to) : ''}</small></span><i class="fa-solid fa-chevron-down we-chev"></i></summary>
                    <p>${esc(a.description_de || '')}</p>${a.instruction_de ? `<p class="we-ins"><i class="fa-solid fa-circle-info"></i>${esc(a.instruction_de)}</p>` : ''}</details>`; }).join('');
            // Heute in einem Satz
            const restH = (H.time || []).map((t, i) => ({ t, i })).filter(x => x.t.slice(0, 10) === t0 && x.i >= hi);
            const wet = restH.find(x => (H.precipitation_probability || [])[x.i] >= 50), maybe = restH.some(x => (H.precipitation_probability || [])[x.i] >= 30), gust = (D.wind_gusts_10m_max || [])[di];
            const sum = [wet ? `Regen wahrscheinlich ab ${+wet.t.slice(11, 13)} Uhr` : maybe ? 'Vereinzelt Schauer möglich' : restH.length ? 'Voraussichtlich trocken' : '', `höchstens ${r0((D.temperature_2m_max || [])[di])}°`, gust >= 60 ? `Sturmböen bis ${r0(gust)} km/h` : gust >= 45 ? `windig, Böen bis ${r0(gust)} km/h` : ''].filter(Boolean).join(', ');
            // Regen in den nächsten 2 Stunden (15-Minuten-Werte)
            const nowQ = Date.now() - 15 * 60000, steps = (M.time || []).map((t, i) => ({ t, v: +(M.precipitation || [])[i] || 0 })).filter(s => Date.parse(s.t) >= nowQ).slice(0, 8);
            const mx = Math.max(.4, ...steps.map(s => s.v)), firstWet = steps.findIndex(s => s.v > 0.04), raining = steps[0] && steps[0].v > 0.04;
            const dryAgain = raining ? steps.findIndex(s => s.v <= 0.04) : -1;
            const nowTxt = !steps.length ? 'Für diesen Ort gibt es keine Kurzfrist-Vorhersage.' : raining ? (dryAgain > 0 ? `Es regnet – voraussichtlich bis etwa ${hm(steps[dryAgain].t)} Uhr.` : 'Es regnet – das hält in den nächsten 2 Stunden an.') : firstWet >= 0 ? `Regen ab etwa ${hm(steps[firstWet].t)} Uhr.` : 'Kein Regen in den nächsten 2 Stunden.';
            const sr = (D.sunrise || [])[di], ss = (D.sunset || [])[di], len = sr && ss ? Math.round((Date.parse(ss) - Date.parse(sr)) / 60000) : 0, uv = (D.uv_index_max || [])[di];
            const met = [['fa-wind', 'Wind', `${r0(c.wind_speed_10m)} km/h`, `aus ${dir(c.wind_direction_10m || 0)} <i class="fa-solid fa-location-arrow we-arrow" style="transform:rotate(${(c.wind_direction_10m || 0) + 135}deg)"></i>`],
                ['fa-wind', 'Böen', `${r0(c.wind_gusts_10m)} km/h`, `heute max. ${r0(gust)}`], ['fa-droplet', 'Luftfeuchte', `${r0(c.relative_humidity_2m)} %`, `Taupunkt ${r0(c.dew_point_2m)}°`],
                ['fa-gauge', 'Luftdruck', `${r0(c.pressure_msl)} hPa`, `Wolken ${r0(c.cloud_cover)} %`], ['fa-sun', 'UV-Index', uv == null ? '–' : dec1(uv), uvTxt(uv)],
                ['fa-umbrella', 'Regen heute', `${dec1((D.precipitation_sum || [])[di])} mm`, `Chance ${r0((D.precipitation_probability_max || [])[di])} %`],
                ['fa-arrow-up', 'Aufgang', hm(sr), len ? `${Math.floor(len / 60)}:${String(len % 60).padStart(2, '0')} h hell` : ''], ['fa-arrow-down', 'Untergang', hm(ss), 'Sonne']];
            // Luft und Pollen
            let airHtml = '';
            if (air && air.current) {
                const a = air.current, q = a.european_aqi != null ? aqi(a.european_aqi) : null, hrs = (air.hourly && air.hourly.time) || [];
                const todayMax = k => { let m = null; hrs.forEach((t, i) => { if (t.slice(0, 10) === t0) { const v = air.hourly[k][i]; if (v != null) m = Math.max(m || 0, v); } }); return m; };
                const pol = POLLEN.map(([k, n, th]) => { const v = todayMax(k) ?? a[k]; if (v == null) return null; const lv = v >= th[2] ? 3 : v >= th[1] ? 2 : v >= th[0] ? 1 : 0; return { n, v, lv }; }).filter(Boolean);
                airHtml = `<section class="oa-card we-air"><h3><i class="fa-solid fa-leaf"></i>Luft &amp; Pollen</h3><div class="we-airg">
                    ${q ? `<div class="we-aqi" style="--q:${q[2]}"><b>${r0(a.european_aqi)}</b><span>${q[1]}<small>Europäischer Luftqualitätsindex</small></span></div>
                    <div class="we-pm">${[['Feinstaub PM2,5', a.pm2_5], ['Feinstaub PM10', a.pm10], ['Ozon', a.ozone], ['Stickstoffdioxid', a.nitrogen_dioxide]].map(([n, v]) => `<div><small>${n}</small><b>${v == null ? '–' : r0(v)} <em>µg/m³</em></b></div>`).join('')}</div>` : ''}
                    ${pol.length ? `<div class="we-pol">${pol.map(x => `<div class="lv${x.lv}"><span>${x.n}</span><i>${[1, 2, 3].map(k => `<em${k <= x.lv ? ' class="on"' : ''}></em>`).join('')}</i><small>${PLV[x.lv]}</small></div>`).join('')}<p class="oa-note">Pollen: höchster Wert heute, grobe Einstufung.</p></div>` : ''}</div></section>`;
            }
            main.innerHTML = `${warnHtml}
                <div class="we-top"><section class="we-hero" style="--g1:${g1};--g2:${g2}">
                    <div class="we-ht"><div><div class="we-place">${esc(p.name)}${isHome(p) ? ' <i class="fa-solid fa-star" title="Startort"></i>' : ''}</div><div class="we-cond">${esc(txt(c.weather_code))}</div></div>${icon(c.weather_code, c.is_day, 'we-big')}</div>
                    <div class="we-temp">${r0(c.temperature_2m)}<sup>°C</sup></div>
                    <div class="we-hl">Gefühlt ${r0(c.apparent_temperature)}° · Höchst ${r0((D.temperature_2m_max || [])[di])}° · Tiefst ${r0((D.temperature_2m_min || [])[di])}°</div>
                    ${sum ? `<div class="we-sum">Heute: ${esc(sum)}.</div>` : ''}</section>
                  <div class="we-side2"><section class="oa-card we-now"><h3><i class="fa-solid fa-umbrella"></i>Regen in den nächsten 2 Stunden</h3>
                    <div class="we-nb">${steps.map(s => `<span title="${hm(s.t)} Uhr: ${dec1(s.v)} mm"><i style="height:${Math.max(3, Math.round(s.v / mx * 100))}%"${s.v > 0.04 ? ' class="wet"' : ''}></i></span>`).join('')}</div>
                    <div class="we-nl"><span>jetzt</span><span>+30</span><span>+60</span><span>+90</span><span>+120 min</span></div><p class="we-nt">${esc(nowTxt)}</p></section>
                  <div class="we-met">${met.map(([i, n, v, s]) => `<div><small><i class="fa-solid ${i}"></i>${n}</small><b>${v}</b><span>${s}</span></div>`).join('')}</div></div></div>
                <section class="oa-card we-hours"><h3><i class="fa-solid fa-chart-line"></i><span class="we-ht2">${day ? esc(dayName(day, true)) : 'Die nächsten 48 Stunden'}</span><span class="oa-sp"></span>${day ? '<button type="button" class="oa-chip" data-day="">Nächste 48 Stunden</button>' : ''}</h3><div class="we-strip"></div></section>
                <section class="oa-card we-days"><h3><i class="fa-solid fa-calendar-days"></i>10 Tage</h3><div class="we-dl"></div></section>
                ${airHtml}
                <p class="we-src">Wetterdaten: <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo.com</a> (CC BY 4.0)${inDE(p) ? ' · Warnungen: Deutscher Wetterdienst über <a href="https://brightsky.dev/" target="_blank" rel="noopener">Bright Sky</a>' : ''}</p>`;
            strip(); days();
        }
        // Stundenverlauf: Symbole, Temperaturkurve, Regenbalken – waagerecht scrollbar
        function strip() {
            const { fc } = cur, H = fc.hourly || {}, c = fc.current || {}, now = (c.time || '').slice(0, 13);
            const ht = H.time || []; let idx = ht.map((t, i) => i);
            if (day) idx = idx.filter(i => ht[i].slice(0, 10) === day); else { const s = Math.max(0, ht.findIndex(t => t.slice(0, 13) >= now)); idx = idx.slice(s, s + 48); }
            if (!idx.length) { $('.we-strip').innerHTML = '<p class="oa-empty">Keine Stundenwerte.</p>'; return; }
            const T = idx.map(i => H.temperature_2m[i]), lo = Math.min(...T), hi = Math.max(...T), W = idx.length * COL, HH = 74, top = 6;
            const y = v => top + (hi === lo ? HH / 2 : (1 - (v - lo) / (hi - lo)) * (HH - 2 * top));
            const pts = idx.map((i, k) => [k * COL + COL / 2, y(H.temperature_2m[i])]);
            const path = pts.map((p, k) => { if (!k) return `M${p[0]},${p[1]}`; const q = pts[k - 1], mx = (q[0] + p[0]) / 2; return `C${mx},${q[1]} ${mx},${p[1]} ${p[0]},${p[1]}`; }).join(' ');
            const nights = idx.map((i, k) => H.is_day && H.is_day[i] === 0 ? `<rect x="${k * COL}" y="0" width="${COL}" height="${HH + 4}" class="nt"/>` : '').join('');
            const mids = idx.map((i, k) => k && H.time[i].slice(11, 13) === '00' ? `<line x1="${k * COL}" y1="0" x2="${k * COL}" y2="${HH + 4}" class="md"/>` : '').join('');
            const cols = idx.map((i, k) => { const t = H.time[i], pr = (H.precipitation_probability || [])[i] || 0, mm = (H.precipitation || [])[i] || 0, first = !k || t.slice(11, 13) === '00';
                return `<div class="we-hc${t.slice(0, 13) === now ? ' now' : ''}${H.is_day && H.is_day[i] === 0 ? ' n' : ''}" title="${esc(dayName(t.slice(0, 10)))} ${t.slice(11, 16)} Uhr · ${r0(H.temperature_2m[i])}° · ${esc(txt(H.weather_code[i]))} · Regen ${pr} %${mm ? ', ' + dec1(mm) + ' mm' : ''}">
                    <small>${first && !day ? `<b>${esc(dayName(t.slice(0, 10)).replace(/\.$/, ''))}</b>` : ''}${t.slice(0, 13) === now ? 'Jetzt' : t.slice(11, 13) + ' Uhr'}</small>${icon(H.weather_code[i], H.is_day ? H.is_day[i] : 1)}<span class="we-g"></span><b>${r0(H.temperature_2m[i])}°</b>
                    <span class="we-pp"><i style="height:${Math.round(pr * .28)}px"></i><em>${pr >= 10 ? pr + ' %' : ''}</em></span></div>`; }).join('');
            $('.we-strip').innerHTML = `<div class="we-sw" style="width:${W}px"><svg class="we-curve" width="${W}" height="${HH + 4}" viewBox="0 0 ${W} ${HH + 4}" aria-hidden="true"><defs><linearGradient id="weg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbbf24" stop-opacity=".35"/><stop offset="1" stop-color="#fbbf24" stop-opacity="0"/></linearGradient></defs>${nights}${mids}<path d="${path} L${pts[pts.length - 1][0]},${HH + 4} L${pts[0][0]},${HH + 4} Z" fill="url(#weg)"/><path d="${path}" class="ln"/></svg><div class="we-cols">${cols}</div></div>`;
        }
        // 10 Tage
        function days() {
            const D = cur.fc.daily || {}, n = (D.time || []).length; if (!n) return;
            const lo = Math.min(...D.temperature_2m_min), hi = Math.max(...D.temperature_2m_max), span = Math.max(1, hi - lo), col = t => t <= 0 ? '#93c5fd' : t <= 10 ? '#67e8f9' : t <= 20 ? '#fde047' : t <= 28 ? '#fb923c' : '#f87171';
            $('.we-dl').innerHTML = D.time.map((t, i) => { const a = D.temperature_2m_min[i], b = D.temperature_2m_max[i], pr = (D.precipitation_probability_max || [])[i];
                return `<button type="button" class="we-d${t === day ? ' on' : ''}" data-day="${t}"><span class="we-dn">${esc(dayName(t))}</span>${icon(D.weather_code[i], 1)}<span class="we-dp${pr >= 30 ? ' wet' : ''}"><i class="fa-solid fa-droplet"></i>${r0(pr)} %</span>
                    <span class="we-dt lo">${r0(a)}°</span><span class="we-rg"><i style="left:${(a - lo) / span * 100}%;right:${(hi - b) / span * 100}%;background:linear-gradient(90deg,${col(a)},${col(b)})"></i></span><span class="we-dt">${r0(b)}°</span>
                    <span class="we-dw" title="Wind bis ${r0((D.wind_speed_10m_max || [])[i])} km/h, Böen ${r0((D.wind_gusts_10m_max || [])[i])} km/h"><i class="fa-solid fa-wind"></i>${r0((D.wind_gusts_10m_max || [])[i])}</span></button>`; }).join('');
        }

        // ---------- Bedienung ----------
        let sq = 0, results = [];
        const res = $('.we-res'), inp = $('.we-find input');
        inp.addEventListener('input', () => { clearTimeout(sq); const q = inp.value.trim(); if (q.length < 2) { res.hidden = true; return; }
            sq = setTimeout(async () => { try { results = await search(q); } catch (x) { results = []; }
                if (inp.value.trim() !== q) return; res.hidden = false;
                res.innerHTML = results.length ? results.map((r, i) => `<button type="button" data-r="${i}"><i class="fa-solid fa-location-dot"></i><span><b>${esc(r.name)}</b><small>${esc(r.sub)}</small></span></button>`).join('') : '<p>Kein Ort gefunden.</p>'; }, 300); });
        inp.addEventListener('keydown', ev => { if (ev.key === 'Enter' && results[0] && !res.hidden) { ev.preventDefault(); pick(results[0]); } if (ev.key === 'Escape') { res.hidden = true; } });
        function pick(r) {
            res.hidden = true; inp.value = ''; results = [];
            let i = orte.findIndex(o => Math.abs(o.lat - r.lat) < .01 && Math.abs(o.lon - r.lon) < .01);
            if (i < 0) { if (orte.length >= 12) orte.pop(); orte.push({ name: r.name, sub: r.sub, lat: r.lat, lon: r.lon }); i = orte.length - 1; }
            sel = i; day = ''; persist(); side(); show(); sideTemps();
        }
        async function gps() {
            if (!navigator.geolocation) return toast(root, 'Dein Browser kann den Standort nicht bestimmen.', true);
            const b = $('[data-a="gps"]'); b.disabled = true; b.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i>';
            navigator.geolocation.getCurrentPosition(async pos => {
                const lat = +pos.coords.latitude.toFixed(4), lon = +pos.coords.longitude.toFixed(4); let name = 'Mein Standort', sub = '';
                if (inDE({ lat, lon })) { try { const j = await getJSON(`https://api.brightsky.dev/alerts?lat=${lat}&lon=${lon}`); if (j && j.location) { name = j.location.name_short || j.location.name || name; sub = [j.location.district, j.location.state].filter(Boolean).join(', '); } } catch (x) {} }
                const i0 = orte.findIndex(o => o.gps); const o = { name, sub, lat, lon, gps: true };
                if (i0 >= 0) orte[i0] = o; else orte.unshift(o);
                sel = i0 >= 0 ? i0 : 0; day = ''; persist(); side(); show(true); sideTemps();
                b.disabled = false; b.innerHTML = '<i class="fa-solid fa-location-crosshairs"></i>';
            }, err => { b.disabled = false; b.innerHTML = '<i class="fa-solid fa-location-crosshairs"></i>'; toast(root, err.code === 1 ? 'Standort nicht freigegeben – du kannst den Ort auch oben suchen.' : 'Standort nicht gefunden.', true); }, { enableHighAccuracy: false, timeout: 12000, maximumAge: 600000 });
        }
        body.addEventListener('click', ev => {
            const t = ev.target;
            const r = t.closest('[data-r]'); if (r) return pick(results[+r.dataset.r]);
            if (!t.closest('.we-find')) res.hidden = true;
            const hm2 = t.closest('[data-home]'); if (hm2) { ev.stopPropagation(); return setHome(orte[+hm2.dataset.home]); }
            const rm = t.closest('[data-rm]'); if (rm) { ev.stopPropagation(); const i = +rm.dataset.rm; orte.splice(i, 1); if (sel >= orte.length || sel === i) sel = Math.max(0, Math.min(sel, orte.length - 1)); else if (sel > i) sel--; persist(); side(); show(); return; }
            const pl = t.closest('[data-i]'); if (pl) { sel = +pl.dataset.i; day = ''; persist(); side(); show(); return; }
            const d = t.closest('[data-day]'); if (d) { day = d.dataset.day === day ? '' : d.dataset.day; render(); const h = $('.we-hours'); if (h && day) h.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); return; }
            const a = t.closest('[data-a]'); if (!a) return;
            if (a.dataset.a === 'reload') { show(true); sideTemps(); }
            if (a.dataset.a === 'gps') gps();
        });
        body.addEventListener('keydown', ev => { if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.matches('.we-pl')) { ev.preventDefault(); ev.target.click(); } });
        const onVis = () => { if (!document.hidden && cur && Date.now() - cur.at > 10 * 60000) show(true); };
        document.addEventListener('visibilitychange', onVis);
        win.onClose = () => { clearTimeout(timer); document.removeEventListener('visibilitychange', onVis); };
        side(); show(); sideTemps();
    }
    JMOS_LAZY.register('wetter', { ui, init(api, user) { API = api; U = user; } });
})();

'use strict';
/* Ce week-end : application familiale de sorties autour de chez nous */
const SB = 'https://kxwsldtlyyvsydpwhkac.supabase.co';
const KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt4d3NsZHRseXl2c3lkcHdoa2FjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU3MTQzNTksImV4cCI6MjExMTI5MDM1OX0.PzEJNDB3AhtuMg_tfaEruH7UHYmRer0F7-ZGDOrKpis';
const HDR = { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' };

const CAT_IMG = {
  'Chiner': 'img/videgrenier.jpg', 'Expos': 'img/grandpalais.jpg', 'Spectacles': 'img/chatelet.jpg',
  'Cinéma': 'img/rex.jpg', 'Marchés de Noël': 'img/noel.jpg', 'Lumières': 'img/noel.jpg',
  'Plein air': 'img/sceaux.jpg', 'Ateliers': 'img/luxembourg.jpg', 'Concerts': 'img/chatelet.jpg', 'Sport': 'img/sceaux.jpg', 'Conférences': 'img/rodin.jpg', 'Autres': 'img/luxembourg.jpg'
};
const CATS = [
  ['Cinéma', 'Cinéma', '#/cinema'], ['Chiner', 'Chiner', '#/liste/Chiner'], ['Expos', 'Expos', '#/liste/Expos'],
  ['Spectacles', 'Spectacles', '#/liste/Spectacles'], ['Marchés de Noël', 'Noël', '#/liste/Marchés de Noël'],
  ['Plein air', 'Plein air', '#/liste/Plein air'], ['Ateliers', 'Ateliers', '#/liste/Ateliers']
];
const SRC_NAME = { qfap: 'Que faire à Paris', brocabrac: 'Brocabrac', videgreniers: 'vide-greniers.org', instagram: 'publication Instagram', tiktok: 'vidéo TikTok' };
const AV_COL = ['#1A1A1A', '#F2542D', '#3D6B5A', '#7A5AA6', '#2F5FB3', '#B3262F'];
const JOURS = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'];
const MOIS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];

/* ---------- état ---------- */
const ls = {
  get(k, d) { try { const v = localStorage.getItem('cw.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('cw.' + k, JSON.stringify(v)); } catch (e) { } }
};
const S = {
  hh: null, members: [], feed: [], shows: [], plans: [], byId: new Map(),
  home: ls.get('home', null), acct: null, auth: { step: 'email', email: ls.get('email', ''), err: '' }, inv: null,
  me: ls.get('me', 0), who: ls.get('who', 'fam'), day: 'all', maxMin: ls.get('maxMin', 30),
  passions: ls.get('passions', {}), solo: ls.get('solo', true),
  film: null, cineDay: null, vo: false, mapDay: null, mapWalk: true, mapFree: false,
  listDay: 'all', listFree: false, chat: [], profTab: 'moi', loaded: false
};
let MAP = null;

/* ---------- dates ---------- */
const iso = d => d.toLocaleDateString('sv-SE');
function weekend() {
  const d = new Date(); d.setHours(12, 0, 0, 0);
  const dow = d.getDay();
  const sat = new Date(d);
  if (dow === 0) sat.setDate(d.getDate() - 1); else sat.setDate(d.getDate() + (6 - dow));
  const sun = new Date(sat); sun.setDate(sat.getDate() + 1);
  return { sat: iso(sat), sun: iso(sun), satD: sat, sunD: sun, today: iso(new Date()) };
}
const W = weekend();
const fdate = s => { const d = new Date(s + 'T12:00:00'); return d.getDate() + ' ' + MOIS[d.getMonth()]; };
const hh = d => { const h = d.getHours(), m = d.getMinutes(); return h + ' h' + (m ? String(m).padStart(2, '0') : ''); };
const hhmm = d => String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
const dayKeyOf = s => (s === W.sat ? 'sat' : s === W.sun ? 'sun' : null);

/* ---------- utilitaires ---------- */
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clean = s => { const t = document.createElement('textarea'); t.innerHTML = String(s || '').replace(/<[^>]+>/g, ' '); return t.value.replace(/\s+/g, ' ').trim(); };
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
function kmBetween(a, b, c, d) { const R = 6371, r = x => x * Math.PI / 180; const x = r(c - a), y = r(d - b); const h = Math.sin(x / 2) ** 2 + Math.cos(r(a)) * Math.cos(r(c)) * Math.sin(y / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); }
function travel(km) {
  const walk = Math.max(1, Math.round(km * 1000 * 1.3 / 80));
  if (walk <= 20) return { min: walk, txt: walk + ' min à pied', walk: true };
  const t = Math.round(12 + km * 3.2);
  return { min: t, txt: 'env. ' + t + ' min en transports', walk: false };
}
const kmTxt = km => km < 1 ? Math.round(km * 1000 / 10) * 10 + ' m' : String(km.toFixed(1)).replace('.', ',') + ' km';
const imgOf = e => e.image || CAT_IMG[e.category] || CAT_IMG.Autres;
function toast(t) { const d = document.createElement('div'); d.className = 'toast'; d.textContent = t; document.body.appendChild(d); setTimeout(() => d.remove(), 2200); }
/* ---------- compte ---------- */
const AUTH = SB + '/auth/v1';
let SESSION = ls.get('session', null), REFRESHING = null, LINK_LOGIN = false, LINK_ERR = '';
function saveSession(x) {
  SESSION = x ? { access_token: x.access_token, refresh_token: x.refresh_token, expires_at: x.expires_at || (Math.floor(Date.now() / 1000) + (+x.expires_in || 3600)), email: (x.user && x.user.email) || (SESSION && SESSION.email) || '' } : null;
  ls.set('session', SESSION);
}
async function authCall(path, body, tok, method = 'POST') {
  const r = await fetch(AUTH + path, { method, headers: { apikey: KEY, 'Content-Type': 'application/json', ...(tok ? { Authorization: 'Bearer ' + tok } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const t = await r.text(); let j = null; try { j = t ? JSON.parse(t) : null; } catch (e) { }
  if (!r.ok) { const er = new Error((j && (j.msg || j.error_description || j.message)) || ('erreur ' + r.status)); er.code = j && (j.error_code || j.code || j.error); er.status = r.status; throw er; }
  return j;
}
async function token() {
  if (!SESSION) return null;
  if (SESSION.expires_at - 60 > Date.now() / 1000) return SESSION.access_token;
  REFRESHING = REFRESHING || authCall('/token?grant_type=refresh_token', { refresh_token: SESSION.refresh_token })
    .then(saveSession).catch(e => { if (e.status === 400 || e.status === 401 || e.status === 403) saveSession(null); }).finally(() => { REFRESHING = null; });
  await REFRESHING;
  return SESSION ? SESSION.access_token : null;
}
(function fromLink() {
  const h = location.hash, qs = new URLSearchParams(location.search);
  if (/access_token=/.test(h)) {
    const q = new URLSearchParams(h.replace(/^#\/?/, ''));
    saveSession({ access_token: q.get('access_token'), refresh_token: q.get('refresh_token'), expires_in: q.get('expires_in') });
    LINK_LOGIN = true;
    history.replaceState(null, '', location.pathname + '#/profil');
  } else if (/error_code=|error=/.test(h) || qs.get('error')) {
    LINK_ERR = 'Ce lien a expiré ou a déjà servi. Demandez un nouveau mail ci-dessous.';
    history.replaceState(null, '', location.pathname + '#/profil');
  }
})();
const authMsg = e => {
  const c = String(e.code || '') + ' ' + String(e.message || '');
  if (/rate|429|seconds|over_email/i.test(c) || e.status === 429) return 'Trop de demandes. Patientez une minute puis réessayez.';
  if (/expired|invalid|otp/i.test(c)) return 'Code incorrect ou expiré. Vérifiez-le ou demandez-en un nouveau.';
  if (/not_authorized|not authorized/i.test(c)) return 'Les mails ne peuvent pas encore être envoyés à cette adresse. Réglage en cours.';
  if (/credentials/i.test(c)) return 'Mail ou mot de passe incorrect.';
  if (/weak|short|characters/i.test(c)) return 'Mot de passe trop court : 8 caractères au moins.';
  return 'Un souci est survenu. Réessayez dans un instant.';
};
const homeOf = () => S.hh ? { lat: S.hh.lat, lng: S.hh.lng, label: S.hh.home_label || 'Maison' } : { lat: 48.8589, lng: 2.3470, label: 'Paris centre' };
async function api(path, opt = {}) {
  const tok = await token();
  const r = await fetch(SB + '/rest/v1/' + path, { ...opt, headers: { ...HDR, ...(tok ? { Authorization: 'Bearer ' + tok } : {}), ...(opt.headers || {}) } });
  if (!r.ok) throw new Error(r.status + ' ' + (await r.text()).slice(0, 200));
  const t = await r.text(); return t ? JSON.parse(t) : null;
}
const rpc = (fn, body) => api('rpc/' + fn, { method: 'POST', body: JSON.stringify(body) });

/* ---------- membres, goûts, score ---------- */
const meName = () => (S.members[S.me] || {}).name || 'Moi';
function activeMembers() {
  if (S.who === 'seul') return [S.members[S.me]].filter(Boolean);
  if (S.who === 'adultes') return S.members.filter(m => /parent|adulte/i.test(m.role || ''));
  return S.members;
}
const passionsOf = m => (m && (m.passions || S.passions[m.name])) || [];
function savePassions(idx, list) {
  const m = S.members[idx]; if (!m) return;
  list = [...new Set(list.map(String))].slice(0, 20);
  if (S.hh) { m.passions = list; rpc('set_passions', { p_idx: idx, p_passions: list }).catch(() => toast('Enregistrement impossible pour l\'instant')); }
  else { S.passions[m.name] = list; ls.set('passions', S.passions); }
}
const likeCat = c => (c === 'Lumières' ? 'Marchés de Noël' : c === 'Concerts' ? 'Spectacles' : c);
function matchPassion(e, words) {
  const txt = norm(e.title + ' ' + (e.summary || ''));
  return words.find(w => { const n = norm(w).replace(/s$/, ''); return n.length > 2 && txt.includes(n); });
}
function score(e) {
  const ms = activeMembers();
  let likes = 0; ms.forEach(m => { if ((m.likes || []).includes(likeCat(e.category))) likes++; });
  let s = likes * 3;
  const pw = ms.flatMap(passionsOf); const hit = pw.length && matchPassion(e, pw);
  if (hit) s += 8;
  if (S.who === 'seul' && S.solo && hit) s += 4;
  if (e.free) s += 1;
  s += ((e.q || 3) - 3) * 1.5;
  if (e.aud === 'petits') s -= S.who === 'fam' ? 3 : 4;
  if (e.aud === 'adultes' && S.who === 'fam') s -= 1.5;
  if (e.aud === 'ados' && S.who === 'fam') s += 0.5;
  if (e.srcs > 1) s += 1;
  s -= travel(e.km).min / 12;
  if (/^(Ateliers|Conférences|Autres|Sport)$/.test(e.category) && !hit) s -= 2;
  return s;
}
function why(e) {
  const ms = activeMembers();
  const pw = ms.flatMap(passionsOf); const hit = pw.length && matchPassion(e, pw);
  if (hit) return 'Une passion : ' + hit;
  const fans = ms.filter(m => (m.likes || []).includes(likeCat(e.category)));
  const label = { 'Chiner': 'chiner', 'Expos': 'les expos', 'Spectacles': 'les spectacles', 'Cinéma': 'le cinéma', 'Marchés de Noël': 'les marchés de Noël', 'Plein air': 'le plein air', 'Escapades': 'les escapades' }[likeCat(e.category)];
  if (!label || !fans.length) return e.free ? 'Gratuit et à côté' : '';
  if (ms.length === 1) return 'Vous aimez ' + label;
  if (fans.length === ms.length) return 'Tout le monde aime ' + label;
  return fans.length + (fans.length > 1 ? ' d\'entre vous aiment ' : ' d\'entre vous aime ') + label;
}
const onDay = (e, d) => d === 'all' ? (e.sat || e.sun) : d === 'sat' ? e.sat : e.sun;
const within = e => travel(e.km).min <= S.maxMin;
function ranked(list) { return list.map(e => [score(e), e]).sort((a, b) => b[0] - a[0]).map(x => x[1]); }
function whenTxt(e) {
  const s = new Date(e.start_at), en = e.end_at ? new Date(e.end_at) : null;
  const days = e.sat && e.sun ? 'Sam. et dim.' : e.sat ? 'Sam. ' + fdate(W.sat).split(' ')[0] : 'Dim. ' + fdate(W.sun).split(' ')[0];
  const sameDay = en && iso(s) === iso(en);
  const multi = en && (en - s) > 36 * 3600e3;
  if (multi) return days + ' · jusqu\'au ' + fdate(iso(en));
  const hs = (s.getHours() || s.getMinutes()) ? hh(s) : '';
  const he = sameDay && en && (en.getHours() || en.getMinutes()) && en > s ? hh(en) : '';
  return days + (hs ? ' · ' + hs + (he ? ' à ' + he : '') : '');
}

/* ---------- chargement ---------- */
async function load() {
  S.acct = null;
  if (await token()) {
    try { S.acct = await rpc('my_account', {}); }
    catch (e) { if (/\b401\b|JWT/i.test(e.message)) saveSession(null); }
    if (SESSION && !SESSION.email) authCall('/user', null, SESSION.access_token, 'GET').then(u => { SESSION.email = u.email; ls.set('session', SESSION); }).catch(() => { });
  }
  const H = S.acct && S.acct.household;
  if (!S.home) S.home = H ? { lat: H.lat, lng: H.lng, label: H.home_label || 'Maison' } : { lat: 48.8589, lng: 2.3470, label: 'Paris centre' };
  const [hhs, feed, shows, plans, prog, socials] = await Promise.all([
    Promise.resolve(H ? [H] : []),
    rpc('weekend_feed2', { p_lat: S.home.lat, p_lng: S.home.lng, p_km: 14, p_from: W.sat, p_to: W.sun }),
    rpc('weekend_showtimes', { p_lat: S.home.lat, p_lng: S.home.lng, p_km: 6, p_from: W.sat, p_to: W.sun }),
    H ? api('plans?select=*&household_id=eq.' + H.id + '&order=created_at.desc').catch(() => []) : [],
    api('programme?id=eq.1&select=payload').catch(() => []),
    H ? api('social_accounts?select=id,platform,handle,label,household_id&household_id=eq.' + H.id + '&order=handle').catch(() => []) : []
  ]);
  S.hh = hhs[0] || null; S.members = (S.hh && S.hh.members) || [];
  if (S.acct && S.acct.member_idx != null) S.me = S.acct.member_idx;
  if (S.me >= S.members.length) S.me = 0;
  if (S.hh) S.members.forEach((m, i) => { if (!m.passions && S.passions[m.name] && S.passions[m.name].length) savePassions(i, S.passions[m.name]); });
  S.feed = (feed || []).map(e => ({ ...e, title: clean(e.title), summary: clean(e.summary) }));
  S.byId = new Map(S.feed.map(e => [e.id, e]));
  S.shows = (shows || []).map(s => ({ ...s, d: new Date(s.starts_at) }));
  S.plans = (plans || []).filter(p => !S.hh || p.household_id === S.hh.id);
  S.socials = (socials || []).filter(a => S.hh && a.household_id === S.hh.id);
  const pg = prog && prog[0] && prog[0].payload;
  S.alerts = pg && pg.weekend && pg.weekend.sam === W.sat ? { meteo: pg.meteo, transports: pg.transports } : null;
  S.loaded = true;
  if (S.hh) rpc('touch_household', { p_id: S.hh.id }).catch(() => { });
}
async function reloadPlans() { if (!S.hh) { S.plans = []; return; } S.plans = (await api('plans?select=*&household_id=eq.' + S.hh.id + '&order=created_at.desc')) || []; }

/* ---------- composants ---------- */
const ICON = {
  back: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#1A1A1A" stroke-width="2.4" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>',
  heart: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#1A1A1A" stroke-width="2.2" aria-hidden="true"><path d="M12 21s-8-5-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 6-8 11-8 11z"/></svg>',
  share: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#1A1A1A" stroke-width="2.2" aria-hidden="true"><path d="M12 3v13M7 8l5-5 5 5M5 14v6h14v-6"/></svg>',
  pin: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#F2542D" stroke-width="2.4" aria-hidden="true"><path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/></svg>',
  clock: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#6B6B6B" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  place: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#6B6B6B" stroke-width="2" aria-hidden="true"><path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/></svg>',
  euro: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#6B6B6B" stroke-width="2" aria-hidden="true"><path d="M17 6.5A7 7 0 1 0 17 17.5M4 10h9M4 14h9"/></svg>',
  mic: '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>'
};
const isFav = id => S.plans.some(p => p.item_id === id);
function rowHTML(e, i, extra) {
  const t = travel(e.km);
  return `<a class="row" href="#/e/${encodeURIComponent(e.id)}">${i != null ? `<b class="num">${i}</b>` : ''}<img class="thumb" src="${esc(imgOf(e))}" alt="" loading="lazy" onerror="this.src='${CAT_IMG[e.category] || CAT_IMG.Autres}'">
    <span class="t"><b>${esc(e.title)}</b><span>${esc(extra || (e.city && !/^paris$/i.test(e.city) ? e.city + ' · ' : '') + t.txt)}</span></span></a>`;
}
function cardRowHTML(e, right) {
  const t = travel(e.km);
  return `<a class="row card" href="#/e/${encodeURIComponent(e.id)}"><img class="thumb" src="${esc(imgOf(e))}" alt="" loading="lazy" onerror="this.src='${CAT_IMG[e.category] || CAT_IMG.Autres}'">
    <span class="t"><b>${esc(e.title)}</b><span>${esc((e.venue || e.city || '') + ' · ' + kmTxt(e.km))}</span></span>
    <span class="side"><b>${esc(right || (t.walk ? t.min + ' min' : ''))}</b><span class="tag">${esc(e.free ? 'Gratuit' : e.category)}</span></span></a>`;
}
function whoChips() {
  if (!S.members.length) return '';
  return `<div class="chips">${[['fam', 'En famille'], ['adultes', 'Entre adultes'], ['seul', 'Seul']].map(([k, l]) => `<button class="pill ${S.who === k ? 'on' : ''}" data-act="who" data-v="${k}">${l}</button>`).join('')}</div>`;
}
function dayChips(act, cur, withAll = true) {
  const opts = (withAll ? [['all', 'Tout le week-end']] : []).concat([['sat', 'Sam. ' + fdate(W.sat).split(' ')[0]], ['sun', 'Dim. ' + fdate(W.sun).split(' ')[0]]]);
  return opts.map(([k, l]) => `<button class="pill ${cur === k ? 'on' : ''}" data-act="${act}" data-v="${k}">${l}</button>`).join('');
}

/* ---------- écrans ---------- */
function viewDecouvrir() {
  const pool = S.feed.filter(e => onDay(e, S.day) && within(e));
  const r = ranked(pool);
  const heroC = r.find(e => why(e) && !/^(Ateliers|Conférences|Autres)$/.test(e.category)) || r[0];
  const nearDay = W.today === W.sun ? 'sun' : 'sat';
  const near = ranked(S.feed.filter(e => onDay(e, nearDay) && travel(e.km).walk && e.id !== (heroC && heroC.id))).slice(0, 6);
  const pw = activeMembers().flatMap(passionsOf);
  const pass = pw.length ? ranked(S.feed.filter(e => onDay(e, S.day) && matchPassion(e, pw))).slice(0, 8) : [];
  const films = topFilms(null).slice(0, 8);
  const byCat = c => ranked(pool.filter(e => e.category === c)).slice(0, 8);
  const rail = (list) => `<div class="rail">${list.map(e => `<a href="#/e/${encodeURIComponent(e.id)}"><img src="${esc(imgOf(e))}" alt="" loading="lazy" onerror="this.src='${CAT_IMG[e.category] || CAT_IMG.Autres}'"><b>${esc(e.title)}</b><span>${esc(travel(e.km).txt)}</span></a>`).join('')}</div>`;
  return `
  <div class="top"><div><span class="kicker">Sam. ${fdate(W.sat)} et dim. ${fdate(W.sun)}</span><h1 class="h1">Ce week-end</h1></div>
    <a class="loc" href="#/profil">${ICON.pin}${esc(S.home.label)} · ${S.maxMin} min</a></div>
  ${S.alerts ? `<div class="alerts">${S.alerts.meteo ? `<div><b>Météo</b><span>${esc(S.alerts.meteo)}</span></div>` : ''}${S.alerts.transports ? `<div><b>Transports</b><span>${esc(S.alerts.transports)}</span></div>` : ''}</div>` : ''}
  ${whoChips()}
  <div class="cats">${CATS.map(([c, l, h]) => `<a class="cat" href="${h}"><img src="${CAT_IMG[c]}" alt="">${l}</a>`).join('')}</div>
  <div class="dgrid"><div class="dmain">
  ${heroC ? `<a class="hero" href="#/e/${encodeURIComponent(heroC.id)}"><img src="${esc(imgOf(heroC))}" alt="" onerror="this.src='${CAT_IMG[heroC.category] || CAT_IMG.Autres}'">
    <span class="badge">Le coup de cœur</span>
    <button class="fav ${isFav(heroC.id) ? 'on' : ''}" data-act="fav" data-id="${esc(heroC.id)}" aria-label="Ajouter à nos sorties">${ICON.heart}</button>
    <div class="panel"><b>${esc(heroC.title)}</b><span>${esc(whenTxt(heroC))} · ${esc(travel(heroC.km).txt)}${heroC.free ? ' · gratuit' : ''}</span>${why(heroC) ? `<span class="why">${esc(why(heroC))}</span>` : ''}</div></a>` : '<p class="empty">Rien trouvé pour ces critères. Élargissez le trajet dans le profil.</p>'}
  </div><div class="dside">
  <div class="sec"><b class="h2">Juste à côté ${nearDay === 'sat' ? 'samedi' : 'dimanche'}</b><a href="#/carte">Sur la carte</a></div>
  ${near.map((e, i) => rowHTML(e, i + 1, (e.venue || e.city || '') + ' · ' + travel(e.km).txt)).join('') || '<p class="empty">Rien à pied ce jour-là.</p>'}
  </div></div>
  ${pass.length ? `<div class="sec"><b class="h2">Pour vos passions</b><span class="small">${esc(pw.slice(0, 3).join(', '))}</span></div>${rail(pass)}` : ''}
  ${films.length ? `<div class="sec"><b class="h2">Au cinéma près de chez vous</b><a href="#/cinema">Toutes les séances</a></div>
    <div class="rail posters">${films.map(f => `<a href="#/cinema/${encodeURIComponent(f.id)}"><img src="${esc(f.poster || CAT_IMG['Cinéma'])}" alt="Affiche ${esc(f.title)}" loading="lazy"><b>${esc(f.title)}</b><span>${esc(f.near.cinema.replace(/^Cinéma /, ''))}</span></a>`).join('')}</div>` : ''}
  <a class="more" href="#/carte">Voir les ${S.feed.length} sorties du week-end sur la carte</a>`;
}

function viewListe(cat) {
  const base = S.feed.filter(e => e.category === cat || (cat === 'Marchés de Noël' && e.category === 'Lumières'));
  const list = base.filter(e => onDay(e, S.listDay) && (!S.listFree || e.free)).sort((a, b) => a.km - b.km);
  const walk = list.filter(e => travel(e.km).walk), rest = list.filter(e => !travel(e.km).walk && within(e)), far = list.filter(e => !within(e));
  const sect = (t, l) => l.length ? `<b style="display:block;margin:16px 20px 8px;font-size:13px;font-weight:800;color:#6B6B6B">${t}</b>${l.slice(0, 60).map(e => cardRowHTML(e, e.category === 'Chiner' ? hh(new Date(e.start_at)) : '')).join('')}` : '';
  return `
  <div style="position:relative;height:150px;overflow:hidden"><img src="${CAT_IMG[cat] || CAT_IMG.Autres}" alt="" style="width:100%;height:100%;object-fit:cover">
    <a href="#/" class="round" style="left:14px" aria-label="Retour">${ICON.back}</a></div>
  <div class="fbody" style="padding-bottom:4px"><h1 class="h1">${cat === 'Chiner' ? 'Toutes les brocantes' : esc(cat)}</h1>
    <span class="small" style="font-size:13px">${base.length} ce week-end autour de vous</span></div>
  <div class="chips">${dayChips('lday', S.listDay)}<button class="pill ${S.listFree ? 'on' : ''}" data-act="lfree">Gratuit</button></div>
  ${sect('À PIED, MOINS DE 20 MIN', walk)}${sect('EN TRANSPORTS, MOINS DE ' + S.maxMin + ' MIN', rest)}${sect('UN PEU PLUS LOIN', far)}
  ${list.length ? '' : '<p class="empty">Rien pour ces filtres.</p>'}`;
}

function viewFiche(id) {
  const e = S.byId.get(id);
  if (!e) return `<p class="empty">Cette sortie n'est plus disponible. <a class="link" href="#/">Retour</a></p>`;
  const t = travel(e.km);
  const combo = S.feed.filter(o => o.id !== e.id && o.category !== e.category && kmBetween(e.lat, e.lng, o.lat, o.lng) < 1 && ((e.sat && o.sat) || (e.sun && o.sun))).map(o => [score(o), o]).sort((a, b) => b[0] - a[0]).slice(0, 2).map(x => x[1]);
  const w = why(e);
  return `
  <div class="fhead"><img src="${esc(imgOf(e))}" alt="" onerror="this.src='${CAT_IMG[e.category] || CAT_IMG.Autres}'">
    <a href="#/" class="round" style="left:14px" aria-label="Retour" data-act="back">${ICON.back}</a>
    <button class="round" style="right:66px" data-act="share" data-id="${esc(e.id)}" aria-label="Partager">${ICON.share}</button>
    <button class="round fav ${isFav(e.id) ? 'on' : ''}" style="right:14px" data-act="fav" data-id="${esc(e.id)}" aria-label="Ajouter à nos sorties">${ICON.heart}</button></div>
  <div class="fbody" style="padding-bottom:110px">
    <span class="eyebrow">${esc(e.category)}${e.free ? ' · gratuit' : ''}</span>
    <h1 class="h1" style="margin-top:4px">${esc(e.title)}</h1>
    <div class="info">
      <div>${ICON.clock}<span><b>${esc(whenTxt(e))}</b></span></div>
      <div>${ICON.place}<span><b>${esc(e.venue || e.address || '')}</b><br><span style="color:#6B6B6B">${esc([e.address && e.venue ? e.address : '', e.city].filter(Boolean).join(', '))}${e.address || e.city ? ' · ' : ''}${kmTxt(e.km)} · ${t.txt}</span></span></div>
      ${e.price && !e.free ? `<div>${ICON.euro}<span>${esc(clean(e.price).slice(0, 140))}</span></div>` : ''}
    </div>
    ${w ? `<div class="box"><b>Pourquoi pour vous</b><p>${esc(w)}. ${t.walk ? 'C\'est à pied.' : ''} ${e.free ? 'C\'est gratuit.' : ''}${combo.length ? ' Et ça se combine avec une autre sortie juste à côté.' : ''}</p></div>` : ''}
    ${e.summary ? `<p class="desc">${esc(e.summary.slice(0, 600))}</p>` : ''}
    ${combo.length ? `<b style="display:block;margin:16px 0 8px;font-size:11px;font-weight:800;color:#6B6B6B">À COMBINER</b>${combo.map(o => `<a class="row" style="margin:0 0 10px" href="#/e/${encodeURIComponent(o.id)}"><img class="thumb" src="${esc(imgOf(o))}" alt="" onerror="this.src='${CAT_IMG[o.category] || CAT_IMG.Autres}'"><span class="t"><b>${esc(o.title)}</b><span>${esc(o.category)} · ${kmTxt(kmBetween(e.lat, e.lng, o.lat, o.lng))} de là</span></span></a>`).join('')}` : ''}
    <p class="small" style="margin-top:12px">Source : ${e.url ? `<a class="link" style="font-size:11px" href="${esc(e.url)}" target="_blank" rel="noopener">${esc(SRC_NAME[e.source] || e.source)}</a>` : esc(SRC_NAME[e.source] || e.source)}${e.srcs > 1 ? ' (et une autre source)' : ''}. ${e.image ? '' : 'Photo d\'illustration.'}</p>
  </div>
  <div class="actions">
    <a class="btn" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&origin=${S.home.lat},${S.home.lng}&destination=${e.lat},${e.lng}&travelmode=${t.walk ? 'walking' : 'transit'}">Y aller</a>
    <button class="btn primary" data-act="fav" data-id="${esc(e.id)}">${isFav(e.id) ? 'Dans nos sorties ✓' : 'Ajouter à nos sorties'}</button>
  </div>`;
}

/* cinéma */
function filmsOf(day) {
  const now = new Date();
  const m = new Map();
  S.shows.forEach(s => {
    if (day && iso(s.d) !== (day === 'sat' ? W.sat : W.sun)) return;
    if (s.d < now) return;
    if (S.vo && s.version === 'VF') return;
    let f = m.get(s.movie_id);
    if (!f) { f = { id: s.movie_id, title: s.title, poster: s.poster, synopsis: s.synopsis, genres: s.genres || [], runtime: s.runtime, sessions: [] }; m.set(s.movie_id, f); }
    f.sessions.push(s);
  });
  return [...m.values()].map(f => { f.near = f.sessions.reduce((a, b) => (b.km < a.km ? b : a)); return f; });
}
function topFilms(day) {
  const fam = S.who === 'fam';
  return filmsOf(day).map(f => {
    const g = f.genres.join(' ');
    let s = Math.min(f.sessions.length, 30) / 6 - f.near.km;
    if (fam && /Animation|Famille|Aventure|Comédie/.test(g)) s += 3;
    if (fam && /Horreur|Epouvante|Épouvante|Erotique|Érotique/.test(g)) s -= 6;
    return [s, f];
  }).sort((a, b) => b[0] - a[0]).map(x => x[1]);
}
function viewCinema(filmId) {
  if (!S.cineDay) S.cineDay = W.today === W.sun ? 'sun' : 'sat';
  const films = topFilms(S.cineDay);
  const f = films.find(x => x.id === filmId) || films[0];
  let body = '<p class="empty">Plus de séance ce jour-là autour de vous.</p>';
  if (f) {
    const byC = new Map();
    f.sessions.forEach(s => { if (!byC.has(s.cinema_id)) byC.set(s.cinema_id, []); byC.get(s.cinema_id).push(s); });
    const cines = [...byC.values()].sort((a, b) => a[0].km - b[0].km);
    body = `<div style="padding:12px 20px 0">
      <span class="eyebrow">${esc((f.genres || []).slice(0, 2).join(', ') || 'Film')}${f.runtime ? ' · ' + esc(f.runtime) : ''}</span>
      <b style="display:block;font-size:21px;font-weight:800;letter-spacing:-.02em;margin:2px 0 4px">${esc(f.title)}</b>
      ${f.synopsis ? `<p class="syn">${esc(clean(f.synopsis).slice(0, 260))}${clean(f.synopsis).length > 260 ? '…' : ''}</p>` : ''}
      ${cines.map((ss, i) => { const t = travel(ss[0].km); return `<div class="salle"><span class="t"><b>${esc(ss[0].cinema)}</b><span>${kmTxt(ss[0].km)} · ${t.txt}</span></span>
        <span class="times">${ss.sort((a, b) => a.d - b.d).map((s, j) => `<button class="time ${i === 0 && j === 0 ? 'hot' : ''}" data-act="seance" data-id="${esc(s.cinema_id + '|' + s.starts_at)}" data-film="${esc(f.id)}">${hhmm(s.d)} <small>${esc(s.version)}</small></button>`).join('')}</span></div>`; }).join('')}
      <p class="small" style="margin-top:8px">Touchez une séance pour l'ajouter à nos sorties.</p></div>`;
  }
  return `
  <div class="top"><div><span class="kicker">Autour de ${esc(S.home.label)} · moins de 6 km</span><h1 class="h1">Au cinéma</h1></div></div>
  <div class="chips">${dayChips('cday', S.cineDay, false)}<button class="pill ${S.vo ? 'on' : ''}" data-act="vo">VO seulement</button></div>
  <div class="rail posters" style="padding-top:16px;padding-bottom:4px">${films.slice(0, 30).map(x => `<a href="#/cinema/${encodeURIComponent(x.id)}"><img class="${f && x.id === f.id ? 'sel' : ''}" src="${esc(x.poster || CAT_IMG['Cinéma'])}" alt="Affiche ${esc(x.title)}" loading="lazy"><b>${esc(x.title)}</b></a>`).join('')}</div>
  ${body}`;
}

/* carte */
function viewCarte() {
  if (!S.mapDay) S.mapDay = W.today === W.sun ? 'sun' : 'sat';
  return `<div id="map"></div>
  <div class="mtop"><div class="search">${ICON.place}<span style="flex:1"><b>Autour de chez nous</b><span>${esc(S.home.label)} · ${S.mapDay === 'sat' ? 'samedi' : 'dimanche'}</span></span></div>
    <div class="mchips">${dayChips('mday', S.mapDay, false)}<button class="pill ${S.mapWalk ? 'on' : ''}" data-act="mwalk">À pied</button><button class="pill ${S.mapFree ? 'on' : ''}" data-act="mfree">Gratuit</button></div></div>
  <div class="sheet" id="sheet"></div>`;
}
function mapItems() {
  return S.feed.filter(e => onDay(e, S.mapDay) && (!S.mapFree || e.free) && (S.mapWalk ? travel(e.km).walk : within(e)));
}
function initMap() {
  if (typeof L === 'undefined') return;
  const items = ranked(mapItems());
  const top = items.slice(0, 60);
  MAP = L.map('map', { zoomControl: false, attributionControl: true }).setView([S.home.lat, S.home.lng], S.mapWalk ? 15 : 13);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(MAP);
  L.marker([S.home.lat, S.home.lng], { icon: L.divIcon({ className: '', html: '<div class="mhome"></div>', iconSize: [22, 22], iconAnchor: [11, 11] }) }).addTo(MAP);
  top.forEach((e, i) => {
    const t = travel(e.km);
    const html = `<a class="mpin ${i === 0 ? 'hot' : ''}" href="#/e/${encodeURIComponent(e.id)}"><img src="${esc(imgOf(e))}" alt="" onerror="this.src='${CAT_IMG[e.category] || CAT_IMG.Autres}'">${t.min} min</a>`;
    L.marker([e.lat, e.lng], { icon: L.divIcon({ className: '', html, iconSize: null, iconAnchor: [17, 17] }) }).addTo(MAP);
  });
  const near = items.slice().sort((a, b) => a.km - b.km).slice(0, 25);
  document.getElementById('sheet').innerHTML = `<span class="grip"></span><div class="sec" style="margin-top:0"><b class="h2">${S.mapWalk ? 'À 20 min à pied' : 'À moins de ' + S.maxMin + ' min'}</b><span class="small">${items.length} sorties</span></div>
    ${near.map((e, i) => rowHTML(e, i + 1, (e.venue || e.category) + ' · ' + travel(e.km).txt)).join('') || '<p class="empty">Rien avec ces filtres.</p>'}`;
  setTimeout(() => MAP && MAP.invalidateSize(), 200);
}

/* nos sorties et programme */
function votesOf(p) { return Object.values(p.votes || {}).filter(Boolean).length; }
function viewSorties() {
  if (!S.hh) return `<div class="top"><div><span class="kicker">Nos sorties</span><h1 class="h1">Nos sorties</h1></div></div>
  <p class="small" style="margin:6px 20px 0;font-size:13px;line-height:1.5">Gardez vos idées, votez en famille et recevez une journée toute faite. Il suffit d'un compte.</p>
  <div class="pcard"><a class="btn primary" style="width:100%" href="#/profil">Se connecter</a></div>`;
  const list = S.plans.slice().sort((a, b) => votesOf(b) - votesOf(a));
  const n = S.members.length || 1;
  return `
  <div class="top"><div><span class="kicker">${esc((S.hh && S.hh.name) || 'Notre foyer')} · ${S.members.length} membres</span><h1 class="h1">Nos sorties</h1></div></div>
  <p class="small" style="margin:6px 20px 0;font-size:13px">Ce que vous avez retenu. Chacun vote, on décide ensemble.</p>
  <a class="hero" style="height:150px" href="#/programme/${W.today === W.sun ? 'sun' : 'sat'}"><img src="img/brassens.jpg" alt="">
    <div class="panel" style="display:flex;justify-content:space-between;align-items:center;gap:10px"><span style="margin:0"><span style="font-size:11px;font-weight:800;color:#FFB59F;display:block;margin:0">PROGRAMME PROPOSÉ</span><b>La journée toute faite</b><span>Samedi ou dimanche, à pied ou presque</span></span><span class="why" style="margin:0">Voir</span></div></a>
  <div class="sec"><b class="h2">Nos envies</b><span class="small">Classées par votes</span></div>
  ${list.length ? list.map(p => {
    const v = votesOf(p), mine = !!(p.votes || {})[meName()];
    const href = p.kind === 'event' ? `#/e/${encodeURIComponent(p.item_id)}` : p.kind === 'seance' ? `#/cinema/${encodeURIComponent((p.meta || {}).film || '')}` : '#/';
    return `<div class="row card"><a href="${href}" style="display:flex;gap:12px;align-items:center;flex:1;min-width:0"><img class="thumb" src="${esc(p.image || CAT_IMG.Autres)}" alt="">
      <span class="t"><b>${esc(p.title)}</b><span>${esc((p.meta || {}).when || '')}${p.added_by ? ' · ajouté par ' + esc(p.added_by) : ''}</span></span></a>
      <span class="side"><b>${v}/${n}</b><span class="dots">${Array.from({ length: n }, (_, i) => `<span class="dot ${i < v ? 'on' : ''}"></span>`).join('')}</span>
      <span style="display:flex;gap:4px"><button class="vote ${mine ? 'on' : ''}" data-act="vote" data-id="${p.id}">${mine ? 'Partant' : 'Je vote'}</button><button class="vote" data-act="del" data-id="${p.id}" aria-label="Retirer">×</button></span></span></div>`;
  }).join('') : '<p class="empty">Rien pour l\'instant. Touchez le cœur sur une sortie, ou une séance de cinéma, pour l\'ajouter ici.</p>'}
  <p class="small" style="margin:14px 20px">Vous votez en tant que <b>${esc(meName())}</b>. À changer dans Profil.</p>`;
}
function buildProgramme(day) {
  const dkey = day === 'sat' ? W.sat : W.sun;
  const pool = ranked(S.feed.filter(e => onDay(e, day) && within(e)));
  const morning = pool.find(e => e.category === 'Chiner' && new Date(e.start_at).getHours() < 11 && travel(e.km).walk) || pool.find(e => e.category === 'Chiner');
  const near2 = morning ? ranked(S.feed.filter(e => onDay(e, day) && e.id !== morning.id && kmBetween(morning.lat, morning.lng, e.lat, e.lng) < 1.2 && !/^(Ateliers|Conférences|Autres)$/.test(e.category))) : [];
  const second = near2.find(e => e.category !== 'Chiner') || near2[0];
  const films = topFilms(day);
  let seance = null;
  for (const f of films.slice(0, 10)) { const s = f.sessions.filter(s => iso(s.d) === dkey && s.d.getHours() >= 14 && s.d.getHours() <= 17).sort((a, b) => a.km - b.km)[0]; if (s) { seance = { f, s }; break; } }
  const late = pool.find(e => /Spectacles|Marchés de Noël|Lumières|Expos/.test(e.category) && e.id !== (second && second.id));
  return { morning, second, seance, late };
}
function viewProgramme(day) {
  day = day === 'sun' ? 'sun' : 'sat';
  const P = buildProgramme(day);
  const step = (h, e, sub) => e ? `<a class="step" href="#/e/${encodeURIComponent(e.id)}"><span class="h">${h}</span><span class="c"><img src="${esc(imgOf(e))}" alt="" onerror="this.src='${CAT_IMG[e.category] || CAT_IMG.Autres}'"><span><b>${esc(e.title)}</b><span>${esc(sub || travel(e.km).txt)}</span></span></span></a>` : '';
  return `
  <div class="top"><a href="#/sorties" class="loc" aria-label="Retour" style="padding:12px">${ICON.back}</a><span class="kicker">${day === 'sat' ? 'Samedi ' + fdate(W.sat) : 'Dimanche ' + fdate(W.sun)}</span><span style="width:44px"></span></div>
  <h1 class="h1" style="margin:12px 20px 0">Notre journée</h1>
  <p class="small" style="margin:6px 20px 0;font-size:14px">Composée selon vos goûts, au plus près de chez vous.</p>
  <div class="chips">${dayChips('pday', day, false)}</div>
  <div class="tl">
    ${step('9 h', P.morning, P.morning && travel(P.morning.km).txt + (P.morning.free ? ' · gratuit' : ''))}
    ${step('11 h', P.second, P.second && P.morning ? P.second.category + ' · ' + kmTxt(kmBetween(P.morning.lat, P.morning.lng, P.second.lat, P.second.lng)) + ' de l\'étape d\'avant' : '')}
    <div class="step"><span class="h">13 h</span><span class="dash">Déjeuner · bientôt proposé par l'appli</span></div>
    ${P.seance ? `<a class="step" href="#/cinema/${encodeURIComponent(P.seance.f.id)}"><span class="h">${hh(P.seance.s.d)}</span><span class="c"><img src="${esc(P.seance.f.poster || CAT_IMG['Cinéma'])}" alt="" style="object-position:top"><span><b>${esc(P.seance.f.title)}</b><span>${esc(P.seance.s.cinema)} · ${esc(P.seance.s.version)} · ${travel(P.seance.s.km).txt}</span></span></span></a>` : ''}
    ${step('18 h', P.late, P.late && P.late.category + ' · ' + travel(P.late.km).txt)}
  </div>
  <div style="display:flex;gap:10px;margin:14px 20px 0">
    <button class="btn" data-act="sharepg" data-v="${day}">Envoyer à la famille</button>
    <button class="btn primary" data-act="addpg" data-v="${day}">Tout ajouter</button>
  </div>`;
}


/* compte : connexion, foyer, invitation */
function viewConnexion(intro, bare) {
  const A = S.auth;
  const err = A.err ? `<p class="small" style="color:#B3262F;margin-top:10px">${esc(A.err)}</p>` : '';
  let body;
  if (A.step === 'code') body = `
    <p class="small" style="line-height:1.5">Un mail vient de partir vers <b>${esc(A.email)}</b>. Il arrive en général en moins d'une minute. Pensez aux indésirables. Tapez le code qu'il contient, ou touchez simplement le lien.</p>
    <div class="field"><input id="authcode" inputmode="numeric" autocomplete="one-time-code" maxlength="10" placeholder="Code reçu par mail" aria-label="Code reçu par mail"><button class="vote on" data-act="verifycode">Valider</button></div>
    ${err}
    <div style="display:flex;gap:14px;margin-top:12px"><button class="linkbtn" data-act="sendcode">Renvoyer un code</button><button class="linkbtn" data-act="authstep" data-v="email">Changer d'adresse</button></div>`;
  else if (A.step === 'pwd') body = `
    <div class="field"><input id="authmail" type="email" autocomplete="email" placeholder="votre@mail.fr" value="${esc(A.email)}" aria-label="Adresse mail"></div>
    <div class="field"><input id="authpass" type="password" autocomplete="current-password" placeholder="Mot de passe" aria-label="Mot de passe"><button class="vote on" data-act="pwdlogin">Entrer</button></div>
    ${err}
    <div style="margin-top:12px"><button class="linkbtn" data-act="authstep" data-v="email">Recevoir un code plutôt</button></div>`;
  else body = `
    <p class="small" style="line-height:1.5">Entrez votre mail. Vous recevez un code à taper ici. Pas de mot de passe à retenir.</p>
    <div class="field"><input id="authmail" type="email" autocomplete="email" placeholder="votre@mail.fr" value="${esc(A.email)}" aria-label="Adresse mail"><button class="vote on" data-act="sendcode">Recevoir un code</button></div>
    ${err}
    <div style="margin-top:12px"><button class="linkbtn" data-act="authstep" data-v="pwd">J'ai un mot de passe</button></div>`;
  if (bare) return `<div class="pcard">${body}</div>`;
  return `
  <div class="top"><div><span class="kicker">Mon compte</span><h1 class="h1">Se connecter</h1></div></div>
  <p class="small" style="margin:6px 20px 0;font-size:13px;line-height:1.5">${intro || 'Vos passions, vos votes et vos sorties vous suivent sur tous vos appareils.'}</p>
  <div class="pcard">${body}</div>`;
}
function viewNouveauFoyer() {
  return `
  <div class="top"><div><span class="kicker">Bienvenue</span><h1 class="h1">Votre foyer</h1></div></div>
  <p class="small" style="margin:6px 20px 0;font-size:13px;line-height:1.5">Vous avez reçu un lien d'invitation ? Ouvrez-le pour rejoindre votre foyer. Sinon, créez le vôtre ici.</p>
  <div class="pcard">
    <div class="field"><input id="nfme" placeholder="Votre prénom" aria-label="Votre prénom" autocomplete="given-name"></div>
    <div class="field"><input id="nfname" placeholder="Nom du foyer, ex. Famille Martin" aria-label="Nom du foyer"></div>
    <div class="lineitem"><span><b>Point de départ</b><span>${esc(S.home.label)}</span></span><button class="vote" data-act="geo">Ma position</button></div>
    <button class="btn primary" style="margin-top:12px;width:100%" data-act="mkfoyer">Créer notre foyer</button></div>
  <div style="margin:14px 20px"><button class="linkbtn" data-act="logout">Se déconnecter</button></div>`;
}
function viewQui() {
  return `
  <div class="top"><div><span class="kicker">${esc(S.hh.name)}</span><h1 class="h1">Qui êtes-vous ?</h1></div></div>
  <p class="small" style="margin:6px 20px 0;font-size:13px">Choisissez votre nom. Vos passions et vos votes seront les vôtres.</p>
  <div class="pcard"><div class="tags">${S.members.map((x, i) => `<button class="ptag" data-act="iam" data-v="${i}">${esc(x.name)}</button>`).join('')}</div>
    <div class="field" style="margin-top:12px"><input id="newme" placeholder="Je ne suis pas dans la liste : mon prénom" aria-label="Votre prénom"><button class="vote on" data-act="iamnew">Ajouter</button></div></div>`;
}
function viewRejoindre(tok) {
  if (!S.inv || S.inv.token !== tok) {
    S.inv = { token: tok, info: undefined };
    ls.set('invite', tok);
    rpc('invite_info', { p_token: tok }).then(i => { S.inv.info = i || null; render(); }).catch(() => { S.inv.info = null; render(); });
  }
  const I = S.inv.info;
  if (I === undefined) return '<p class="empty">Un instant…</p>';
  if (!I) return `<div class="top"><div><span class="kicker">Invitation</span><h1 class="h1">Lien expiré</h1></div></div><p class="small" style="margin:6px 20px">Ce lien n'est plus valable. Demandez-en un nouveau à un membre de votre foyer.</p>`;
  const head = `<div class="top"><div><span class="kicker">Invitation</span><h1 class="h1">${esc(I.name)}</h1></div></div>
  <p class="small" style="margin:6px 20px 0;font-size:13px;line-height:1.5">Vous êtes invité à rejoindre ce foyer${I.members && I.members.length ? ' : ' + esc(I.members.join(', ')) : ''}.</p>`;
  if (!SESSION) return head + viewConnexion('', true);
  return head + `<div class="pcard"><button class="btn primary" style="width:100%" data-act="join">Rejoindre ${esc(I.name)}</button></div>`;
}
async function afterLogin() {
  const tok = ls.get('invite', null);
  if (tok) { try { await rpc('join_household', { p_token: tok }); toast('Bienvenue dans le foyer'); } catch (e) { toast('Invitation expirée'); } ls.set('invite', null); S.inv = null; }
  S.home = null; ls.set('home', null);
  await load();
  location.hash = '#/profil'; render();
}

/* profil */
function viewProfil() {
  if (!SESSION) return viewConnexion();
  if (!S.hh) return viewNouveauFoyer();
  if (S.acct && S.acct.member_idx == null) return viewQui();
  const m = S.members[S.me] || { name: 'Moi', likes: [] };
  const pw = passionsOf(m);
  const moi = `
  <div class="pcard"><b style="font-size:13px;color:#6B6B6B;font-weight:800">JE SUIS</b>
    <div class="tags">${S.members.map((x, i) => `<button class="ptag ${i === S.me ? 'hot' : ''}" data-act="me" data-v="${i}">${esc(x.name)}</button>`).join('')}</div></div>
  <div class="pcard"><div style="display:flex;justify-content:space-between;align-items:baseline"><b style="font-size:16px;font-weight:800">Mes passions</b><span class="small">En mes mots</span></div>
    <div class="tags">${pw.map(p => `<button class="ptag hot" data-act="unpass" data-v="${esc(p)}">${esc(p)} ×</button>`).join('')}${(m.likes || []).map(l => `<span class="ptag">${esc(l)}</span>`).join('')}</div>
    <div class="field"><input id="newpass" placeholder="Ex. mangas, jazz, vélo, céramique" aria-label="Ajouter une passion"><button class="vote on" data-act="addpass">Ajouter</button></div>
    <p class="small" style="margin-top:10px;line-height:1.45">Les passions en couleur sont cherchées dans toutes les sources, même au-delà de votre trajet habituel.</p>
    <a class="btn" style="margin-top:12px;background:#1A1A1A;color:#fff" href="#/assistant">Parler de mes goûts à l'assistant</a></div>
  <div class="pcard" style="padding:4px 14px">
    <div class="lineitem"><span><b>Trajet habituel</b><span>Au-delà, seules vos passions remontent</span></span><b>${S.maxMin} min</b></div>
    <input type="range" min="10" max="60" step="5" value="${S.maxMin}" data-act="maxmin" aria-label="Trajet maximum" style="margin:4px 0 8px">
    <div class="lineitem"><span><b>Quand je sors seul</b><span>Mes goûts passent avant ceux du foyer</span></span><button class="switch ${S.solo ? 'on' : ''}" data-act="solo" aria-label="Mes goûts d'abord quand je sors seul"></button></div>
  </div>
  <div class="pcard"><b style="font-size:16px;font-weight:800">Mon compte</b>
    <p class="small" style="margin:6px 0 0">${esc((SESSION && SESSION.email) || '')}</p>
    <p class="small" style="margin:10px 0 0;line-height:1.45">Mot de passe facultatif, pour se connecter sans attendre de code.</p>
    <div class="field"><input id="newpwd" type="password" autocomplete="new-password" placeholder="8 caractères au moins" aria-label="Nouveau mot de passe"><button class="vote on" data-act="setpwd">Enregistrer</button></div>
    <button class="linkbtn" style="margin-top:12px" data-act="logout">Se déconnecter</button></div>`;
  const foyer = `
  <div class="pcard" style="padding:4px 14px">
    <div class="lineitem"><span><b>Point de départ</b><span>${esc(S.home.label)}</span></span><button class="vote" data-act="geo">Ma position</button></div>
    ${S.hh && (S.home.lat !== S.hh.lat || S.home.lng !== S.hh.lng) ? `<div class="lineitem"><span><b>Revenir à la maison</b><span>${esc(homeOf().label)}</span></span><button class="vote" data-act="homeback">Maison</button></div>` : ''}
  </div>
  <div class="pcard" style="padding:4px 14px">${S.members.map((x, i) => `<div class="lineitem" style="justify-content:flex-start"><span class="av" style="background:${AV_COL[i % AV_COL.length]}">${esc(x.name.split(' ').map(w => w[0]).join('').slice(0, 2))}</span><span style="flex:1"><b>${esc(x.name)}</b><span>${esc([...(x.likes || []), ...passionsOf(x)].join(', '))}</span></span></div>`).join('')}</div>
  <div class="pcard"><b style="font-size:16px;font-weight:800">Inviter quelqu'un</b>
    <p class="small" style="margin:6px 0 0;line-height:1.45">Envoyez ce lien à un membre de la famille. Il se connecte avec son mail et rejoint le foyer. Le lien reste valable 14 jours.</p>
    <button class="btn primary" style="margin-top:12px;width:100%" data-act="invite">Envoyer une invitation</button></div>
  <div class="pcard"><div style="display:flex;justify-content:space-between;align-items:baseline"><b style="font-size:16px;font-weight:800">Nos comptes de proximité</b><span class="small">${(S.socials || []).length} sur 3</span></div>
    <p class="small" style="margin:6px 0 0;line-height:1.45">Jusqu'à 3 comptes Instagram : votre ville, votre théâtre, un lieu que vous aimez. L'appli y repère les sorties annoncées. Pour en changer, retirez-en un.</p>
    <div class="tags">${(S.socials || []).map(a => `<button class="ptag hot" data-act="unsocial" data-v="${esc(a.id)}">@${esc(a.handle)} ×</button>`).join('') || '<span class="small">Aucun pour l\'instant.</span>'}</div>
    ${(S.socials || []).length >= 3 ? '' : `<div class="field"><input id="newsocial" placeholder="Nom du compte, ex. ville_de_montrouge" aria-label="Ajouter un compte Instagram" autocapitalize="off" autocorrect="off"><button class="vote on" data-act="addsocial">Ajouter</button></div>`}</div>
  <div class="tags" style="margin:12px 20px 0">${Object.entries((S.hh && S.hh.prefs) || {}).filter(([k]) => k !== 'defaut_qui').map(([k, v]) => `<span class="ptag" style="background:#fff">${esc(k === 'foule' ? 'Foule : ' + v : k === 'budget' ? 'Budget ' + v : v)}</span>`).join('')}</div>`;
  return `
  <div class="top"><div><span class="kicker">Profil</span><h1 class="h1">${S.profTab === 'moi' ? 'Mon profil' : 'Notre foyer'}</h1></div></div>
  <div class="seg"><button class="${S.profTab === 'moi' ? 'on' : ''}" data-act="ptab" data-v="moi">Moi</button><button class="${S.profTab === 'foyer' ? 'on' : ''}" data-act="ptab" data-v="foyer">Le foyer</button></div>
  ${S.profTab === 'moi' ? moi : foyer}`;
}

/* assistant */
const SUGG = ['Qu\'est-ce qu\'on fait cet après-midi ?', 'Un film pour toute la famille demain ?', 'Une idée de sortie à deux ce soir', 'Fais-nous un programme pour dimanche'];
function viewAssistant() {
  if (!S.chat.length) S.chat.push({ bot: 'Bonjour. Posez-moi une question précise sur le week-end, ou dites-moi ce qui vous passionne.' });
  return `
  <div class="top"><a href="#/" class="loc" style="padding:12px" aria-label="Fermer">${ICON.back}</a><b style="font-size:15px">Demandez-moi</b><span style="width:44px"></span></div>
  <div class="chat" id="chat">${S.chat.map(m => m.me ? `<div class="me">${esc(m.me)}</div>` : `<div class="bot"><div class="bubble">${esc(m.bot)}</div>${m.html || ''}</div>`).join('')}</div>
  <div class="dock">
    <div class="sugg">${SUGG.map(s => `<button class="pill" data-act="sugg" data-v="${esc(s)}">${esc(s)}</button>`).join('')}</div>
    <form class="ask" data-act="askform"><input id="q" placeholder="Votre question" aria-label="Votre question" autocomplete="off"><button type="button" class="micbig" data-act="listen" aria-label="Parler">${ICON.mic}</button></form>
  </div>`;
}
function answer(q) {
  const n = norm(q);
  // passions
  const pm = n.match(/(?:j'?\s?adore|j'?\s?aime|ma passion c'?est|je suis fan de|je kiffe)\s+(.+)/);
  if (pm) {
    const words = pm[1].replace(/\b(les|la|le|l'|des|du|de|surtout|beaucoup|vraiment)\b/g, ' ').split(/,| et |\.|!/).map(s => s.trim()).filter(s => s.length > 2).slice(0, 4);
    const m = S.members[S.me]; if (m && words.length) { const cur = new Set(passionsOf(m)); words.forEach(w => cur.add(w)); savePassions(S.me, [...cur]); }
    const found = S.feed.filter(e => matchPassion(e, words));
    return { bot: `Noté pour ${meName()} : ${words.join(', ')}. Je le chercherai dans toutes les sources, même loin.` + (found.length ? ` Ce week-end, j'ai déjà trouvé ${found.length} sortie${found.length > 1 ? 's' : ''}.` : ' Rien ce week-end pour l\'instant, je vous le signalerai.'), list: found.slice(0, 3) };
  }
  let day = /dimanche/.test(n) ? 'sun' : /samedi/.test(n) ? 'sat' : /demain/.test(n) ? (W.today === W.sat ? 'sun' : 'sat') : /aujourd|ce soir|maintenant|cet apres/.test(n) ? (W.today === W.sun ? 'sun' : 'sat') : 'all';
  const dkey = day === 'sat' ? W.sat : day === 'sun' ? W.sun : null;
  let hMin = 0, hMax = 24;
  if (/matin/.test(n)) hMax = 12; if (/apres-?midi|aprem/.test(n)) { hMin = 12; hMax = 18; } if (/soir/.test(n)) hMin = 18;
  const at = n.match(/(\d{1,2})\s?h/); if (at) { hMin = +at[1] - 1; hMax = +at[1] + 2; }
  const walk = /pied|pas loin|a cote|pres d/.test(n);
  if (/film|cine|seance|vo\b|version originale/.test(n)) {
    const vo = /\bvo\b|vost|version originale/.test(n), vf = /\bvf\b|en francais/.test(n), fam = /famille|enfant|tout le monde|ado/.test(n);
    const now = new Date();
    let ss = S.shows.filter(s => s.d > now && (!dkey || iso(s.d) === dkey) && s.d.getHours() >= hMin && s.d.getHours() < hMax && (!vo || s.version !== 'VF') && (!vf || s.version === 'VF') && (!walk || travel(s.km).walk));
    if (fam) ss = ss.filter(s => /Animation|Famille|Aventure|Comédie/.test((s.genres || []).join(' ')));
    ss.sort((a, b) => (a.km - b.km) || (a.d - b.d));
    const seen = new Set(), pick = [];
    for (const s of ss) { if (seen.has(s.movie_id)) continue; seen.add(s.movie_id); pick.push(s); if (pick.length === 3) break; }
    if (!pick.length) return { bot: 'Je ne trouve pas de séance qui corresponde. Essayez un autre moment ou un autre jour.' };
    const a = pick[0];
    return {
      bot: `« ${a.title} » passe à ${hh(a.d)} ${a.version === 'VF' ? 'en VF' : 'en ' + a.version} au ${a.cinema}, ${travel(a.km).txt}.` + (pick[1] ? ` Autre idée : « ${pick[1].title} » à ${hh(pick[1].d)} au ${pick[1].cinema}.` : ''),
      html: pick.map(s => `<a class="row card" style="margin:0" href="#/cinema/${encodeURIComponent(s.movie_id)}"><img class="thumb" src="${esc(s.poster || CAT_IMG['Cinéma'])}" alt="" style="object-position:top"><span class="t"><b>${esc(s.title)}</b><span>${esc(s.cinema)} · ${travel(s.km).txt}</span></span><span class="side"><b>${hhmm(s.d)}</b><span class="tag">${esc(s.version)}</span></span></a>`).join('')
    };
  }
  const CK = [[/brocante|vide.?grenier|puce|chiner|vide.?maison|bourse/, 'Chiner'], [/expo|musee|galerie/, 'Expos'], [/spectacle|theatre|concert|danse|cirque|humour/, 'Spectacles'], [/noel|illumination|lumiere/, 'Marchés de Noël'], [/balade|parc|jardin|plein air|nature|promenade/, 'Plein air'], [/atelier/, 'Ateliers']];
  const cat = (CK.find(([r]) => r.test(n)) || [])[1];
  const free = /gratuit/.test(n), rain = /pleu|pluie|au chaud|interieur|abri/.test(n);
  const STOP = new Set('quoi faire faire avec pour dans demain samedi dimanche matin soir apres midi week-end weekend cette pres pied loin famille enfants gratuit gratuite sortie sorties quelque chose idee idees une des les est-ce que quel quelle quels quelles vers chez nous moi aller voir pleut pluie trop pas'.split(' '));
  const kw = n.replace(/[^a-z0-9\s-]/g, ' ').split(/\s+/).filter(w => w.length > 3 && !STOP.has(w));
  let pool = S.feed.filter(e => onDay(e, day) && (!cat || likeCat(e.category) === cat) && (!free || e.free) && (!walk || travel(e.km).walk) && (!rain || e.indoor !== false && !/Plein air/.test(e.category)));
  pool = pool.filter(e => { if (hMax === 24 && hMin === 0) return true; const s = new Date(e.start_at), en = e.end_at ? new Date(e.end_at) : s; if ((en - s) > 36e5 * 20) return true; return s.getHours() < hMax && (en.getHours() || 23) >= hMin; });
  if (!cat && kw.length) { const hit = pool.filter(e => kw.some(w => norm(e.title + ' ' + e.summary).includes(w))); if (hit.length) pool = hit; }
  if (!pool.length) return { bot: 'Je ne trouve rien qui corresponde exactement. Essayez sans un des critères, ou un autre jour.' };
  const list = ranked(pool).slice(0, 3); const a = list[0];
  return { bot: `Je vous propose « ${a.title} », ${whenTxt(a).toLowerCase()}, ${travel(a.km).txt}${a.free ? ', gratuit' : ''}.` + (list[1] ? ` Ou bien « ${list[1].title} ».` : ''), list };
}
function aiContext() {
  const ms = activeMembers();
  const pw = ms.flatMap(passionsOf);
  const ev = ranked(S.feed.filter(e => (e.sat || e.sun) && (within(e) || (pw.length && matchPassion(e, pw))))).slice(0, 80)
    .map(e => ({ id: e.id, titre: e.title, cat: e.category, quand: whenTxt(e), trajet: travel(e.km).txt, lieu: e.venue || e.city || '', gratuit: !!e.free, abri: e.indoor, resume: (e.summary || '').slice(0, 110) }));
  const now = new Date();
  const films = topFilms(null).slice(0, 24).map(f => ({
    id: f.id, titre: f.title, genres: (f.genres || []).slice(0, 2).join(', '), duree: f.runtime || '',
    seances: f.sessions.filter(s => s.d > now).sort((a, b) => (a.km - b.km) || (a.d - b.d)).slice(0, 6).map(s => (iso(s.d) === W.sat ? 'sam ' : 'dim ') + hhmm(s.d) + ' ' + s.version + ' ' + s.cinema + ' (' + travel(s.km).txt + ')')
  }));
  const ctx = {
    maintenant: now.toLocaleString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }),
    samedi: W.sat, dimanche: W.sun, depart: S.home.label, trajet_max_min: S.maxMin,
    qui_sort: S.who === 'fam' ? 'en famille' : S.who === 'adultes' ? 'entre adultes' : 'seul (' + meName() + ')',
    personnes: ms.map(m => ({ nom: m.name, role: m.role, aime: m.likes, passions: passionsOf(m) })),
    meteo: S.alerts && S.alerts.meteo, transports: S.alerts && S.alerts.transports
  };
  return { ctx, events: ev, films };
}
function filmRow(f) {
  const s = f.sessions.filter(x => x.d > new Date()).sort((a, b) => (a.km - b.km) || (a.d - b.d))[0];
  return `<a class="row card" style="margin:0" href="#/cinema/${encodeURIComponent(f.id)}"><img class="thumb" src="${esc(f.poster || CAT_IMG['Cinéma'])}" alt="" style="object-position:top"><span class="t"><b>${esc(f.title)}</b><span>${s ? esc(s.cinema) + ' · ' + travel(s.km).txt : ''}</span></span><span class="side"><b>${s ? hhmm(s.d) : ''}</b><span class="tag">${s ? esc(s.version) : ''}</span></span></a>`;
}
function speak(t) { try { if ('speechSynthesis' in window) { const u = new SpeechSynthesisUtterance(t); u.lang = 'fr-FR'; speechSynthesis.cancel(); speechSynthesis.speak(u); } } catch (e) { } }
async function ask(q, voice) {
  q = (q || '').trim(); if (!q) return;
  const history = S.chat.filter(m => m.me || (m.bot && !m.wait)).slice(-6).map(m => m.me ? { role: 'user', content: m.me } : { role: 'assistant', content: m.bot });
  S.chat.push({ me: q }); S.chat.push({ bot: 'Je regarde…', wait: true }); render();
  window.scrollTo(0, document.body.scrollHeight);
  let r = null;
  try {
    const { ctx, events, films } = aiContext();
    const resp = await fetch('/api/ask', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ q, ctx, events, films, history }) });
    if (resp.ok) r = await resp.json();
  } catch (e) { r = null; }
  S.chat.pop();
  if (r && r.answer) {
    const fm = new Map(filmsOf(null).map(f => [f.id, f]));
    let evs = (r.events || []).map(id => S.byId.get(String(id))).filter(Boolean);
    let fls = (r.films || []).map(id => fm.get(String(id))).filter(Boolean);
    if (!evs.length && !fls.length) {
      const na = norm(r.answer);
      evs = S.feed.filter(e => e.title.length > 6 && na.includes(norm(e.title).slice(0, 40))).slice(0, 3);
      fls = [...fm.values()].filter(f => f.title.length > 3 && na.includes(norm(f.title))).slice(0, 3 - evs.length);
    }
    const html = evs.map(e => cardRowHTML(e).replace('class="row card"', 'class="row card" style="margin:0"')).join('') + fls.map(filmRow).join('');
    if (r.passions && r.passions.length && S.members[S.me]) { const m = S.members[S.me]; savePassions(S.me, [...passionsOf(m), ...r.passions.map(String)].slice(0, 12)); }
    S.chat.push({ bot: r.answer, html });
    if (voice) speak(r.answer);
  } else {
    const a = answer(q);
    S.chat.push({ bot: a.bot, html: a.html || (a.list || []).map(e => cardRowHTML(e).replace('class="row card"', 'class="row card" style="margin:0"')).join('') });
    if (voice) speak(a.bot);
  }
  render();
  setTimeout(() => window.scrollTo(0, document.body.scrollHeight), 50);
}
function dictateFallback(msg) {
  const i = document.getElementById('q');
  if (i) { i.focus(); }
  toast(msg || 'Utilisez le micro de votre clavier pour dicter votre question.');
}
/* Enregistrement de la voix, converti en WAV 16 kHz mono, puis transcrit par l'IA */
const REC = { on: false, mr: null, chunks: [], stream: null, timer: null, btn: null };
function wavFromBuffer(buf) {
  const rate = 16000, src = buf.getChannelData(0), ratio = buf.sampleRate / rate, n = Math.floor(src.length / ratio);
  const out = new DataView(new ArrayBuffer(44 + n * 2));
  const w = (o, s) => { for (let i = 0; i < s.length; i++) out.setUint8(o + i, s.charCodeAt(i)); };
  w(0, 'RIFF'); out.setUint32(4, 36 + n * 2, true); w(8, 'WAVE'); w(12, 'fmt '); out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, 1, true);
  out.setUint32(24, rate, true); out.setUint32(28, rate * 2, true); out.setUint16(32, 2, true); out.setUint16(34, 16, true); w(36, 'data'); out.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) { const v = Math.max(-1, Math.min(1, src[Math.floor(i * ratio)])); out.setInt16(44 + i * 2, v < 0 ? v * 0x8000 : v * 0x7FFF, true); }
  let bin = ''; const bytes = new Uint8Array(out.buffer);
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}
async function stopRec() {
  if (!REC.on) return;
  REC.on = false; clearTimeout(REC.timer);
  REC.btn && REC.btn.classList.remove('live');
  try { REC.mr.stop(); } catch (e) { }
}
async function listen(btn) {
  if (REC.on) { stopRec(); return; }
  if (!navigator.mediaDevices || !window.MediaRecorder) { dictateFallback(); return; }
  try {
    REC.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  } catch (e) { dictateFallback('Le micro est bloqué. Autorisez-le dans les réglages du navigateur, ou dictez avec le clavier.'); return; }
  REC.chunks = []; REC.btn = btn; REC.on = true;
  btn && btn.classList.add('live');
  toast('Je vous écoute. Touchez à nouveau le micro quand vous avez fini.');
  REC.mr = new MediaRecorder(REC.stream);
  REC.mr.ondataavailable = ev => { if (ev.data && ev.data.size) REC.chunks.push(ev.data); };
  REC.mr.onstop = async () => {
    REC.stream.getTracks().forEach(t => t.stop());
    const blob = new Blob(REC.chunks, { type: REC.mr.mimeType || 'audio/webm' });
    if (blob.size < 1500) { toast('Je n\'ai rien entendu. Réessayez.'); return; }
    toast('Je transcris…');
    try {
      const AC = window.AudioContext || window.webkitAudioContext; const ac = new AC();
      const ab = await blob.arrayBuffer();
      const buf = await new Promise((ok, ko) => ac.decodeAudioData(ab, ok, ko));
      const audio = wavFromBuffer(buf); try { ac.close(); } catch (e) { }
      const r = await fetch('/api/voice', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ audio }) });
      const j = r.ok ? await r.json() : null;
      if (j && j.text) ask(j.text, true); else toast('Je n\'ai pas compris. Réessayez ou écrivez votre question.');
    } catch (e) { dictateFallback('La transcription a échoué. Dictez avec le micro du clavier.'); }
  };
  REC.mr.start();
  REC.timer = setTimeout(stopRec, 15000);
}

/* ---------- actions ---------- */
function needAccount() { toast('Connectez-vous pour garder vos sorties'); location.hash = '#/profil'; }
async function addPlan(p) {
  if (!S.hh) { needAccount(); return; }
  const row = { household_id: S.hh.id, added_by: meName(), votes: { [meName()]: true }, ...p };
  try { await api('plans', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify(row) }); await reloadPlans(); toast('Ajouté à nos sorties'); }
  catch (e) { toast('Impossible d\'ajouter pour l\'instant'); }
}
async function toggleFav(id) {
  if (!S.hh) { needAccount(); return; }
  const ex = S.plans.find(p => p.item_id === id);
  if (ex) { await api('plans?id=eq.' + ex.id, { method: 'DELETE' }).catch(() => { }); await reloadPlans(); toast('Retiré de nos sorties'); render(); return; }
  const e = S.byId.get(id); if (!e) return;
  await addPlan({ kind: 'event', item_id: e.id, title: e.title, day: e.sat ? W.sat : W.sun, image: imgOf(e), meta: { when: whenTxt(e), km: e.km, cat: e.category } });
  render();
}
document.addEventListener('click', async ev => {
  const el = ev.target.closest('[data-act]'); if (!el) return;
  const a = el.dataset.act, v = el.dataset.v;
  if (a === 'back') { if (history.length > 1) { ev.preventDefault(); history.back(); } return; }
  if (['authstep', 'sendcode', 'verifycode', 'pwdlogin', 'setpwd', 'logout', 'mkfoyer', 'iam', 'iamnew', 'join', 'invite', 'addsocial', 'unsocial', 'fav', 'share', 'vote', 'del', 'seance', 'listen', 'sugg', 'addpass', 'unpass', 'geo', 'homeback', 'sharepg', 'addpg'].includes(a) || el.tagName === 'BUTTON') ev.preventDefault();
  switch (a) {
    case 'who': S.who = v; ls.set('who', v); break;
    case 'day': S.day = v; break;
    case 'lday': S.listDay = v; break;
    case 'lfree': S.listFree = !S.listFree; break;
    case 'cday': S.cineDay = v; break;
    case 'vo': S.vo = !S.vo; break;
    case 'mday': S.mapDay = v; break;
    case 'mwalk': S.mapWalk = !S.mapWalk; break;
    case 'mfree': S.mapFree = !S.mapFree; break;
    case 'pday': location.hash = '#/programme/' + v; return;
    case 'ptab': S.profTab = v; break;
    case 'me': S.me = +v; ls.set('me', S.me); if (S.acct) rpc('set_me', { p_idx: S.me }).catch(() => { }); break;
    case 'solo': S.solo = !S.solo; ls.set('solo', S.solo); break;
    case 'fav': ev.stopPropagation(); await toggleFav(el.dataset.id); return;
    case 'share': { const e = S.byId.get(el.dataset.id); const txt = e.title + ' · ' + whenTxt(e) + (e.url ? '\n' + e.url : ''); if (navigator.share) navigator.share({ title: e.title, text: txt }).catch(() => { }); else { navigator.clipboard && navigator.clipboard.writeText(txt); toast('Copié'); } return; }
    case 'vote': { const p = S.plans.find(x => x.id === el.dataset.id); if (!p) return; const votes = { ...(p.votes || {}) }; votes[meName()] = !votes[meName()]; await api('plans?id=eq.' + p.id, { method: 'PATCH', body: JSON.stringify({ votes }) }).catch(() => toast('Vote impossible')); await reloadPlans(); break; }
    case 'del': await api('plans?id=eq.' + el.dataset.id, { method: 'DELETE' }).catch(() => { }); await reloadPlans(); break;
    case 'seance': { const [cid, st] = el.dataset.id.split('|'); const s = S.shows.find(x => x.cinema_id === cid && x.starts_at === st && x.movie_id === el.dataset.film); if (!s) return; await addPlan({ kind: 'seance', item_id: s.movie_id + '|' + cid + '|' + st, title: s.title + ' · ' + hh(s.d), day: iso(s.d), image: s.poster, meta: { when: (iso(s.d) === W.sat ? 'Sam. ' : 'Dim. ') + hh(s.d) + ' · ' + s.cinema + ' · ' + s.version, film: s.movie_id } }); return; }
    case 'addpass': { const i = document.getElementById('newpass'); const w = (i.value || '').split(',').map(s => s.trim()).filter(Boolean); if (!w.length) return; const m = S.members[S.me]; if (!m) { location.hash = '#/profil'; return; } savePassions(S.me, [...passionsOf(m), ...w]); break; }
    case 'unpass': { const m = S.members[S.me]; if (!m) return; savePassions(S.me, passionsOf(m).filter(x => x !== v)); break; }
    case 'geo': if (!navigator.geolocation) { toast('Position indisponible'); return; } navigator.geolocation.getCurrentPosition(async p => { S.home = { lat: p.coords.latitude, lng: p.coords.longitude, label: 'Ma position' }; ls.set('home', S.home); await load(); render(); toast('Départ : votre position'); }, () => toast('Position refusée')); return;
    case 'homeback': S.home = homeOf(); ls.set('home', S.home); await load(); break;
    case 'addsocial': { const i = document.getElementById('newsocial'); const h = (i.value || '').trim().replace(/^@/, '').replace(/^https?:\/\/(www\.)?instagram\.com\//, '').replace(/\/.*$/, '').toLowerCase(); if (!/^[a-z0-9._]{2,30}$/.test(h)) { toast('Nom de compte invalide'); return; } if ((S.socials || []).length >= 3) { toast('3 comptes au maximum. Retirez-en un.'); return; } try { await api('social_accounts', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ platform: 'instagram', handle: h, label: '@' + h, domaine: 'sorties', themes: ['local'], household_id: S.hh.id, active: true }) }); toast('Compte ajouté'); } catch (e) { toast(/limite_comptes/.test(String(e)) ? '3 comptes au maximum. Retirez-en un.' : 'Déjà présent ou impossible à ajouter'); } S.socials = (await api('social_accounts?select=id,platform,handle,label,household_id&household_id=eq.' + S.hh.id + '&order=handle')) || []; break; }
    case 'unsocial': await api('social_accounts?id=eq.' + v, { method: 'DELETE' }).catch(() => { }); S.socials = (S.socials || []).filter(a => a.id !== v); break;
    case 'authstep': S.auth.step = v; S.auth.err = ''; break;
    case 'sendcode': {
      const i = document.getElementById('authmail'); const mail = ((i && i.value) || S.auth.email || '').trim().toLowerCase();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mail)) { S.auth.err = 'Adresse mail invalide.'; break; }
      el.disabled = true; S.auth.email = mail; ls.set('email', mail);
      try { await authCall('/otp', { email: mail, create_user: true }); S.auth.step = 'code'; S.auth.err = ''; }
      catch (e) { S.auth.err = authMsg(e); }
      break;
    }
    case 'verifycode': {
      const code = (document.getElementById('authcode').value || '').replace(/\D/g, '');
      if (code.length < 6) { S.auth.err = 'Le code fait au moins 6 chiffres.'; break; }
      el.disabled = true;
      try { saveSession(await authCall('/verify', { type: 'email', email: S.auth.email, token: code })); S.auth = { step: 'email', email: S.auth.email, err: '' }; await afterLogin(); return; }
      catch (e) { S.auth.err = authMsg(e); }
      break;
    }
    case 'pwdlogin': {
      const mail = (document.getElementById('authmail').value || '').trim().toLowerCase(), pw = document.getElementById('authpass').value || '';
      S.auth.email = mail; ls.set('email', mail); el.disabled = true;
      try { saveSession(await authCall('/token?grant_type=password', { email: mail, password: pw })); S.auth = { step: 'email', email: mail, err: '' }; await afterLogin(); return; }
      catch (e) { S.auth.err = authMsg(e); }
      break;
    }
    case 'setpwd': {
      const pw = document.getElementById('newpwd').value || '';
      if (pw.length < 8) { toast('8 caractères au moins'); return; }
      try { await authCall('/user', { password: pw }, await token(), 'PUT'); toast('Mot de passe enregistré'); document.getElementById('newpwd').value = ''; }
      catch (e) { toast(authMsg(e)); }
      return;
    }
    case 'logout': { const t = SESSION && SESSION.access_token; if (t) authCall('/logout', null, t).catch(() => { }); saveSession(null); S.acct = null; S.home = null; ls.set('home', null); S.me = 0; await load(); location.hash = '#/'; break; }
    case 'mkfoyer': {
      const me = (document.getElementById('nfme').value || '').trim(), nm = (document.getElementById('nfname').value || '').trim();
      if (!me) { toast('Indiquez votre prénom'); return; }
      try { await rpc('create_household', { p_name: nm || 'Notre foyer', p_me: me, p_lat: S.home.lat, p_lng: S.home.lng, p_label: S.home.label }); await load(); toast('Foyer créé'); }
      catch (e) { toast('Création impossible pour l\'instant'); }
      break;
    }
    case 'iam': try { S.me = await rpc('set_me', { p_idx: +v }); ls.set('me', S.me); await load(); } catch (e) { toast('Impossible pour l\'instant'); } break;
    case 'iamnew': { const n = (document.getElementById('newme').value || '').trim(); if (!n) return; try { S.me = await rpc('set_me', { p_idx: 0, p_new_name: n }); ls.set('me', S.me); await load(); } catch (e) { toast('Impossible pour l\'instant'); } break; }
    case 'join': try { await rpc('join_household', { p_token: S.inv.token }); ls.set('invite', null); S.inv = null; S.home = null; ls.set('home', null); await load(); toast('Bienvenue dans le foyer'); location.hash = '#/profil'; } catch (e) { toast('Invitation expirée'); } break;
    case 'invite': {
      try {
        const t = await rpc('create_invite', {}); const url = location.origin + '/#/rejoindre/' + t;
        const txt = 'Rejoins notre foyer sur Ce week-end, pour choisir nos sorties ensemble : ' + url;
        if (navigator.share) navigator.share({ title: 'Ce week-end', text: txt }).catch(() => { });
        else { navigator.clipboard && navigator.clipboard.writeText(url); toast('Lien copié'); }
      } catch (e) { toast('Invitation impossible pour l\'instant'); }
      return;
    }
    case 'sugg': ask(v); return;
    case 'listen': listen(el); return;
    case 'sharepg': { const P = buildProgramme(v); const lines = [P.morning && '9 h · ' + P.morning.title, P.second && '11 h · ' + P.second.title, '13 h · Déjeuner', P.seance && hh(P.seance.s.d) + ' · ' + P.seance.f.title + ' (' + P.seance.s.cinema + ')', P.late && '18 h · ' + P.late.title].filter(Boolean); const txt = 'Notre ' + (v === 'sat' ? 'samedi' : 'dimanche') + ' :\n' + lines.join('\n') + '\n' + location.origin; if (navigator.share) navigator.share({ text: txt }).catch(() => { }); else { navigator.clipboard && navigator.clipboard.writeText(txt); toast('Programme copié'); } return; }
    case 'addpg': { const P = buildProgramme(v); for (const e of [P.morning, P.second, P.late].filter(Boolean)) if (!isFav(e.id)) await addPlan({ kind: 'event', item_id: e.id, title: e.title, day: v === 'sat' ? W.sat : W.sun, image: imgOf(e), meta: { when: whenTxt(e), km: e.km, cat: e.category } }); toast('Programme ajouté à nos sorties'); return; }
    default: return;
  }
  render();
});
document.addEventListener('submit', ev => { if (ev.target.matches('[data-act=askform]')) { ev.preventDefault(); const i = document.getElementById('q'); ask(i.value); } });
document.addEventListener('change', ev => { if (ev.target.matches('[data-act=maxmin]')) { S.maxMin = +ev.target.value; ls.set('maxMin', S.maxMin); render(); } });
document.addEventListener('keydown', ev => { const K = { authmail: S.auth.step === 'pwd' ? null : 'sendcode', authcode: 'verifycode', authpass: 'pwdlogin', newpwd: 'setpwd', newme: 'iamnew' }; if (ev.key === 'Enter' && K[ev.target.id]) { ev.preventDefault(); const b = document.querySelector('[data-act=' + K[ev.target.id] + ']'); b && b.click(); return; } if (ev.key === 'Enter' && ev.target.id === 'newpass') { ev.preventDefault(); document.querySelector('[data-act=addpass]').click(); } if (ev.key === 'Enter' && ev.target.id === 'newsocial') { ev.preventDefault(); document.querySelector('[data-act=addsocial]').click(); } });

/* ---------- routeur ---------- */
function render() {
  const app = document.getElementById('app'), bar = document.getElementById('bar');
  if (MAP) { MAP.remove(); MAP = null; }
  if (!S.loaded) return;
  const h = decodeURIComponent(location.hash.replace(/^#\/?/, ''));
  const [r, arg] = [h.split('/')[0], h.split('/').slice(1).join('/')];
  let html, tab = '';
  switch (r) {
    case '': html = viewDecouvrir(); tab = 'decouvrir'; break;
    case 'liste': html = viewListe(arg); tab = 'decouvrir'; break;
    case 'e': html = viewFiche(arg); break;
    case 'cinema': html = viewCinema(arg); tab = 'decouvrir'; break;
    case 'carte': html = viewCarte(); tab = 'carte'; break;
    case 'sorties': html = viewSorties(); tab = 'sorties'; break;
    case 'programme': html = viewProgramme(arg); tab = 'sorties'; break;
    case 'profil': html = viewProfil(); tab = 'profil'; break;
    case 'assistant': html = viewAssistant(); break;
    case 'rejoindre': html = viewRejoindre(arg); tab = 'profil'; break;
    default: html = viewDecouvrir(); tab = 'decouvrir';
  }
  const y = window.scrollY, same = render.last === h;
  app.className = 'v-' + (r || 'home');
  app.innerHTML = html;
  render.last = h;
  bar.hidden = r === 'e' || r === 'assistant';
  bar.querySelectorAll('[data-tab]').forEach(a => a.classList.toggle('on', a.dataset.tab === tab));
  if (r === 'carte') initMap();
  window.scrollTo(0, same ? y : 0);
  if (r === 'assistant') { window.scrollTo(0, document.body.scrollHeight); if (arg === 'ecoute') { history.replaceState(null, '', '#/assistant'); render.last = 'assistant'; setTimeout(() => listen(document.querySelector('[data-act=listen]')), 150); } }
}
window.addEventListener('hashchange', render);
async function syncSession() {
  const st = ls.get('session', null);
  if (st && (!SESSION || st.access_token !== SESSION.access_token)) { const was = !!SESSION; SESSION = st; if (!was) await afterLogin(); }
}
window.addEventListener('storage', ev => { if (ev.key === 'cw.session') syncSession(); });
window.addEventListener('focus', syncSession);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') syncSession(); });
(async () => {
  if (LINK_ERR) { S.auth.err = LINK_ERR; S.auth.step = 'email'; }
  try { if (LINK_LOGIN && SESSION) { await afterLogin(); return; } await load(); render(); }
  catch (e) { document.getElementById('app').innerHTML = `<p class="empty">Impossible de charger le week-end pour l'instant. Réessayez dans un moment.<br><span class="small">${esc(e.message)}</span></p>`; }
})();

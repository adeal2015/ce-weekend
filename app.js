(() => {
const SB_URL = 'https://kxwsldtlyyvsydpwhkac.supabase.co';
const SB_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt4d3NsZHRseXl2c3lkcHdoa2FjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU3MTQzNTksImV4cCI6MjExMTI5MDM1OX0.PzEJNDB3AhtuMg_tfaEruH7UHYmRer0F7-ZGDOrKpis';

const COLORS = {'Chiner':'#c2552d','Marchés de Noël':'#b3262f','Lumières':'#c98b10','Expos':'#2f5fb3','Cinéma':'#3b3b6d','Spectacles':'#8a2f86','Escapades':'#2b7a52','Plein air':'#3f8a3a'};
const ICONS = {
  'Chiner':'<path d="M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9-9-9Zm4.5-6a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Z"/>',
  'Marchés de Noël':'<path d="M12 2 6.5 9.5h3L5 16h5.5v5h3v-5H19l-4.5-6.5h3z"/>',
  'Lumières':'<path d="M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7L12 17.3 5.8 21l1.6-7L2 9.2l7.1-.6z"/>',
  'Expos':'<path fill-rule="evenodd" d="M3 4h18v16H3zM5 6v12h14V6z"/><path d="M6.5 16.5l3.5-4.5 2.5 3 2-2.5 3 4z"/><circle cx="9" cy="9" r="1.6"/>',
  'Cinéma':'<path d="M4 9.5h16V19a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1zM3.7 5.3l14.9-2.4.6 3.6-14.9 2.4z"/>',
  'Spectacles':'<path d="M9 18a3 3 0 1 1-2-2.8V5l12-2v11a3 3 0 1 1-2-2.8V6.4l-8 1.4z"/>',
  'Escapades':'<path d="M3 21V9h3V6h2v3h2V6h4v3h2V6h2v3h3v12h-7v-5a2 2 0 0 0-4 0v5z"/>',
  'Plein air':'<path d="M12 2 6.5 9.5h3L5 16h5.5v5h3v-5H19l-4.5-6.5h3z"/>'
};
const P = 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 9a7 7 0 0 1 14 0z';
const person = (x, y, s) => `<path transform="translate(${x} ${y}) scale(${s})" d="${P}"/>`;
const WHO = [
  ['all', 'Tous', person(-2,1,.55)+person(5,-1,.6)+person(12,1,.55)],
  ['fam', 'En famille', person(-1,0,.6)+person(10,0,.6)+person(5.5,6,.45)],
  ['adu', 'Entre adultes', person(-1,0,.62)+person(10,0,.62)],
  ['solo', 'Seul', person(3,0,.75)]
];
const WHO_LABEL = {fam:'En famille', adu:'Entre adultes', solo:'Seul'};
const FACT = {
  pin:'<path d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7Zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5Z"/>',
  clock:'<path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm1 10.4 3.6 2.1-1 1.7L11 13V6h2z"/>',
  euro:'<path d="M15 18.5a6.5 6.5 0 0 1-5.9-3.5H15v-2H8.6a6.5 6.5 0 0 1 0-2H15V9H9.1A6.5 6.5 0 0 1 15 5.5c1.3 0 2.5.4 3.5 1l1-1.8A8.5 8.5 0 0 0 6.9 9H4v2h2.5a8 8 0 0 0 0 2H4v2h2.9a8.5 8.5 0 0 0 12.6 4.3l-1-1.8a6.5 6.5 0 0 1-3.5 1Z"/>',
  home:'<path d="M12 3 2 12h3v8h5v-6h4v6h5v-8h3z"/>',
  rain:'<path d="M6 14a4 4 0 0 1 .5-8A6 6 0 0 1 18 7a3.5 3.5 0 0 1 0 7Zm1 2-1.5 4h2L9 16Zm5 0-1.5 4h2L14 16Zm5 0-1.5 4h2L19 16Z"/>',
  metro:'<path d="M12 2C7 2 4 3 4 7v9a3 3 0 0 0 2 2.8L5 21h2.5l1-2h7l1 2H19l-1-2.2A3 3 0 0 0 20 16V7c0-4-3-5-8-5Zm-5 5h10v5H7zm1.5 9a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3Zm7 0a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3Z"/>'
};

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (m) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const svg = (inner, cls = '') => `<svg viewBox="0 0 24 24" class="${cls}" aria-hidden="true">${inner}</svg>`;

let DATA = null, ITEMS = [], CATS = [];
const BLANK = {who:'all', day:'all', cats:[], free:false, abri:false, out:false, near:false};
let st = {...BLANK};
try { const w = localStorage.getItem('sorties-who'); if (w) st.who = w; } catch {}

/* ---------- distances et images ---------- */
function km(a, b) {
  const R = 6371, r = Math.PI / 180;
  const dLat = (b.lat - a.lat) * r, dLng = (b.lng - a.lng) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
function distLabel(x) {
  if (x.lat == null || !DATA.home) return '';
  const d = km(DATA.home, x);
  return d < 1 ? 'à moins d’1 km' : `à ${d < 10 ? d.toFixed(1).replace('.', ',') : Math.round(d)} km`;
}
const GENERIC = /brocabrac\.fr|ugc\.fr\/news|allocine\.fr\/film\/agenda|pathe\.fr\/actualites|cometoparis\.com|jds\.fr/;
function imgUrl(x) {
  if (x.img) return 'https://kxwsldtlyyvsydpwhkac.supabase.co/functions/v1/og?u=' + encodeURIComponent(x.img);
  if (x.c === 'Cinéma' || !x.u || GENERIC.test(x.u)) return null;
  return 'https://kxwsldtlyyvsydpwhkac.supabase.co/functions/v1/og?u=' + encodeURIComponent(x.u);
}
const OG = 'https://kxwsldtlyyvsydpwhkac.supabase.co/functions/v1/og?u=';
const CAT_IMG = {
  'Chiner': 'https://fr.wikipedia.org/wiki/Vide-grenier',
  'Marchés de Noël': 'https://en.wikipedia.org/wiki/Christmas_market',
  'Lumières': 'https://en.wikipedia.org/wiki/Lantern_festival',
  'Expos': 'https://en.wikipedia.org/wiki/Art_gallery',
  'Cinéma': 'https://fr.wikipedia.org/wiki/Le_Grand_Rex',
  'Spectacles': 'https://fr.wikipedia.org/wiki/Théâtre_du_Châtelet',
  'Escapades': 'https://fr.wikipedia.org/wiki/Château_de_Vaux-le-Vicomte',
  'Plein air': 'https://fr.wikipedia.org/wiki/Jardin_du_Luxembourg'
};
const catImg = (c) => OG + encodeURIComponent(CAT_IMG[c] || CAT_IMG['Expos']);
function photo(x, extra = '') {
  const col = COLORS[x.c] || '#16392c';
  const fb = catImg(x.c);
  const src = imgUrl(x) || fb;
  return `<div class="ph" style="background:${col}">`
    + `<img src="${esc(src)}" data-fb="${esc(fb)}" alt="" loading="lazy" referrerpolicy="no-referrer" onload="this.classList.add('ok')" onerror="if(!this.dataset.done){this.dataset.done=1;this.src=this.dataset.fb}else{this.remove()}">`
    + extra + `</div>`;
}

/* ---------- filtres ---------- */
function match(x, s = st) {
  return (s.who === 'all' || x.q.includes(s.who))
    && (s.day === 'all' || x.d.includes(s.day))
    && (!s.cats.length || s.cats.includes(x.c))
    && (!s.free || x.f) && (!s.abri || x.i) && (!s.out || !x.i)
    && (!s.near || x.z === 'proche');
}
function sorted(list, s = st) {
  return [...list].sort((a, b) => {
    if (s.near && a.lat != null && b.lat != null) return km(DATA.home, a) - km(DATA.home, b);
    return (b.s || 0) - (a.s || 0) || CATS.indexOf(a.c) - CATS.indexOf(b.c);
  });
}
const results = (s = st) => sorted(ITEMS.filter((x) => match(x, s)), s);

/* ---------- rendu ---------- */
function renderWho() {
  $('who').innerHTML = WHO.map(([v, l, ic]) => `<button type="button" data-v="${v}" aria-pressed="${st.who === v}">${svg(ic)}${l}</button>`).join('');
}
function renderBar() {
  const days = [['all', 'Tout le week-end'], ['sam', 'Samedi'], ['dim', 'Dimanche']];
  $('day').innerHTML = days.map(([v, l]) => `<button type="button" data-v="${v}" aria-pressed="${st.day === v}">${l}</button>`).join('');
  for (const k of ['free', 'abri', 'near']) $(k).setAttribute('aria-pressed', st[k]);
  const base = {...st, cats: []};
  $('cats').innerHTML = `<button type="button" class="tog" id="out" aria-pressed="${st.out}">Dehors</button>` + CATS.map((c) => {
    const n = ITEMS.filter((x) => x.c === c && match(x, base)).length;
    return `<button type="button" class="cat-chip" data-v="${esc(c)}" aria-pressed="${st.cats.includes(c)}"><i style="background:${COLORS[c] || '#555'}"></i>${esc(c)} <em>${n}</em></button>`;
  }).join('');
}
function card(x) {
  const col = COLORS[x.c] || '#16392c';
  const d = distLabel(x);
  return `<button type="button" class="card" data-id="${x.id}">
    ${photo(x, `<span class="badge" style="background:${col}">${esc(x.c)}</span>${x.s ? '<span class="heart">Coup de cœur</span>' : ''}`)}
    <div class="b"><h3>${esc(x.t)}</h3><span class="where">${esc(x.l)}${d ? ' · ' + d : ''}</span><span class="when">${esc(x.w)}</span>
      <div class="meta"><span class="pill${x.f ? ' free' : ''}">${esc(x.p)}</span><span class="pill">${x.i ? 'Au chaud' : 'Dehors'}</span>${x.q.map((w) => `<span class="pill">${WHO_LABEL[w]}</span>`).join('')}</div></div>
  </button>`;
}
function renderPicks() {
  const base = {...st, cats: [], free: false, abri: false, out: false, near: false};
  const picks = sorted(ITEMS.filter((x) => x.s && match(x, base)));
  $('picksWrap').hidden = !picks.length;
  $('picks').innerHTML = picks.map((x) => `<button type="button" class="pick" data-id="${x.id}">${photo(x)}
    <div class="in"><small>${esc(x.c)}</small><h3>${esc(x.t)}</h3><p>${esc(x.l)}. ${esc(x.w)}</p></div></button>`).join('');
}
function render() {
  try { localStorage.setItem('sorties-who', st.who); } catch {}
  renderWho(); renderBar(); renderPicks();
  const r = results();
  $('count').textContent = r.length + (r.length > 1 ? ' sorties' : ' sortie');
  $('empty').hidden = r.length > 0;
  $('grid').innerHTML = r.map(card).join('');
  if (map) drawMap(r);
}

/* ---------- héros ---------- */
function renderHero() {
  $('heroDates').textContent = DATA.weekend.label + ', Paris et Île-de-France';
  const al = [];
  if (DATA.meteo) al.push(`<div class="alert">${svg(FACT.rain)}<span>${esc(DATA.meteo)}</span></div>`);
  if (DATA.transports) al.push(`<div class="alert">${svg(FACT.metro)}<span>${esc(DATA.transports)}</span></div>`);
  $('alerts').innerHTML = al.join('');
  $('maj').textContent = 'Programme mis à jour le ' + DATA.maj + '.';
  const cands = [...ITEMS.filter((x) => x.s && imgUrl(x) && !x.img), ...ITEMS.filter((x) => x.s && x.img)];
  const tryNext = (i) => {
    if (i >= cands.length) return;
    const im = new Image();
    im.referrerPolicy = 'no-referrer';
    im.onload = () => {
      if (im.naturalWidth < 400) return tryNext(i + 1);
      const h = $('heroImg');
      h.style.backgroundImage = `url("${im.src}")`;
      h.classList.add('on');
    };
    im.onerror = () => tryNext(i + 1);
    im.src = imgUrl(cands[i]);
  };
  tryNext(0);
}

/* ---------- fiche ---------- */
function openSheet(id) {
  const x = ITEMS.find((i) => i.id === +id);
  if (!x) return;
  $('sImg').innerHTML = photo(x);
  $('sCat').textContent = x.c + (x.s ? ' · Coup de cœur' : '');
  $('sTitle').textContent = x.t;
  const d = distLabel(x);
  $('sFacts').innerHTML = [
    [FACT.pin, x.l + (d ? ' (' + d + ' de chez nous)' : '')],
    [FACT.clock, x.w + (x.d.length === 2 ? '' : x.d[0] === 'sam' ? ' (samedi seulement)' : ' (dimanche seulement)')],
    [FACT.euro, x.p],
    [FACT.home, x.i ? 'Au chaud, à l’intérieur' : 'En plein air']
  ].map(([ic, t]) => `<li>${svg(ic)}<span>${esc(t)}</span></li>`).join('');
  $('sNote').textContent = x.n;
  $('sTags').innerHTML = x.q.map((w) => `<span class="pill">${WHO_LABEL[w]}</span>`).join('');
  const dest = x.lat != null ? `${x.lat},${x.lng}` : encodeURIComponent(x.l);
  const acts = [];
  if (x.lat != null || !/salles/i.test(x.l)) acts.push(`<a class="btn pri" href="https://www.google.com/maps/dir/?api=1&destination=${dest}&travelmode=transit" target="_blank" rel="noopener">Y aller</a>`);
  acts.push(`<a class="btn sec" href="${esc(x.u)}" target="_blank" rel="noopener">Voir la source</a>`);
  if (navigator.share) acts.push(`<button class="btn sec" type="button" id="shareBtn">Partager</button>`);
  $('sActions').innerHTML = acts.join('');
  const sb = $('shareBtn');
  if (sb) sb.onclick = () => navigator.share({title: x.t, text: `${x.t} : ${x.l}, ${x.w}`, url: x.u}).catch(() => {});
  $('sheet').hidden = false;
  document.body.style.overflow = 'hidden';
}
function closeSheet() { $('sheet').hidden = true; document.body.style.overflow = ''; }

/* ---------- carte ---------- */
let map = null, layer = null;
function drawMap(r) {
  layer.clearLayers();
  const homeIcon = L.divIcon({className: '', html: `<div class="home">${svg(FACT.home)}</div>`, iconSize: [34, 34], iconAnchor: [17, 17]});
  L.marker([DATA.home.lat, DATA.home.lng], {icon: homeIcon, zIndexOffset: 1000}).bindTooltip('Chez nous').addTo(layer);
  const pts = [];
  let missing = 0;
  for (const x of r) {
    if (x.lat == null) { missing++; continue; }
    const size = x.s ? 32 : 26;
    const icon = L.divIcon({className: '', html: `<div class="mk${x.s ? ' star' : ''}" style="background:${COLORS[x.c] || '#333'}"></div>`, iconSize: [size, size], iconAnchor: [size / 2, size / 2]});
    const m = L.marker([x.lat, x.lng], {icon}).addTo(layer);
    m.bindPopup(`<div class="pop">${photo(x)}<div class="b"><b>${esc(x.t)}</b>${esc(x.l)}<br>${esc(x.w)}<br><button type="button" data-open="${x.id}">Voir la fiche</button></div></div>`, {maxWidth: 260});
    pts.push([x.lat, x.lng]);
  }
  $('mapNote').textContent = missing ? `${missing} sortie${missing > 1 ? 's' : ''} sans lieu précis (films en salles, festivals) n’apparai${missing > 1 ? 'ssent' : 't'} pas sur la carte.` : '';
  map.invalidateSize();
  if (pts.length) {
    const near = pts.filter(([a, b]) => km(DATA.home, {lat: a, lng: b}) < 15);
    map.fitBounds(L.latLngBounds((near.length >= 3 ? near : pts).concat([[DATA.home.lat, DATA.home.lng]])), {padding: [30, 30], maxZoom: 14});
  }
}
function initMap() {
  if (map || typeof L === 'undefined') return;
  map = L.map('map', {zoomControl: true, scrollWheelZoom: true}).setView([48.856, 2.34], 12);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
  }).addTo(map);
  layer = L.layerGroup().addTo(map);
  map.on('popupopen', (e) => {
    const b = e.popup.getElement().querySelector('[data-open]');
    if (b) b.onclick = () => openSheet(b.dataset.open);
  });
}
function setView(v) {
  const isMap = v === 'map';
  $('vList').setAttribute('aria-selected', !isMap);
  $('vMap').setAttribute('aria-selected', isMap);
  $('listView').hidden = isMap;
  $('mapView').hidden = !isMap;
  if (isMap) { initMap(); setTimeout(() => { map.invalidateSize(); drawMap(results()); }, 300); }
}

/* ---------- assistant ---------- */
const KW = [
  ['Chiner', /(brocante|vide.?grenier|puces|chiner|fripe|vide.?dressing|antiquit|occasion|livres anciens)/],
  ['Marchés de Noël', /(noel|marche de noel|chalet|patinoire|vitrine)/],
  ['Lumières', /(lumiere|illumin|lanterne)/],
  ['Expos', /(expo|musee|art\b|peinture|tableau|photo|galerie)/],
  ['Cinéma', /(cine|film)/],
  ['Spectacles', /(spectacle|concert|theatre|comedie musicale|musique|show)/],
  ['Escapades', /(sortir de paris|campagne|chateau|escapade|foret|journee entiere|loin de paris|au vert)/],
  ['Plein air', /(plein air|nature|parc)/]
];
function parse(text) {
  const t = norm(text);
  const s = {...BLANK, cats: []};
  const got = [];
  if (/(famille|enfants|les filles|mes filles|ados|tous les quatre|tout le monde)/.test(t)) s.who = 'fam';
  else if (/(entre adultes|en amoureux|a deux|ma femme|mon mari|entre amis|copains|potes|amis)/.test(t)) s.who = 'adu';
  else if (/(seul|solo|en solitaire)/.test(t)) s.who = 'solo';
  if (s.who !== 'all') got.push(WHO_LABEL[s.who]);
  const wd = new Date().getDay();
  if (/samedi/.test(t)) s.day = 'sam';
  else if (/dimanche/.test(t)) s.day = 'dim';
  else if (/demain/.test(t)) s.day = wd === 6 ? 'dim' : wd === 5 ? 'sam' : 'all';
  else if (/(aujourd|cet apres|ce matin|ce soir)/.test(t)) s.day = wd === 0 ? 'dim' : wd === 6 ? 'sam' : 'all';
  if (s.day !== 'all') got.push(s.day === 'sam' ? 'Samedi' : 'Dimanche');
  if (/(gratuit|pas cher|sans payer|petit budget|sans depenser)/.test(t)) { s.free = true; got.push('Gratuit'); }
  if (/(pluie|pleut|interieur|au chaud|couvert|a l.abri|il fait froid)/.test(t)) { s.abri = true; got.push('Au chaud'); }
  else if (/(dehors|plein air|exterieur|balade|se promener|marcher|prendre l.air)/.test(t)) { s.out = true; got.push('Dehors'); }
  if (/(pres de|pas loin|a cote|proche|pres d.ici|du coin|quartier|malakoff|pas trop loin)/.test(t)) { s.near = true; got.push('Près de chez nous'); }
  for (const [c, re] of KW) if (CATS.includes(c) && re.test(t)) { s.cats.push(c); got.push(c); }
  if (!s.cats.length && /(ce soir|soiree|la nuit|nocturne)/.test(t)) {
    s.cats = ['Lumières', 'Spectacles', 'Cinéma'].filter((c) => CATS.includes(c));
    got.push('En soirée');
  }
  return {s, got};
}
function say(text) {
  try {
    if (!('speechSynthesis' in window)) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'fr-FR';
    const v = speechSynthesis.getVoices().find((v) => v.lang && v.lang.startsWith('fr'));
    if (v) u.voice = v;
    speechSynthesis.speak(u);
  } catch {}
}
function answer(text) {
  $('vText').textContent = '« ' + text + ' »';
  const {s, got} = parse(text);
  if (!got.length) {
    $('vState').textContent = 'Je n’ai pas bien compris';
    $('vUnderstood').innerHTML = '';
    $('vResults').innerHTML = '<p class="hint">Essaie par exemple : « dimanche en famille, au chaud », « une brocante samedi pas loin » ou « une expo gratuite ».</p>';
    say('Je n’ai pas bien compris. Essaie par exemple : dimanche en famille, au chaud.');
    return;
  }
  let r = results(s);
  let relaxed = '';
  if (!r.length && s.near) { s.near = false; r = results(s); relaxed = 'Rien tout près, j’ai élargi à tout Paris. '; got.splice(got.indexOf('Près de chez nous'), 1); }
  if (!r.length && s.free) { s.free = false; r = results(s); relaxed += 'Rien de gratuit, j’ai inclus le payant. '; got.splice(got.indexOf('Gratuit'), 1); }
  st = s;
  render();
  $('vUnderstood').innerHTML = got.map((g) => `<span>${esc(g)}</span>`).join('');
  if (!r.length) {
    $('vState').textContent = 'Aucune sortie trouvée';
    $('vResults').innerHTML = '';
    say('Je n’ai rien trouvé avec ces critères. Essaie d’en enlever un.');
    return;
  }
  const top = r.slice(0, 3);
  $('vState').textContent = r.length > 1 ? `${r.length} idées pour vous` : 'Une idée pour vous';
  $('vResults').innerHTML = top.map((x) => `<button type="button" data-id="${x.id}">${photo(x)}<span><b>${esc(x.t)}</b><small>${esc(x.l)}. ${esc(x.w)}</small></span></button>`).join('');
  const names = top.map((x) => x.t);
  const list = names.length > 1 ? names.slice(0, -1).join(', ') + ' et ' + names[names.length - 1] : names[0];
  say(relaxed + (r.length > 1 ? `J’ai trouvé ${r.length} idées. Je vous propose ${list}.` : `J’ai une idée : ${list}.`));
}
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
let rec = null;
function listen() {
  $('vUnderstood').innerHTML = ''; $('vResults').innerHTML = ''; $('vText').textContent = '';
  if (!SR) {
    $('vState').textContent = 'Écris ta demande';
    $('orb').classList.remove('live');
    $('vInput').focus();
    return;
  }
  try { if (rec) rec.abort(); } catch {}
  rec = new SR();
  rec.lang = 'fr-FR'; rec.interimResults = true; rec.maxAlternatives = 1;
  let final = '';
  rec.onstart = () => { $('vState').textContent = 'Je t’écoute…'; $('orb').classList.add('live'); };
  rec.onresult = (e) => {
    let txt = '';
    for (const res of e.results) { txt += res[0].transcript; if (res.isFinal) final = txt; }
    $('vText').textContent = txt;
  };
  rec.onerror = (e) => {
    $('orb').classList.remove('live');
    $('vState').textContent = e.error === 'not-allowed' ? 'Micro non autorisé : écris ta demande' : 'Je n’ai rien entendu';
  };
  rec.onend = () => {
    $('orb').classList.remove('live');
    const t = final || $('vText').textContent;
    if (t && t.trim()) answer(t.trim());
  };
  rec.start();
}
function openVoice() {
  $('voice').hidden = false;
  document.body.style.overflow = 'hidden';
  listen();
}
function closeVoice() {
  try { if (rec) rec.abort(); } catch {}
  try { speechSynthesis.cancel(); } catch {}
  $('voice').hidden = true;
  document.body.style.overflow = '';
}

/* ---------- événements ---------- */
document.addEventListener('click', (e) => {
  const t = e.target;
  const arr = t.closest('#pPrev, #pNext');
  if (arr) { const r = $('picks'); r.scrollBy({left: (arr.id === 'pPrev' ? -1 : 1) * r.clientWidth * 0.85, behavior: 'smooth'}); return; }
  const w = t.closest('#who button'); if (w) { st.who = w.dataset.v; render(); return; }
  const d = t.closest('#day button'); if (d) { st.day = d.dataset.v; render(); return; }
  const c = t.closest('.cat-chip'); if (c) { const v = c.dataset.v; st.cats = st.cats.includes(v) ? st.cats.filter((x) => x !== v) : [...st.cats, v]; render(); return; }
  if (t.closest('#out')) { st.out = !st.out; if (st.out) st.abri = false; render(); return; }
  for (const k of ['free', 'abri', 'near']) if (t.closest('#' + k)) { st[k] = !st[k]; if (k === 'abri' && st.abri) st.out = false; render(); return; }
  if (t.closest('#reset') || t.closest('#reset2')) { st = {...BLANK}; render(); return; }
  if (t.closest('#vList')) { setView('list'); return; }
  if (t.closest('#vMap')) { setView('map'); return; }
  const card = t.closest('.card, .pick, .v-results button');
  if (card) { if (t.closest('.v-results')) closeVoice(); openSheet(card.dataset.id); return; }
  if (t.closest('[data-close]')) { closeSheet(); return; }
  if (t.closest('#askBtn') || t.closest('#fab')) { openVoice(); return; }
  if (t.closest('#vClose')) { closeVoice(); return; }
  if (t.closest('#vAgain')) { listen(); return; }
  if (t.closest('#vShow')) { closeVoice(); $('bar').scrollIntoView({behavior: 'smooth'}); return; }
});
$('vForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const v = $('vInput').value.trim();
  if (!v) return;
  try { if (rec) rec.abort(); } catch {}
  answer(v);
  $('vInput').value = '';
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { if (!$('voice').hidden) closeVoice(); else if (!$('sheet').hidden) closeSheet(); }
});

/* ---------- chargement ---------- */
async function load() {
  try {
    const r = await fetch(`${SB_URL}/rest/v1/programme?id=eq.1&select=payload,updated_at`, {headers: {apikey: SB_KEY, Authorization: 'Bearer ' + SB_KEY}});
    const rows = await r.json();
    DATA = rows[0].payload;
  } catch (e) {
    $('heroDates').textContent = 'Le programme n’a pas pu être chargé. Réessaie dans un instant.';
    return;
  }
  ITEMS = DATA.items || [];
  CATS = (DATA.categories || []).filter((c) => ITEMS.some((x) => x.c === c));
  if (!DATA.home) DATA.home = {label: 'Malakoff', lat: 48.8169, lng: 2.297};
  renderHero();
  render();
  if (location.hash === '#carte') setView('map');
  if (location.hash === '#demander') openVoice();
}
load();
if ('speechSynthesis' in window) speechSynthesis.getVoices();
})();

// Lit les publications Instagram et TikTok collectées et en extrait les sorties datées.
// Appelée par le moteur de données (Supabase) avec sa clé, transmise telle quelle pour l'écriture.
const SB = 'https://kxwsldtlyyvsydpwhkac.supabase.co';
const ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt4d3NsZHRseXl2c3lkcHdoa2FjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU3MTQzNTksImV4cCI6MjExMTI5MDM1OX0.PzEJNDB3AhtuMg_tfaEruH7UHYmRer0F7-ZGDOrKpis';
const H = { apikey: ANON, Authorization: 'Bearer ' + ANON, 'Content-Type': 'application/json' };
const MODELS = ['google/gemini-2.5-flash', 'openai/gpt-4.1-mini', 'google/gemini-2.5-flash-lite'];
const CATS = ['Chiner', 'Expos', 'Spectacles', 'Concerts', 'Cinéma', 'Marchés de Noël', 'Lumières', 'Plein air', 'Ateliers', 'Conférences', 'Sport', 'Autres'];

function prompt(today) {
  return `Nous sommes le ${today} (heure de Paris). Tu lis des publications Instagram et TikTok de médias et de lieux culturels parisiens.
Pour chaque publication, extrais les SORTIES précises qu'elle annonce : un événement ou une exposition avec un lieu identifiable en Île-de-France et une date (ou une période) qui n'est pas encore terminée et qui commence dans les 60 jours.
Ignore : les restaurants, bars et boutiques (pour l'instant), les jeux concours, les codes promo, les publications sans date, les souvenirs d'événements passés, les sorties hors Île-de-France.
Pour chaque sortie trouvée, renvoie :
- "post" : l'id de la publication
- "title" : le nom de la sortie, court et clair
- "cat" : une catégorie parmi ${CATS.join(', ')}
- "start" : date et heure de début au format ISO avec fuseau (ex. 2026-12-05T20:00:00+01:00). Pour une exposition déjà ouverte, mets la date d'aujourd'hui à 10:00.
- "end" : date et heure de fin au format ISO si connue (fin de l'exposition, fin du festival), sinon ""
- "venue" : le nom du lieu ; "address" : l'adresse si elle est donnée, sinon "" ; "city" : la ville (Paris si à Paris)
- "free" : true si gratuit ; "price" : le prix s'il est donné, sinon ""
- "indoor" : true si à l'intérieur ; "aud" : "tous", "petits", "ados" ou "adultes" ; "q" : intérêt comme sortie de week-end de 1 à 5
- "summary" : une phrase de présentation, écrite avec tes propres mots, sans emoji ni hashtag, sans tiret cadratin
N'invente rien : si une date ou un lieu n'est pas clair, n'extrais pas la sortie.
Réponds UNIQUEMENT en JSON : {"events":[...]} (liste vide si aucune sortie).`;
}

async function llm(token, today, posts) {
  const list = posts.map(p => ({ id: p.id, compte: p.handle, date_publication: p.posted_at, texte: String(p.caption || '').slice(0, 1800) }));
  for (const model of MODELS) {
    try {
      const r = await fetch('https://ai-gateway.vercel.sh/v1/chat/completions', {
        method: 'POST', headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
        body: JSON.stringify({ model, temperature: 0, max_tokens: 8000, response_format: { type: 'json_object' }, messages: [{ role: 'system', content: prompt(today) }, { role: 'user', content: JSON.stringify(list) }] })
      });
      if (!r.ok) continue;
      const j = await r.json();
      const txt = String(j.choices?.[0]?.message?.content || '');
      const s = txt.indexOf('{'), e = txt.lastIndexOf('}');
      const out = JSON.parse(txt.slice(s, e + 1));
      return Array.isArray(out.events) ? out.events : [];
    } catch (e) { continue; }
  }
  return null;
}

async function geocode(ev) {
  const q = [ev.address, ev.venue, ev.city || 'Paris'].filter(Boolean).join(' ').slice(0, 180);
  for (const url of [
    'https://data.geopf.fr/geocodage/search?limit=1&q=' + encodeURIComponent(q),
    'https://api-adresse.data.gouv.fr/search/?limit=1&q=' + encodeURIComponent(q)
  ]) {
    try {
      const r = await fetch(url); if (!r.ok) continue;
      const j = await r.json(); const f = j.features && j.features[0];
      if (!f) continue;
      const [lng, lat] = f.geometry.coordinates;
      if (lat > 48.1 && lat < 49.25 && lng > 1.45 && lng < 3.56 && (f.properties.score || 0) > 0.35) return { lat, lng, city: f.properties.city || ev.city };
    } catch (e) { }
  }
  return null;
}

module.exports = async (req, res) => {
  const key = req.headers['x-curate-key'];
  const token = req.headers['x-vercel-oidc-token'] || process.env.VERCEL_OIDC_TOKEN;
  if (!key || !token) { res.status(401).json({ error: 'unauthorized' }); return; }
  const r = await fetch(SB + '/rest/v1/social_posts?select=id,platform,handle,url,caption,image,posted_at&processed_at=is.null&order=posted_at.desc&limit=30', { headers: H });
  const posts = r.ok ? await r.json() : [];
  if (!posts.length) { res.status(200).json({ posts: 0 }); return; }
  const today = new Date().toLocaleDateString('fr-FR', { timeZone: 'Europe/Paris', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const batches = []; for (let i = 0; i < posts.length; i += 10) batches.push(posts.slice(i, i + 10));
  const results = await Promise.all(batches.map(b => llm(token, today, b)));
  const done = [], events = [];
  const byId = new Map(posts.map(p => [p.id, p]));
  results.forEach((evs, bi) => {
    if (evs === null) return; // échec : on réessaiera
    batches[bi].forEach(p => done.push(p.id));
    const count = {};
    evs.forEach(ev => {
      const p = byId.get(String(ev.post)); if (!p || !ev.title || !ev.start || !CATS.includes(ev.cat)) return;
      count[p.id] = (count[p.id] || 0) + 1;
      events.push({ ...ev, id: p.id + ':' + count[p.id], post: p.id, source: p.platform, handle: p.handle, image: p.image, url: p.url, summary: String(ev.summary || '').replace(/—/g, ',') });
    });
  });
  await Promise.all(events.map(async ev => { const g = await geocode(ev); if (g) { ev.lat = g.lat; ev.lng = g.lng; ev.city = g.city; } }));
  const w = await fetch(SB + '/rest/v1/rpc/apply_social', { method: 'POST', headers: H, body: JSON.stringify({ p_key: key, p_done: done, p_events: events }) });
  if (!w.ok) { res.status(w.status === 400 ? 400 : 403).json({ error: 'write_refused', detail: (await w.text()).slice(0, 300) }); return; }
  res.status(200).json({ posts: posts.length, processed: done.length, events: events.length, located: events.filter(e => e.lat).length });
};

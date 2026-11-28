// Tri des sorties par l'IA : catégorie juste, public visé, intérêt pour une sortie du week-end.
// Appelée par le moteur de données (Supabase) avec sa clé, qu'elle transmet telle quelle pour l'écriture.
const SB = 'https://kxwsldtlyyvsydpwhkac.supabase.co';
const ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt4d3NsZHRseXl2c3lkcHdoa2FjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU3MTQzNTksImV4cCI6MjExMTI5MDM1OX0.PzEJNDB3AhtuMg_tfaEruH7UHYmRer0F7-ZGDOrKpis';
const H = { apikey: ANON, Authorization: 'Bearer ' + ANON, 'Content-Type': 'application/json' };
const MODELS = ['google/gemini-2.5-flash-lite', 'openai/gpt-4.1-mini'];
const CATS = ['Chiner', 'Expos', 'Spectacles', 'Concerts', 'Cinéma', 'Marchés de Noël', 'Lumières', 'Plein air', 'Ateliers', 'Conférences', 'Sport', 'Autres'];

const PROMPT = `Tu classes des événements parisiens pour une application de sorties du week-end destinée à des familles et des adultes.
Pour chaque événement, renvoie :
- "cat" : UNE catégorie parmi ${CATS.join(', ')}.
  Chiner = brocantes, vide-greniers, puces, braderies, trocs. Marchés de Noël = uniquement de vrais marchés ou villages de Noël. Lumières = parcours et festivals de lumières, illuminations. Spectacles = théâtre, danse, cirque, humour, contes, spectacles jeune public. Concerts = musique en live. Cinéma = projections et festivals de films. Expos = expositions et musées. Plein air = balades, parcs, visites en extérieur. Ateliers = ateliers et stages à faire soi-même. Conférences = conférences, rencontres, débats, lectures. Sport = activités et événements sportifs.
- "aud" : "tous" (plaît à des parents avec des ados), "petits" (surtout pour moins de 10 ans), "ados" (13 à 25 ans), "adultes".
- "q" : intérêt comme sortie de week-end, de 1 à 5. 1 = permanence, cours récurrent, service municipal, réunion, annonce commerciale ou bon cadeau. 2 = très local ou très confidentiel. 3 = correct. 4 = bonne sortie. 5 = événement marquant qu'on recommanderait à des amis.
- "indoor" : true si c'est à l'intérieur, false si dehors.
Réponds UNIQUEMENT en JSON : {"items":[{"id":"...","cat":"...","aud":"...","q":3,"indoor":true}, ...]} avec exactement un élément par événement reçu, dans le même ordre.`;

async function classify(token, batch) {
  const list = batch.map(e => ({ id: e.id, titre: e.title, tags: e.tags, lieu: e.venue_name, texte: String(e.summary || e.description || '').replace(/<[^>]+>/g, ' ').slice(0, 220) }));
  for (const model of MODELS) {
    const r = await fetch('https://ai-gateway.vercel.sh/v1/chat/completions', {
      method: 'POST', headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model, temperature: 0, max_tokens: 6000, response_format: { type: 'json_object' }, messages: [{ role: 'system', content: PROMPT }, { role: 'user', content: JSON.stringify(list) }] })
    });
    if (!r.ok) continue;
    const j = await r.json();
    const txt = String(j.choices?.[0]?.message?.content || '');
    try {
      const s = txt.indexOf('{'), e = txt.lastIndexOf('}');
      const items = JSON.parse(txt.slice(s, e + 1)).items || [];
      const ids = new Set(batch.map(b => b.id));
      return items.filter(it => ids.has(String(it.id)) && CATS.includes(it.cat)).map(it => ({ id: String(it.id), cat: it.cat, aud: it.aud, q: Math.max(1, Math.min(5, +it.q || 3)), indoor: it.indoor === false ? false : true }));
    } catch (e) { continue; }
  }
  return [];
}

module.exports = async (req, res) => {
  const key = req.headers['x-curate-key'];
  const token = req.headers['x-vercel-oidc-token'] || process.env.VERCEL_OIDC_TOKEN;
  if (!key || !token) { res.status(401).json({ error: 'unauthorized' }); return; }
  const horizon = new Date(Date.now() + 16 * 864e5).toISOString();
  const q = `events?select=id,title,tags,venue_name,summary,description&source=eq.qfap&curated->>q=is.null&start_at=lte.${horizon}&order=start_at.asc&limit=120`;
  const r = await fetch(SB + '/rest/v1/' + q, { headers: H });
  const rows = r.ok ? await r.json() : [];
  if (!rows.length) { res.status(200).json({ done: 0, left: 0 }); return; }
  const batches = []; for (let i = 0; i < rows.length; i += 40) batches.push(rows.slice(i, i + 40));
  const results = (await Promise.all(batches.map(b => classify(token, b).catch(() => [])))).flat();
  let saved = 0;
  if (results.length) {
    const w = await fetch(SB + '/rest/v1/rpc/apply_curation', { method: 'POST', headers: H, body: JSON.stringify({ p_key: key, p_items: results }) });
    saved = w.ok ? await w.json() : 0;
    if (!w.ok) { res.status(403).json({ error: 'write_refused' }); return; }
  }
  res.status(200).json({ fetched: rows.length, saved });
};

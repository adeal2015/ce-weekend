// Assistant de l'appli : reçoit la question et les sorties du week-end, répond en français.
// Authentification à la passerelle IA de Vercel par le jeton OIDC du projet (aucune clé stockée).
const MODELS = ['google/gemini-2.5-flash-lite', 'openai/gpt-4.1-mini', 'google/gemini-2.5-flash'];

const SYSTEM = `Tu es l'assistant de l'application familiale « Ce week-end », qui propose des sorties autour de chez soi (Paris et Île-de-France).
Tu reçois : la question, le contexte (date du jour, dates du samedi et du dimanche, point de départ, qui sort, goûts et passions de chacun), une liste de SORTIES et une liste de FILMS avec leurs séances, toutes réelles et déjà triées par pertinence.

Règles :
- Réponds en français, comme une personne de la famille qui connaît bien le quartier. 1 à 3 phrases courtes. Jamais de tiret cadratin. Pas d'emoji. Pas de liste à puces.
- Ne propose QUE des sorties ou séances présentes dans les listes. N'invente jamais un lieu, un horaire, un prix ou une distance. Reprends les temps de trajet fournis.
- Tiens compte du moment demandé (matin, après-midi, soir, samedi, dimanche), de qui sort, de la météo si elle est fournie, et des goûts.
- Si la question porte sur quelque chose que l'appli ne couvre pas encore (restaurants, bars, hôtels), dis-le simplement en une phrase et propose ce qui s'en rapproche dans les listes, s'il y a quelque chose.
- Si rien ne correspond, dis-le franchement et suggère d'élargir (autre jour, plus loin).
- Si la personne exprime un goût ou une passion (« j'adore… », « je suis fan de… »), ajoute ces mots dans "passions" (2 à 4 mots-clés simples, au singulier ou au pluriel courant) et confirme que tu les surveilleras.
- Tu peux composer un mini programme (matin, après-midi) si on te le demande.

Réponds UNIQUEMENT avec un objet JSON valide, sans texte autour :
{"answer": "...", "events": ["id", ...], "films": ["id", ...], "passions": ["...", ...]}
"events" : les valeurs exactes du champ "id" des SORTIES que tu cites. "films" : les valeurs exactes du champ "id" des FILMS que tu cites. Au plus 3 au total, dans l'ordre où tu les cites. Ne laisse jamais ces listes vides si tu cites une sortie ou un film.`;

function extractJson(txt) {
  if (!txt) return null;
  txt = String(txt).replace(/^```(?:json)?/i, '').replace(/```\s*$/, '');
  const s = txt.indexOf('{'), e = txt.lastIndexOf('}');
  if (s < 0 || e <= s) return null;
  try { return JSON.parse(txt.slice(s, e + 1)); } catch (err) { return null; }
}

module.exports = async (req, res) => {
  if (req.method !== 'POST') { res.status(405).json({ error: 'POST only' }); return; }
  const token = req.headers['x-vercel-oidc-token'] || process.env.VERCEL_OIDC_TOKEN || process.env.AI_GATEWAY_API_KEY;
  if (!token) { res.status(500).json({ error: 'no_gateway_auth' }); return; }
  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
  const q = String(body.q || '').slice(0, 500);
  if (!q) { res.status(400).json({ error: 'empty' }); return; }
  const payload = JSON.stringify({ contexte: body.ctx || {}, sorties: (body.events || []).slice(0, 90), films: (body.films || []).slice(0, 30) });
  const history = (body.history || []).slice(-6).map(m => ({ role: m.role === 'user' ? 'user' : 'assistant', content: String(m.content || '').slice(0, 600) }));
  const messages = [
    { role: 'system', content: SYSTEM },
    { role: 'user', content: 'DONNÉES DU WEEK-END (JSON) :\n' + payload },
    { role: 'assistant', content: '{"answer": "Données reçues.", "events": [], "films": [], "passions": []}' },
    ...history,
    { role: 'user', content: q }
  ];
  let lastErr = '';
  const errs = [];
  const list = Array.isArray(body.models) && body.models.length ? body.models.slice(0, 6) : MODELS;
  for (const model of list) {
    try {
      const r = await fetch('https://ai-gateway.vercel.sh/v1/chat/completions', {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
        body: JSON.stringify({ model, messages, max_tokens: 2500, temperature: 0.4, response_format: { type: 'json_object' } })
      });
      if (!r.ok) { lastErr = model + ' ' + r.status + ' ' + (await r.text()).slice(0, 200); errs.push(lastErr); continue; }
      const j = await r.json();
      const txt = j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content;
      let out = extractJson(txt);
      if (!out) { const m = String(txt || '').match(/"answer"\s*:\s*"((?:[^"\\]|\\.)*)/); out = { answer: m ? m[1].replace(/\\"/g, '"').replace(/\\n/g, ' ') : (String(txt || '').trim().startsWith('{') ? '' : String(txt || '').trim()), events: [], films: [], passions: [] }; }
      out.answer = String(out.answer || '').replace(/—/g, ',');
      res.status(200).json({ ...out, model });
      return;
    } catch (e) { lastErr = model + ' ' + e.message; }
  }
  res.status(502).json({ error: 'gateway', detail: lastErr, errs });
};

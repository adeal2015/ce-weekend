// Transcription de la voix : reçoit un enregistrement WAV en base64, renvoie le texte en français.
const MODELS = ['google/gemini-2.5-flash-lite', 'google/gemini-2.5-flash'];

module.exports = async (req, res) => {
  if (req.method !== 'POST') { res.status(405).json({ error: 'POST only' }); return; }
  const token = req.headers['x-vercel-oidc-token'] || process.env.VERCEL_OIDC_TOKEN || process.env.AI_GATEWAY_API_KEY;
  if (!token) { res.status(500).json({ error: 'no_gateway_auth' }); return; }
  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
  const audio = String(body.audio || '');
  if (audio.length < 2000) { res.status(400).json({ error: 'empty' }); return; }
  if (audio.length > 3500000) { res.status(413).json({ error: 'too_long' }); return; }
  const messages = [{
    role: 'user',
    content: [
      { type: 'text', text: 'Transcris exactement, en français, ce que dit la personne dans cet enregistrement. Réponds uniquement avec la transcription, sans guillemets ni commentaire. Si on n\'entend aucune parole, réponds seulement : (silence)' },
      { type: 'file', file: { filename: 'question.wav', file_data: 'data:audio/wav;base64,' + audio } }
    ]
  }];
  const errs = [];
  for (const model of MODELS) {
    try {
      const r = await fetch('https://ai-gateway.vercel.sh/v1/chat/completions', {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
        body: JSON.stringify({ model, messages, max_tokens: 400, temperature: 0 })
      });
      if (!r.ok) { errs.push(model + ' ' + r.status + ' ' + (await r.text()).slice(0, 200)); continue; }
      const j = await r.json();
      let text = String((j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content) || '').trim();
      text = text.replace(/^["«\s]+|["»\s]+$/g, '');
      if (/^\(?silence\)?$/i.test(text)) text = '';
      res.status(200).json({ text, model });
      return;
    } catch (e) { errs.push(model + ' ' + e.message); }
  }
  res.status(502).json({ error: 'gateway', errs });
};

// POST /api/lead/  — every contact / booking form (REXER homepage + all demo sites) posts here.
// Saves to Supabase table "leads" and optionally emails you. Spam guards: same-origin, honeypot, minimum fill time, size limits.
const { clean, isEmail, body, sameOrigin, throttled, sb, supabaseReady, alertEmail } = require('./_lib');

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return res.status(405).json({ error: 'Method not allowed' }); }
  if (!sameOrigin(req)) return res.status(403).json({ error: 'Forbidden' });
  if (throttled(req, 5, 10 * 60 * 1000)) return res.status(429).json({ error: 'Too many messages. Please try again later or use WhatsApp.' });

  const b = body(req);
  // Bots fill the hidden field or submit instantly. Pretend success so they don't retry.
  if (b._hp || (Number(b._t) && Date.now() - Number(b._t) < 2500)) return res.status(200).json({ ok: true });

  const site = clean(b.site, 40).toLowerCase().replace(/[^a-z0-9-]/g, '') || 'rexer';
  const subject = clean(b.subject, 140);
  const raw = b.fields && typeof b.fields === 'object' ? b.fields : {};
  const fields = {};
  Object.keys(raw).slice(0, 25).forEach((k) => {
    const key = clean(k, 40).replace(/[^a-zA-Z0-9_ -]/g, '');
    const val = clean(raw[k], 2000);
    if (key && val && key.charAt(0) !== '_') fields[key] = val;
  });
  if (!Object.keys(fields).length) return res.status(400).json({ error: 'The form is empty.' });

  const pick = (...names) => { for (const n of names) { const v = fields[n]; if (v) return v; } return ''; };
  const contact = pick('email', 'contact', 'phone', 'whatsapp');
  const email = pick('email');
  if (email && !isEmail(email)) return res.status(400).json({ error: 'Please enter a valid email address.' });

  if (!supabaseReady() && !process.env.RESEND_API_KEY) return res.status(503).json({ error: 'Form backend not configured.', fallback: true });

  const row = { site, subject, name: pick('name', 'full_name').slice(0, 120), contact: contact.slice(0, 200), fields, user_agent: clean(req.headers['user-agent'], 300) };
  const saved = await sb('leads', 'POST', row);
  await alertEmail('[' + site + '] ' + (subject || 'New enquiry') + (row.name ? ' from ' + row.name : ''),
    Object.keys(fields).map((k) => k + ': ' + fields[k]).join('\n'));

  if (supabaseReady() && !saved.ok && !process.env.RESEND_API_KEY) return res.status(502).json({ error: 'Could not save your message. Please use WhatsApp.' });
  return res.status(200).json({ ok: true });
};

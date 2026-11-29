// Shared helpers for the serverless functions. Files starting with "_" are not exposed as routes by Vercel.
const crypto = require('crypto');

const md5 = (s) => crypto.createHash('md5').update(s).digest('hex').toUpperCase();
const clean = (v, max) => String(v == null ? '' : v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F<>]/g, ' ').trim().slice(0, max);
const isEmail = (s) => /^[^@\s]{1,64}@[^@\s]{1,190}\.[^@\s]{2,}$/.test(s);

function body(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') { try { return JSON.parse(req.body); } catch (e) { return {}; } }
  return {};
}

// Browser calls must come from this same site (blocks other websites from using our endpoints).
// Set ALLOWED_ORIGINS="https://rexer.lk,https://www.rexer.lk" if you serve the site from extra domains.
function sameOrigin(req) {
  const origin = req.headers.origin || '';
  if (!origin) return false;
  let host;
  try { host = new URL(origin).host; } catch (e) { return false; }
  if (host === req.headers.host || host === req.headers['x-forwarded-host']) return true;
  const extra = String(process.env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean);
  return extra.includes(origin);
}

// Best-effort per-instance throttle. Real rate limiting belongs in Cloudflare (see SECURITY.md).
const hits = new Map();
function throttled(req, limit, windowMs) {
  const ip = String(req.headers['cf-connecting-ip'] || req.headers['x-real-ip'] || req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
  const now = Date.now();
  const arr = (hits.get(ip) || []).filter((t) => now - t < windowMs);
  arr.push(now);
  hits.set(ip, arr);
  if (hits.size > 5000) hits.clear();
  return arr.length > limit;
}

// ---- Supabase (optional). Uses the REST API directly, so no npm packages are needed. ----
// SUPABASE_URL=https://xxxx.supabase.co   SUPABASE_SERVICE_ROLE_KEY=...  (server only, never put it in HTML/JS)
function supabaseReady() { return !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY); }

async function sb(path, method, payload, extraHeaders) {
  if (!supabaseReady()) return { ok: false, skipped: true };
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  try {
    const r = await fetch(process.env.SUPABASE_URL.replace(/\/$/, '') + '/rest/v1/' + path, {
      method,
      headers: Object.assign({ apikey: key, Authorization: 'Bearer ' + key, 'Content-Type': 'application/json', Prefer: 'return=minimal' }, extraHeaders || {}),
      body: payload ? JSON.stringify(payload) : undefined
    });
    if (!r.ok) console.error('[supabase]', method, path, r.status, (await r.text()).slice(0, 300));
    return { ok: r.ok };
  } catch (e) {
    console.error('[supabase] network', e.message);
    return { ok: false };
  }
}

// ---- Email alerts (optional) via Resend: RESEND_API_KEY + ALERT_EMAIL_TO (+ ALERT_EMAIL_FROM once your domain is verified) ----
async function alertEmail(subject, text) {
  const key = process.env.RESEND_API_KEY, to = process.env.ALERT_EMAIL_TO;
  if (!key || !to) return;
  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: process.env.ALERT_EMAIL_FROM || 'REXER <onboarding@resend.dev>', to: to.split(','), subject, text })
    });
    if (!r.ok) console.error('[resend]', r.status, (await r.text()).slice(0, 200));
  } catch (e) { console.error('[resend] network', e.message); }
}

module.exports = { md5, clean, isEmail, body, sameOrigin, throttled, sb, supabaseReady, alertEmail };

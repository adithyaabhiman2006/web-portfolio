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

// ---- PayPal REST API (optional). PAYPAL_CLIENT_ID + PAYPAL_CLIENT_SECRET, PAYPAL_SANDBOX=true while testing. ----
function paypalReady() { return !!(process.env.PAYPAL_CLIENT_ID && process.env.PAYPAL_CLIENT_SECRET); }
function paypalBase() {
  return String(process.env.PAYPAL_SANDBOX || '').toLowerCase() === 'true' ? 'https://api-m.sandbox.paypal.com' : 'https://api-m.paypal.com';
}
let ppToken = null;
async function paypal(path, method, payload, extraHeaders) {
  if (!ppToken || ppToken.exp < Date.now() + 60000) {
    const auth = Buffer.from(process.env.PAYPAL_CLIENT_ID + ':' + process.env.PAYPAL_CLIENT_SECRET).toString('base64');
    const t = await fetch(paypalBase() + '/v1/oauth2/token', {
      method: 'POST', headers: { Authorization: 'Basic ' + auth, 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'grant_type=client_credentials'
    });
    const tj = await t.json().catch(() => ({}));
    if (!t.ok || !tj.access_token) throw new Error('PayPal auth failed: ' + t.status);
    ppToken = { value: tj.access_token, exp: Date.now() + (Number(tj.expires_in) || 300) * 1000 };
  }
  const r = await fetch(paypalBase() + path, {
    method,
    headers: Object.assign({ Authorization: 'Bearer ' + ppToken.value, 'Content-Type': 'application/json' }, extraHeaders || {}),
    body: payload ? JSON.stringify(payload) : undefined
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) console.error('[paypal]', method, path, r.status, JSON.stringify(j).slice(0, 400));
  return { ok: r.ok, status: r.status, data: j };
}

// ---- Bank transfer details (shown to the client at checkout). Set in Vercel env vars, not in code. ----
function bankDetails() {
  const d = {
    bank: process.env.BANK_NAME, branch: process.env.BANK_BRANCH,
    account_name: process.env.BANK_ACCOUNT_NAME, account_number: process.env.BANK_ACCOUNT_NUMBER
  };
  return d.bank && d.account_name && d.account_number ? d : null;
}

module.exports = { md5, clean, isEmail, body, sameOrigin, throttled, sb, supabaseReady, alertEmail, paypal, paypalReady, bankDetails };

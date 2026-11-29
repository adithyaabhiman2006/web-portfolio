// POST /api/checkout/  ->  { action, fields }
// Builds a signed PayHere checkout (one-time or monthly subscription). The browser posts `fields` to `action`.
//
// Vercel environment variables (Project > Settings > Environment Variables):
//   PAYHERE_MERCHANT_ID      from PayHere > Settings > Domains & Credentials
//   PAYHERE_MERCHANT_SECRET  the secret generated for your domain
//   PAYHERE_SANDBOX          "true" while testing with sandbox.payhere.lk; remove to go live
//   SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY  (optional) store every order in the "orders" table

const crypto = require('crypto');
const { plans, priceFor, recurrence, duration } = require('./_plans');
const { md5, clean, isEmail, body, sameOrigin, throttled, sb } = require('./_lib');

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return res.status(405).json({ error: 'Method not allowed' }); }
  if (!sameOrigin(req)) return res.status(403).json({ error: 'Forbidden' });
  if (throttled(req, 10, 10 * 60 * 1000)) return res.status(429).json({ error: 'Too many attempts. Please wait a few minutes or message us on WhatsApp.' });

  const merchantId = process.env.PAYHERE_MERCHANT_ID;
  const secret = process.env.PAYHERE_MERCHANT_SECRET;
  if (!merchantId || !secret) return res.status(503).json({ error: 'Online payments are not set up yet.', fallback: true });

  const b = body(req);
  const planKey = String(b.plan || '').toLowerCase();
  const plan = Object.prototype.hasOwnProperty.call(plans, planKey) ? plans[planKey] : null;
  const billing = b.billing === 'month' ? 'month' : 'once';
  const currency = b.currency === 'LKR' ? 'LKR' : 'USD';
  const deposit = billing === 'once' && b.payment === 'deposit';

  const first = clean(b.first_name, 50), last = clean(b.last_name, 50);
  const email = clean(b.email, 100), phone = clean(b.phone, 30).replace(/[^0-9+ ()-]/g, ''), business = clean(b.business, 80);
  if (!plan) return res.status(400).json({ error: 'Unknown package.' });
  if (!first || !last || !isEmail(email) || phone.replace(/\D/g, '').length < 7) {
    return res.status(400).json({ error: 'Please fill in your name, a valid email and phone number.' });
  }

  const price = priceFor(planKey, billing, currency);
  const amount = (deposit ? Math.ceil(price.amount / 2) : price.amount).toFixed(2);
  const orderId = 'RX' + Date.now().toString(36).toUpperCase() + crypto.randomBytes(3).toString('hex').toUpperCase();

  const site = 'https://' + (req.headers['x-forwarded-host'] || req.headers.host);
  const label = 'REXER ' + plan.name + (billing === 'month' ? ' website (monthly, 12 months)' : deposit ? ' website (50% deposit)' : ' website (paid in full)') + (price.sale ? ', Christmas sale' : '');

  const fields = {
    merchant_id: merchantId,
    return_url: site + '/thanks/?order=' + orderId,
    cancel_url: site + '/#pricing',
    notify_url: site + '/api/payhere-notify/',
    order_id: orderId,
    items: label,
    currency,
    amount,
    first_name: first,
    last_name: last,
    email,
    phone,
    address: business || 'N/A',
    city: 'N/A',
    country: currency === 'LKR' ? 'Sri Lanka' : 'N/A',
    custom_1: [planKey, billing, deposit ? 'deposit' : 'full', price.sale ? 'sale' : 'regular'].join('|'),
    custom_2: business,
    hash: md5(merchantId + orderId + amount + currency + md5(secret))
  };
  if (billing === 'month') { fields.recurrence = recurrence; fields.duration = duration; }

  await sb('orders', 'POST', {
    order_id: orderId, plan: planKey, billing, payment: deposit ? 'deposit' : billing === 'month' ? 'monthly' : 'full',
    currency, amount: Number(amount), list_price: price.amount, sale: price.sale,
    first_name: first, last_name: last, email, phone, business, status: 'pending'
  });

  const sandbox = String(process.env.PAYHERE_SANDBOX || '').toLowerCase() === 'true';
  // One-time and recurring payments use the same URL; `recurrence` + `duration` make it a subscription.
  const action = sandbox ? 'https://sandbox.payhere.lk/pay/checkout' : 'https://www.payhere.lk/pay/checkout';
  return res.status(200).json({ action, fields });
};

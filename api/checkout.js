// POST /api/checkout/
// Body: { plan, billing: once|month, currency: LKR|USD, payment: deposit|full, method: payhere|paypal|bank, first_name, last_name, email, phone, business }
//
//   method "payhere" -> { action, fields }   browser posts the signed form to PayHere (cards, LKR or USD, monthly = recurring)
//   method "paypal"  -> { redirect }         browser goes to PayPal (USD only; monthly = PayPal subscription)
//   method "bank"    -> { bank, order_id, amount, currency }  shows your Sri Lankan bank details + order reference (LKR)
//
// Env vars: see SETUP.md (PAYHERE_*, PAYPAL_*, BANK_*, SUPABASE_*).

const crypto = require('crypto');
const { plans, priceFor, recurrence, duration } = require('./_plans');
const { md5, clean, isEmail, body, sameOrigin, throttled, sb, alertEmail, paypal, paypalReady, bankDetails } = require('./_lib');

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return res.status(405).json({ error: 'Method not allowed' }); }
  if (!sameOrigin(req)) return res.status(403).json({ error: 'Forbidden' });
  if (throttled(req, 10, 10 * 60 * 1000)) return res.status(429).json({ error: 'Too many attempts. Please wait a few minutes or message us on WhatsApp.' });

  const b = body(req);
  const method = ['payhere', 'paypal', 'bank'].includes(b.method) ? b.method : 'payhere';
  const planKey = String(b.plan || '').toLowerCase();
  const plan = Object.prototype.hasOwnProperty.call(plans, planKey) ? plans[planKey] : null;
  const billing = b.billing === 'month' ? 'month' : 'once';
  const deposit = billing === 'once' && b.payment === 'deposit';
  // PayPal has no LKR; bank transfers to a Sri Lankan account are in LKR.
  const currency = method === 'paypal' ? 'USD' : method === 'bank' ? 'LKR' : (b.currency === 'LKR' ? 'LKR' : 'USD');

  const first = clean(b.first_name, 50), last = clean(b.last_name, 50);
  const email = clean(b.email, 100), phone = clean(b.phone, 30).replace(/[^0-9+ ()-]/g, ''), business = clean(b.business, 80);
  if (!plan) return res.status(400).json({ error: 'Unknown package.' });
  if (!first || !last || !isEmail(email) || phone.replace(/\D/g, '').length < 7) {
    return res.status(400).json({ error: 'Please fill in your name, a valid email and phone number.' });
  }

  // Is the chosen method switched on?
  const payhereOn = !!(process.env.PAYHERE_MERCHANT_ID && process.env.PAYHERE_MERCHANT_SECRET);
  let ppPlans = {};
  try { ppPlans = JSON.parse(process.env.PAYPAL_PLANS || '{}'); } catch (e) { ppPlans = {}; }
  const bank = bankDetails();
  if ((method === 'payhere' && !payhereOn) || (method === 'paypal' && !paypalReady()) || (method === 'bank' && !bank)) {
    return res.status(503).json({ error: 'That payment method is not available yet. Please choose another or message us on WhatsApp.', fallback: true });
  }

  const price = priceFor(planKey, billing, currency);
  const amount = (deposit ? Math.ceil(price.amount / 2) : price.amount).toFixed(2);
  const orderId = 'RX' + Date.now().toString(36).toUpperCase() + crypto.randomBytes(3).toString('hex').toUpperCase();
  const site = 'https://' + (req.headers['x-forwarded-host'] || req.headers.host);
  const label = 'REXER ' + plan.name + (billing === 'month' ? ' website (monthly, 12 months)' : deposit ? ' website (50% deposit)' : ' website (paid in full)') + (price.sale ? ', Christmas sale' : '');

  const record = {
    order_id: orderId, plan: planKey, billing, payment: deposit ? 'deposit' : billing === 'month' ? 'monthly' : 'full', method,
    currency, amount: Number(amount), list_price: price.amount, sale: price.sale,
    first_name: first, last_name: last, email, phone, business, status: method === 'bank' ? 'awaiting_transfer' : 'pending'
  };

  // ---------- Bank transfer ----------
  if (method === 'bank') {
    await sb('orders', 'POST', record);
    await alertEmail('[REXER] Bank transfer expected: Rs ' + Number(amount).toLocaleString('en-US') + ' (' + orderId + ')',
      [label, 'Client: ' + first + ' ' + last + (business ? ' (' + business + ')' : ''), 'Email: ' + email, 'Phone: ' + phone, 'Reference: ' + orderId].join('\n'));
    return res.status(200).json({ bank, order_id: orderId, amount: Number(amount), currency: 'LKR', monthly: billing === 'month' });
  }

  // ---------- PayPal ----------
  if (method === 'paypal') {
    const ret = site + '/api/paypal-return/?order=' + orderId;
    const cancel = site + '/#pricing';
    let r, link;
    if (billing === 'month') {
      const planId = ppPlans[planKey + (price.sale ? '_sale' : '')];
      if (!planId) return res.status(503).json({ error: 'PayPal monthly plans are not set up yet. Please choose another method.', fallback: true });
      r = await paypal('/v1/billing/subscriptions', 'POST', {
        plan_id: planId, custom_id: orderId,
        subscriber: { name: { given_name: first, surname: last }, email_address: email },
        application_context: { brand_name: 'REXER', user_action: 'SUBSCRIBE_NOW', shipping_preference: 'NO_SHIPPING', return_url: ret, cancel_url: cancel }
      }, { 'PayPal-Request-Id': orderId });
      link = r.ok && (r.data.links || []).find((l) => l.rel === 'approve');
      if (link) record.subscription_id = r.data.id;
    } else {
      r = await paypal('/v2/checkout/orders', 'POST', {
        intent: 'CAPTURE',
        purchase_units: [{ reference_id: orderId, custom_id: orderId, description: label.slice(0, 127), amount: { currency_code: 'USD', value: amount } }],
        payment_source: { paypal: { experience_context: { brand_name: 'REXER', user_action: 'PAY_NOW', shipping_preference: 'NO_SHIPPING', return_url: ret, cancel_url: cancel } } }
      }, { 'PayPal-Request-Id': orderId });
      link = r.ok && (r.data.links || []).find((l) => l.rel === 'payer-action' || l.rel === 'approve');
    }
    if (!link) return res.status(502).json({ error: 'PayPal is not responding right now. Please try again or choose another method.' });
    await sb('orders', 'POST', record);
    return res.status(200).json({ redirect: link.href });
  }

  // ---------- PayHere ----------
  const merchantId = process.env.PAYHERE_MERCHANT_ID, secret = process.env.PAYHERE_MERCHANT_SECRET;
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
  await sb('orders', 'POST', record);

  const sandbox = String(process.env.PAYHERE_SANDBOX || '').toLowerCase() === 'true';
  const action = sandbox ? 'https://sandbox.payhere.lk/pay/checkout' : 'https://www.payhere.lk/pay/checkout';
  return res.status(200).json({ action, fields });
};

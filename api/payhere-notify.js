// POST /api/payhere-notify/  (server-to-server call from PayHere after every payment, including each monthly charge)
// Verifies PayHere's signature, updates the order in Supabase, records the payment, and emails you.
// status_code: 2 = success, 0 = pending, -1 = canceled, -2 = failed, -3 = charged back

const { md5, clean, sb, alertEmail } = require('./_lib');
const STATUS = { '2': 'paid', '0': 'pending', '-1': 'canceled', '-2': 'failed', '-3': 'chargedback' };

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).end();
  const secret = process.env.PAYHERE_MERCHANT_SECRET, merchant = process.env.PAYHERE_MERCHANT_ID;
  const b = req.body && typeof req.body === 'object' ? req.body : {};
  const v = (k) => String(b[k] == null ? '' : b[k]);

  const expected = secret ? md5(v('merchant_id') + v('order_id') + v('payhere_amount') + v('payhere_currency') + v('status_code') + md5(secret)) : '';
  if (!secret || v('merchant_id') !== merchant || expected !== v('md5sig').toUpperCase()) {
    console.warn('[payhere] rejected notification', { order: clean(b.order_id, 40) });
    return res.status(400).end();
  }

  const orderId = clean(b.order_id, 40).replace(/[^A-Za-z0-9]/g, '');
  const status = STATUS[v('status_code')] || 'unknown';
  const info = {
    order_id: orderId, payment_id: clean(b.payment_id, 40), status,
    amount: Number(b.payhere_amount) || 0, currency: clean(b.payhere_currency, 3),
    method: clean(b.method, 20), subscription_id: clean(b.subscription_id, 40) || null,
    recurring_status: b.item_rec_status != null ? Number(b.item_rec_status) : null,
    next_charge: clean(b.item_rec_date_next, 20) || null, raw_custom: clean(b.custom_1, 80)
  };
  console.log('[payhere]', status, info);

  // Payment log (one row per charge; monthly plans get a row every month). Duplicate payment_ids are ignored.
  await sb('payments?on_conflict=payment_id', 'POST', info, { Prefer: 'resolution=ignore-duplicates,return=minimal' });
  const patch = { status: status === 'paid' && info.subscription_id ? 'active' : status, payhere_payment_id: info.payment_id, subscription_id: info.subscription_id, updated_at: new Date().toISOString() };
  if (info.recurring_status === 1) patch.status = 'completed';
  if (info.recurring_status === -1) patch.status = 'subscription_canceled';
  await sb('orders?order_id=eq.' + encodeURIComponent(orderId), 'PATCH', patch);

  if (status === 'paid' || status === 'chargedback') {
    await alertEmail('[REXER] ' + (status === 'paid' ? 'Payment received' : 'CHARGEBACK') + ': ' + info.amount + ' ' + info.currency + ' (' + orderId + ')',
      Object.keys(info).map((k) => k + ': ' + info[k]).join('\n'));
  }
  return res.status(200).end();
};

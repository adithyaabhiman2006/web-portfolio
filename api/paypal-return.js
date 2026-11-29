// GET /api/paypal-return/?order=RX...&token=<paypal order id>   (one-time payment approved -> capture it)
// GET /api/paypal-return/?order=RX...&subscription_id=I-...       (monthly subscription approved -> confirm it)
// PayPal sends the client here after they approve. We confirm with PayPal's API (never trust the URL alone),
// update the order in Supabase, then redirect to /thanks/.

const { clean, sb, alertEmail, paypal, paypalReady } = require('./_lib');

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const q = req.query || {};
  const orderId = clean(q.order, 40).replace(/[^A-Za-z0-9]/g, '');
  const token = clean(q.token, 64).replace(/[^A-Za-z0-9-]/g, '');
  const subId = clean(q.subscription_id, 64).replace(/[^A-Za-z0-9-]/g, '');
  const done = (ok) => { res.statusCode = 303; res.setHeader('Location', '/thanks/?order=' + orderId + '&via=paypal' + (ok ? '' : '&status=failed')); return res.end(); };
  if (!paypalReady() || !orderId) return done(false);

  try {
    // ----- Monthly subscription -----
    if (subId) {
      const r = await paypal('/v1/billing/subscriptions/' + encodeURIComponent(subId), 'GET');
      const okStatus = r.ok && ['ACTIVE', 'APPROVED'].includes(r.data.status) && r.data.custom_id === orderId;
      if (!okStatus) { console.warn('[paypal] subscription not confirmed', { orderId, subId, status: r.data && r.data.status }); return done(false); }
      await sb('orders?order_id=eq.' + orderId, 'PATCH', { status: 'active', subscription_id: subId, updated_at: new Date().toISOString() });
      await alertEmail('[REXER] PayPal subscription started (' + orderId + ')', 'Subscription ' + subId + ' is ' + r.data.status + '.\nSee it in PayPal > Activity / Subscriptions.');
      return done(true);
    }

    // ----- One-time payment: capture (idempotent; a refresh won't charge twice) -----
    if (!token) return done(false);
    let r = await paypal('/v2/checkout/orders/' + encodeURIComponent(token) + '/capture', 'POST', {}, { 'PayPal-Request-Id': 'cap-' + orderId });
    if (!r.ok && r.status === 422) r = await paypal('/v2/checkout/orders/' + encodeURIComponent(token), 'GET');
    const unit = r.data && r.data.purchase_units && r.data.purchase_units[0];
    const cap = unit && unit.payments && unit.payments.captures && unit.payments.captures[0];
    const customId = (cap && cap.custom_id) || (unit && unit.custom_id);
    if (!r.ok || r.data.status !== 'COMPLETED' || customId !== orderId || !cap || cap.status === 'DECLINED') {
      console.warn('[paypal] capture not confirmed', { orderId, status: r.data && r.data.status });
      return done(false);
    }
    const amount = Number(cap.amount && cap.amount.value) || 0;
    await sb('payments?on_conflict=payment_id', 'POST', {
      order_id: orderId, payment_id: 'PP-' + cap.id, status: cap.status === 'COMPLETED' ? 'paid' : 'pending',
      amount, currency: cap.amount && cap.amount.currency_code, method: 'paypal'
    }, { Prefer: 'resolution=ignore-duplicates,return=minimal' });
    await sb('orders?order_id=eq.' + orderId, 'PATCH', { status: cap.status === 'COMPLETED' ? 'paid' : 'pending', payhere_payment_id: 'PP-' + cap.id, updated_at: new Date().toISOString() });
    await alertEmail('[REXER] PayPal payment received: ' + amount + ' USD (' + orderId + ')', 'Capture ' + cap.id + ' status ' + cap.status + '.');
    return done(true);
  } catch (e) {
    console.error('[paypal] return error', e.message);
    return done(false);
  }
};

// One-time setup: creates the PayPal monthly subscription plans (regular + Christmas sale) from api/_plans.js
// and prints the PAYPAL_PLANS value to paste into Vercel.
//
// Run from the project folder (Git Bash):
//   PAYPAL_CLIENT_ID=xxx PAYPAL_CLIENT_SECRET=yyy PAYPAL_SANDBOX=true node scripts/paypal-setup.js
// Run it once for sandbox and once for live (each gives different plan IDs).
// Re-run it whenever you change monthly prices or start a new sale, then update PAYPAL_PLANS in Vercel.

const { plans, sale } = require('../api/_plans');
const { paypal, paypalReady } = require('../api/_lib');

(async () => {
  if (!paypalReady()) { console.error('Set PAYPAL_CLIENT_ID and PAYPAL_CLIENT_SECRET first.'); process.exit(1); }
  const sandbox = String(process.env.PAYPAL_SANDBOX || '').toLowerCase() === 'true';
  console.log('Creating plans in PayPal ' + (sandbox ? 'SANDBOX' : 'LIVE') + '...');

  const prod = await paypal('/v1/catalogs/products', 'POST', { name: 'REXER website (monthly plan)', type: 'SERVICE', description: 'Website design, hosting and updates, billed monthly for 12 months' });
  if (!prod.ok) { console.error('Could not create product', prod.data); process.exit(1); }

  const out = {};
  const make = async (key, label, usd) => {
    const r = await paypal('/v1/billing/plans', 'POST', {
      product_id: prod.data.id,
      name: 'REXER ' + label + ' - ' + usd + ' USD/month x 12',
      status: 'ACTIVE',
      billing_cycles: [{
        frequency: { interval_unit: 'MONTH', interval_count: 1 },
        tenure_type: 'REGULAR', sequence: 1, total_cycles: 12,
        pricing_scheme: { fixed_price: { value: String(usd), currency_code: 'USD' } }
      }],
      payment_preferences: { auto_bill_outstanding: true, payment_failure_threshold: 2 }
    });
    if (!r.ok) { console.error('Could not create plan ' + key, r.data); process.exit(1); }
    out[key] = r.data.id;
    console.log('  ' + key + ': ' + r.data.id + '  (' + usd + ' USD/month)');
  };

  for (const k of Object.keys(plans)) {
    await make(k, plans[k].name, plans[k].month.USD);
    if (sale && sale.prices[k]) await make(k + '_sale', plans[k].name + ' (' + sale.name + ')', sale.prices[k].month.USD);
  }
  console.log('\nPaste this into Vercel as PAYPAL_PLANS (one line):\n');
  console.log(JSON.stringify(out));
})();

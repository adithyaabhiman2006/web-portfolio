// Single source of truth for prices charged at checkout.
// The browser only sends a plan name; amounts always come from here, so nobody can edit the price in DevTools.
// Keep these in sync with index.html: data-usd-once / data-lkr-month (regular) and data-sale-* (sale), plus data-sale-end.

const plans = {
  starter:  { name: 'Starter',  once: { USD: 249, LKR: 69000 },  month: { USD: 29, LKR: 7900 } },
  business: { name: 'Business', once: { USD: 499, LKR: 139000 }, month: { USD: 49, LKR: 13900 } },
  pro:      { name: 'Pro',      once: { USD: 899, LKR: 249000 }, month: { USD: 79, LKR: 21900 } }
};

// Christmas sale: 20% off every package until the end date, then regular prices apply automatically.
// To run another sale later, change the name, dates and prices here and in index.html. Set `sale = null` to switch it off.
const sale = {
  name: 'Christmas sale',
  startsAt: '2026-11-29T00:00:00+05:30',
  endsAt: '2026-12-31T23:59:59+05:30',
  prices: {
    starter:  { once: { USD: 199, LKR: 55000 },  month: { USD: 23, LKR: 6300 } },
    business: { once: { USD: 399, LKR: 111000 }, month: { USD: 39, LKR: 11100 } },
    pro:      { once: { USD: 719, LKR: 199000 }, month: { USD: 63, LKR: 17500 } }
  }
};

function saleActive(now) {
  if (!sale) return false;
  const t = now || Date.now();
  return t >= Date.parse(sale.startsAt) && t <= Date.parse(sale.endsAt);
}

// Price the server will actually charge right now.
function priceFor(planKey, billing, currency, now) {
  const p = plans[planKey];
  if (!p) return null;
  if (saleActive(now) && sale.prices[planKey]) return { amount: sale.prices[planKey][billing][currency], sale: true };
  return { amount: p[billing][currency], sale: false };
}

module.exports = {
  plans, sale, saleActive, priceFor,
  // Monthly plans: billed every month for 12 months, then the client keeps the site.
  recurrence: '1 Month',
  duration: '1 Year'
};

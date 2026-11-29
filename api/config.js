// GET /api/config/  ->  which payment methods are switched on (no secrets, just true/false).
const { paypalReady, bankDetails } = require('./_lib');

module.exports = (req, res) => {
  res.setHeader('Cache-Control', 'public, max-age=60');
  return res.status(200).json({
    payhere: !!(process.env.PAYHERE_MERCHANT_ID && process.env.PAYHERE_MERCHANT_SECRET),
    paypal: paypalReady() && !!process.env.PAYPAL_PLANS,
    paypal_once: paypalReady(),
    bank: !!bankDetails()
  });
};

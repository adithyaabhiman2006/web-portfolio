# REXER go-live checklist

Everything in code is done. What's left are accounts only you can create. Do them in this order (about 1 to 2 hours, plus PayHere approval time).

## 1. Vercel (hosting + payment functions)

The site must run on Vercel, because checkout and forms use the serverless functions in `api/`. GitHub Pages can't run them.

1. vercel.com > Add New > Project > import `web-portfolio` from GitHub. Framework preset: **Other**. No build command.
2. Add your domain under Project > Settings > Domains (e.g. `rexer.lk` or `rexerstudio.com`).

## 2. Supabase (stores enquiries, orders and payments)

1. supabase.com > New project (region: **Singapore**, closest to Sri Lanka). Save the database password somewhere safe.
2. SQL Editor > New query > paste all of `supabase/schema.sql` > **Run**.
3. Project Settings > API: copy the **Project URL** and the **service_role** key.
   - The service_role key is a master key. Put it **only** in Vercel environment variables. Never in HTML, JS, GitHub or WhatsApp.
4. See new enquiries and orders any time in Table Editor > `leads`, `orders`, `payments`.

## 3. Email alerts (optional, recommended)

So you get an email the moment someone sends an enquiry or pays.

1. resend.com > sign up (free: 3,000 emails/month) > API Keys > create one.
2. Until you verify your own domain in Resend, alerts can only go to the email you signed up with.

## 4. Payment methods

The checkout only shows the methods you've switched on, so you can start with just bank transfer and PayPal and add PayHere later.

### 4a. Bank transfer (Sri Lankan clients, LKR). Works today, no approval needed

Add your account details as Vercel environment variables (they never appear in the code or on GitHub):
`BANK_NAME` (e.g. Commercial Bank), `BANK_BRANCH`, `BANK_ACCOUNT_NAME`, `BANK_ACCOUNT_NUMBER`.

After filling in their details, the client sees your account, the amount in LKR and an order reference, then sends you the slip on WhatsApp. The order is saved as `awaiting_transfer`. When the money arrives, change its status to `paid` in the Supabase Table Editor.
For monthly plans, the client pays the first month and sets up a monthly standing order with the same reference (or you remind them each month).

### 4b. PayPal (foreign clients, USD)

1. Make a **Business** PayPal account at paypal.com/lk and link it to a partner bank (BOC, Commercial Bank or Sampath) so you can receive and withdraw money.
2. developer.paypal.com > log in > Apps & Credentials > **Create App**. Copy the **Client ID** and **Secret**. (The Sandbox tab is for testing; the Live tab is for real money.)
3. Vercel env vars: `PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET`, and `PAYPAL_SANDBOX=true` while testing.
   One-time payments work immediately.
4. Monthly subscriptions need plans created once. In Git Bash, in the project folder:
   ```
   PAYPAL_CLIENT_ID=xxx PAYPAL_CLIENT_SECRET=yyy PAYPAL_SANDBOX=true node scripts/paypal-setup.js
   ```
   It prints a line of JSON. Paste it into Vercel as `PAYPAL_PLANS`. Do it again with live credentials (and no `PAYPAL_SANDBOX`) when you go live, and again whenever monthly prices or sales change.
5. PayPal can't charge in LKR, so PayPal checkouts are always in USD.
6. You'll see monthly PayPal payments in PayPal > Activity (only the first payment is recorded in Supabase).

### 4c. PayHere (cards, LKR or USD). Add when approved

1. payhere.lk > Sign up as a business (individuals can sign up with NIC + bank account). Wait for approval.
2. Ask PayHere support to enable **Recurring Billing** (for monthly plans) and **USD / international cards**.
3. Settings > Domains & Credentials > add your domain > copy **Merchant ID** and **Merchant Secret**.
4. For testing, also make a sandbox account at sandbox.payhere.lk (it has its own ID and secret).

## 5. Environment variables (Vercel > Project > Settings > Environment Variables)

| Name | Value |
|---|---|
| `BANK_NAME`, `BANK_BRANCH`, `BANK_ACCOUNT_NAME`, `BANK_ACCOUNT_NUMBER` | your Sri Lankan bank account (bank transfer) |
| `PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET` | from developer.paypal.com |
| `PAYPAL_SANDBOX` | `true` while testing PayPal, then delete it |
| `PAYPAL_PLANS` | the JSON printed by `scripts/paypal-setup.js` (monthly PayPal) |
| `PAYHERE_MERCHANT_ID` | from PayHere (sandbox first) |
| `PAYHERE_MERCHANT_SECRET` | from PayHere (sandbox first) |
| `PAYHERE_SANDBOX` | `true` while testing, then delete it |
| `SUPABASE_URL` | `https://xxxx.supabase.co` |
| `SUPABASE_SERVICE_ROLE_KEY` | service_role key |
| `RESEND_API_KEY` | (optional) Resend key |
| `ALERT_EMAIL_TO` | (optional) where alerts go, e.g. rexerstudio.1@gmail.com |
| `ALLOWED_ORIGINS` | (optional) extra domains, comma separated, only if you serve the site on more than one domain |

Redeploy after adding them (Deployments > ... > Redeploy).

## 6. Test before selling

- [ ] Send the homepage contact form. A row appears in Supabase `leads` and you get an email.
- [ ] Send a form on one demo, e.g. `/salon/`. A row appears with `site = salon`.
- [ ] Bank transfer: buy a package, check the bank details and reference show, and that the order appears in Supabase as `awaiting_transfer`.
- [ ] PayPal sandbox: buy one-time and monthly with a sandbox buyer account (developer.paypal.com > Sandbox accounts). You land on `/thanks/` and the order becomes `paid` or `active`.
- [ ] Buy each package in sandbox with a PayHere test card: one-time deposit, one-time full, and monthly.
- [ ] `orders` shows each one going from `pending` to `paid` (or `active` for monthly), and `payments` has a row.
- [ ] The `/thanks/` page shows the order reference.
- [ ] Switch to live: replace the PayHere ID and secret with live ones, delete `PAYHERE_SANDBOX`, redeploy, then make one small real payment and refund it from the PayHere dashboard.
- [ ] Check security headers at securityheaders.com (should score A).

## 7. Cloudflare (optional extra layer)

Vercel already blocks DDoS attacks and serves HTTPS, so Cloudflare is optional. It's still useful for your domain and for a rate-limit rule.

1. cloudflare.com > Add a site > your domain > Free plan. At your domain registrar, change the nameservers to the two Cloudflare gives you.
2. DNS: add the records Vercel shows under Settings > Domains (usually `A @ 76.76.21.21` and `CNAME www cname.vercel-dns.com`).
3. Choose one:
   - **Simple (Vercel's recommendation):** leave the records **DNS only** (grey cloud). Cloudflare runs your DNS; Vercel does the rest.
   - **Proxied (orange cloud):** set SSL/TLS mode to **Full (strict)**, then Security > WAF > Rate limiting rules > create: *URI Path starts with `/api/`*, 20 requests per 10 seconds per IP > Block. Also turn on **Bot Fight Mode**.
4. Never proxy with SSL mode "Flexible". It causes redirect loops on Vercel.

## What's already protected in code

- **Prices can't be tampered with:** the server decides the amount (`api/_plans.js`); the browser only sends the package name.
- **Every payment is verified:** PayHere notifications are checked with the MD5 signature before anything is saved.
- **The merchant secret and Supabase key stay on the server** (environment variables), never in the page.
- **Only your own site can use the endpoints** (Origin check), with a per-IP rate limit.
- **Forms:** a hidden honeypot field, a time-to-fill check, size limits, and stripping of HTML characters.
- **Database:** Supabase Row Level Security is on with no public access; only the server can read or write.
- **Browser security headers:** Content-Security-Policy, HSTS, no framing (clickjacking), nosniff, a strict referrer policy, and a Permissions-Policy.
- The CSP allows inline scripts, because the pages use small inline scripts and no visitor content is ever shown on them.

## Running sales

The Christmas sale (20% off until 31 Dec 2026, 11:59 pm Sri Lanka time) is set in two places that must match:

- `api/_plans.js` > `sale`: dates and the prices actually charged.
- `index.html` > the `data-sale` banner dates and the `data-sale-*` prices on each plan.

After the end date, both switch back to regular prices automatically. For a new sale, change the name, dates and prices in both places. To turn sales off, set `sale = null` in `_plans.js` and delete the `data-sale` banner.

Keep sales honest: real end dates and real regular prices. Fake "ends in 10 minutes" timers that restart, or invented "was" prices, break Sri Lankan consumer law and card-network rules, and can get your PayHere account frozen.

## Handing a template to a client

1. Copy the demo folder (e.g. `salon/`) into a new repo.
2. Edit `index.html`: business name, text, prices, phone, WhatsApp, address, social links (the `href="#"` icons) and the Google Map `iframe` (Google Maps > Share > Embed a map).
3. Edit colours and fonts in `style.css` (`:root` block). Replace photos with theirs.
4. Contact form, choose one:
   - **Simplest:** create a free form at formspree.io with the client's email and set `action="https://formspree.io/f/THEIR_ID"`. Works on any host.
   - **Same backend as REXER:** deploy on Vercel with the `api/lead.js`, `api/_lib.js` and `vercel.json` files and the client's own Supabase/Resend keys.
5. Deploy to Vercel or Netlify on the client's domain.

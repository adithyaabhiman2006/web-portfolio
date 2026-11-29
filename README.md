# web-portfolio

A freelance web-developer portfolio plus twenty-five complete demo websites for small businesses, so clients can choose a style. Everything is plain **HTML, CSS and vanilla JavaScript** with no frameworks and no build step, so it runs directly on **GitHub Pages**.

| Path | Site | Style |
|---|---|---|
| `/` | **REXER** studio portfolio | Dark, premium, image-led (Bricolage Grotesque + Hanken Grotesk, Instrument Serif accents) |
| `/salon/` | **Velvet & Bloom** — beauty salon, London | Elegant & soft (Cormorant Garamond + Jost) |
| `/restaurant/` | **Olea & Ember** — wood-fire restaurant, Lisbon | Warm & rich (Fraunces + DM Sans) |
| `/hotel/` | **Aurelia Cove** — boutique hotel, Santorini | Luxurious (Italiana + Manrope) |
| `/tuition/` | **Pencil & Polaris** — tuition centre, Singapore | Bright & friendly (Bricolage Grotesque + Nunito) |
| `/gym/` | **VoltCore Athletics** — gym, Brooklyn | Bold & energetic (Anton + Space Grotesk) |
| `/dental/` | **Lumen Dental Studio**, dental clinic, Colombo 07 | Calm & trustworthy (Urbanist + Figtree) |
| `/cafe/` | **Crumb & Kettle**, bakery and café, Kandy | Playful & warm (Gloock + Karla) |
| `/realestate/` | **Northbank Estates**, real estate agency, Colombo | Architectural, Swiss grid (Archivo Expanded + IBM Plex Mono) |
| `/photography/` | **Halcyon Frames**, wedding photographer, Galle | Dark & cinematic (Bodoni Moda + Hanken Grotesk) |
| `/boutique/` | **Saffron Thread**, fashion boutique, Colombo 05 | Bold & colour-blocked (Unbounded + Instrument Sans) |
| `/autocare/` | **Gearhouse Auto Care**, car service garage, Nugegoda | Industrial, graphite & red (Barlow Condensed + Barlow) |
| `/law/` | **Wickrama & De Silva**, attorneys-at-law, Colombo 03 | Editorial & trustworthy (Newsreader + Public Sans) |
| `/yoga/` | **Still Water**, yoga, spa & retreats, Ella | Calm & natural (Gilda Display + Outfit) |
| `/travel/` | **Serendib Trails**, Sri Lanka tour operator | Adventurous, ocean & sun (Syne + Plus Jakarta Sans) |
| `/pets/` | **Wag & Whisker**, pet grooming, vet & daycare, Rajagiriya | Playful (Fredoka + Rubik) |
| `/barber/` | **Steel & Fade**, barbershop, Colombo 06 | Vintage, dark & brass (Big Shoulders Display + Libre Franklin) |
| `/cakes/` | **Sugarloom Cakes**, custom cake studio, Kandy, with a live cake price builder | Sweet & playful (Shrikhand + Quicksand) |
| `/florist/` | **Petal & Stem**, florist, Colombo 07 | Editorial & botanical (Instrument Serif + Manrope) |
| `/cowork/` | **Hive Desk**, coworking space, Colombo 03, with a monthly/yearly price toggle | Techy dark & amber (Sora + JetBrains Mono) |
| `/construction/` | **Brickline Builders**, construction company | Industrial yellow & black (Archivo Black + Work Sans) |
| `/repair/` | **FixPoint**, phone & laptop repairs, Nugegoda, with an instant price checker | Electric blue & lime (Chakra Petch + Inter) |
| `/music/` | **Tempo Music Academy**, Colombo 05 | Rhythmic violet & coral (Gabarito + Onest) |
| `/grocery/` | **Greenbasket**, grocery delivery, Battaramulla, with a WhatsApp cart | Fresh market (Young Serif + Inter) |
| `/interior/` | **Form & Fold**, interior design studio, Colombo | Warm minimal (DM Serif Display + Inter Tight) |
| `/surf/` | **Swell Club**, surf school, Arugam Bay | Sunny ocean & sunset (Paytone One + Nunito Sans) |

All business names, people, addresses, phone numbers and emails in the demos are **fictional**. Photos are from [Unsplash](https://unsplash.com) (free Unsplash Licence) and are loaded from Unsplash's CDN.

## Project structure

```
index.html            Portfolio homepage (REXER)
assets/
  rexer.css           Portfolio styles (colours and fonts in the :root block)
  rexer.js            Portfolio behaviour: island nav, menu, reveals, form
  shots/*.jpg         Desktop, inner-section and phone screenshots of each demo
  og-image.jpg        Social-share preview image
  favicon.svg
salon/ restaurant/ hotel/ tuition/ gym/ dental/ cafe/ realestate/ photography/ boutique/ autocare/ law/ yoga/ travel/ pets/
  index.html          The page (all content lives here)
  style.css           That site's look (colours, fonts, layout)
  base.css, main.js   Shared base styles + behaviour (copied so each folder is self-contained)
  favicon.svg
_shared/              Master copy of base.css and main.js (not published — Jekyll ignores folders starting with "_")
```

Each demo folder is **self-contained** — you can copy one folder, rename the business and hand it to a client.

## Editing the portfolio homepage

The homepage is branded **REXER** (Adithya Abhiman), with contact details filled in:
studio email rexerstudio.1@gmail.com,
WhatsApp +94 76 141 1216, Instagram @rexer.store01 and GitHub.

Optional: put your photo in the About section by replacing the logo inside `.portrait__core` with `<img src="assets/adithya.jpg" alt="Adithya Abhiman">`.

**Prices and sales**: change them in the Pricing section of `index.html` **and** in `api/_plans.js` (that file is what customers are actually charged). See SETUP.md > Running sales.

**New screenshots**: if a demo changes, re-capture `assets/shots/<site>-desk.jpg` (1440x900), `<site>-inner.jpg` (1440x900) and `<site>-phone.jpg` (390x844 at 2x).

## Editing a demo site

All text, prices, opening hours and contact details are in that folder's `index.html`.

- **Colours & fonts:** the `:root { ... }` block at the top of `style.css` holds the palette and font variables. Change the Google Fonts `<link>` in the `<head>` if you change fonts.
- **Images:** swap the Unsplash URLs (`https://images.unsplash.com/photo-...`). Gallery links point to a larger version for the lightbox. Always write a meaningful `alt` text.
- **Map:** change the `q=` part of the Google Maps `<iframe>` URL to the business address.
- **WhatsApp button:** change the number in the `https://wa.me/<number>?text=...` link at the bottom of the page.
- **SEO:** update `<title>`, `<meta name="description">` and the `og:` tags in the `<head>`.

### Contact forms

Every form posts to `/api/lead/`, which saves the message in Supabase (`leads` table, `site` = the folder name) and emails you (see SETUP.md).

- **No backend available** (opened as a file, or hosted without `/api`): the form opens the visitor's email app with the message pre-filled, addressed to the form's `data-mailto` email.
- **Handing a demo to a client who hosts elsewhere**: set `action="https://formspree.io/f/<their id>"` and it sends through Formspree instead.
- Spam guards (hidden honeypot field, time-to-fill check) are added automatically by `main.js`.

### Shared behaviour (`main.js`)

Features switch on through HTML attributes:

| Attribute | Feature |
|---|---|
| `data-header` | Sticky header that changes style on scroll |
| `data-nav` / `data-nav-toggle` | Mobile menu |
| `data-reveal` (`="left"`, `"right"`, `"zoom"`) and `style="--d:.2s"` | Scroll-reveal animation with delay |
| `data-count="1200" data-suffix="+"` | Animated counter |
| `data-tabs` with `role="tab"` / `role="tabpanel"` | Accessible tabs (restaurant menu) |
| `data-lightbox` on a gallery link | Image lightbox (keyboard: ← → Esc) |
| `form[data-contact]` | Form sending (`/api/lead/`, Formspree or mailto fallback) |
| `data-year` | Current year |

If you change `_shared/base.css` or `_shared/main.js`, copy them into each demo folder:

```bash
for d in salon restaurant hotel tuition gym dental cafe realestate photography boutique autocare law yoga travel pets; do cp _shared/base.css _shared/main.js $d/; done
```

Animations respect the visitor's **reduce motion** setting.

## Running locally

Open any `index.html` in a browser, or run a tiny local server from the repo folder:

```bash
python -m http.server 8000
# then visit http://localhost:8000/
```

## Deploying on GitHub Pages

1. Push this repository to GitHub as `web-portfolio`.
2. In **Settings → Pages**, set *Source* to **Deploy from a branch**, branch **main**, folder **/ (root)**.
3. After a minute the site is live at `https://<username>.github.io/web-portfolio/`, and each demo at `/salon/`, `/restaurant/`, `/hotel/`, `/tuition/`, `/gym/`, `/dental/`, `/cafe/`, `/realestate/`, `/photography/`, `/boutique/`, `/autocare/`, `/law/`, `/yoga/`, `/travel/` and `/pets/`.

## Credits

- Photography: Unsplash contributors, used under the [Unsplash Licence](https://unsplash.com/license).
- Fonts: [Google Fonts](https://fonts.google.com) (Open Font Licence).


Every demo footer has a small "Website by REXER" badge linking back to the studio portfolio (styles in `_shared/base.css`).

## Payments (PayHere)

Clients pay from the pricing section: **Get Starter / Business / Pro** opens a checkout, then PayHere takes the card.

- One-time packages: 50% deposit or pay in full.
- Monthly plans: PayHere charges the card automatically every month for 12 months (`recurrence: 1 Month`, `duration: 1 Year`).
- Prices shown on the page live in `index.html` (`data-usd-once`, `data-lkr-month`, ...). Prices actually charged live in `api/_plans.js`. Change both together.

Files: `api/checkout.js` signs each checkout and saves the order, `api/payhere-notify.js` verifies PayHere's payment confirmations and updates the order, `api/lead.js` receives every contact form (homepage and all demos), `api/_lib.js` holds the shared Supabase/email/security helpers, `supabase/schema.sql` creates the database tables, and `thanks/` is the page clients land on after paying.

### Turning it on

See **SETUP.md** for the full go-live checklist (Vercel, Supabase, PayHere, email alerts, Cloudflare, testing, sales, and handing templates to clients).

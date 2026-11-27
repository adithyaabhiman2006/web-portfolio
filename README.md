# web-portfolio

A freelance web-developer portfolio plus five complete demo websites for small businesses. Everything is plain **HTML, CSS and vanilla JavaScript** — no frameworks, no build step — so it runs directly on **GitHub Pages**.

| Path | Site | Style |
|---|---|---|
| `/` | Personal portfolio homepage | Clean, editorial (Instrument Serif + Inter Tight) |
| `/salon/` | **Velvet & Bloom** — beauty salon, London | Elegant & soft (Cormorant Garamond + Jost) |
| `/restaurant/` | **Olea & Ember** — wood-fire restaurant, Lisbon | Warm & rich (Fraunces + DM Sans) |
| `/hotel/` | **Aurelia Cove** — boutique hotel, Santorini | Luxurious (Italiana + Manrope) |
| `/tuition/` | **Pencil & Polaris** — tuition centre, Singapore | Bright & friendly (Bricolage Grotesque + Nunito) |
| `/gym/` | **VoltCore Athletics** — gym, Brooklyn | Bold & energetic (Anton + Space Grotesk) |

All business names, people, addresses, phone numbers and emails in the demos are **fictional**. Photos are from [Unsplash](https://unsplash.com) (free Unsplash Licence) and are loaded from Unsplash's CDN.

## Project structure

```
index.html            Portfolio homepage
assets/
  portfolio.css       Portfolio styles
  base.css, main.js   Shared base styles + behaviour (copy of _shared/)
  shots/*.jpg         Screenshots used on the project cards
  og-image.jpg        Social-share preview image
  favicon.svg
  your-photo.svg      Placeholder — replace with your photo
salon/ restaurant/ hotel/ tuition/ gym/
  index.html          The page (all content lives here)
  style.css           That site's look (colours, fonts, layout)
  base.css, main.js   Shared base styles + behaviour (copied so each folder is self-contained)
  favicon.svg
_shared/              Master copy of base.css and main.js (not published — Jekyll ignores folders starting with "_")
```

Each demo folder is **self-contained** — you can copy one folder, rename the business and hand it to a client.

## Editing the portfolio homepage

Open `index.html` and search for `EDIT:` comments. Fill in:

1. **Your name** — replace every `[Your Name]` (title, header, hero, about, footer).
2. **Your photo** — add your photo to `assets/` (for example `assets/your-photo.jpg`) and change `assets/your-photo.svg` in the About section.
3. **Email** — replace `you@example.com` (contact links and the form's `data-mailto`).
4. **WhatsApp** — replace `YOURNUMBER` in the two `wa.me` links with your number in international format without `+` or spaces (e.g. `15551234567`), and update the displayed number.
5. **Prices** — change the currency and amounts in the *Services & Pricing* section.
6. **Social links** — replace the `#` links in the footer.
7. **Social preview** — `og:image` needs an absolute URL; it is set to `https://adithyaabhiman2006.github.io/web-portfolio/assets/og-image.jpg`.

## Editing a demo site

All text, prices, opening hours and contact details are in that folder's `index.html`.

- **Colours & fonts:** the `:root { ... }` block at the top of `style.css` holds the palette and font variables. Change the Google Fonts `<link>` in the `<head>` if you change fonts.
- **Images:** swap the Unsplash URLs (`https://images.unsplash.com/photo-...`). Gallery links point to a larger version for the lightbox. Always write a meaningful `alt` text.
- **Map:** change the `q=` part of the Google Maps `<iframe>` URL to the business address.
- **WhatsApp button:** change the number in the `https://wa.me/<number>?text=...` link at the bottom of the page.
- **SEO:** update `<title>`, `<meta name="description">` and the `og:` tags in the `<head>`.

### Contact forms (Formspree or email fallback)

Every form posts to `https://formspree.io/f/YOUR_FORM_ID`.

- **Without setup**, the form opens the visitor's email app with the message pre-filled, addressed to the form's `data-mailto` email.
- **To receive messages directly**, create a free form at [formspree.io](https://formspree.io), copy its ID and replace `YOUR_FORM_ID`. The form then sends in the background and shows a thank-you message.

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
| `form[data-contact]` | Formspree / mailto form handling |
| `data-year` | Current year |

If you change `_shared/base.css` or `_shared/main.js`, copy them into each site folder and into `assets/`:

```bash
for d in salon restaurant hotel tuition gym assets; do cp _shared/base.css _shared/main.js $d/; done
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
3. After a minute the site is live at `https://<username>.github.io/web-portfolio/`, and each demo at `/salon/`, `/restaurant/`, `/hotel/`, `/tuition/` and `/gym/`.

## Credits

- Photography: Unsplash contributors, used under the [Unsplash Licence](https://unsplash.com/license).
- Fonts: [Google Fonts](https://fonts.google.com) (Open Font Licence).

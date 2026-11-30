/* REXER portfolio behaviour: island nav, full-screen menu, scroll reveals, package pre-select, contact form. */
(function () {
  'use strict';
  var doc = document, body = doc.body;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Nav gets a stronger surface once the page has scrolled (IntersectionObserver, no scroll listener) */
  var nav = doc.querySelector('[data-nav]');
  var sentinel = doc.createElement('div');
  sentinel.style.cssText = 'position:absolute;top:0;left:0;width:1px;height:40px;pointer-events:none';
  body.prepend(sentinel);
  if ('IntersectionObserver' in window && nav) {
    new IntersectionObserver(function (e) { nav.classList.toggle('is-scrolled', !e[0].isIntersecting); }).observe(sentinel);
  }

  /* Full-screen menu with morphing burger */
  var burger = doc.querySelector('[data-burger]');
  var menu = doc.querySelector('[data-menu]');
  var setMenu = function (open) {
    body.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-hidden', String(!open));
    if ('inert' in menu) menu.inert = !open;
  };
  if (burger && menu) {
    setMenu(false);
    burger.addEventListener('click', function () { setMenu(!body.classList.contains('menu-open')); });
    menu.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    doc.addEventListener('keydown', function (e) { if (e.key === 'Escape' && body.classList.contains('menu-open')) { setMenu(false); burger.focus(); } });
    window.matchMedia('(min-width: 901px)').addEventListener('change', function (m) { if (m.matches) setMenu(false); });
  }

  /* Scroll reveals */
  var targets = doc.querySelectorAll('[data-reveal], .project, .step');
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('is-visible'); io.unobserve(en.target); } });
    }, { threshold: 0.15, rootMargin: '0px 0px -60px 0px' });
    targets.forEach(function (el) { io.observe(el); });
  } else {
    targets.forEach(function (el) { el.classList.add('is-visible'); });
  }

  /* "Choose <plan>" buttons pre-select the package in the form */
  var planSelect = doc.getElementById('f-plan');
  doc.querySelectorAll('[data-plan]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      if (!planSelect) return;
      var want = btn.getAttribute('data-plan');
      for (var i = 0; i < planSelect.options.length; i++) if (planSelect.options[i].text.indexOf(want) === 0) { planSelect.selectedIndex = i; break; }
    });
  });

  /* Contact form: posts to /api/lead/ (saved in Supabase + email alert). Falls back to the visitor's email app
     when the backend isn't available (opened from a file, or hosted without /api). */
  var loadedAt = Date.now();
  doc.querySelectorAll('form[data-contact]').forEach(function (form) {
    var status = form.querySelector('[data-form-status]');
    var say = function (msg, ok) { if (status) { status.textContent = msg; status.className = 'form-status ' + (ok ? 'is-ok' : 'is-error'); } };
    var hp = doc.createElement('input');
    hp.type = 'text'; hp.name = '_hp'; hp.tabIndex = -1; hp.autocomplete = 'off'; hp.setAttribute('aria-hidden', 'true');
    hp.style.cssText = 'position:absolute;left:-9999px;width:1px;height:1px;opacity:0';
    form.appendChild(hp);
    var mail = form.getAttribute('data-mailto');
    var mailto = function (data) {
      var lines = [];
      data.forEach(function (v, k) { if (k.charAt(0) !== '_' && v) lines.push(k.charAt(0).toUpperCase() + k.slice(1) + ': ' + v); });
      window.location.href = 'mailto:' + mail + '?subject=' + encodeURIComponent(form.getAttribute('data-subject') || 'Website enquiry') + '&body=' + encodeURIComponent(lines.join('\n'));
      say('Opening your email app. If nothing happens, email ' + mail + '.', true);
    };
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!form.checkValidity()) { form.reportValidity(); return; }
      var data = new FormData(form);
      if (data.get('_hp')) return;
      var action = form.getAttribute('action') || '';
      if (action.indexOf('/api/') !== 0 || location.protocol === 'file:') { mailto(data); return; }
      var fields = {};
      data.forEach(function (v, k) { if (k.charAt(0) !== '_' && typeof v === 'string') fields[k] = v; });
      var btn = form.querySelector('[type="submit"]');
      if (btn) { btn.disabled = true; btn.classList.add('is-busy'); }
      say('Sending…', true);
      fetch(action, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ site: 'rexer', subject: form.getAttribute('data-subject') || '', fields: fields, _hp: '', _t: loadedAt }) })
        .then(function (r) {
          if (r.ok) {
            form.reset(); say('Thank you. Your message is on its way and we will reply within 24 hours.', true);
            var ic = btn && btn.querySelector('.btn__icon i');
            if (ic) {   /* the plane becomes a tick for a moment */
              var was = ic.className; ic.className = 'ph-light ph-check';
              setTimeout(function () { ic.className = was; }, 3200);
            }
            return;
          }
          if (r.status === 404 || r.status === 405 || r.status === 503) { mailto(data); return; }
          return r.json().catch(function () { return {}; }).then(function (j) { say(j.error || 'Sorry, that did not send. Please try again or message us on WhatsApp.', false); });
        })
        .catch(function () { say('Network error. Please try again or message us on WhatsApp.', false); })
        .finally(function () { if (btn) { btn.disabled = false; btn.classList.remove('is-busy'); } });
    });
  });

  doc.querySelectorAll('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });
})();

/* Style gallery: filter demos by mood */
(function () {
  var chips = document.querySelectorAll('[data-mood-filter]');
  var cards = document.querySelectorAll('[data-styles] .style');
  chips.forEach(function (chip) {
    chip.addEventListener('click', function () {
      var m = chip.getAttribute('data-mood-filter');
      chips.forEach(function (c) { var on = c === chip; c.classList.toggle('is-on', on); c.setAttribute('aria-pressed', on); });
      var apply = function () {
        cards.forEach(function (card) {
          var show = m === 'all' || card.getAttribute('data-mood').split(' ').indexOf(m) > -1;
          card.hidden = !show;
          if (show) card.classList.add('is-visible');
        });
      };
      if (window.RX_flip) window.RX_flip(apply); else apply();
    });
  });
})();

/* ================= Pricing: pay once / monthly, LKR / USD, PayHere checkout ================= */
(function () {
  var doc = document, plans = doc.querySelector('[data-plans]');
  if (!plans) return;
  var billBtns = doc.querySelectorAll('[data-bill]'), curBtns = doc.querySelectorAll('[data-cur]');
  var note = doc.querySelector('[data-bill-note]'), group = billBtns.length ? billBtns[0].parentNode : null;
  var tz = ''; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
  var saved = null; try { saved = localStorage.getItem('rx-cur'); } catch (e) {}
  var state = { bill: 'once', cur: saved || (tz === 'Asia/Colombo' ? 'LKR' : 'USD') };

  var fmt = function (n) { return Math.round(n).toLocaleString('en-US'); };
  var money = function (n, cur) { return (cur === 'LKR' ? 'Rs ' : '$') + fmt(n); };
  /* Christmas (or any) sale: dates live on [data-sale]; the server (api/_plans.js) decides the real charge. */
  var saleBox = doc.querySelector('[data-sale]');
  var saleStart = saleBox ? Date.parse(saleBox.getAttribute('data-sale-start')) : NaN;
  var saleEnd = saleBox ? Date.parse(saleBox.getAttribute('data-sale-end')) : NaN;
  var saleOn = function () { var t = Date.now(); return !isNaN(saleEnd) && t >= saleStart && t <= saleEnd; };
  var regularOf = function (el, bill, cur) { return +el.getAttribute('data-' + cur.toLowerCase() + '-' + bill); };
  var priceOf = function (el, bill, cur) {
    var sp = el.getAttribute('data-sale-' + cur.toLowerCase() + '-' + bill);
    return saleOn() && sp ? +sp : regularOf(el, bill, cur);
  };
  var notes = {
    once: {
      USD: 'Prices in USD. Pay 50% now and 50% at launch, or in full. The site is yours to keep; hosting can be free and a domain is about $12 a year.',
      LKR: 'Prices in Sri Lankan rupees. Pay 50% now and 50% at launch, or in full. The site is yours to keep; hosting can be free and a .com domain is about Rs 4,000 a year.'
    },
    month: 'Monthly plans are billed automatically to your card for 12 months and include hosting, your domain, small updates and backups. After that, the site is yours.'
  };

  var render = function (animate) {
    billBtns.forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-bill') === state.bill)); });
    curBtns.forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-cur') === state.cur)); });
    if (group) group.setAttribute('data-mode', state.bill);
    plans.querySelectorAll('[data-cur-sym]').forEach(function (el) { el.textContent = state.cur === 'LKR' ? 'Rs' : '$'; });
    plans.querySelectorAll('[data-price]').forEach(function (el) {
      var to = priceOf(el, state.bill, state.cur), from = +(el.textContent.replace(/[^0-9]/g, '')) || 0, t0 = performance.now();
      if (!animate) { el.textContent = fmt(to); return; }
      var step = function (now) { var p = Math.min((now - t0) / 500, 1), e = 1 - Math.pow(1 - p, 3); el.textContent = fmt(from + (to - from) * e); if (p < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    });
    plans.querySelectorAll('[data-per]').forEach(function (el) { el.textContent = state.bill === 'month' ? '/mo' : ''; });
    var on = saleOn();
    plans.querySelectorAll('[data-was]').forEach(function (el) {
      var pe = el.parentNode.querySelector('[data-price]');
      el.hidden = !on;
      if (on) el.innerHTML = 'Regular <s>' + money(regularOf(pe, state.bill, state.cur), state.cur) + (state.bill === 'month' ? '/mo' : '') + '</s> · save ' + money(regularOf(pe, state.bill, state.cur) - priceOf(pe, state.bill, state.cur), state.cur) + (state.bill === 'month' ? '/mo' : '');
    });
    plans.querySelectorAll('[data-sub]').forEach(function (el) { el.textContent = state.bill === 'month' ? '12 months, then it’s yours. Hosting included.' : 'One payment. The site is yours.'; });
    doc.querySelectorAll('[data-addon]').forEach(function (el) {
      var n = +el.getAttribute('data-' + state.cur.toLowerCase());
      el.innerHTML = money(n, state.cur) + (el.hasAttribute('data-mo') ? '<small>/mo</small>' : '');
    });
    if (note) note.textContent = state.bill === 'month' ? notes.month : notes.once[state.cur];
  };
  billBtns.forEach(function (b) { b.addEventListener('click', function () { state.bill = b.getAttribute('data-bill'); render(true); }); });
  curBtns.forEach(function (b) {
    b.addEventListener('click', function () {
      state.cur = b.getAttribute('data-cur');
      try { localStorage.setItem('rx-cur', state.cur); } catch (e) {}
      render(true);
    });
  });
  render(false);

  /* Countdown: ticks every second; at zero the banner hides and regular prices return. */
  if (saleBox && saleOn()) {
    saleBox.hidden = false;
    var cells = {}; saleBox.querySelectorAll('[data-t]').forEach(function (el) { cells[el.getAttribute('data-t')] = el; });
    var pad = function (n) { return (n < 10 ? '0' : '') + n; };
    var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var put = function (el, v) {
      if (el._v === v) return;
      var old = el._v; el._v = v;
      if (still || old === undefined || old.length !== v.length) { el.textContent = v; el._d = null; return; }
      if (!el._d) {   /* first change: split into one rolling slot per digit */
        el.textContent = '';
        el._d = old.split('').map(function (ch) {
          var d = doc.createElement('i'); d.className = 'dg';
          var i = doc.createElement('i'); i.textContent = ch; d.appendChild(i); el.appendChild(d);
          return d;
        });
      }
      for (var k = 0; k < v.length; k++) {
        if (old.charAt(k) === v.charAt(k)) continue;
        var slot = el._d[k], prev = slot.lastChild, next = doc.createElement('i');
        next.textContent = v.charAt(k); next.className = 'in';
        if (prev) { prev.className = 'out'; setTimeout(function (n) { if (n.parentNode) n.parentNode.removeChild(n); }.bind(null, prev), 650); }
        slot.appendChild(next);
      }
    };
    var tick = function () {
      var left = Math.max(0, saleEnd - Date.now());
      if (!left) { clearInterval(timer); saleBox.hidden = true; render(true); return; }
      var sec = Math.floor(left / 1000);
      put(cells.d, pad(Math.floor(sec / 86400)));
      put(cells.h, pad(Math.floor(sec % 86400 / 3600)));
      put(cells.m, pad(Math.floor(sec % 3600 / 60)));
      put(cells.s, pad(sec % 60));
    };
    var timer = setInterval(tick, 1000); tick();
  }

  /* ---------- Checkout dialog: Bank transfer (LKR) / PayPal (USD) / Card via PayHere ---------- */
  var dlg = doc.querySelector('[data-pay]');
  if (!dlg || typeof dlg.showModal !== 'function') {
    // Very old browsers: fall back to the enquiry form
    doc.querySelectorAll('[data-buy]').forEach(function (b) { b.addEventListener('click', function () { location.hash = 'contact'; }); });
    return;
  }
  var form = dlg.querySelector('[data-pay-form]'), opts = dlg.querySelector('[data-pay-opts]'), methodsBox = dlg.querySelector('[data-pay-methods]');
  var bankView = dlg.querySelector('[data-pay-bank]');
  var status = dlg.querySelector('[data-pay-status]'), submit = form.querySelector('[type="submit"]');
  var order = { plan: '', name: '', payment: 'deposit', method: '' };
  var say = function (msg, ok) { status.textContent = msg; status.className = 'form-status ' + (ok ? 'is-ok' : 'is-error'); };
  var esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };

  // Which methods are switched on (set in Vercel env vars). No backend -> none -> WhatsApp fallback.
  var cfg = { payhere: false, paypal: false, paypal_once: false, bank: false };
  if (location.protocol !== 'file:') {
    fetch('/api/config/').then(function (r) { return r.ok ? r.json() : {}; }).then(function (j) { cfg = Object.assign(cfg, j || {}); if (dlg.open) paint(); }).catch(function () {});
  }
  var methods = function () {
    var all = {
      bank: cfg.bank && { v: 'bank', t: 'Bank transfer', d: 'Sri Lankan bank, in LKR' },
      payhere: cfg.payhere && { v: 'payhere', t: 'Card', d: 'Visa, Mastercard, Amex' },
      paypal: (state.bill === 'month' ? cfg.paypal : cfg.paypal_once) && { v: 'paypal', t: 'PayPal', d: 'PayPal or card, in USD' }
    };
    var order_ = state.cur === 'LKR' ? ['bank', 'payhere', 'paypal'] : ['paypal', 'payhere', 'bank'];
    return order_.map(function (k) { return all[k]; }).filter(Boolean);
  };
  var payCur = function () { return order.method === 'paypal' ? 'USD' : order.method === 'bank' ? 'LKR' : state.cur; };
  var full = function () {
    var card = plans.querySelector('[data-buy="' + order.plan + '"]').closest('.plan');
    return priceOf(card.querySelector('[data-price]'), state.bill, payCur());
  };
  var half = function () { return Math.ceil(full() / 2); };
  var radios = function (name, list, current) {
    return list.map(function (c) {
      return '<label class="pay__opt"><input type="radio" name="' + name + '" value="' + c.v + '"' + (c.v === current ? ' checked' : '') +
        '><span><strong>' + c.t + '</strong><small>' + c.d + '</small></span></label>';
    }).join('');
  };
  var paint = function () {
    var ms = methods();
    if (!ms.some(function (m) { return m.v === order.method; })) order.method = ms.length ? ms[0].v : '';
    methodsBox.innerHTML = ms.length ? radios('method', ms, order.method) : '<p class="pay__none">Online payment is being set up. Message us on WhatsApp and we’ll send payment details.</p>';
    submit.hidden = !ms.length;
    if (!ms.length) { opts.innerHTML = ''; }
    var cur = payCur();
    var list = state.bill === 'month'
      ? [{ v: 'month', t: 'Monthly', d: money(full(), cur) + ' a month for 12 months' }]
      : [{ v: 'deposit', t: '50% deposit', d: money(half(), cur) + ' now, the rest at launch' }, { v: 'full', t: 'Pay in full', d: money(full(), cur) + ' today' }];
    if (!list.some(function (c) { return c.v === order.payment; })) order.payment = list[0].v;
    if (ms.length) opts.innerHTML = radios('payment', list, order.payment);

    var due = order.payment === 'deposit' ? half() : full();
    dlg.querySelector('[data-pay-plan]').textContent = order.name;
    dlg.querySelector('[data-pay-total]').innerHTML = money(due, cur) + (state.bill === 'month' ? '<small>/mo</small>' : '');
    var fine;
    if (order.method === 'bank') {
      fine = state.bill === 'month'
        ? 'Pay the first month now. Then set up a monthly standing order in your bank app with the same reference (we’ll remind you on WhatsApp).'
        : 'You’ll see our account details and your order reference on the next screen.';
    } else if (order.method === 'paypal') {
      fine = (state.bill === 'month' ? 'PayPal charges you automatically every month for 12 months. Cancel any time in PayPal.' : 'You’ll log in to PayPal or pay with a card as a guest.') + ' Charged in USD.';
    } else {
      fine = state.bill === 'month' ? 'Your card is charged automatically every month for 12 months, with an email receipt each time.' : 'Secure card payment by PayHere.';
    }
    if (state.bill === 'once' && order.payment === 'deposit') fine += ' The remaining ' + money(full() - half(), cur) + ' is due when you approve the site.';
    if (saleOn()) fine = 'Christmas sale price. ' + fine;
    dlg.querySelector('[data-pay-fine]').textContent = fine;
    dlg.querySelector('[data-pay-cta]').textContent = order.method === 'bank' ? 'Show bank details' : order.method === 'paypal' ? 'Continue to PayPal' : 'Continue to secure payment';
    var msg = 'Hi REXER, I’d like the ' + order.name + ' package (' + (state.bill === 'month' ? 'monthly' : 'one-time') + ').';
    dlg.querySelector('[data-pay-wa]').href = 'https://wa.me/94761411216?text=' + encodeURIComponent(msg);
  };
  methodsBox.addEventListener('change', function (e) { if (e.target.name === 'method') { order.method = e.target.value; paint(); } });
  opts.addEventListener('change', function (e) { if (e.target.name === 'payment') { order.payment = e.target.value; paint(); } });

  doc.querySelectorAll('[data-buy]').forEach(function (b) {
    b.addEventListener('click', function () {
      order.plan = b.getAttribute('data-buy');
      order.name = b.closest('.plan').querySelector('.plan__name').textContent.trim();
      order.payment = state.bill === 'month' ? 'month' : 'deposit';
      order.method = '';
      status.textContent = ''; status.className = 'form-status';
      submit.disabled = false;
      form.hidden = false; bankView.hidden = true;
      paint();
      dlg.showModal();
    });
  });
  dlg.querySelectorAll('[data-pay-close]').forEach(function (c) { c.addEventListener('click', function () { dlg.close(); }); });
  dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });

  var showBank = function (j) {
    var rows = [['Bank', j.bank.bank], ['Branch', j.bank.branch], ['Account name', j.bank.account_name], ['Account number', j.bank.account_number, true],
      ['Amount', money(j.amount, 'LKR') + (j.monthly ? ' (first month)' : '')], ['Reference', j.order_id, true]];
    bankView.querySelector('[data-bank-list]').innerHTML = rows.filter(function (r) { return r[1]; }).map(function (r) {
      return '<div><dt>' + r[0] + '</dt><dd><span>' + esc(r[1]) + '</span>' + (r[2] ? '<button type="button" class="bank__copy" data-copy="' + esc(r[1]) + '">Copy</button>' : '') + '</dd></div>';
    }).join('');
    bankView.querySelector('[data-bank-note]').textContent = j.monthly
      ? 'For the next 11 months, set up a monthly standing order for ' + money(j.amount, 'LKR') + ' with reference ' + j.order_id + ', or pay each month when we remind you.'
      : 'Put ' + j.order_id + ' in the transfer remarks or reference field.';
    bankView.querySelector('[data-bank-wa]').href = 'https://wa.me/94761411216?text=' + encodeURIComponent('Hi REXER, I paid ' + money(j.amount, 'LKR') + ' by bank transfer. Order ' + j.order_id + '. Payment slip attached.');
    form.hidden = true; bankView.hidden = false;
  };
  bankView.addEventListener('click', function (e) {
    var b = e.target.closest('[data-copy]');
    if (!b || !navigator.clipboard) return;
    navigator.clipboard.writeText(b.getAttribute('data-copy')).then(function () { b.textContent = 'Copied'; setTimeout(function () { b.textContent = 'Copy'; }, 1500); });
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!order.method) return;
    if (!form.checkValidity()) { form.reportValidity(); return; }
    var d = new FormData(form), body = { plan: order.plan, billing: state.bill, currency: state.cur, payment: order.payment, method: order.method };
    ['first_name', 'last_name', 'email', 'phone', 'business'].forEach(function (k) { body[k] = d.get(k); });
    submit.disabled = true; say(order.method === 'bank' ? 'Saving your order…' : 'Preparing secure checkout…', true);
    fetch('/api/checkout/', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok, j: j }; }); })
      .then(function (res) {
        var j = res.j || {};
        if (res.ok && j.bank) { submit.disabled = false; status.textContent = ''; showBank(j); return; }
        if (res.ok && j.redirect) { say('Taking you to PayPal…', true); location.href = j.redirect; return; }
        if (res.ok && j.action) {
          say('Taking you to PayHere…', true);
          var f = doc.createElement('form'); f.method = 'POST'; f.action = j.action; f.hidden = true;
          Object.keys(j.fields).forEach(function (k) {
            var i = doc.createElement('input'); i.type = 'hidden'; i.name = k; i.value = j.fields[k]; f.appendChild(i);
          });
          doc.body.appendChild(f); f.submit();
          return;
        }
        submit.disabled = false;
        say(j.error || 'Something went wrong. Please try again or message us on WhatsApp.', false);
      })
      .catch(function () { submit.disabled = false; say('Network error. Please try again or message us on WhatsApp.', false); });
  });
})();

/* ================= Premium motion layer ================= */
(function () {
  'use strict';
  var doc = document, root = doc.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var lenis = null;

  /* ---------- Smooth scroll (Lenis) ---------- */
  if (!reduce && (window.__lenis || window.Lenis)) {
    lenis = window.__lenis;
    if (!lenis) {   /* motion.js didn't load: run Lenis on its own loop */
      lenis = window.__lenis = new window.Lenis({ duration: 1.15, easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); }, smoothWheel: true });
      var raf = function (t) { lenis.raf(t); requestAnimationFrame(raf); };
      requestAnimationFrame(raf);
    }
    doc.addEventListener('click', function (e) {
      var a = e.target.closest('a[href^="#"]');
      if (!a) return;
      var id = a.getAttribute('href');
      var el = id.length > 1 ? doc.querySelector(id) : null;
      if (!el && id !== '#top') return;
      e.preventDefault();
      lenis.scrollTo(el || 0, { offset: id === '#top' ? 0 : -90, duration: 1.4 });
    });
    var mo = new MutationObserver(function () { doc.body.classList.contains('menu-open') ? lenis.stop() : lenis.start(); });
    mo.observe(doc.body, { attributes: true, attributeFilter: ['class'] });
  }

  /* ---------- Splash v2: real preloader -> work wall + kinetic type -> logo strike -> columns ---------- */
  var intro = doc.querySelector('[data-intro]');
  if (intro && root.classList.contains('intro-run')) {
    if (lenis) lenis.stop();
    window.scrollTo(0, 0);
    try { sessionStorage.setItem('rexer-intro', '1'); } catch (e) {}
    var q = function (s) { return intro.querySelector(s); };
    var countEl = q('[data-intro-count]'), statusEl = q('[data-intro-status]'), nEl = q('[data-intro-n]');
    var ring = q('.intro__ring-fg'), bar = q('.intro__bar'), wordEl = q('[data-word]'), logo = q('[data-intro-logo]');
    var done = false, timers = [], logoAt = 0;
    var later = function (fn, ms) { var t = setTimeout(fn, ms); timers.push(t); return t; };

    /* Build the wall from the gallery cards, so it always shows every demo */
    var slugs = [];
    doc.querySelectorAll('.style[href]').forEach(function (a) { var s = a.getAttribute('href').replace(/\/$/, ''); if (s && s.indexOf('#') < 0) slugs.push(s); });
    var small = innerWidth < 700, nCols = small ? 4 : 6, perCol = small ? 5 : 6;
    var wall = q('[data-wall]'), srcs = {};
    for (var c = 0; c < nCols; c++) {
      var col = doc.createElement('div'); col.className = 'intro__wcol';
      var set = [];
      for (var k = 0; k < perCol; k++) set.push(slugs[(c * 4 + k * 3) % slugs.length]);
      set.concat(set).forEach(function (s) {
        var im = doc.createElement('img'); im.alt = ''; im.decoding = 'async'; im.src = 'assets/shots/thumbs/' + s + '.jpg';
        srcs[im.src] = 1; col.appendChild(im);
      });
      wall.appendChild(col);
    }

    /* Real loading progress: fonts + logo + every wall thumbnail */
    var jobs = Object.keys(srcs).map(function (src) {
      return new Promise(function (res) { var i = new Image(); i.onload = i.onerror = res; i.src = src; });
    });
    var demosLoaded = 0;
    jobs.forEach(function (p) { p.then(function () { demosLoaded++; }); });
    jobs.push(new Promise(function (res) { var i = new Image(); i.onload = i.onerror = res; i.src = 'assets/rexer-logo.svg'; }));
    if (doc.fonts && doc.fonts.ready) jobs.push(doc.fonts.ready);
    var total = jobs.length, loaded = 0;
    jobs.forEach(function (p) { p.then(function () { loaded++; }); });

    var t0 = performance.now(), shown = 0, MIN = 900, MAX = 4000, ready = false;
    var statuses = [[0, 'Loading the studio'], [.3, 'Gathering 25 demos'], [.7, 'Polishing pixels'], [1, 'Ready']], lastStatus = '';
    var loop = function (now) {
      if (done) return;
      var el = now - t0;
      var target = Math.min(loaded / total, el / MIN);       // never faster than MIN, never ahead of real loading
      if (el > MAX) target = 1;                              // slow network: don't hold people hostage
      shown += (target - shown) * .2;
      if (target === 1 && shown > .985) shown = 1;
      countEl.textContent = Math.round(shown * 100);
      ring.style.strokeDashoffset = (100 - shown * 100).toFixed(2);
      bar.style.setProperty('--ip', (shown * .35).toFixed(4));
      nEl.textContent = ('0' + Math.min(25, Math.round(shown * Math.max(demosLoaded, 1) / Math.max(Object.keys(srcs).length, 1) * 25))).slice(-2);
      for (var i = statuses.length - 1; i >= 0; i--) if (shown >= statuses[i][0]) { if (lastStatus !== statuses[i][1]) { lastStatus = statuses[i][1]; statusEl.textContent = lastStatus; } break; }
      if (shown === 1 && !ready) { ready = true; nEl.textContent = '25'; intro.classList.add('s-ready'); later(stageWall, 260); }
      if (!ready || shown < 1) requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);

    /* Kinetic type: business names flicker past, speeding up then landing */
    var words = ['salons', 'cafés', 'gyms', 'hotels', 'clinics', 'bakeries', 'law firms', 'florists', 'barbers', 'builders', 'surf schools', 'music schools'];
    var gaps = [260, 190, 140, 105, 85, 75, 70, 75, 90, 115, 150, 210];
    var setWord = function (w, dur, final) {
      wordEl.classList.remove('is-in', 'is-final'); void wordEl.offsetWidth;
      if (final) { wordEl.innerHTML = 'your <em>business.</em>'; wordEl.classList.add('is-final'); }
      else { wordEl.textContent = w; wordEl.style.setProperty('--wd', dur + 'ms'); wordEl.classList.add('is-in'); }
    };
    var stageWall = function () {
      if (done) return;
      intro.classList.add('s-wall');
      var at = 480;
      words.forEach(function (w, i) { later(function () { setWord(w, Math.max(gaps[i], 90)); bar.style.setProperty('--ip', (.35 + i / words.length * .3).toFixed(4)); }, at); at += gaps[i]; });
      later(function () { setWord('', 0, true); bar.style.setProperty('--ip', .7); }, at);
      later(stageLogo, at + 820);
    };

    /* Spark burst when the slash strikes */
    var cv = q('[data-sparks]'), ctx = cv.getContext('2d');
    var dpr = Math.min(window.devicePixelRatio || 1, 2), W, H, parts = [];
    var size = function () { W = cv.width = innerWidth * dpr; H = cv.height = innerHeight * dpr; };
    size();
    var burst = function () {
      var cx = W / 2, cy = H / 2, n = small ? 80 : 160;
      for (var i = 0; i < n; i++) {
        var ang = Math.random() * Math.PI * 2, sp = (2 + Math.random() * 12) * dpr;
        if (Math.random() < .6) ang = (Math.random() < .5 ? 0.61 : 0.61 + Math.PI) + (Math.random() - .5) * .9;
        parts.push({ x: cx + (Math.random() - .5) * 60 * dpr, y: cy + (Math.random() - .5) * 60 * dpr, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - 2 * dpr,
          life: 1, decay: .011 + Math.random() * .02, w: (Math.random() * 1.6 + .6) * dpr, c: Math.random() < .25 ? '255,240,230' : (Math.random() < .5 ? '255,107,61' : '255,170,120') });
      }
    };
    var anim = function () {
      ctx.clearRect(0, 0, W, H); ctx.globalCompositeOperation = 'lighter';
      for (var i = parts.length - 1; i >= 0; i--) {
        var p = parts[i];
        p.vx *= .975; p.vy = p.vy * .975 + .16 * dpr; p.x += p.vx; p.y += p.vy; p.life -= p.decay;
        if (p.life <= 0) { parts.splice(i, 1); continue; }
        ctx.strokeStyle = 'rgba(' + p.c + ',' + p.life.toFixed(3) + ')'; ctx.lineWidth = p.w; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 2.4, p.y - p.vy * 2.4); ctx.stroke();
      }
      if (parts.length && !done) requestAnimationFrame(anim);
    };

    var stageLogo = function () {
      if (done) return;
      intro.classList.add('s-logo'); logoAt = performance.now();
      later(function () { burst(); anim(); }, 930);
      var b0 = performance.now(), bt = function (now) { var p = Math.min((now - b0) / 2100, 1); bar.style.setProperty('--ip', (.7 + p * .3).toFixed(4)); if (p < 1 && !done) requestAnimationFrame(bt); };
      requestAnimationFrame(bt);
      later(finish, 2150);
    };

    /* Exit: logo flies into the nav logo, columns open */
    var navLogo = doc.querySelector('.brand__logo');
    var finish = function () {
      if (done) return; done = true;
      timers.forEach(clearTimeout);
      bar.style.setProperty('--ip', 1);
      var canFlip = navLogo && logoAt && performance.now() - logoAt > 1150 && navLogo.getBoundingClientRect().width > 0;
      if (canFlip) {
        var a = logo.getBoundingClientRect(), b = navLogo.getBoundingClientRect();
        navLogo.style.opacity = '0';
        logo.style.animation = 'none';
        logo.style.transformOrigin = '0 0';
        logo.style.transition = 'transform 1s cubic-bezier(.6,0,.2,1)';
        requestAnimationFrame(function () {
          logo.style.transform = 'translate3d(' + (b.left - a.left).toFixed(1) + 'px,' + (b.top - a.top).toFixed(1) + 'px,0) scale(' + (b.width / a.width).toFixed(4) + ')';
        });
      } else intro.classList.add('s-noflip');
      intro.classList.add('s-out');
      root.classList.add('intro-out');
      try { window.dispatchEvent(new Event('rexer:intro-out')); } catch (e) {}
      setTimeout(function () {
        root.classList.remove('intro-run', 'intro-out');
        if (navLogo) navLogo.style.opacity = '';
        intro.remove();
        if (lenis) lenis.start();
      }, 1700);
    };
    intro.addEventListener('click', finish);
    doc.addEventListener('keydown', function k() { finish(); doc.removeEventListener('keydown', k); });
  } else if (intro) { intro.remove(); }

  /* ---------- Page transition loader: columns sweep in, "Opening <name>", then navigate ---------- */
  var pt = doc.querySelector('[data-pt]');
  if (pt) {
    var ptName = pt.querySelector('[data-pt-name]'), prefetched = {};
    var internal = function (a) {
      if (!a || a.target === '_blank' || a.hasAttribute('download')) return false;
      var h = a.getAttribute('href') || '';
      return h && h.charAt(0) !== '#' && !/^(mailto:|tel:|https?:|\/\/|javascript:)/i.test(h);
    };
    var nameFor = function (a) {
      var n = a.querySelector('.style__name') || (a.closest('.project') && a.closest('.project').querySelector('.project__name'));
      if (n) return n.textContent.trim();
      var img = a.querySelector('img[alt]');
      if (img && img.alt) return img.alt.replace(/\s+website$/i, '').replace(/\s+(boutique hotel|beauty salon|tuition centre|dental clinic).*$/i, '');
      var s = (a.getAttribute('href') || '').replace(/\/.*$/, '');
      return s.charAt(0).toUpperCase() + s.slice(1);
    };
    doc.addEventListener('pointerover', function (e) {
      var a = e.target.closest && e.target.closest('a[href]');
      if (!internal(a) || prefetched[a.href]) return;
      prefetched[a.href] = 1;
      var l = doc.createElement('link'); l.rel = 'prefetch'; l.href = a.href; doc.head.appendChild(l);
    });
    doc.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var a = e.target.closest('a[href]');
      if (!internal(a) || reduce) return;
      e.preventDefault();
      ptName.textContent = nameFor(a);
      pt.classList.add('is-on');
      setTimeout(function () { location.href = a.href; }, 1250);
    });
    window.addEventListener('pageshow', function (e) {
      if (!e.persisted) return;
      pt.classList.add('pt-reset'); pt.classList.remove('is-on');
      requestAnimationFrame(function () { requestAnimationFrame(function () { pt.classList.remove('pt-reset'); }); });
    });
  }

  /* ---------- Scroll progress + receding stacked cards ---------- */
  var prog = doc.querySelector('[data-progress]');
  var projects = Array.prototype.slice.call(doc.querySelectorAll('.project'));
  var desktop = window.matchMedia('(min-width: 901px)');
  var ticking = false;
  var onScroll = function () {
    if (ticking) return; ticking = true;
    requestAnimationFrame(function () {
      ticking = false;
      var max = doc.documentElement.scrollHeight - innerHeight;
      if (prog) prog.style.setProperty('--p', max > 0 ? (scrollY / max).toFixed(4) : 0);
      if (!desktop.matches || reduce || root.classList.contains('m3-ready')) return;
      for (var i = 0; i < projects.length - 1; i++) {
        var cur = projects[i].getBoundingClientRect(), nxt = projects[i + 1].getBoundingClientRect();
        var overlap = Math.min(Math.max((cur.bottom - nxt.top) / cur.height, 0), 1);
        projects[i].querySelector('.project__shell').style.setProperty('--s', (1 - overlap * .06).toFixed(4));
      }
    });
  };
  if (lenis) lenis.on('scroll', onScroll); else window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  if (!fine || reduce) return;

  /* ---------- Gradient hairline borders + cursor glow ---------- */
  doc.querySelectorAll('.project__shell, .style__shell, .plan, .contact__shell, .portrait, .cell, .bezel').forEach(function (el) {
    el.classList.add('spot');
    if (!el.classList.contains('bezel')) { var f = doc.createElement('span'); f.className = 'spot-fill'; el.appendChild(f); }
    el.addEventListener('pointermove', function (e) {
      var r = el.getBoundingClientRect();
      el.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      el.style.setProperty('--my', (e.clientY - r.top) + 'px');
    });
  });

  /* ---------- Hero glow follows the cursor ---------- */
  var hero = doc.querySelector('.hero');
  if (hero) hero.addEventListener('pointermove', function (e) {
    var r = hero.getBoundingClientRect();
    hero.style.setProperty('--gx', ((e.clientX - r.left) / r.width - .7) * 260 + 'px');
    hero.style.setProperty('--gy', ((e.clientY - r.top) / r.height - .2) * 200 + 'px');
  });

  /* ---------- Magnetic buttons ---------- */
  doc.querySelectorAll('.btn, .wa, .chip, .style__go').forEach(function (el) {
    el.classList.add('mag');
    var strength = el.classList.contains('wa') ? .35 : .22;
    el.addEventListener('pointermove', function (e) {
      var r = el.getBoundingClientRect();
      var x = e.clientX - (r.left + r.width / 2), y = e.clientY - (r.top + r.height / 2);
      el.style.transform = 'translate3d(' + (x * strength).toFixed(1) + 'px,' + (y * strength).toFixed(1) + 'px,0)';
      var ic = el.querySelector('.btn__icon');
      if (ic) ic.style.transform = 'translate3d(' + (x * .12).toFixed(1) + 'px,' + (y * .12).toFixed(1) + 'px,0) scale(1.08)';
    });
    el.addEventListener('pointerleave', function () {
      el.style.transform = '';
      var ic = el.querySelector('.btn__icon'); if (ic) ic.style.transform = '';
    });
  });
})();

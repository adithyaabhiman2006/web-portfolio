/* Shared site behaviour — copied into each demo folder so every site is self-contained.
   Features are opt-in through data-attributes, so unused parts simply do nothing. */
(function () {
  'use strict';
  var doc = document;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Sticky header: add .is-scrolled after a few pixels */
  var header = doc.querySelector('[data-header]');
  if (header) {
    var onScroll = function () { header.classList.toggle('is-scrolled', window.scrollY > 24); };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  /* Mobile navigation */
  var toggle = doc.querySelector('[data-nav-toggle]');
  var nav = doc.querySelector('[data-nav]');
  if (toggle && nav) {
    var setOpen = function (open) {
      toggle.setAttribute('aria-expanded', String(open));
      nav.classList.toggle('is-open', open);
      doc.body.classList.toggle('nav-open', open);
    };
    toggle.addEventListener('click', function () {
      setOpen(toggle.getAttribute('aria-expanded') !== 'true');
    });
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) setOpen(false); });
    doc.addEventListener('keydown', function (e) { if (e.key === 'Escape') setOpen(false); });
    window.addEventListener('resize', function () { if (window.innerWidth > 960) setOpen(false); });
  }

  /* Scroll reveal */
  var revealEls = doc.querySelectorAll('[data-reveal]');
  var startReveal = function () {
  if ('IntersectionObserver' in window && !reduceMotion) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { entry.target.classList.add('is-visible'); io.unobserve(entry.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('is-visible'); });
  }
  };
  /* hold reveals (incl. the hero) until the branded intro opens */
  if (doc.documentElement.classList.contains('di-run')) window.addEventListener('di:open', startReveal, { once: true });
  else startReveal();

  /* Animated counters: <span data-count="1200" data-suffix="+">0</span> */
  var counters = doc.querySelectorAll('[data-count]');
  var runCounter = function (el) {
    var target = parseFloat(el.getAttribute('data-count'));
    var suffix = el.getAttribute('data-suffix') || '';
    if (reduceMotion) { el.textContent = target.toLocaleString() + suffix; return; }
    var start = null, dur = 1600;
    var step = function (ts) {
      if (!start) start = ts;
      var p = Math.min((ts - start) / dur, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(target * eased).toLocaleString() + suffix;
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  if (counters.length && 'IntersectionObserver' in window) {
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { runCounter(entry.target); cio.unobserve(entry.target); }
      });
    }, { threshold: 0.6 });
    counters.forEach(function (el) { cio.observe(el); });
  } else { counters.forEach(runCounter); }

  /* Tabs (accessible): container [data-tabs] with [role=tab] buttons and [role=tabpanel] panels */
  doc.querySelectorAll('[data-tabs]').forEach(function (wrap) {
    var tabs = Array.prototype.slice.call(wrap.querySelectorAll('[role="tab"]'));
    var select = function (tab, focus) {
      tabs.forEach(function (t) {
        var on = t === tab;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        var panel = doc.getElementById(t.getAttribute('aria-controls'));
        if (panel) panel.hidden = !on;
      });
      if (focus) tab.focus();
    };
    tabs.forEach(function (tab, i) {
      tab.addEventListener('click', function () { select(tab); });
      tab.addEventListener('keydown', function (e) {
        var next = null;
        if (e.key === 'ArrowRight') next = tabs[(i + 1) % tabs.length];
        if (e.key === 'ArrowLeft') next = tabs[(i - 1 + tabs.length) % tabs.length];
        if (next) { e.preventDefault(); select(next, true); }
      });
    });
  });

  /* Lightbox for gallery links: <a href="large.jpg" data-lightbox><img alt="..."></a> */
  var lbLinks = Array.prototype.slice.call(doc.querySelectorAll('[data-lightbox]'));
  if (lbLinks.length) {
    var box = doc.createElement('div');
    box.className = 'lightbox';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-label', 'Image viewer');
    box.hidden = true;
    box.innerHTML =
      '<button class="lightbox__btn lightbox__close" aria-label="Close">&times;</button>' +
      '<button class="lightbox__btn lightbox__prev" aria-label="Previous image">&#8249;</button>' +
      '<img class="lightbox__img" alt="">' +
      '<button class="lightbox__btn lightbox__next" aria-label="Next image">&#8250;</button>';
    doc.body.appendChild(box);
    var img = box.querySelector('img');
    var current = 0, lastFocus = null;
    var show = function (i) {
      current = (i + lbLinks.length) % lbLinks.length;
      var link = lbLinks[current];
      img.src = link.getAttribute('href');
      var thumb = link.querySelector('img');
      img.alt = thumb ? thumb.alt : '';
    };
    var open = function (i) {
      lastFocus = doc.activeElement; show(i); box.hidden = false;
      doc.body.style.overflow = 'hidden';
      box.querySelector('.lightbox__close').focus();
    };
    var close = function () {
      box.hidden = true; doc.body.style.overflow = '';
      if (lastFocus) lastFocus.focus();
    };
    lbLinks.forEach(function (link, i) {
      link.addEventListener('click', function (e) { e.preventDefault(); open(i); });
    });
    box.querySelector('.lightbox__close').addEventListener('click', close);
    box.querySelector('.lightbox__prev').addEventListener('click', function () { show(current - 1); });
    box.querySelector('.lightbox__next').addEventListener('click', function () { show(current + 1); });
    box.addEventListener('click', function (e) { if (e.target === box) close(); });
    doc.addEventListener('keydown', function (e) {
      if (box.hidden) return;
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowRight') show(current + 1);
      if (e.key === 'ArrowLeft') show(current - 1);
    });
  }

  /* Contact forms.
     - action="/api/lead/" (default): sent as JSON to the site's own serverless endpoint, which stores it in Supabase
       and emails the owner. Includes simple spam guards (hidden honeypot field + time-to-fill).
     - action="https://formspree.io/f/<id>": sent to Formspree instead (handy when a client hosts the site somewhere else).
     - If neither works (e.g. opened from a file or a host without /api), it falls back to the visitor's email app
       (mailto:) addressed to data-mailto. */
  var loadedAt = Date.now();
  doc.querySelectorAll('form[data-contact]').forEach(function (form) {
    var status = form.querySelector('[data-form-status]');
    var say = function (msg, ok) {
      if (!status) return;
      status.textContent = msg;
      status.className = 'form-status ' + (ok ? 'is-ok' : 'is-error');
    };
    var hp = doc.createElement('input');
    hp.type = 'text'; hp.name = '_hp'; hp.tabIndex = -1; hp.autocomplete = 'off'; hp.setAttribute('aria-hidden', 'true');
    hp.style.cssText = 'position:absolute;left:-9999px;width:1px;height:1px;opacity:0';
    form.appendChild(hp);

    var mailto = function (data) {
      var lines = [];
      data.forEach(function (v, k) { if (k.charAt(0) !== '_' && v) lines.push(k.charAt(0).toUpperCase() + k.slice(1) + ': ' + v); });
      var subject = encodeURIComponent(form.getAttribute('data-subject') || 'Website enquiry');
      window.location.href = 'mailto:' + form.getAttribute('data-mailto') + '?subject=' + subject + '&body=' + encodeURIComponent(lines.join('\n'));
      say('Opening your email app… if nothing happens, email us at ' + form.getAttribute('data-mailto') + '.', true);
    };

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!form.checkValidity()) { form.reportValidity(); return; }
      var data = new FormData(form);
      if (data.get('_hp')) return;
      var action = form.getAttribute('action') || '';
      var isApi = action.indexOf('/api/') === 0;
      var isFormspree = action.indexOf('formspree.io/f/') !== -1 && action.indexOf('YOUR_FORM_ID') === -1;
      if ((!isApi && !isFormspree) || location.protocol === 'file:') { mailto(data); return; }

      var req;
      if (isApi) {
        var fields = {};
        data.forEach(function (v, k) { if (k.charAt(0) !== '_' && typeof v === 'string') fields[k] = v; });
        var site = form.getAttribute('data-site') || (location.pathname.split('/').filter(Boolean)[0] || 'site');
        req = fetch(action, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ site: site, subject: form.getAttribute('data-subject') || '', fields: fields, _hp: '', _t: loadedAt }) });
      } else {
        req = fetch(action, { method: 'POST', body: data, headers: { Accept: 'application/json' } });
      }
      var btn = form.querySelector('[type="submit"]');
      if (btn) btn.disabled = true;
      say('Sending…', true);
      req.then(function (r) {
          if (r.ok) { form.reset(); say('Thank you! Your message has been sent. We will reply shortly.', true); return; }
          if (r.status === 404 || r.status === 405 || r.status === 503) { mailto(data); return; }
          return r.json().catch(function () { return {}; }).then(function (j) {
            say(j.error || 'Sorry, something went wrong. Please try again or contact us on WhatsApp.', false);
          });
        })
        .catch(function () { say('Network error. Please try again or contact us on WhatsApp.', false); })
        .finally(function () { if (btn) btn.disabled = false; });
    });
  });

  /* Current year in footer */
  doc.querySelectorAll('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });
})();

/* ================= REXER premium layer: branded intro, progress bar, magnetic buttons ================= */
(function () {
  'use strict';
  var doc = document, root = doc.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var css = getComputedStyle(root);
  var v = function (n, d) { return (css.getPropertyValue(n) || '').trim() || d; };

  /* ---------- Branded intro (once per session per site) ---------- */
  if (root.classList.contains('di-run')) {
    try { sessionStorage.setItem('di:' + location.pathname, '1'); } catch (e) {}
    var parts = doc.title.split(/\s+[—|]\s+/);
    var name = root.getAttribute('data-di-name') || parts[0];
    var tag = root.getAttribute('data-di-tag') || parts.slice(1).join(' · ');
    var di = doc.createElement('div');
    di.className = 'di';
    di.setAttribute('aria-hidden', 'true');
    di.setAttribute('data-exit', v('--di-exit', 'curtain'));
    di.setAttribute('data-in', v('--di-in', 'rise'));
    var i = 0, html = '';
    name.split(/\s+/).forEach(function (word) {
      html += '<span class="di__w">';
      Array.prototype.forEach.call(word, function (ch) {
        html += '<span class="di__ch" style="--i:' + (i++) + '">' + ch.replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</span>';
      });
      html += '</span>';
    });
    di.innerHTML = '<div class="di__ac"></div><div class="di__bg"><div class="di__inner">' +
      '<div class="di__name" style="--n:' + i + '">' + html + '</div><span class="di__line"></span>' +
      (tag ? '<p class="di__tag"></p>' : '') + '</div><span class="di__bar"></span><span class="di__by">Website by REXER</span></div>';
    if (tag) di.querySelector('.di__tag').textContent = tag;
    doc.body.appendChild(di);
    root.classList.add('di-built');
    window.scrollTo(0, 0);

    var done = false;
    var finish = function () {
      if (done) return; done = true;
      clearTimeout(t);
      root.classList.add('di-out');
      setTimeout(function () { root.classList.remove('di-run'); window.dispatchEvent(new Event('di:open')); }, 250);
      setTimeout(function () { di.remove(); root.classList.remove('di-out'); }, 1500);
    };
    var t = setTimeout(finish, Math.min(1700 + i * 30, 2500));
    di.addEventListener('click', finish);
    doc.addEventListener('keydown', function k() { finish(); doc.removeEventListener('keydown', k); });
  }

  /* ---------- Scroll progress ---------- */
  var bar = doc.createElement('div');
  bar.className = 'di-progress';
  bar.setAttribute('aria-hidden', 'true');
  doc.body.appendChild(bar);
  var ticking = false;
  var onScroll = function () {
    if (ticking) return; ticking = true;
    requestAnimationFrame(function () {
      ticking = false;
      var max = root.scrollHeight - innerHeight;
      bar.style.setProperty('--p', max > 0 ? (scrollY / max).toFixed(4) : 0);
    });
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  if (!fine || reduce) return;

  /* ---------- Magnetic buttons (uses the `translate` property, so each site's own hover transforms still work) ---------- */
  doc.querySelectorAll('.btn, .wa-float').forEach(function (el) {
    var tx = 0, ty = 0, cx = 0, cy = 0, raf = null;
    var k = el.classList.contains('wa-float') ? .3 : .2;
    var loop = function () {
      cx += (tx - cx) * .18; cy += (ty - cy) * .18;
      el.style.translate = cx.toFixed(2) + 'px ' + cy.toFixed(2) + 'px';
      if (Math.abs(tx - cx) > .05 || Math.abs(ty - cy) > .05) raf = requestAnimationFrame(loop);
      else { raf = null; if (!tx && !ty) el.style.translate = ''; }
    };
    var go = function () { if (!raf) raf = requestAnimationFrame(loop); };
    el.addEventListener('pointermove', function (e) {
      var r = el.getBoundingClientRect();
      tx = (e.clientX - (r.left + r.width / 2)) * k;
      ty = (e.clientY - (r.top + r.height / 2)) * k;
      go();
    });
    el.addEventListener('pointerleave', function () { tx = 0; ty = 0; go(); });
  });
})();

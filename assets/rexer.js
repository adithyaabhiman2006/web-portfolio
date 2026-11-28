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

  /* Contact form: Formspree when configured, otherwise opens the visitor's email app */
  doc.querySelectorAll('form[data-contact]').forEach(function (form) {
    var status = form.querySelector('[data-form-status]');
    var say = function (msg, ok) { if (status) { status.textContent = msg; status.className = 'form-status ' + (ok ? 'is-ok' : 'is-error'); } };
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!form.checkValidity()) { form.reportValidity(); return; }
      var data = new FormData(form);
      var action = form.getAttribute('action') || '';
      var mail = form.getAttribute('data-mailto');
      if (action.indexOf('YOUR_FORM_ID') !== -1 || action.indexOf('formspree.io') === -1) {
        var lines = [];
        data.forEach(function (v, k) { if (k.charAt(0) !== '_' && v) lines.push(k.charAt(0).toUpperCase() + k.slice(1) + ': ' + v); });
        window.location.href = 'mailto:' + mail + '?subject=' + encodeURIComponent(form.getAttribute('data-subject') || 'Website enquiry') + '&body=' + encodeURIComponent(lines.join('\n'));
        say('Opening your email app. If nothing happens, email ' + mail + '.', true);
        return;
      }
      var btn = form.querySelector('[type="submit"]');
      if (btn) btn.disabled = true;
      fetch(action, { method: 'POST', body: data, headers: { Accept: 'application/json' } })
        .then(function (r) {
          if (r.ok) { form.reset(); say('Thank you. Your message is on its way and I will reply within 24 hours.', true); }
          else { say('Sorry, that did not send. Please try again or message me on WhatsApp.', false); }
        })
        .catch(function () { say('Network error. Please try again or message me on WhatsApp.', false); })
        .finally(function () { if (btn) btn.disabled = false; });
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
      cards.forEach(function (card) {
        var show = m === 'all' || card.getAttribute('data-mood').split(' ').indexOf(m) > -1;
        card.hidden = !show;
        if (show) card.classList.add('is-visible');
      });
    });
  });
})();

/* ================= Pricing: pay once / pay monthly ================= */
(function () {
  var doc = document, btns = doc.querySelectorAll('[data-bill]'), plans = doc.querySelector('[data-plans]');
  if (!btns.length || !plans) return;
  var note = doc.querySelector('[data-bill-note]'), group = btns[0].parentNode;
  var notes = {
    once: 'Prices in USD. One-time prices are yours to own; hosting can be free and a domain is about $12 a year. Local pricing in LKR on request.',
    month: 'Monthly plans run for 12 months and include hosting, your domain, small updates and backups. Then keep it for $15 a month, or own it outright.'
  };
  var set = function (mode) {
    btns.forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-bill') === mode)); });
    group.setAttribute('data-mode', mode);
    plans.querySelectorAll('[data-once]').forEach(function (el) {
      var to = +el.getAttribute('data-' + mode), from = +el.textContent || 0, t0 = performance.now();
      var step = function (now) { var p = Math.min((now - t0) / 500, 1), e = 1 - Math.pow(1 - p, 3); el.textContent = Math.round(from + (to - from) * e); if (p < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    });
    plans.querySelectorAll('[data-per]').forEach(function (el) { el.textContent = mode === 'month' ? '/mo' : ''; });
    plans.querySelectorAll('[data-was]').forEach(function (el) { el.style.visibility = mode === 'month' ? 'hidden' : ''; });
    if (note) note.textContent = notes[mode];
  };
  btns.forEach(function (b) { b.addEventListener('click', function () { set(b.getAttribute('data-bill')); }); });
})();

/* ================= Premium motion layer ================= */
(function () {
  'use strict';
  var doc = document, root = doc.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var lenis = null;

  /* ---------- Smooth scroll (Lenis) ---------- */
  if (!reduce && window.Lenis) {
    lenis = new window.Lenis({ duration: 1.15, easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); }, smoothWheel: true });
    var raf = function (t) { lenis.raf(t); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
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
      if (!desktop.matches || reduce) return;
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

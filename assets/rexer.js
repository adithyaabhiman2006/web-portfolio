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
    btn.addEventListener('click', function () { if (planSelect) planSelect.value = btn.getAttribute('data-plan'); });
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

  /* ---------- Splash intro ---------- */
  var intro = doc.querySelector('[data-intro]');
  if (intro && root.classList.contains('intro-run')) {
    if (lenis) lenis.stop();
    window.scrollTo(0, 0);
    try { sessionStorage.setItem('rexer-intro', '1'); } catch (e) {}
    var countEl = intro.querySelector('[data-intro-count]');
    var bar = intro.querySelector('.intro__bar');
    var t0 = performance.now(), DUR = 2100, done = false;
    var tick = function (now) {
      var p = Math.min((now - t0) / DUR, 1);
      var e = p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
      countEl.textContent = Math.round(e * 100);
      bar.style.setProperty('--ip', e.toFixed(4));
      if (p < 1 && !done) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);

    /* Spark burst when the slash strikes */
    var cv = intro.querySelector('[data-sparks]');
    var ctx = cv.getContext('2d');
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var W, H, parts = [];
    var size = function () { W = cv.width = innerWidth * dpr; H = cv.height = innerHeight * dpr; };
    size();
    var burst = function () {
      var cx = W / 2, cy = H / 2, n = innerWidth < 640 ? 70 : 140;
      for (var i = 0; i < n; i++) {
        var ang = Math.random() * Math.PI * 2;
        var sp = (2 + Math.random() * 11) * dpr;
        // bias sparks to fly out perpendicular to the 35deg slash
        if (Math.random() < .6) ang = (Math.random() < .5 ? 0.61 : 0.61 + Math.PI) + (Math.random() - .5) * .9;
        parts.push({ x: cx + (Math.random() - .5) * 60 * dpr, y: cy + (Math.random() - .5) * 60 * dpr, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - 2 * dpr,
          life: 1, decay: .012 + Math.random() * .022, w: (Math.random() * 1.6 + .6) * dpr, c: Math.random() < .25 ? '255,240,230' : (Math.random() < .5 ? '255,107,61' : '255,170,120') });
      }
    };
    var anim = function () {
      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'lighter';
      for (var i = parts.length - 1; i >= 0; i--) {
        var p = parts[i];
        p.vx *= .975; p.vy = p.vy * .975 + .16 * dpr; p.x += p.vx; p.y += p.vy; p.life -= p.decay;
        if (p.life <= 0) { parts.splice(i, 1); continue; }
        ctx.strokeStyle = 'rgba(' + p.c + ',' + p.life.toFixed(3) + ')';
        ctx.lineWidth = p.w; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 2.4, p.y - p.vy * 2.4); ctx.stroke();
      }
      if (parts.length && !done) requestAnimationFrame(anim);
    };
    var sparkT = setTimeout(function () { burst(); anim(); }, 1150);

    var finish = function () {
      if (done) return; done = true;
      clearTimeout(sparkT); clearTimeout(outT);
      countEl.textContent = '100'; bar.style.setProperty('--ip', 1);
      root.classList.add('intro-out');
      setTimeout(function () {
        root.classList.remove('intro-run', 'intro-out');
        intro.remove();
        if (lenis) lenis.start();
      }, 1600);
    };
    var outT = setTimeout(finish, 2650);
    intro.addEventListener('click', finish);
    doc.addEventListener('keydown', function k() { finish(); doc.removeEventListener('keydown', k); });
  } else if (intro) { intro.remove(); }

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

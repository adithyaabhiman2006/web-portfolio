/* REXER motion v3: Lenis smooth scroll + GSAP (ScrollTrigger, SplitText, Flip).
   Progressive enhancement: every feature is isolated, and if GSAP can't load the page keeps its CSS motion.
   Runs before rexer.js (script order), so it can hand elements over before the default reveals start. */
(function () {
  'use strict';
  var doc = document, root = doc.documentElement, win = window;
  win.__m3 = true;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  var G = win.gsap, ST = win.ScrollTrigger, SplitText = win.SplitText, Flip = win.Flip;
  var $ = function (s, c) { return (c || doc).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || doc).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };

  /* ---------- Smooth scroll (shared with rexer.js through window.__lenis) ---------- */
  var lenis = null;
  if (!reduce && win.Lenis) {
    lenis = new win.Lenis({ duration: 1.15, easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); }, smoothWheel: true });
    win.__lenis = lenis;
    if (G) { G.ticker.add(function (t) { lenis.raf(t * 1000); }); G.ticker.lagSmoothing(0); }
    else { var raf = function (t) { lenis.raf(t); requestAnimationFrame(raf); }; requestAnimationFrame(raf); }
  }

  var on = root.classList.contains('m3') && !root.classList.contains('m3-off') && !reduce && G && ST;
  if (!on) { if (root.classList.contains('m3')) root.classList.add('m3-off'); return; }
  G.registerPlugin(ST);
  if (SplitText) G.registerPlugin(SplitText);
  if (Flip) G.registerPlugin(Flip);
  if (lenis) lenis.on('scroll', ST.update);
  ST.config({ ignoreMobileResize: true });
  root.classList.add('m3-ready');

  /* each feature runs in its own gsap.context; if one throws, only that one is rolled back */
  var safe = function (name, fn) {
    var ctx = G.context(function () {});
    try { ctx.add(fn); } catch (e) {
      try { ctx.revert(); } catch (_) {}
      if (name === 'hero' || name === 'stack') root.classList.add('m3-off');   /* these hide content up front: hand back to the CSS */
      if (win.console) console.warn('[REXER motion] ' + name + ' off:', e);
    }
  };
  var fontsReady = (doc.fonts && doc.fonts.ready) ? Promise.race([doc.fonts.ready, new Promise(function (r) { setTimeout(r, 1500); })]) : Promise.resolve();
  var whenSeen = function (el, fn, margin) {          /* run fn once when el comes near the viewport */
    if (!('IntersectionObserver' in win)) { fn(); return; }
    var io = new IntersectionObserver(function (en) { if (en[0].isIntersecting) { io.disconnect(); fn(); } }, { rootMargin: margin || '100% 0px' });
    io.observe(el);
  };
  /* a looping demo that only plays while it is on screen */
  var playInView = function (el, tl) {
    ST.create({ trigger: el, start: 'top 98%', end: 'bottom 2%', onToggle: function (s) { if (s.isActive) tl.play(); else tl.pause(); } });
  };
  var FULL = 'assets/shots/full/';

  /* ================= Showreel: a curved 3D ribbon that drifts, reacts to scroll speed, pauses on hover ================= */
  safe('reel', function () {
    var reel = $('.reel'), track = $('.reel__track');
    if (!reel || !track) return;
    var items = $$('.reel__item', track), n = items.length, half = n / 2;
    var st = { boost: 0, bend: 1 };
    var W = 0, step = 0, setW = 1, RW = 1, x = 0, speed = 0, vel = 0, lastY = win.scrollY, hover = false, live = true;
    var small = function () { return innerWidth < 700; };
    var measure = function () {
      W = items[0].offsetWidth;
      step = W + (parseFloat(getComputedStyle(items[0]).marginRight) || 0);
      setW = Math.max(1, half * step); RW = Math.max(1, reel.clientWidth);
    };
    measure();
    win.addEventListener('resize', measure);
    reel.classList.add('is-3d');
    G.ticker.add(function (time, dt) {
      if (!live) return;
      var f = Math.min(dt || 16.7, 50) / 16.667;
      var y = win.scrollY, v = y - lastY; lastY = y;
      vel += (v - vel) * 0.15;
      var base = small() ? 0.45 : 0.6;
      var target = hover ? 0 : base + st.boost + clamp(vel * 0.3, -5, 20);
      speed += (target - speed) * (hover ? 0.09 : 0.06);
      x -= speed * f;
      if (x <= -setW) x += setW; else if (x > 0) x -= setW;
      track.style.transform = 'translate3d(' + x.toFixed(2) + 'px,0,0)';
      var c = RW / 2, ang = (small() ? 18 : 24) * st.bend, depth = (small() ? 70 : 130) * st.bend;
      for (var i = 0; i < n; i++) {
        var d = (x + i * step + W / 2 - c) / c;
        if (d < -1.7 || d > 1.7) continue;
        items[i].style.transform = 'translate3d(0,0,' + (-d * d * depth).toFixed(1) + 'px) rotateY(' + (d * ang).toFixed(2) + 'deg)';
      }
    });
    reel.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') hover = true; });
    reel.addEventListener('pointerleave', function () { hover = false; });
    /* keyboard: hold still while a card has focus, so the focus ring doesn't drift away */
    reel.addEventListener('focusin', function () { hover = true; });
    reel.addEventListener('focusout', function () { hover = false; });
    if ('IntersectionObserver' in win) new IntersectionObserver(function (en) { live = en[0].isIntersecting; }).observe(reel);
    /* entrance: spins in fast and curved, then settles into a slow drift */
    win.__reel = { spinIn: function () { st.boost = 18; st.bend = 1.7; G.to(st, { boost: 0, bend: 1, duration: 2.8, ease: 'power3.out' }); } };
    /* arriving late (the CSS hero already played): ease from flat into the curve instead of snapping */
    if (root.classList.contains('hero-css')) { st.bend = 0; G.to(st, { bend: 1, duration: 1.6, ease: 'power2.inOut' }); }
  });

  /* ================= Hero entrance: letters rise out of their words, "look big." swells ================= */
  safe('hero', function () {
    var title = $('.hero__title');
    if (!title) return;
    /* scripts arrived late and the CSS entrance already showed the hero: leave it be */
    if (root.classList.contains('hero-css')) return;
    win.__m3hero = true;   /* tells the head script's deadline that the hero is taken */
    var words = $$('.w', title), chars = [];
    words.forEach(function (w) {
      var txt = w.textContent;
      w.textContent = '';
      w.classList.add('w--split');
      Array.prototype.forEach.call(txt, function (ch) {
        var s = doc.createElement('span'); s.className = 'ch'; s.setAttribute('aria-hidden', 'true'); s.textContent = ch;
        w.appendChild(s); chars.push(s);
      });
    });
    var big = $('.nowrap', title), pill = $('.hero .pill'), row = $('.hero__row'), reel = $('.reel');
    G.set(chars, { yPercent: 150, rotate: 9, transformOrigin: '0% 100%' });
    G.set([pill, row, reel], { autoAlpha: 0 });
    title.style.visibility = 'visible';
    var played = false;
    /* letters stay split (re-joining them would nudge the kerning mid-view); only the masks come off */
    var done = function () { words.forEach(function (w) { w.classList.remove('w--split'); }); };
    var play = function (delay) {
      if (played) return; played = true;
      var tl = G.timeline({ delay: delay, defaults: { ease: 'expo.out' } });
      tl.fromTo(pill, { y: 14, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 1 }, 0)
        .to(chars, { yPercent: 0, rotate: 0, duration: 1.35, stagger: 0.022, onComplete: done }, 0.06);
      if (big) tl.to(big, { scale: 1.075, duration: 0.42, ease: 'power2.out', transformOrigin: '0% 80%' }, 1.1)
        .to(big, { scale: 1, duration: 1.2, ease: 'elastic.out(1, 0.42)' }, 1.52);
      tl.fromTo(row, { y: 26, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 1.1 }, 0.6)
        .fromTo(reel, { y: 70, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 1.6 }, 0.72);
      if (win.__reel) tl.add(win.__reel.spinIn, 0.72);
    };
    if (root.classList.contains('intro-run')) {
      win.addEventListener('rexer:intro-out', function () { play(0.5); }, { once: true });
      setTimeout(function () { play(0); }, 16000);          /* belt and braces if the splash never reports back */
    } else fontsReady.then(function () { play(0.08); });
  });

  /* ================= Hero exit: copy drifts up and fades as the work arrives ================= */
  safe('heroScroll', function () {
    var hero = $('.hero'), inner = $('.hero__inner'), gl = $('[data-hero-gl]');
    if (!hero || !inner) return;
    G.to(inner, { y: -120, autoAlpha: 0.15, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
    if (gl) G.to(gl, { yPercent: 22, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
  });

  /* ================= Headings: lines rise out of masks ================= */
  safe('headings', function () {
    if (!SplitText) return;
    /* a section head reveals as one unit by default; hand its h2 to SplitText and reveal the rest per child */
    $$('.sec-head[data-reveal], .styles__head[data-reveal], .faq__head[data-reveal]').forEach(function (head) {
      head.removeAttribute('data-reveal');
      Array.prototype.forEach.call(head.children, function (c, i) {
        if (c.classList.contains('h2')) return;
        c.setAttribute('data-reveal', '');
        c.style.setProperty('--d', (0.12 + i * 0.08).toFixed(2) + 's');
      });
    });
    var heads = $$('.work .h2, .services .h2, .process .h2, .pricing .h2, .about .h2, .faq .h2, .contact__title');
    heads.forEach(function (h) {
      h.removeAttribute('data-reveal');
      SplitText.create(h, {
        type: 'lines', mask: 'lines', linesClass: 'sl', autoSplit: true,
        onSplit: function (self) {
          return G.from(self.lines, { yPercent: 140, rotate: 2, transformOrigin: '0% 0%', duration: 1.25, stagger: 0.11, ease: 'expo.out',
            scrollTrigger: { trigger: h, start: 'top 88%', once: true } });
        }
      });
    });
  });

  /* ================= Work: stacked cards recede, and each site scrolls inside its own screen ================= */
  safe('stack', function () {
    var stack = $('.stack');
    if (!stack) return;
    var desktop = matchMedia('(min-width: 901px)');
    var parts = $$('.project', stack).map(function (p) {
      var veil = doc.createElement('span');
      veil.className = 'project__veil'; veil.setAttribute('aria-hidden', 'true');
      $('.project__core', p).appendChild(veil);
      var link = $('.link-arrow', p), slug = link ? link.getAttribute('href').replace(/\/$/, '') : '';
      var media = $('.project__media', p);
      if (media && link) {           /* the whole preview opens the site; the text link stays the keyboard route */
        media.setAttribute('data-cursor', 'Open site');
        media.addEventListener('click', function () { link.click(); });
      }
      return { el: p, shell: $('.project__shell', p), veil: veil, desk: $('.project__desk', p), phone: $('.project__phone', p), slug: slug, N: 0, H: 0, T: 0, fd: null, fp: null };
    });
    var tall = function (wrap, srcset, sizes) {
      var im = doc.createElement('img'), o = { el: im, ready: false, max: 0, wrap: wrap };
      im.className = 'full'; im.alt = ''; im.setAttribute('aria-hidden', 'true'); im.decoding = 'async';
      im.sizes = sizes; im.srcset = srcset;
      im.onload = function () { o.ready = true; o.max = Math.max(0, im.offsetHeight - wrap.clientHeight) * 0.94; im.classList.add('is-ready'); update(); };
      wrap.appendChild(im);
      return o;
    };
    var geo = function () {
      var acc = stack.getBoundingClientRect().top + win.scrollY, gap = parseFloat(getComputedStyle(stack).rowGap) || 0;
      parts.forEach(function (p) {
        p.N = acc; p.H = p.el.offsetHeight; acc += p.H + gap;
        p.T = desktop.matches ? (parseFloat(getComputedStyle(p.el).top) || 0) : 0;
        [p.fd, p.fp].forEach(function (o) { if (o && o.ready) o.max = Math.max(0, o.el.offsetHeight - o.wrap.clientHeight) * 0.94; });
      });
    };
    var update = function () {
      var S = win.scrollY, vh = innerHeight, dsk = desktop.matches;
      for (var k = 0; k < parts.length; k++) {
        var p = parts[k], nx = parts[k + 1], c = 0, q;
        if (dsk) {
          var stuck = p.N - p.T, end = nx ? nx.N - nx.T : stuck + vh * 0.7;
          if (nx) c = clamp((S - stuck) / Math.max(1, end - stuck), 0, 1);
          q = clamp((S - (p.N - vh)) / Math.max(1, end - (p.N - vh)), 0, 1);
        } else q = clamp((S - (p.N - vh)) / (vh + p.H), 0, 1);
        p.shell.style.transform = c > 0.001 ? 'scale(' + (1 - 0.055 * c).toFixed(4) + ')' : '';
        p.veil.style.opacity = (c * 0.6).toFixed(3);
        if (p.fd && p.fd.ready) p.fd.el.style.transform = 'translate3d(0,' + (-q * p.fd.max).toFixed(1) + 'px,0)';
        if (p.fp && p.fp.ready) p.fp.el.style.transform = 'translate3d(0,' + (-clamp(q * 1.15, 0, 1) * p.fp.max).toFixed(1) + 'px,0)';
      }
    };
    parts.forEach(function (p) {
      if (!p.slug) return;
      whenSeen(p.el, function () {
        if (p.desk) p.fd = tall(p.desk, FULL + p.slug + '-desk-520.jpg 520w, ' + FULL + p.slug + '-desk.jpg 960w', '(max-width: 900px) 92vw, 56vw');
        if (p.phone) p.fp = tall(p.phone, FULL + p.slug + '-phone.jpg 390w', '170px');
      }, '120% 0px');
    });
    ST.create({ trigger: stack, start: 'top bottom', end: 'bottom top', onUpdate: update, onRefresh: function () { geo(); update(); } });
    geo(); update();
  });

  /* ================= Style gallery: hover to scroll through the whole site; filters glide with Flip ================= */
  safe('gallery', function () {
    var grid = $('[data-styles]');
    if (!grid) return;
    if (fine) $$('.style[href]', grid).forEach(function (card) {
      var href = card.getAttribute('href');
      if (!href || href.charAt(0) === '#') return;
      card.setAttribute('data-cursor', 'View live');
      var slug = href.replace(/\/$/, ''), media = $('.style__media', card), full = null, ready = false, inside = false;
      var peek = function () {
        if (!ready || !inside) return;
        var shift = Math.max(0, full.offsetHeight - media.offsetHeight);
        var dur = clamp(shift / 230, 2.6, 8);
        full.style.transition = 'transform ' + dur.toFixed(2) + 's cubic-bezier(.45,.05,.3,1), opacity .4s ease';
        full.style.transform = 'translate3d(0,' + (-shift) + 'px,0)';
        card.classList.add('is-peek');
      };
      card.addEventListener('pointerenter', function () {
        inside = true;
        if (!full) {
          full = doc.createElement('img');
          full.className = 'style__full'; full.alt = ''; full.decoding = 'async';
          full.sizes = '(max-width: 1100px) 48vw, 420px';
          full.srcset = FULL + slug + '-desk-520.jpg 520w, ' + FULL + slug + '-desk.jpg 960w';
          full.onload = function () { ready = true; full.classList.add('is-ready'); peek(); };
          media.insertBefore(full, media.children[1] || null);
        } else peek();
      });
      card.addEventListener('pointerleave', function () {
        inside = false;
        card.classList.remove('is-peek');
        if (!full) return;
        full.style.transition = 'transform .9s cubic-bezier(.23,1,.32,1), opacity .4s ease';
        full.style.transform = 'translate3d(0,0,0)';
      });
    });
    if (!Flip) return;
    /* rexer.js calls this around its show/hide so the cards reflow instead of jumping */
    win.RX_flip = function (mutate) {
      var cards = $$('.style', grid);
      var state = Flip.getState(cards);
      grid.classList.add('is-flipping');
      mutate();
      Flip.from(state, {
        duration: 0.75, ease: 'power3.inOut', scale: true, absolute: true,
        onEnter: function (els) { return G.fromTo(els, { autoAlpha: 0, scale: 0.92 }, { autoAlpha: 1, scale: 1, duration: 0.6, delay: 0.15, ease: 'power3.out' }); },
        onLeave: function (els) { return G.to(els, { autoAlpha: 0, scale: 0.92, duration: 0.3, ease: 'power2.out' }); },
        onComplete: function () { grid.classList.remove('is-flipping'); ST.refresh(); }
      });
    };
  });

  /* ================= Cards arrive in waves: gallery cards and service cells rise, settle and sharpen ================= */
  safe('cascade', function () {
    /* gallery: animate the inner shell, so Flip (which moves the outer card) never fights this */
    var groups = [
      { els: $$('.styles__grid .style'), part: function (el) { return $('.style__shell', el); }, y: 70, s: 0.94 },
      { els: $$('#services .cell'), part: function (el) { return el; }, y: 56, s: 0.96 }
    ];
    groups.forEach(function (g) {
      if (!g.els.length) return;
      var parts = g.els.map(function (el) { el.removeAttribute('data-reveal'); return g.part(el); }).filter(Boolean);
      G.set(parts, { autoAlpha: 0, y: g.y, scale: g.s, transformOrigin: '50% 100%' });
      ST.batch(parts, {
        start: 'top 94%', once: true, interval: 0.1, batchMax: 4,
        onEnter: function (batch) {
          G.to(batch, { autoAlpha: 1, y: 0, scale: 1, duration: 1.2, ease: 'expo.out', stagger: 0.09, clearProps: 'transform,opacity,visibility' });
        }
      });
    });
  });

  /* ================= Contact: the card grows into place as you reach it ================= */
  safe('contactCard', function () {
    var shell = $('.contact__shell');
    if (!shell) return;
    shell.removeAttribute('data-reveal');
    G.fromTo(shell, { scale: 0.9, y: 90, transformOrigin: '50% 0%' }, {
      scale: 1, y: 0, ease: 'none',
      scrollTrigger: { trigger: shell, start: 'top bottom', end: 'top 32%', scrub: 0.8 }
    });
  });

  /* ================= Cursor label: a small pill that names what a click will do ================= */
  if (fine) safe('cursor', function () {
    var cur = doc.createElement('div');
    cur.className = 'cursor'; cur.setAttribute('aria-hidden', 'true');
    cur.innerHTML = '<span class="cursor__in"><span>Open</span><i class="ph-light ph-arrow-up-right"></i></span>';
    doc.body.appendChild(cur);
    var label = cur.firstChild.firstChild, shown = false, lx = -100, ly = -100, ticking = false;
    var xTo = G.quickTo(cur, 'x', { duration: 0.5, ease: 'power3' }), yTo = G.quickTo(cur, 'y', { duration: 0.5, ease: 'power3' });
    G.set(cur, { x: lx, y: ly });
    $$('.reel__item').forEach(function (a) { a.setAttribute('data-cursor', 'Open'); });
    var check = function (target) {
      var t = target && target.closest ? target.closest('[data-cursor]') : null;
      if (t) {
        var l = t.getAttribute('data-cursor');
        if (label.textContent !== l) label.textContent = l;
        if (!shown) { shown = true; cur.classList.add('is-on'); }
      } else if (shown) { shown = false; cur.classList.remove('is-on'); }
    };
    doc.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      lx = e.clientX; ly = e.clientY; xTo(lx); yTo(ly); check(e.target);
    }, { passive: true });
    doc.documentElement.addEventListener('pointerleave', function () { shown = false; cur.classList.remove('is-on'); });
    /* content moves under a still mouse while scrolling: re-check what's underneath */
    win.addEventListener('scroll', function () {
      if (ticking || lx < 0) return; ticking = true;
      requestAnimationFrame(function () { ticking = false; check(doc.elementFromPoint(lx, ly)); });
    }, { passive: true });
    doc.addEventListener('mousedown', function () { cur.classList.add('is-down'); });
    doc.addEventListener('mouseup', function () { cur.classList.remove('is-down'); });
  });

  /* ================= Nav: a pill that slides to the hovered or current section; tucks away while reading ================= */
  safe('nav', function () {
    var nav = $('[data-nav]'), box = $('.nav__links');
    if (!nav || !box) return;
    var links = $$('a', box), ind = doc.createElement('span'), active = null, hovering = null;
    ind.className = 'nav__ind'; ind.setAttribute('aria-hidden', 'true');
    box.insertBefore(ind, box.firstChild);
    var moveTo = function (a) {
      if (!a || !a.offsetWidth) { ind.style.opacity = '0'; return; }
      var fresh = ind.style.opacity !== '1';   /* appearing: jump into place, then only fade */
      if (fresh) ind.style.transition = 'opacity .3s ease';
      ind.style.width = a.offsetWidth + 'px';
      ind.style.transform = 'translate3d(' + a.offsetLeft + 'px,0,0)';
      if (fresh) { void ind.offsetWidth; ind.style.transition = ''; }
      ind.style.opacity = '1';
    };
    links.forEach(function (a) {
      a.addEventListener('pointerenter', function () { hovering = a; moveTo(a); });
      a.addEventListener('focus', function () { moveTo(a); });
      a.addEventListener('blur', function () { moveTo(hovering || active); });
      var sec = $(a.getAttribute('href'));
      if (!sec) return;
      ST.create({
        trigger: sec, start: 'top 45%', end: 'bottom 45%',
        onToggle: function (s) {
          if (s.isActive) active = a; else if (active === a) active = null;
          links.forEach(function (l) { l.classList.toggle('is-active', l === active); });
          if (!hovering) moveTo(active);
        }
      });
    });
    box.addEventListener('pointerleave', function () { hovering = null; moveTo(active); });
    win.addEventListener('resize', function () { moveTo(hovering || active); });
    /* hide after a deliberate scroll down, back on any scroll up */
    var hidden = false, acc = 0, lastY = win.scrollY;
    ST.create({
      start: 0, end: 'max',
      onUpdate: function () {
        if (ST.isRefreshing) return;     /* a refresh re-measures from the top: not a real scroll */
        var y = win.scrollY, dy = y - lastY; lastY = y;
        if (!dy) return;
        acc = (dy > 0) === (acc > 0) ? acc + dy : dy;
        var want = hidden;
        if (y < innerHeight * 0.8 || doc.body.classList.contains('menu-open')) want = false;
        else if (acc > 90) want = true;
        else if (acc < -30) want = false;
        if (nav.contains(doc.activeElement)) want = false;
        if (want !== hidden) { hidden = want; nav.classList.toggle('is-hidden', hidden); }
      }
    });
    nav.addEventListener('focusin', function () { if (hidden) { hidden = false; nav.classList.remove('is-hidden'); } });
  });

  /* ================= Services: phones fan out, live screens, chat, search and code demos ================= */
  safe('phones', function () {
    var cell = $('.cell--phones');
    if (!cell) return;
    var ph = $$('.phones__ph', cell);
    if (ph.length === 3) {
      G.from(ph, {
        xPercent: function (i) { return [62, 0, -62][i]; }, yPercent: function (i) { return [10, 16, 10][i]; },
        rotation: function (i) { return [9, 0, -9][i]; }, ease: 'none',
        scrollTrigger: { trigger: cell, start: 'top 92%', end: 'center 52%', scrub: 0.8 }
      });
    }
    whenSeen(cell, function () {
      ph.forEach(function (frame) {
        var base = $('img', frame), m = base && /shots\/([a-z]+)-phone\.jpg/.exec(base.getAttribute('src'));
        if (!m) return;
        var im = doc.createElement('img');
        im.className = 'full'; im.alt = ''; im.decoding = 'async';
        im.onload = function () {
          frame.style.setProperty('--sh', -Math.max(0, im.offsetHeight - frame.clientHeight) + 'px');
          im.classList.add('is-ready');
        };
        im.src = FULL + m[1] + '-phone.jpg';
        frame.appendChild(im);
      });
    });
    ST.create({ trigger: cell, start: 'top bottom', end: 'bottom top', toggleClass: { targets: cell, className: 'is-live' } });
  });

  safe('chat', function () {
    var chat = $('[data-chat]');
    if (!chat) return;
    var a = $('.chat__b--in', chat), t = $('.chat__t', chat), b = $('.chat__b--out', chat), ok = $('.chat__ok', chat);
    var tl = G.timeline({ repeat: -1, repeatDelay: 1.2, paused: true, defaults: { ease: 'power3.out' } });
    tl.set([a, t, b], { autoAlpha: 0 })
      .fromTo(a, { autoAlpha: 0, y: 12, scale: 0.96 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.55 }, 0.35)
      .fromTo(t, { autoAlpha: 0, y: 8, scale: 0.9 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.35 }, 1.2)
      .to(t, { autoAlpha: 0, scale: 0.9, duration: 0.2, ease: 'power2.out' }, 2.7)
      .fromTo(b, { autoAlpha: 0, y: 12, scale: 0.96 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.55 }, 2.75)
      .fromTo(ok, { autoAlpha: 0, scale: 0.5 }, { autoAlpha: 1, scale: 1, duration: 0.6, ease: 'back.out(2.4)' }, 3.2)
      .to([a, b], { autoAlpha: 0, y: -8, duration: 0.45, ease: 'power2.out' }, 7);
    G.set([a, t, b], { autoAlpha: 0 });
    playInView(chat, tl);
  });

  safe('serp', function () {
    var box = $('[data-serp]');
    if (!box) return;
    var q = $('.serp__q', box), hit = $('.serp__hit', box), text = q.getAttribute('data-q') || q.textContent, o = { n: 0 };
    var type = function () { q.textContent = text.slice(0, Math.round(o.n)); };
    var tl = G.timeline({ repeat: -1, repeatDelay: 1, paused: true });
    tl.set(o, { n: 0, onComplete: type }).set(hit, { autoAlpha: 0, y: 10 })
      .to(o, { n: text.length, duration: text.length * 0.07, ease: 'none', onUpdate: type }, 0.4)
      .to(hit, { autoAlpha: 1, y: 0, duration: 0.7, ease: 'power3.out' }, '+=0.35')
      .to(hit, { autoAlpha: 0, y: -6, duration: 0.4, ease: 'power2.out' }, '+=3.4')
      .to(o, { n: 0, duration: 0.5, ease: 'power1.out', onUpdate: type }, '<');
    o.n = 0; type(); G.set(hit, { autoAlpha: 0 });
    playInView(box, tl);
  });

  safe('code', function () {
    var el = $('[data-code]');
    if (!el) return;
    /* tokens: [class, text]; '\n' breaks lines */
    var toks = [
      ['p', '<'], ['t', 'section'], ['a', ' class'], ['p', '='], ['s', '"hero"'], ['p', '>'], ['n', '\n'],
      ['x', '  '], ['p', '<'], ['t', 'h1'], ['p', '>'], ['x', 'Fresh bread, baked daily.'], ['p', '</'], ['t', 'h1'], ['p', '>'], ['n', '\n'],
      ['x', '  '], ['p', '<'], ['t', 'a'], ['a', ' href'], ['p', '='], ['s', '"wa.me/…"'], ['p', '>'], ['n', '\n'],
      ['x', '    Order on WhatsApp'], ['n', '\n'],
      ['x', '  '], ['p', '</'], ['t', 'a'], ['p', '>'], ['n', '\n'],
      ['p', '</'], ['t', 'section'], ['p', '>']
    ];
    var total = toks.reduce(function (s, t) { return s + t[1].length; }, 0);
    var esc = function (s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); };
    var render = function (n) {
      var out = '', left = n;
      for (var i = 0; i < toks.length && left > 0; i++) {
        var s = toks[i][1].slice(0, left); left -= s.length;
        out += toks[i][0] === 'n' ? '\n' : '<span class="k-' + toks[i][0] + '">' + esc(s) + '</span>';
      }
      el.innerHTML = out + '<span class="code__caret"></span>';
    };
    var o = { n: 0 }, shown = -1;
    var tick = function () { var k = Math.round(o.n); if (k !== shown) { shown = k; render(k); } };   /* rebuild only when a character lands */
    var tl = G.timeline({ repeat: -1, repeatDelay: 0.6, paused: true });
    tl.to(o, { n: total, duration: total / 30, ease: 'none', onUpdate: tick }, 0.3)
      .to(el, { autoAlpha: 0, duration: 0.4, ease: 'power2.out' }, '+=2.6')
      .call(function () { o.n = 0; shown = 0; render(0); })
      .set(el, { autoAlpha: 1 });
    render(0);
    playInView(el, tl);
  });

  safe('imageCell', function () {
    var cell = $('.cell--image'), img = cell && $('img', cell);
    if (!img) return;
    G.fromTo(img, { scale: 1.18, yPercent: -5 }, { scale: 1.02, yPercent: 4, ease: 'none', scrollTrigger: { trigger: cell, start: 'top bottom', end: 'bottom top', scrub: true } });
  });

  /* ================= Process: one rail fills as you read, each step lights up when reached ================= */
  safe('rail', function () {
    var wrap = $('.steps-wrap'), fill = $('.rail__fill');
    if (!wrap || !fill) return;
    var steps = $$('.step', wrap), at = [];
    var measure = function () { var w = wrap.offsetWidth || 1; at = steps.map(function (s) { return s.offsetLeft / w + 0.004; }); };
    G.matchMedia().add('(min-width: 1101px)', function () {
      measure();
      G.fromTo(fill, { scaleX: 0 }, {
        scaleX: 1, ease: 'none',
        /* the dots follow the (smoothed) fill itself, not the raw scroll position */
        onUpdate: function () { var p = this.progress(); steps.forEach(function (st, i) { st.classList.toggle('is-on', p >= at[i]); }); },
        scrollTrigger: { trigger: wrap, start: 'top 80%', end: 'bottom 58%', scrub: 0.6, onRefresh: measure }
      });
      return function () { steps.forEach(function (st) { st.classList.remove('is-on'); }); };
    });
  });

  /* ================= Pricing: the plans deal in with a little depth ================= */
  safe('plans', function () {
    var plans = $$('.plans .plan');
    if (!plans.length) return;
    plans.forEach(function (p) { p.removeAttribute('data-reveal'); });
    G.matchMedia().add('(min-width: 901px)', function () {
      G.from(plans, { y: 90, rotationX: 14, autoAlpha: 0, transformPerspective: 1200, transformOrigin: '50% 100%', duration: 1.3, ease: 'expo.out',
        stagger: { each: 0.1, from: 'center' }, clearProps: 'transform,opacity,visibility',
        scrollTrigger: { trigger: '.plans', start: 'top 82%', once: true } });
    });
    G.matchMedia().add('(max-width: 900px)', function () {
      plans.forEach(function (p) {
        G.from(p, { y: 50, autoAlpha: 0, duration: 1.1, ease: 'expo.out', clearProps: 'transform,opacity,visibility', scrollTrigger: { trigger: p, start: 'top 88%', once: true } });
      });
    });
  });

  /* ================= About: the logo is brushed on, the numbers count up ================= */
  safe('about', function () {
    var card = $('.portrait'), logo = card && $('.portrait__logo', card);
    if (logo) {
      /* wrap the logo so the light edge and the shine share its box */
      var mark = doc.createElement('span'), shine = doc.createElement('span'), edge = doc.createElement('span');
      mark.className = 'portrait__mark'; shine.className = 'portrait__shine'; edge.className = 'portrait__edge';
      shine.setAttribute('aria-hidden', 'true'); edge.setAttribute('aria-hidden', 'true');
      logo.parentNode.insertBefore(mark, logo);
      mark.appendChild(logo); mark.appendChild(shine); mark.appendChild(edge);
      var travel = function () { return mark.offsetWidth * 1.04; };   /* the wipe ends at -4%, so the edge rides to 104% */
      G.set(logo, { clipPath: 'inset(-12% 100% -12% 0%)' });
      G.set(edge, { skewX: -20, x: 0, autoAlpha: 0 });
      G.timeline({ scrollTrigger: { trigger: card, start: 'top 72%', once: true } })
        .to(logo, { clipPath: 'inset(-12% -4% -12% 0%)', duration: 1.2, ease: 'expo.inOut' }, 0)
        .set(edge, { autoAlpha: 1 }, 0)
        .to(edge, { x: travel, duration: 1.2, ease: 'expo.inOut' }, 0)
        .to(edge, { autoAlpha: 0, duration: 0.35, ease: 'power2.out' }, 1.0)
        .to(mark, { scale: 1.035, duration: 0.3, ease: 'power2.out', yoyo: true, repeat: 1 }, 1.02)
        .fromTo(shine, { autoAlpha: 1, backgroundPosition: '150% 0' }, { backgroundPosition: '-60% 0', duration: 1.3, ease: 'power2.inOut' }, 1.0)
        .to(shine, { autoAlpha: 0, duration: 0.3 }, 2.1);
      if (fine) {
        var xTo = G.quickTo(mark, 'x', { duration: 0.8, ease: 'power3' }), yTo = G.quickTo(mark, 'y', { duration: 0.8, ease: 'power3' });
        card.addEventListener('pointermove', function (e) {
          var r = card.getBoundingClientRect();
          xTo(((e.clientX - r.left) / r.width - 0.5) * -22); yTo(((e.clientY - r.top) / r.height - 0.5) * -16);
        });
        card.addEventListener('pointerleave', function () { xTo(0); yTo(0); });
      }
    }
    $$('[data-count]').forEach(function (el) {
      var to = +el.getAttribute('data-count'), from = +(el.getAttribute('data-from') || 0),
          pre = el.getAttribute('data-prefix') || '', suf = el.getAttribute('data-suffix') || '', o = { v: from };
      /* screen readers keep the real figure; only the visible copy ticks */
      var real = doc.createElement('span'), shown = doc.createElement('span');
      real.className = 'visually-hidden'; real.textContent = el.textContent;
      shown.setAttribute('aria-hidden', 'true'); shown.textContent = pre + from + suf;
      el.textContent = ''; el.appendChild(real); el.appendChild(shown);
      G.to(o, { v: to, duration: 1.8, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 92%', once: true },
        onUpdate: function () { shown.textContent = pre + Math.round(o.v) + suf; } });
    });
  });

  /* ================= FAQ: answers open and close with real height, not a jump ================= */
  safe('faq', function () {
    $$('.qa').forEach(function (d) {
      var s = $('summary', d), a = $('.qa__a', d), anim = null;
      if (!s || !a || !a.animate) return;
      var ease = 'cubic-bezier(.23,1,.32,1)';
      s.addEventListener('click', function (e) {
        e.preventDefault();
        if (anim) { anim.cancel(); anim = null; }
        if (d.open) {
          var h0 = a.offsetHeight;
          d.classList.add('is-closing');
          anim = a.animate([{ height: h0 + 'px', opacity: 1 }, { height: '0px', opacity: 0 }], { duration: 300, easing: ease });
          anim.onfinish = function () { anim = null; d.open = false; d.classList.remove('is-closing'); ST.refresh(); };
        } else {
          d.open = true;
          var h1 = a.offsetHeight;
          anim = a.animate([{ height: '0px', opacity: 0 }, { height: h1 + 'px', opacity: 1 }], { duration: 460, easing: ease });
          anim.onfinish = function () { anim = null; ST.refresh(); };
        }
      });
    });
  });

  /* ================= Footer: the REXER mark is brushed across as you reach the end ================= */
  safe('foot', function () {
    var word = $('.foot__word'), mark = word && $('.foot__mark', word), img = mark && $('img', mark), glint = mark && $('.foot__glint', mark);
    if (!img) return;
    /* drawn by the last stretch of scroll; it always completes because the end is the bottom of the page */
    var tl = G.timeline({ scrollTrigger: { trigger: word, start: 'top 98%', end: 'max', scrub: 0.6, invalidateOnRefresh: true } });
    tl.fromTo(img, { clipPath: 'inset(-6% 100% -6% 0%)' }, { clipPath: 'inset(-6% 0% -6% 0%)', ease: 'none', duration: 1 }, 0);
    if (glint) tl.fromTo(glint, { x: 0, autoAlpha: 1 }, { x: function () { return mark.offsetWidth; }, ease: 'none', duration: 1 }, 0)
      .to(glint, { autoAlpha: 0, duration: 0.06, ease: 'none' }, 0.94);
  });

  /* fonts and late images change heights: re-measure once everything has settled */
  fontsReady.then(function () { ST.refresh(); });
  win.addEventListener('load', function () { ST.refresh(); });
  /* anything that changes the page height later (a web font swapping in after load, an answer opening, a filter)
     would leave every trigger below it out of step: re-measure once the change settles */
  if ('ResizeObserver' in win) {
    var bodyH = doc.body.offsetHeight, vw = innerWidth, vh = innerHeight, rt = 0;
    new ResizeObserver(function () {
      var h = doc.body.offsetHeight;
      if (Math.abs(h - bodyH) < 2) return;
      bodyH = h;
      if (innerWidth !== vw || innerHeight !== vh) { vw = innerWidth; vh = innerHeight; return; }   /* window resizes: ScrollTrigger already handles those */
      clearTimeout(rt);
      rt = setTimeout(function () { ST.refresh(); }, 220);
    }).observe(doc.body);
  }
})();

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

(function () {
  'use strict';

  var CLINIC_MOBILE = '+639153905546';
  var CLINIC_EMAIL = 'metrosmiledentalclinic@gmail.com';

  document.getElementById('year').textContent = new Date().getFullYear();

  /* Sticky header shadow */
  var header = document.querySelector('.site-header');
  var onScroll = function () { header.classList.toggle('scrolled', window.scrollY > 8); };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* Mobile menu */
  var toggle = document.getElementById('menuToggle');
  var nav = document.getElementById('nav');
  function setMenu(open) {
    nav.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.querySelector('.sr-only').textContent = open ? 'Close menu' : 'Open menu';
  }
  toggle.addEventListener('click', function () { setMenu(!nav.classList.contains('open')); });
  nav.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); toggle.focus(); }
  });

  /* Active nav link */
  var links = Array.prototype.slice.call(document.querySelectorAll('.nav ul a'));
  var sections = links.map(function (a) { return document.querySelector(a.getAttribute('href')); });
  if ('IntersectionObserver' in window) {
    var navObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var i = sections.indexOf(en.target);
        links.forEach(function (l, j) { l.classList.toggle('active', i === j); });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach(function (s) { if (s) navObs.observe(s); });

    /* Scroll reveal */
    var revObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); revObs.unobserve(en.target); }
      });
    }, { threshold: 0.12 });
    document.querySelectorAll('.reveal').forEach(function (el) { revObs.observe(el); });
  } else {
    document.querySelectorAll('.reveal').forEach(function (el) { el.classList.add('in'); });
  }

  /* Open / closed status (Manila time, Mon to Sat 10:00 to 18:00) */
  var status = document.getElementById('status');
  function manilaNow() {
    var parts = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Manila', weekday: 'short', hour: 'numeric', minute: 'numeric', hour12: false }).formatToParts(new Date());
    var o = {};
    parts.forEach(function (p) { o[p.type] = p.value; });
    return { day: o.weekday, mins: (parseInt(o.hour, 10) % 24) * 60 + parseInt(o.minute, 10) };
  }
  function updateStatus() {
    try {
      var n = manilaNow();
      var open = n.day !== 'Sun' && n.mins >= 600 && n.mins < 1080;
      status.textContent = open ? 'Open now' : 'Closed now';
      status.style.color = open ? '#2f6b3a' : '';
    } catch (err) { status.textContent = ''; }
  }
  updateStatus();
  setInterval(updateStatus, 60000);

  /* Services tabs (vertical on desktop, horizontal chips on mobile) */
  var tabs = Array.prototype.slice.call(document.querySelectorAll('.svc-list [role="tab"]'));
  function selectTab(tab, focus) {
    tabs.forEach(function (t) {
      var on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
    });
    if (focus) tab.focus();
    if (window.matchMedia('(max-width: 900px)').matches) {
      tab.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
    }
  }
  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { selectTab(t); });
    t.addEventListener('keydown', function (e) {
      var next = null;
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') next = tabs[(i + 1) % tabs.length];
      else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') next = tabs[(i - 1 + tabs.length) % tabs.length];
      else if (e.key === 'Home') next = tabs[0];
      else if (e.key === 'End') next = tabs[tabs.length - 1];
      if (next) { e.preventDefault(); selectTab(next, true); }
    });
  });

  /* Gallery lightbox */
  var items = Array.prototype.slice.call(document.querySelectorAll('.g-item'));
  var lb = document.getElementById('lightbox');
  var lbImg = lb.querySelector('img');
  var current = 0;
  var lastFocus = null;
  function show(i) {
    current = (i + items.length) % items.length;
    var src = items[current].querySelector('img');
    lbImg.src = items[current].dataset.full;
    lbImg.alt = src.alt;
  }
  function openLb(i) {
    lastFocus = document.activeElement;
    show(i);
    lb.hidden = false;
    document.body.style.overflow = 'hidden';
    lb.querySelector('.lb-close').focus();
  }
  function closeLb() {
    lb.hidden = true;
    document.body.style.overflow = '';
    if (lastFocus) lastFocus.focus();
  }
  items.forEach(function (b, i) { b.addEventListener('click', function () { openLb(i); }); });
  lb.querySelector('.lb-close').addEventListener('click', closeLb);
  lb.querySelector('.lb-prev').addEventListener('click', function () { show(current - 1); });
  lb.querySelector('.lb-next').addEventListener('click', function () { show(current + 1); });
  lb.addEventListener('click', function (e) { if (e.target === lb) closeLb(); });
  document.addEventListener('keydown', function (e) {
    if (lb.hidden) return;
    if (e.key === 'Escape') closeLb();
    else if (e.key === 'ArrowRight') show(current + 1);
    else if (e.key === 'ArrowLeft') show(current - 1);
    else if (e.key === 'Tab') {
      var f = Array.prototype.slice.call(lb.querySelectorAll('button'));
      var idx = f.indexOf(document.activeElement);
      e.preventDefault();
      f[(idx + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
    }
  });

  /* Appointment request form */
  var form = document.getElementById('bookingForm');
  var formStatus = document.getElementById('formStatus');
  var dateInput = document.getElementById('f-date');
  var today = new Date();
  var iso = function (d) { return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
  dateInput.min = iso(today);
  var via = 'sms';
  form.querySelectorAll('[data-via]').forEach(function (b) {
    b.addEventListener('click', function () { via = b.dataset.via; });
  });

  function setErr(id, msg) {
    var input = document.getElementById('f-' + id);
    var err = document.getElementById('e-' + id);
    err.textContent = msg || '';
    input.classList.toggle('invalid', !!msg);
    if (msg) input.setAttribute('aria-describedby', 'e-' + id); else input.removeAttribute('aria-describedby');
    return !msg;
  }

  function validate() {
    var ok = true;
    var name = form.elements.name.value.trim();
    var phone = form.phone.value.replace(/[\s\-()]/g, '');
    ok = setErr('name', name.length < 2 ? 'Please enter your full name.' : '') && ok;
    ok = setErr('phone', /^(\+?63|0)9\d{9}$/.test(phone) ? '' : 'Enter a PH mobile number, e.g. 0915 390 5546.') && ok;
    ok = setErr('service', form.service.value ? '' : 'Please choose a service.') && ok;
    var dErr = '';
    if (!form.date.value) dErr = 'Please choose a date.';
    else {
      var d = new Date(form.date.value + 'T00:00:00');
      if (form.date.value < iso(today)) dErr = 'Please choose today or a later date.';
      else if (d.getDay() === 0) dErr = 'The clinic is closed on Sundays. Please pick Monday to Saturday.';
    }
    ok = setErr('date', dErr) && ok;
    ok = setErr('time', form.time.value ? '' : 'Please choose a time.') && ok;
    return ok;
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    formStatus.className = 'form-status';
    if (!validate()) {
      formStatus.textContent = 'Please check the highlighted fields.';
      formStatus.classList.add('bad');
      var first = form.querySelector('.invalid');
      if (first) first.focus();
      return;
    }
    var dateLabel = new Date(form.date.value + 'T00:00:00').toLocaleDateString('en-PH', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
    var lines = [
      'Hi MetroSmile Dental! I would like to request an appointment.',
      'Name: ' + form.elements.name.value.trim(),
      'Mobile: ' + form.phone.value.trim(),
      'Service: ' + form.service.value,
      'Preferred date: ' + dateLabel,
      'Preferred time: ' + form.time.value
    ];
    if (form.message.value.trim()) lines.push('Notes: ' + form.message.value.trim());
    var body = lines.join('\n');
    var url;
    if (via === 'email') {
      url = 'mailto:' + CLINIC_EMAIL + '?subject=' + encodeURIComponent('Appointment request: ' + form.service.value) + '&body=' + encodeURIComponent(body);
    } else {
      var sep = /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent) ? '&' : '?';
      url = 'sms:' + CLINIC_MOBILE + sep + 'body=' + encodeURIComponent(body);
    }
    window.location.href = url;
    formStatus.textContent = (via === 'email' ? 'Your email app should open' : 'Your messaging app should open') +
      ' with the request filled in. Press send there to reach the clinic. If nothing opened, call or text 0915 390 5546.';
    formStatus.classList.add('ok');
  });

  form.querySelectorAll('input, select').forEach(function (el) {
    el.addEventListener('input', function () {
      if (el.classList.contains('invalid')) { el.classList.remove('invalid'); var err = document.getElementById('e-' + el.id.slice(2)); if (err) err.textContent = ''; }
    });
  });
})();

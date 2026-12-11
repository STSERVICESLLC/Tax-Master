/* Tax Master · webinar page behaviour (/webinar/ and /he/webinar/). Loaded in <head> right after webinar.config.js.
   1. Before first paint: picks the event (?event, ?partner or the default), works out its lifecycle state and sets
      <html data-event="open|closed|live|completed|cancelled"> so CSS shows only that state's copy.
   2. On DOMContentLoaded (after the shared main-page script tax-season.js has run): removes the other states' copy,
      writes the localized date/time/language/partner, points every Register button at the configured registration
      link (never into the quote onboarding) and keeps attribution parameters on the language switch.
   The January 31 enrollment state is handled separately by tax-season.js (data-when / data-campaign). */
(function () {
  'use strict';
  var root = document.documentElement;
  var lang = root.lang === 'en' ? 'en' : 'he';
  var selfSrc = (document.currentScript && document.currentScript.src) || '';
  var W = window.TM_WEBINARS || { events: {}, partners: {} };
  var events = W.events || {}, partners = W.partners || {};
  var params; try { params = new URLSearchParams(location.search); } catch (e) { params = null; }
  var get = function (k) { return params ? params.get(k) : null; };
  var slug = function (s) { return typeof s === 'string' && /^[a-z0-9][a-z0-9-]{0,48}$/.test(s) ? s : ''; };
  var reviewClock = !/(^|\.)taxmasterglobal\.(com|co|net)$/i.test(location.hostname);
  var now = (function () {
    var q = reviewClock && get('webinarNow'), t = q ? Date.parse(q) : NaN;
    return isNaN(t) ? Date.now() : t;
  })();

  /* ---- time helpers: wall-clock time in an IANA zone -> epoch ms ---- */
  var validZone = function (tz) { try { new Intl.DateTimeFormat('en-US', { timeZone: tz }); return !!tz; } catch (e) { return false; } };
  var offsetAt = function (ms, tz) {
    var p = {}; new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' })
      .formatToParts(new Date(ms)).forEach(function (x) { p[x.type] = x.value; });
    return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute, +p.second) - ms;
  };
  var zoned = function (date, time, tz) {
    var d = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date || ''), t = /^(\d{1,2}):(\d{2})$/.exec(time || '');
    if (!d || !t || !validZone(tz)) return NaN;
    var guess = Date.UTC(+d[1], +d[2] - 1, +d[3], +t[1], +t[2]);
    var ms = guess - offsetAt(guess, tz);
    return guess - offsetAt(ms, tz); /* second pass settles DST edges */
  };

  /* ---- 1. which event ---- */
  var startOf = function (ev) { return zoned(ev.date, ev.startTime, ev.timeZone); };
  var endOf = function (ev) {
    var s = startOf(ev);
    if (!isNaN(s)) return s + Math.max(30, +ev.liveWindowMinutes || 120) * 60000;
    var d = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ev.date || '');
    return d ? Date.UTC(+d[1], +d[2] - 1, +d[3] + 1, 12) : NaN; /* date only: over once that day has ended everywhere */
  };
  var partnerSlug = slug(get('partner'));
  var eventId = slug(get('event'));
  if (!events[eventId]) {
    eventId = '';
    if (partnerSlug) {
      var mine = Object.keys(events).filter(function (id) { return events[id].partner === partnerSlug; })
        .sort(function (a, b) { return (events[a].date || '').localeCompare(events[b].date || ''); });
      eventId = mine.filter(function (id) { return !(endOf(events[id]) <= now); })[0] || mine[mine.length - 1] || '';
    }
    if (!eventId) eventId = events[W.defaultEvent] ? W.defaultEvent : Object.keys(events)[0] || '';
  }
  var ev = events[eventId] || {};
  var partner = ev.partner && partners[ev.partner] ? partners[ev.partner] : null;

  /* ---- 2. lifecycle state (independent of the January 31 enrollment state) ---- */
  var STATES = ['open', 'closed', 'live', 'completed', 'cancelled'];
  var start = startOf(ev), end = endOf(ev);
  var closes = Date.parse(ev.registrationClosesAt || '');
  if (isNaN(closes)) closes = start;
  var state;
  if (STATES.indexOf(ev.status) >= 0) state = ev.status;
  else if (!isNaN(end) && now >= end) state = 'completed';
  else if (!isNaN(start) && now >= start) state = 'live';
  else if (!isNaN(closes) && now >= closes) state = 'closed';
  else state = 'open';
  var httpsUrl = function (u) { try { var x = new URL(u); return x.protocol === 'https:' ? x : null; } catch (e) { return null; } };
  var replay = state === 'completed' ? httpsUrl(ev.replayUrl || '') : null;
  root.dataset.event = state;
  root.dataset.replay = replay ? 'yes' : 'no';
  /* language/partner known before first paint: put the time row on its own line now, so the hero never shifts */
  if (ev.spokenLanguage || partner) root.dataset.evWide = '1';
  window.TM_WEBINAR = { id: eventId, state: state, partner: partner ? ev.partner : '', start: start };

  /* ---- 3. after the page (and tax-season.js) is ready ---- */
  document.addEventListener('DOMContentLoaded', function () {
    /* only the current state's copy stays in the page */
    document.querySelectorAll('[data-event-when]').forEach(function (n) {
      var list = n.getAttribute('data-event-when').split(/\s+/);
      var keep = list.indexOf(state) >= 0;
      if (keep && n.hasAttribute('data-replay')) keep = (n.getAttribute('data-replay') === 'yes') === !!replay;
      if (!keep) n.remove(); else n.hidden = false;
    });
    if (!document.querySelector('.sticky-cta')) document.body.classList.remove('has-sticky');
    var ct = document.getElementById('closing-title-after');
    if (ct && !document.getElementById('closing-title')) ct.id = 'closing-title';

    /* date, time, language, partner */
    var d = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ev.date || '');
    var loc = lang === 'he' ? 'he-IL' : 'en-US';
    var set = function (sel, text) { document.querySelectorAll(sel).forEach(function (n) { n.textContent = text; }); };
    if (d) {
      var noon = new Date(Date.UTC(+d[1], +d[2] - 1, +d[3], 12));
      var dl = new Intl.DateTimeFormat(loc, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' }).format(noon);
      var wdTxt = new Intl.DateTimeFormat(loc, { weekday: 'long', timeZone: 'UTC' }).format(noon);
      var dmTxt = new Intl.DateTimeFormat(loc, { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' }).format(noon);
      document.querySelectorAll('[data-ev="date-long"]').forEach(function (n) {
        var w = n.querySelector('[data-ev-part="weekday"]'), m = n.querySelector('[data-ev-part="date"]');
        /* weekday and date are styled separately in the desktop hero; fall back to one string if the locale orders them differently */
        if (w && m && dl === wdTxt + ', ' + dmTxt) { w.textContent = wdTxt; m.textContent = dmTxt; } else n.textContent = dl;
      });
      set('[data-ev="date"]', new Intl.DateTimeFormat(loc, { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' }).format(noon));
    }
    if (!isNaN(start)) {
      var tf = function (tz) { return new Intl.DateTimeFormat(loc, { hour: 'numeric', minute: '2-digit', timeZone: tz }).format(new Date(start)); };
      var label = function (o, tz) { return (o && (o[lang] || o.en)) || new Intl.DateTimeFormat(loc, { timeZone: tz, timeZoneName: 'long' }).formatToParts(new Date(start)).filter(function (p) { return p.type === 'timeZoneName'; }).map(function (p) { return p.value; })[0] || tz; };
      var shown = [ev.timeZone];
      var parts = [tf(ev.timeZone) + ' ' + label(ev.timeZoneLabel, ev.timeZone)];
      (Array.isArray(ev.alsoIn) ? ev.alsoIn : []).forEach(function (z) { if (z && validZone(z.timeZone)) { shown.push(z.timeZone); parts.push(tf(z.timeZone) + ' ' + label(z.label, z.timeZone)); } });
      var mineTz; try { mineTz = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (e) { mineTz = ''; }
      var differs = mineTz && shown.every(function (tz) { return offsetAt(start, mineTz) !== offsetAt(start, tz); });
      var local = differs ? (lang === 'he' ? tf(mineTz) + ' לפי השעון שלכם' : tf(mineTz) + ' your time') : '';
      document.querySelectorAll('[data-ev="time"]').forEach(function (n) {
        n.textContent = '';
        parts.forEach(function (t, k) { if (k) n.appendChild(document.createTextNode(' / ')); var b = document.createElement('bdi'); b.textContent = t; n.appendChild(b); });
        n.classList.remove('is-tba');
        if (local) { var l = document.createElement('span'); l.className = 'ev-local'; l.textContent = local; n.after(l); }
      });
    }
    var spoken = { he: { he: 'בעברית', en: 'באנגלית' }, en: { he: 'Presented in Hebrew', en: 'Presented in English' } }[lang][ev.spokenLanguage];
    document.querySelectorAll('[data-ev="language"]').forEach(function (n) { if (spoken) { n.textContent = spoken; n.hidden = false; } else n.remove(); });
    document.querySelectorAll('[data-ev="partner"]').forEach(function (n) {
      var name = partner && ((partner.name && (partner.name[lang] || partner.name.en)) || '');
      if (!partner || !name) { n.remove(); return; }
      var slot = n.querySelector('[data-ev="partner-mark"]');
      if (slot) {
        slot.textContent = '';
        if (partner.logo) {
          var im = document.createElement('img');
          im.src = new URL(partner.logo, new URL('../../', document.querySelector('script[src*="webinar.js"]').src)).href;
          im.alt = name; im.height = 28; im.decoding = 'async';
          slot.appendChild(im);
        } else slot.textContent = name;
      }
      n.hidden = false;
    });

    /* attribution: partner + utm_* (validated), passed to the registration link and kept across the language switch */
    var attribution = [];
    if (partnerSlug) attribution.push(['partner', partnerSlug]);
    if (params) params.forEach(function (v, k) { if (/^utm_(source|medium|campaign|term|content)$/.test(k) && v.length <= 100) attribution.push([k, v]); });
    var review = [];
    if (reviewClock && params) ['webinarNow', 'promoNow'].forEach(function (k) { var v = params.get(k); if (v && v.length <= 40 && !isNaN(Date.parse(v))) review.push([k, v]); });
    var keepEvent = get('event') && events[get('event')] ? [['event', get('event')]] : [];
    var qs = function (pairs) { return pairs.length ? '?' + pairs.map(function (p) { return encodeURIComponent(p[0]) + '=' + encodeURIComponent(p[1]); }).join('&') : ''; };
    document.querySelectorAll('a[data-lang-link]').forEach(function (a) { a.setAttribute('href', a.getAttribute('href').split('?')[0] + qs(keepEvent.concat(attribution, review))); });

    /* every Register button -> the one configured registration link */
    var regRaw = ev.registrationUrl && typeof ev.registrationUrl === 'object' ? ev.registrationUrl[lang] || ev.registrationUrl.en || '' : ev.registrationUrl || '';
    var reg = httpsUrl(regRaw);
    if (reg && ev.forwardParams !== false) attribution.forEach(function (p) { if (!reg.searchParams.has(p[0])) reg.searchParams.set(p[0], p[1]); });
    var hasPopup = typeof ev.registerEndpoint === 'string' && !!document.getElementById('reg-dialog');
    document.querySelectorAll('a[data-register]').forEach(function (a) {
      if (reg || hasPopup) {
        if (reg) a.setAttribute('href', reg.href); else a.setAttribute('href', '#register');
        a.addEventListener('click', function () {
          try { document.dispatchEvent(new window.CustomEvent('tm:webinar', { detail: { name: 'webinar_register_click', event: eventId, partner: partner ? ev.partner : '', lang: lang } })); } catch (e) { /* never block the click */ }
        });
      } else {
        a.removeAttribute('href'); /* no destination yet: visible for review, goes nowhere */
        a.classList.add('is-pending');
        a.setAttribute('role', 'link');
        a.setAttribute('aria-disabled', 'true');
      }
    });
    var endpoint = typeof ev.registerEndpoint === 'string' && /^\/[A-Za-z0-9/_-]+$/.test(ev.registerEndpoint) ? ev.registerEndpoint : '';
    var dlg = document.getElementById('reg-dialog');
    if (endpoint && dlg && typeof dlg.showModal === 'function') setupPopup(dlg, endpoint, reg, attribution);
    root.dataset.registration = reg || (endpoint && dlg) ? 'ready' : 'pending';
    setupStory();
    if (replay) document.querySelectorAll('a[data-replay-link]').forEach(function (a) { a.setAttribute('href', replay.href); });
  });
  /* ---- 5. The question + roadmap (owner brief 2026-12-10). Motion only when allowed; never pins, snaps or hides text. ---- */
  function setupStory() {
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce || !('IntersectionObserver' in window)) return; /* static: everything visible, line fully drawn */
    /* 1. one-time entrance of the question (about 900 ms) */
    var wq = document.querySelector('.wq');
    if (wq) {
      var r0 = wq.getBoundingClientRect();
      if (r0.top > window.innerHeight * 0.85) { /* only if it is still below the fold, so nothing visible ever blinks */
        wq.classList.add('wq-anim');
        var io = new IntersectionObserver(function (es) {
          es.forEach(function (e) { if (e.isIntersecting) { wq.classList.add('is-in'); io.disconnect(); } });
        }, { threshold: 0.3 });
        io.observe(wq);
      }
    }
    /* 2. the roadmap line follows the reader (reversible, no extra scroll distance) */
    var sec = document.querySelector('.wmap'), list = sec && sec.querySelector('.wmap-list');
    if (!list) return;
    var steps = Array.prototype.slice.call(list.querySelectorAll('.wmap-step'));
    sec.classList.add('wmap-js');
    var queued = false;
    var update = function () {
      queued = false;
      var vh = window.innerHeight, lr = list.getBoundingClientRect();
      var vertical = getComputedStyle(list).gridTemplateColumns.split(' ').length < 2;
      var rtl = root.dir === 'rtl', p;
      if (vertical) p = (vh * 0.72 - lr.top) / Math.max(1, lr.height);
      else p = (vh * 0.95 - lr.top) / (vh * 0.42);
      p = Math.min(1, Math.max(0, p));
      list.style.setProperty('--p', p.toFixed(3));
      steps.forEach(function (st) {
        var sr = st.getBoundingClientRect();
        var at = vertical ? (sr.top - lr.top) / Math.max(1, lr.height) : (rtl ? lr.right - sr.right : sr.left - lr.left) / Math.max(1, lr.width);
        st.classList.toggle('is-on', p > 0 && p >= at - 0.001);
      });
    };
    var queue = function () { if (!queued) { queued = true; window.requestAnimationFrame(update); } };
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
    update();
  }

  /* ---- 4. Registration popup: name, phone, email -> same-site relay (Netlify Function) -> monday board ---- */
  /* "Add to calendar" on the success screen: Google, Outlook.com and an .ics file (Apple Calendar, Outlook desktop).
     Built from the event config only; no joining link is added (it is sent by email). Hidden when there is no start time. */
  function setupCalendar(dlg) {
    var box = dlg.querySelector('[data-reg-cal]');
    var s = startOf(ev);
    if (!box || isNaN(s)) return;
    var e = s + Math.max(15, +ev.durationMinutes || 60) * 60000;
    var stamp = function (t) { return new Date(t).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, ''); };
    var iso = function (t) { return new Date(t).toISOString().replace(/\.\d{3}/, ''); };
    var page = location.origin + location.pathname;
    var text = box.getAttribute('data-text'), loc = box.getAttribute('data-loc');
    var desc = box.getAttribute('data-desc') + (ev.spokenLanguage === 'he' ? ' ' + box.getAttribute('data-lang-note') : '') + '\n' + page;
    var q = function (o) { return Object.keys(o).map(function (k) { return k + '=' + encodeURIComponent(o[k]); }).join('&'); };
    var links = {
      google: 'https://calendar.google.com/calendar/render?' + q({ action: 'TEMPLATE', text: text, dates: stamp(s) + '/' + stamp(e), details: desc, location: loc, ctz: ev.timeZone || 'UTC' }),
      outlook: 'https://outlook.live.com/calendar/0/deeplink/compose?' + q({ path: '/calendar/action/compose', rru: 'addevent', subject: text, startdt: iso(s), enddt: iso(e), body: desc, location: loc })
    };
    var esc = function (v) { return String(v).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n'); };
    var ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Tax Master//Webinar//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'BEGIN:VEVENT',
      'UID:' + eventId + '@taxmasterglobal.com', 'DTSTAMP:' + stamp(Date.now()), 'DTSTART:' + stamp(s), 'DTEND:' + stamp(e),
      'SUMMARY:' + esc(text), 'DESCRIPTION:' + esc(desc), 'LOCATION:' + esc(loc), 'URL:' + page,
      'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + esc(text), 'TRIGGER:-PT1H', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    box.querySelectorAll('[data-cal]').forEach(function (a) {
      var kind = a.getAttribute('data-cal');
      a.href = kind === 'ics' ? 'data:text/calendar;charset=utf-8,' + encodeURIComponent(ics) : links[kind];
      a.addEventListener('click', function () {
        try { document.dispatchEvent(new window.CustomEvent('tm:webinar', { detail: { name: 'webinar_add_to_calendar', provider: kind, event: eventId, lang: lang } })); } catch (x) { /* ignore */ }
      });
    });
    box.hidden = false;
  }

  /* Phone field: country code selector (USA & Canada, Israel, Spain pinned, then A-Z) + number, checked per country
     with libphonenumber (loaded when the popup first opens). Formats while typing, tidies on blur (national format,
     no leading 0), follows a pasted +code, and hands over E.164. */
  function setupPhone(form) {
    var sel = form.querySelector('[data-reg-cc]'), input = form.elements.phone;
    var api = { onChange: null }, lib = null, loading = null, filled = false;
    var names = null; try { names = new Intl.DisplayNames([lang], { type: 'region' }); } catch (e) { /* older browsers: English names from ISO codes */ }
    var pinnedName = function (cc) { var o = sel.querySelector('option[value="' + cc + '"][data-pinned]'); return o ? o.getAttribute('data-pinned') : ''; };
    var nameOf = function (cc) { return pinnedName(cc) || (names && names.of(cc)) || cc; };
    var cc = function () { return sel.value; };
    var guess = function () {
      var tz = ''; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { /* ignore */ }
      if (/^Asia\/(Jerusalem|Tel_Aviv)$/.test(tz)) return 'IL';
      if (/^Europe\/Madrid$|^Atlantic\/Canary$/.test(tz)) return 'ES';
      if (/^America\//.test(tz)) return 'US';
      return sel.value;
    };
    var iso = function (t) { return lang === 'he' ? '\u2066' + t + '\u2069' : t; }; /* keep "(+972)" left-to-right inside Hebrew text */
    var face = form.querySelector('[data-reg-cc-face]');
    var paint = function () { /* the closed selector shows "Country (+code)", or "IL +972" on narrow screens */
      if (!face) return;
      var o = sel.options[sel.selectedIndex], code = o ? (o.textContent.match(/\(\+(\d+)\)/) || [])[1] : '';
      face.children[0].textContent = o ? o.textContent : '';
      face.children[1].textContent = sel.value + (code ? ' +' + code : '');
    };
    var placeholder = function () {
      paint();
      var ex = lib && lib.example(cc());
      input.placeholder = ex ? ex.formatNational().replace(/^0\s?-?/, '') : '';
    };
    var fill = function () {
      if (filled || !lib) return; filled = true;
      var pinned = ['US', 'IL', 'ES'];
      var coll = new Intl.Collator(lang);
      var rest = lib.getCountries().filter(function (c) { return pinned.indexOf(c) < 0; })
        .map(function (c) { return { c: c, n: nameOf(c) }; }).sort(function (a, b) { return coll.compare(a.n, b.n); });
      var div = document.createElement('option'); div.disabled = true; div.value = ''; div.textContent = '──────────'; sel.appendChild(div);
      rest.forEach(function (r) { var o = document.createElement('option'); o.value = r.c; o.textContent = r.n + ' ' + iso('(+' + lib.getCountryCallingCode(r.c) + ')'); sel.appendChild(o); });
      if (!input.value) sel.value = guess();
      placeholder();
    };
    api.load = function () {
      if (lib) return Promise.resolve();
      if (!loading) loading = new Promise(function (res) {
        var s = document.createElement('script');
        s.src = selfSrc.replace(/webinar\/webinar\.js.*$/, 'vendor/libphonenumber/libphonenumber.min.js?v=1.13.18');
        s.onload = function () { lib = window.TMPhoneLib || null; fill(); res(); };
        s.onerror = function () { res(); };
        document.head.appendChild(s);
      });
      return loading;
    };
    var digits = function (v) { return v.replace(/\D/g, ''); };
    var intl = function (v) { return /^\s*(\+|00)/.test(v); };
    /* the same number typed any of these ways: 0559967656, 559967656, 972559967656, +972559967656 */
    var parse = function () {
      var v = input.value, d = digits(v);
      if (!lib || !d) return null;
      if (intl(v)) return lib.parse('+' + d.replace(/^00/, '')) || null;
      var p = lib.parse(d, cc());
      if (!(p && p.isValid())) {
        var q = lib.parse('+' + d);
        if (q && q.isValid() && q.countryCallingCode === lib.getCountryCallingCode(cc())) p = q;
      }
      return p || null;
    };
    var national = function (p) { return p.formatNational().replace(/^0\s?-?/, ''); };
    var follow = function (p) { /* a pasted or typed +code switches the selector */
      if (p && p.country && p.country !== cc() && sel.querySelector('option[value="' + p.country + '"]')) { sel.value = p.country; placeholder(); }
    };
    input.addEventListener('input', function () {
      if (!lib) return;
      var v = input.value;
      if (intl(v)) {
        var p = parse();
        if (p && p.country && p.isPossible()) { follow(p); input.value = new lib.AsYouType(p.country).input(p.nationalNumber); }
      } else if (input.selectionStart === v.length && /\d/.test(v)) {
        input.value = new lib.AsYouType(cc()).input(v.replace(/[^\d]/g, ''));
      }
      if (api.onChange) api.onChange();
    });
    api.tidy = function () {
      var p = parse();
      if (p && p.isValid()) { follow(p); input.value = national(p); }
    };
    input.addEventListener('blur', function () { api.tidy(); if (api.onChange) api.onChange(); });
    form.addEventListener('reset', function () { setTimeout(placeholder, 0); });
    sel.addEventListener('change', function () { placeholder(); if (input.value) api.tidy(); if (api.onChange) api.onChange(); });
    api.problem = function () {
      if (!digits(input.value)) return 'empty';
      if (!lib) return /^\+[1-9]\d{6,14}$/.test('+' + digits(input.value)) && intl(input.value) ? '' : 'bad';
      var p = parse(); return p && p.isValid() ? '' : 'bad';
    };
    api.e164 = function () { var p = parse(); return p && p.isValid() ? p.number : (intl(input.value) ? '+' + digits(input.value).replace(/^00/, '') : ''); };
    api.country = function () { var p = parse(); return (p && p.country) || cc(); };
    api.countryName = function () { return nameOf(cc()); };
    return api;
  }

  function setupPopup(dlg, endpoint, fallback, attribution) {
    var form = dlg.querySelector('form'), submit = dlg.querySelector('.reg-submit');
    var views = {}; dlg.querySelectorAll('[data-reg-view]').forEach(function (v) { views[v.getAttribute('data-reg-view')] = v; });
    var opener = null, busy = false;
    var show = function (name) {
      Object.keys(views).forEach(function (k) { views[k].hidden = k !== name; });
      var h = views[name].querySelector('h2[tabindex]'); if (h) h.focus();
    };
    setupCalendar(dlg);
    var fb = dlg.querySelector('[data-reg-fallback]');
    if (fb) { if (fallback) { fb.href = fallback.href; fb.target = '_blank'; fb.rel = 'noopener'; } else fb.removeAttribute('href'); }
    var phone = setupPhone(form);
    var open = function (e) {
      e.preventDefault(); opener = e.currentTarget;
      phone.load();
      show('form'); dlg.showModal(); root.classList.add('reg-open');
      var first = form.querySelector('input[name="first"]'); if (first) first.focus();
    };
    document.querySelectorAll('a[data-register]').forEach(function (a) { a.addEventListener('click', open); });
    var closeDlg = function () { if (dlg.open) dlg.close(); };
    dlg.addEventListener('close', function () { root.classList.remove('reg-open'); if (opener && opener.focus) try { opener.focus({ preventScroll: true }); } catch (e) { /* ignore */ } });
    dlg.querySelectorAll('[data-reg-close]').forEach(function (b) { b.addEventListener('click', closeDlg); });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) closeDlg(); }); /* backdrop */
    /* contact fields (owner's standard contact-form spec): errors appear after the first Register attempt,
       and a field's error clears as soon as it is fixed */
    var EMAIL = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
    var check = {
      first: function (v) { return v.trim() ? '' : 'empty'; },
      last: function (v) { return v.trim() ? '' : 'empty'; },
      email: function (v) { return !v.trim() ? 'empty' : EMAIL.test(v.trim()) ? '' : 'bad'; },
      phone: function () { return phone.problem(); }
    };
    var mark = function (field, why) {
      var input = form.elements[field], err = form.querySelector('[data-err="' + field + '"]');
      input.setAttribute('aria-invalid', why ? 'true' : 'false');
      if (!err) return;
      err.hidden = !why; err.id = err.id || 'reg-err-' + field;
      if (why) { err.textContent = (err.getAttribute(why === 'bad' ? 'data-bad' : 'data-empty') || '').replace('{country}', phone.countryName()); input.setAttribute('aria-describedby', err.id); }
      else input.removeAttribute('aria-describedby');
    };
    var recheck = function (k) { if (form.elements[k].getAttribute('aria-invalid') === 'true') mark(k, check[k](form.elements[k].value)); };
    Object.keys(check).forEach(function (k) { form.elements[k].addEventListener('input', function () { recheck(k); }); });
    phone.onChange = function () { recheck('phone'); };
    var setBusy = function (on) {
      busy = on; submit.disabled = on; submit.setAttribute('aria-busy', on ? 'true' : 'false');
      submit.firstChild.nodeValue = (on ? submit.getAttribute('data-sending') : submit.getAttribute('data-label')) + ' ';
    };
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (busy) return;
      setBusy(true);
      phone.load().then(function () {
        phone.tidy();
        var bad = Object.keys(check).filter(function (k) { var why = check[k](form.elements[k].value); mark(k, why); return why; });
        if (bad.length) { setBusy(false); form.elements[bad[0]].focus(); return; }
        send();
      });
    });
    var send = function () {
      var body = { first: form.elements.first.value.trim(), last: form.elements.last.value.trim(), email: form.elements.email.value.trim(),
        phone: phone.e164(), country: phone.country(), company: form.elements.company.value, lang: lang, event: eventId };
      attribution.forEach(function (p) { body[p[0]] = p[1]; });
      fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), credentials: 'same-origin' })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { status: r.status, j: j }; }); })
        .then(function (res) {
          setBusy(false);
          if (res.status === 200 && res.j && res.j.ok) {
            form.reset(); show('done');
            try { document.dispatchEvent(new window.CustomEvent('tm:webinar', { detail: { name: 'webinar_registered', event: eventId, partner: partner ? ev.partner : '', lang: lang } })); } catch (e2) { /* ignore */ }
          } else if (res.status === 422 && res.j && res.j.fields) {
            res.j.fields.forEach(function (k) { if (check[k]) mark(k, k === 'first' || k === 'last' ? 'empty' : 'bad'); });
            if (res.j.fields[0] && form.elements[res.j.fields[0]]) form.elements[res.j.fields[0]].focus();
          } else show('fail');
        })
        .catch(function () { setBusy(false); show('fail'); });
    };
  }
})();

/* Tax Master · tax season campaign page behaviour. No dependencies, no tracking, nothing sent anywhere. */
(function () {
  'use strict';
  var root = document.documentElement;
  var lang = root.lang === 'en' ? 'en' : 'he';
  var here = document.currentScript && document.currentScript.src;
  var campaignBase = here ? new URL('../../', here) : new URL(location.href); /* the site root */
  var promo = window.TM_EARLY_BIRD || null;
  var cfg = window.TM_CAMPAIGN || {};
  var params; try { params = new URLSearchParams(location.search); } catch { params = null; }

  /* ---- 1. Campaign state (same clock rule as the onboarding; UI only, not enforcement) ---- */
  var reviewClock = !!(promo && promo.reviewClock);
  function now() {
    var q = reviewClock && params && params.get('promoNow'), t = q ? Date.parse(q) : NaN;
    return isNaN(t) ? Date.now() : t;
  }
  var active = !!promo && now() < Date.parse(promo.endsAt);
  root.dataset.campaign = active ? 'active' : 'expired';

  if (promo) {
    var words = lang === 'en'
      ? { pct: promo.displayPct + '%', until: promo.untilText, day: promo.untilDayEn, from: promo.closedFromEn }
      : { pct: promo.displayPct + '%', until: promo.untilTextHe, day: promo.untilDayHe, from: promo.closedFromHe };
    Object.keys(words).forEach(function (k) {
      if (words[k]) document.querySelectorAll('[data-promo="' + k + '"]').forEach(function (n) { n.textContent = words[k]; });
    });
  }
  if (!active) { /* after the deadline: neutral title and description, nothing that invites enrollment */
    document.title = lang === 'en' ? 'Tax Master | U.S. Tax & Accounting for Real Estate Investors' : 'Tax Master | מיסוי וחשבונאות אמריקאיים למשקיעי נדל״ן';
    var md = document.querySelector('meta[name="description"]');
    if (md) md.setAttribute('content', lang === 'en' ? 'U.S. tax and accounting for real estate investors. Open enrollment has closed; new clients are accepted after an individual review.' : 'מיסוי וחשבונאות אמריקאיים למשקיעי נדל״ן. ההרשמה הפתוחה הסתיימה; לקוחות חדשים מתקבלים לאחר בחינה פרטנית.');
  }
  document.querySelectorAll('[data-when]').forEach(function (n) {
    var show = n.getAttribute('data-when') === (active ? 'active' : 'expired');
    if (!show && n.matches('[data-when="active"]')) { n.remove(); return; } /* no live CTA or promo copy after the deadline */
    n.hidden = !show;
  });

  /* ---- 2. Links: CTA to the existing onboarding, EN/HE switch; safe pass-through of established parameters ---- */
  /* Forwarded, validated: partner=1 (co-brand) and promoNow (review clock). The CTA also carries lang=he|en so the
     onboarding can open in the visitor's language once it has a Hebrew version (today it is English only). */
  var pass = [];
  if (params) {
    if (params.get('partner') === '1') pass.push(['partner', '1']);
    var pn = reviewClock && params.get('promoNow');
    if (pn && !isNaN(Date.parse(pn)) && pn.length <= 40) pass.push(['promoNow', pn]);
  }
  var withQuery = function (base, extra) {
    var all = pass.concat(extra || []);
    if (!all.length) return base;
    return base + (base.indexOf('?') < 0 ? '?' : '&') + all.map(function (p) { return encodeURIComponent(p[0]) + '=' + encodeURIComponent(p[1]); }).join('&');
  };
  document.querySelectorAll('a[data-cta]').forEach(function (a) { a.setAttribute('href', withQuery(a.getAttribute('href').split('?')[0], [['lang', lang]])); });
  document.querySelectorAll('a[data-lang-link]').forEach(function (a) { a.setAttribute('href', withQuery(a.getAttribute('href').split('?')[0])); });

  /* ---- 3. VSL: native accessible video when a source is configured, labelled placeholder otherwise ---- */
  var box = document.getElementById('vsl');
  var v = (cfg.video && cfg.video[lang]) || {};
  var asset = function (p) { try { return new URL(p, campaignBase).href; } catch { return p; } };
  if (box && v.src) {
    var video = document.createElement('video');
    video.controls = true;
    video.playsInline = true;
    video.setAttribute('playsinline', '');
    video.preload = 'metadata';
    if (v.poster) video.poster = asset(v.poster);
    video.setAttribute('aria-label', v.title || 'Tax Master');
    var src = document.createElement('source');
    src.src = asset(v.src);
    src.type = /\.webm(\?|$)/i.test(v.src) ? 'video/webm' : 'video/mp4';
    video.appendChild(src);
    if (v.captions) {
      var tr = document.createElement('track');
      tr.kind = 'captions'; tr.src = asset(v.captions); tr.srclang = v.captionsLang || lang; tr.label = v.captionsLabel || lang; tr.default = true;
      video.appendChild(tr);
    }
    var fail = function () {
      box.dataset.vslState = 'error';
      if (video.parentNode) video.remove();
      var e = box.querySelector('.vsl-error'); if (e) e.hidden = false;
    };
    src.addEventListener('error', fail);
    video.addEventListener('error', fail);
    box.insertBefore(video, box.firstChild);
    box.dataset.vslState = 'video';
  }

  /* ---- 4. Signature section: actual sample reports ---- */
  /* Desktop/tablet with motion allowed: native position:sticky; the covers stay in place while scroll progress picks the
     chapter and reveals its real report page (reversible, no hijacking, snapping, autoplay or delays).
     Phones, portrait tablets, reduced motion and short windows: accessible tabs that switch instantly, in normal page flow.
     No JS: every chapter and page shown in sequence. */
  var exp = document.getElementById('experience');
  if (exp) {
    var stages = Array.prototype.slice.call(exp.querySelectorAll('.exp-stage'));
    var marks = Array.prototype.slice.call(exp.querySelectorAll('.exp-progress li'));
    var tablist = exp.querySelector('.rp-tabs');
    var tabs = tablist ? Array.prototype.slice.call(tablist.querySelectorAll('[role="tab"]')) : [];
    var mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    var mqShort = window.matchMedia('(max-height: 599px)');
    var mqPhone = window.matchMedia('(max-width: 900px)'); /* phones and portrait tablets: natural flow */
    var mode = '', current = -1, queued = false;
    var pageImgs = function (s) { return Array.prototype.slice.call(s.querySelectorAll('.rp-page img')); };
    var setStage = function (i, focusTab) {
      if (i === current) return;
      current = i;
      exp.setAttribute('data-stage', String(i + 1));
      stages.forEach(function (s, j) {
        var on = j === i;
        s.classList.toggle('is-active', on);
        if (mode === 'tabs') s.hidden = !on;
        /* a page that is not on screen is not announced */
        if (mode === 'pinned') pageImgs(s).forEach(function (im) { if (on) im.removeAttribute('aria-hidden'); else im.setAttribute('aria-hidden', 'true'); });
      });
      tabs.forEach(function (t, j) {
        t.setAttribute('aria-selected', j === i ? 'true' : 'false');
        t.tabIndex = j === i ? 0 : -1;
      });
      if (focusTab && tabs[i]) tabs[i].focus();
    };
    var expUpdate = function () {
      queued = false;
      if (mode !== 'pinned') return;
      var r = exp.getBoundingClientRect();
      var run = Math.max(1, r.height - window.innerHeight);
      var p = Math.min(1, Math.max(0, -r.top / run));
      var n = stages.length;
      marks.forEach(function (m, j) {
        var f = Math.min(1, Math.max(0, p * n - j));
        m.style.setProperty('--fill', f.toFixed(3));
        m.classList.toggle('on', f > 0 || j === 0);
      });
      setStage(Math.min(n - 1, Math.floor(p * n)));
    };
    var expQueue = function () { if (!queued) { queued = true; window.requestAnimationFrame(expUpdate); } };
    var expLayout = function () {
      var next = (mqReduce.matches || mqShort.matches || mqPhone.matches) ? 'tabs' : 'pinned';
      if (next === mode) { expUpdate(); return; }
      var keep = current < 0 ? 0 : current;
      mode = next; current = -1;
      exp.classList.toggle('is-pinned', mode === 'pinned');
      exp.classList.toggle('is-tabs', mode === 'tabs');
      if (tablist) tablist.hidden = mode !== 'tabs';
      stages.forEach(function (s, j) {
        if (mode === 'tabs') {
          s.setAttribute('role', 'tabpanel');
          s.setAttribute('aria-labelledby', 'rp-tab-' + (j + 1));
          s.tabIndex = 0;
        } else {
          s.removeAttribute('role'); s.removeAttribute('aria-labelledby'); s.removeAttribute('tabindex'); s.hidden = false;
        }
        pageImgs(s).forEach(function (im) { im.removeAttribute('aria-hidden'); });
      });
      if (mode === 'tabs') setStage(keep); else expUpdate();
    };
    tabs.forEach(function (t, j) {
      t.addEventListener('click', function () { setStage(j); });
      t.addEventListener('keydown', function (e) {
        var rtl = document.documentElement.dir === 'rtl';
        var k = e.key, to = -1, n = tabs.length;
        if (k === 'ArrowRight') to = rtl ? j - 1 : j + 1;
        else if (k === 'ArrowLeft') to = rtl ? j + 1 : j - 1;
        else if (k === 'Home') to = 0;
        else if (k === 'End') to = n - 1;
        if (to === -1 && k !== 'ArrowRight' && k !== 'ArrowLeft') return;
        e.preventDefault();
        setStage((to + n) % n, true);
      });
    });
    [mqReduce, mqShort, mqPhone].forEach(function (mq) { if (mq.addEventListener) mq.addEventListener('change', expLayout); });
    window.addEventListener('scroll', expQueue, { passive: true });
    window.addEventListener('resize', expQueue);
    expLayout();
  }

  /* ---- 4b. Preload the report images as soon as the page has loaded (hero first), so no page appears late ---- */
  var preloadReports = function () {
    Array.prototype.forEach.call(document.querySelectorAll('#experience img'), function (im) {
      im.loading = 'eager';
      if (im.decode) im.decode().catch(function () {});
    });
  };
  if (document.readyState === 'complete') preloadReports(); else window.addEventListener('load', preloadReports);

  /* ---- 5. Phone sticky CTA: visible only when the hero has scrolled away and no other CTA is on screen ---- */
  var sticky = document.querySelector('.sticky-cta');
  if (sticky && sticky.isConnected && 'IntersectionObserver' in window) {
    document.body.classList.add('has-sticky');
    var heroCta = document.querySelector('.hero [data-cta]');
    var watched = Array.prototype.filter.call(document.querySelectorAll('[data-cta]'), function (a) { return a !== sticky; });
    var expBlock = document.getElementById('experience'); /* never cover the signature visual (counts once it reaches the upper 60% of the screen) */
    var seen = new Set(), heroPassed = false;
    var stickyUpdate = function () { sticky.classList.toggle('is-on', heroPassed && seen.size === 0); };
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) seen.add(en.target); else seen.delete(en.target);
        if (en.target === heroCta) heroPassed = !en.isIntersecting && en.boundingClientRect.top < 0;
      });
      stickyUpdate();
    });
    watched.forEach(function (a) { io.observe(a); });
    if (expBlock) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (en) { if (en.isIntersecting) seen.add(en.target); else seen.delete(en.target); });
        stickyUpdate();
      }, { rootMargin: '0px 0px -40% 0px' }).observe(expBlock);
    }
  } else if (sticky && sticky.isConnected) {
    sticky.remove();
  }
})();

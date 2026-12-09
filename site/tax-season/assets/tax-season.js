/* Tax Master · tax season campaign page behaviour. No dependencies, no tracking, nothing sent anywhere. */
(function () {
  'use strict';
  var root = document.documentElement;
  var lang = root.lang === 'en' ? 'en' : 'he';
  var here = document.currentScript && document.currentScript.src;
  var campaignBase = here ? new URL('../', here) : new URL(location.href); /* the /tax-season/ folder */
  var promo = window.TM_EARLY_BIRD || null;
  var cfg = window.TM_CAMPAIGN || {};
  var params; try { params = new URLSearchParams(location.search); } catch { params = null; }

  /* ---- 1. Campaign state (same clock rule as the onboarding; UI only, not enforcement) ---- */
  function now() {
    var q = params && params.get('promoNow'), t = q ? Date.parse(q) : NaN;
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
    var pn = params.get('promoNow');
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

  /* ---- 4. Phone sticky CTA: visible only when the hero has scrolled away and no other CTA is on screen ---- */
  var sticky = document.querySelector('.sticky-cta');
  if (sticky && sticky.isConnected && 'IntersectionObserver' in window) {
    document.body.classList.add('has-sticky');
    var heroCta = document.querySelector('.hero [data-cta]');
    var watched = Array.prototype.filter.call(document.querySelectorAll('[data-cta]'), function (a) { return a !== sticky; });
    var seen = new Set(), heroPassed = false;
    var update = function () { sticky.classList.toggle('is-on', heroPassed && seen.size === 0); };
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) seen.add(en.target); else seen.delete(en.target);
        if (en.target === heroCta) heroPassed = !en.isIntersecting && en.boundingClientRect.top < 0;
      });
      update();
    });
    watched.forEach(function (a) { io.observe(a); });
  } else if (sticky && sticky.isConnected) {
    sticky.remove();
  }
})();

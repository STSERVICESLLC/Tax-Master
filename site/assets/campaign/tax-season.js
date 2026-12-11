/* Tax Master · main campaign page behaviour. No runtime dependencies on page load. The Mux video player is loaded only
   when the visitor presses Play. Measurement goes only through the consent layer (TMPrivacy). */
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
  var ob = cfg.onboarding || {};
  var soon = ob.open === false && ob.comingSoon && ob.comingSoon[lang];
  document.querySelectorAll('a[data-cta]').forEach(function (a) {
    if (soon) { a.setAttribute('href', new URL(soon, campaignBase).pathname); return; } /* onboarding closed: Coming Soon */
    a.setAttribute('href', withQuery(a.getAttribute('href').split('?')[0], [['lang', lang]]));
  });
  document.querySelectorAll('a[data-lang-link]').forEach(function (a) { a.setAttribute('href', withQuery(a.getAttribute('href').split('?')[0])); });

  /* ---- 3. VSL ----
     Mux (preferred): a lightweight facade (poster + play button) until the visitor presses Play; only then is the
     self-hosted Mux Player script loaded (site/assets/vendor/mux-player/) and the video streamed (adaptive HLS from Mux).
     Nothing video-related is downloaded on page load. No captions are shown (owner's choice).
     MP4 (fallback): native <video> when src is set and no Mux playback ID.
     Neither: the labelled development placeholder stays. */
  var box = document.getElementById('vsl');
  var v = (cfg.video && cfg.video[lang]) || {};
  var asset = function (p) { try { return new URL(p, campaignBase).href; } catch { return p; } };
  var vslFail = function (el) {
    box.dataset.vslState = 'error';
    if (el && el.parentNode) el.remove();
    var e = box.querySelector('.vsl-error'); if (e) e.hidden = false;
  };
  /* Measurement: only through the consent layer (window.TMPrivacy.track, site/assets/privacy/). It sends allowlisted
     events (vsl_start / vsl_complete {lang}) only in the marketing zone, only to vendors that are installed and that the
     visitor allowed; otherwise nothing leaves the page. Never call gtag/fbq directly from here. */
  var vslEvent = function (name) {
    try {
      if (window.TMPrivacy && typeof window.TMPrivacy.track === 'function') window.TMPrivacy.track(name, { lang: lang });
      document.dispatchEvent(new window.CustomEvent('tm:vsl', { detail: { name: name, lang: lang } }));
    } catch { /* measurement must never break playback */ }
  };
  var measurementAllowed = function () {
    try { var pm = window.TMPrivacy && window.TMPrivacy.permissions && window.TMPrivacy.permissions(); return !!(pm && pm.measurement); } catch { return false; }
  };
  var watchProgress = function (media) {
    var started = false, done = false;
    media.addEventListener('play', function () { if (!started) { started = true; vslEvent('vsl_start'); } });
    media.addEventListener('ended', function () { if (!done) { done = true; vslEvent('vsl_complete'); } });
  };

  var MUX_SRC = 'assets/vendor/mux-player/mux-player-3.14.1.js';
  var muxLoading = null;
  var loadMux = function () {
    if (window.customElements && window.customElements.get('mux-player')) return Promise.resolve();
    if (muxLoading) return muxLoading;
    muxLoading = new Promise(function (resolve, reject) {
      var sc = document.createElement('script');
      sc.src = asset(MUX_SRC); sc.async = true;
      sc.onload = function () { window.customElements && window.customElements.get('mux-player') ? resolve() : reject(new Error('mux-player missing')); };
      sc.onerror = function () { muxLoading = null; reject(new Error('mux-player script failed')); };
      document.head.appendChild(sc);
    });
    return muxLoading;
  };
  var playLabel = lang === 'en' ? 'Play the video' : 'הפעלת הסרטון';
  var muxId = typeof v.muxPlaybackId === 'string' && /^[A-Za-z0-9]{10,80}$/.test(v.muxPlaybackId) ? v.muxPlaybackId : '';

  if (box && muxId) {
    var posterSrc = v.poster ? asset(v.poster) : 'https://image.mux.com/' + muxId + '/thumbnail.webp?width=1280' + (v.posterTime ? '&time=' + encodeURIComponent(v.posterTime) : '');
    var posterSmall = v.posterSmall ? asset(v.posterSmall) : (v.poster ? '' : 'https://image.mux.com/' + muxId + '/thumbnail.webp?width=640' + (v.posterTime ? '&time=' + encodeURIComponent(v.posterTime) : ''));
    var facade = document.createElement('button');
    facade.type = 'button';
    facade.className = 'vsl-facade';
    facade.setAttribute('aria-label', playLabel + (v.title ? ': ' + v.title : ''));
    var img = document.createElement('img');
    img.src = posterSrc;
    if (posterSmall) { img.srcset = posterSmall + ' 640w, ' + posterSrc + ' 1280w'; img.sizes = '(max-width: 767px) 100vw, 800px'; }
    img.alt = ''; img.width = 1280; img.height = 720; img.decoding = 'async';
    img.setAttribute('fetchpriority', 'high');
    var btn = document.createElement('span');
    btn.className = 'vsl-play'; btn.setAttribute('aria-hidden', 'true');
    btn.innerHTML = '<svg viewBox="0 0 24 24"><path d="M8 5.5v13L18.5 12Z" fill="currentColor"/></svg>';
    if (v.playPosition === 'bottom-start') { /* keeps a headline in the thumbnail readable */
      facade.classList.add('vsl-facade--corner');
      var pl = document.createElement('span'); pl.className = 'vsl-play-label'; pl.textContent = lang === 'en' ? 'Watch the video' : 'לצפייה בסרטון';
      btn.appendChild(pl);
    }
    facade.appendChild(img); facade.appendChild(btn);
    box.insertBefore(facade, box.firstChild);
    box.dataset.vslState = 'facade';

    /* warm up on intent (hover/touch/focus) so the click feels instant; still nothing on plain page load */
    ['pointerenter', 'touchstart', 'focus'].forEach(function (ev) { facade.addEventListener(ev, function () { loadMux().catch(function () {}); }, { once: true, passive: true }); });

    facade.addEventListener('click', function () {
      if (box.dataset.vslState === 'loading') return;
      box.dataset.vslState = 'loading';
      facade.setAttribute('aria-busy', 'true');
      loadMux().then(function () {
        var p = document.createElement('mux-player');
        p.setAttribute('playback-id', muxId);
        p.setAttribute('stream-type', 'on-demand');
        p.setAttribute('poster', posterSrc);
        p.setAttribute('accent-color', '#6B4DFF');
        p.setAttribute('primary-color', '#FFFFFF');
        p.setAttribute('default-hidden-captions', '');
        p.setAttribute('disable-cookies', '');
        if (!measurementAllowed()) p.setAttribute('disable-tracking', ''); /* Mux Data only with Analytics consent */
        p.setAttribute('playsinline', '');
        p.setAttribute('autoplay', '');
        p.setAttribute('title', v.title || 'Tax Master');
        p.setAttribute('metadata-video-title', v.title || 'Tax Master VSL');
        p.setAttribute('metadata-video-id', 'vsl-' + lang);
        if (v.muxEnvKey && /^[A-Za-z0-9]{8,64}$/.test(v.muxEnvKey)) p.setAttribute('env-key', v.muxEnvKey);
        if (lang === 'he') p.setAttribute('dir', 'ltr'); /* player controls keep the usual left-to-right timeline */
        /* playback errors are shown by Mux Player's own dialog (with retry); the page CTA stays available */
        watchProgress(p);
        box.insertBefore(p, facade);
        box.dataset.vslState = 'video';
        facade.remove();
        var tryPlay = function () { try { var r = p.play(); if (r && r.catch) r.catch(function () {}); } catch { /* the player shows its own play button */ } };
        if (p.media) tryPlay(); else window.setTimeout(tryPlay, 0);
        try { p.focus({ preventScroll: true }); } catch { /* ignore */ }
      }).catch(function () { vslFail(facade); });
    });
  } else if (box && !v.src && v.poster) {
    /* no video yet: show the real thumbnail (no play button, nothing to click) instead of the development placeholder */
    var still = document.createElement('img');
    still.className = 'vsl-still';
    still.src = asset(v.poster);
    if (v.posterSmall) { still.srcset = asset(v.posterSmall) + ' 640w, ' + asset(v.poster) + ' 1280w'; still.sizes = '(max-width: 767px) 100vw, 800px'; }
    still.alt = v.title ? v.title.replace(/^Tax Master · /, '') : 'Tax Master';
    still.width = 1280; still.height = 720; still.decoding = 'async';
    box.insertBefore(still, box.firstChild);
    box.dataset.vslState = 'poster';
  } else if (box && v.src) {
    var video = document.createElement('video');
    video.controls = true;
    video.playsInline = true;
    video.setAttribute('playsinline', '');
    video.preload = 'none';
    if (v.poster) video.poster = asset(v.poster);
    video.setAttribute('aria-label', v.title || 'Tax Master');
    var src = document.createElement('source');
    src.src = asset(v.src);
    src.type = /\.webm(\?|$)/i.test(v.src) ? 'video/webm' : 'video/mp4';
    video.appendChild(src);
    src.addEventListener('error', function () { vslFail(video); });
    video.addEventListener('error', function () { vslFail(video); });
    watchProgress(video);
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

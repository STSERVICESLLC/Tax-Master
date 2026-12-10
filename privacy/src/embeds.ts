import type { ConsentState } from '@c15t/core';
import type { Strings } from './strings';
import type { PrivacyZone } from './types';
import { zoneAllowsOptionalVendors } from './zones';

/**
 * ConsentGatedEmbed: click-to-load for third-party players and iframes that may set cookies.
 *
 *   <div class="tmc-embed" data-tm-embed-src="https://player.example/embed/123"
 *        data-tm-embed-category="marketing" data-tm-embed-title="Video title"
 *        data-tm-embed-poster="/assets/campaign/media/poster.webp" style="aspect-ratio:16/9"></div>
 *
 * - Nothing is requested from the third party until the visitor clicks "Load video" (or already allowed the category).
 * - Loading one embed records NO consent and enables no other vendor.
 * - Outside Zone A, an embed loads only on an explicit click; it is never auto-loaded from a stored consent.
 * First-party video (a native <video> served from this site) needs no gate: do not wrap it.
 */
export const mountEmbeds = (zone: PrivacyZone, consents: () => Partial<ConsentState>, t: Strings): void => {
  const nodes = document.querySelectorAll<HTMLElement>('[data-tm-embed-src]');
  nodes.forEach((el) => {
    if (el.dataset.tmEmbedMounted) return;
    el.dataset.tmEmbedMounted = '1';
    const src = el.dataset.tmEmbedSrc || '';
    let url: URL;
    try {
      url = new URL(src, location.href);
    } catch {
      return;
    }
    if (url.protocol !== 'https:') return;
    const category = (el.dataset.tmEmbedCategory || 'marketing') as keyof ConsentState;
    const title = el.dataset.tmEmbedTitle || t.embedTitle;
    const load = () => {
      const f = document.createElement('iframe');
      f.src = url.href;
      f.title = title;
      f.loading = 'lazy';
      f.referrerPolicy = 'strict-origin-when-cross-origin';
      f.allow = 'autoplay; fullscreen; picture-in-picture; encrypted-media';
      f.setAttribute('allowfullscreen', '');
      f.className = 'tmc-embed-frame';
      el.replaceChildren(f);
    };
    if (zoneAllowsOptionalVendors(zone) && consents()[category]) { load(); return; }
    const poster = el.dataset.tmEmbedPoster;
    el.classList.add('tmc-embed');
    el.innerHTML =
      (poster ? `<img class="tmc-embed-poster" alt="" src="${poster.replace(/"/g, '&quot;')}">` : '') +
      `<div class="tmc-embed-card"><button type="button" class="tmc-btn tmc-embed-btn"></button><p></p></div>`;
    const btn = el.querySelector('button') as HTMLButtonElement;
    btn.textContent = t.embedLoad;
    btn.setAttribute('aria-label', `${t.embedLoad}: ${title}`);
    (el.querySelector('.tmc-embed-card p') as HTMLElement).textContent = t.embedBody;
    btn.addEventListener('click', load, { once: true });
  });
};

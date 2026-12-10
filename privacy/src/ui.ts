import type { ConsentKernel, ConsentSnapshot } from '@c15t/core';
import { createPreferenceDraft, type PreferenceDraft } from '@c15t/core/preference-draft';
import { saveConsentBlanket, saveConsentSurface, showConsentSurface } from '@c15t/core/surface-actions';
import { sendConsentRecord, type RecordMethod } from './records';
import type { Strings } from './strings';
import type { Lang, OptionalCategory, PrivacyConfig, PrivacyZone } from './types';
import { zoneAllowsOptionalVendors } from './zones';

/* Royal Violet Privacy: dark Ink floating banner + preferences dialog. Markup is built once and reused.
   Only a visitor's click or key press records a choice (never page load, scroll or time). */

const SHIELD =
  '<svg class="tmc-icon" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false">' +
  '<path d="M12 3 4.5 6v5.6c0 4.4 3.1 8.4 7.5 9.4 4.4-1 7.5-5 7.5-9.4V6L12 3Z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>' +
  '<path d="m8.8 12.2 2.2 2.2 4.4-4.6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const CLOSE =
  '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';

const esc = (s: string): string =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string);

const reduced = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches;

export interface ConsentUI {
  openSettings: (trigger?: HTMLElement | null) => void;
  dispose: () => void;
}

export interface UIOptions {
  kernel: ConsentKernel;
  cfg: PrivacyConfig;
  zone: PrivacyZone;
  lang: Lang;
  t: Strings;
  categories: OptionalCategory[];
  /** Current path relative to the site root, for the consent record. */
  path: string;
}

export const mountConsentUI = ({ kernel, cfg, zone, lang, t, categories, path }: UIOptions): ConsentUI => {
  const dir = lang === 'he' ? 'rtl' : 'ltr';
  const privacyHref = cfg.legal.privacyPolicy[lang];
  const cookieHref = cfg.legal.cookiePolicy[lang];
  const links =
    `<p class="tmc-links"><a href="${esc(privacyHref)}">${esc(t.privacyPolicy)}</a>` +
    `<span aria-hidden="true">·</span><a href="${esc(cookieHref)}">${esc(t.cookiePolicy)}</a></p>`;

  /* ---------- banner (non-modal: the rest of the page stays usable) ---------- */
  const banner = document.createElement('section');
  banner.className = 'tmc tmc-banner';
  banner.dir = dir;
  banner.lang = lang;
  banner.hidden = true;
  banner.setAttribute('aria-label', t.bannerRegion);
  banner.innerHTML =
    `<div class="tmc-top">${SHIELD}<span class="tmc-label">${esc(t.label)}</span></div>` +
    `<h2 class="tmc-title" id="tmc-banner-title">${esc(t.title)}</h2>` +
    `<p class="tmc-body">${esc(t.body)}</p>` +
    links +
    `<div class="tmc-actions">` +
    `<button type="button" class="tmc-btn" data-tmc="reject" aria-label="${esc(t.rejectAllAria)}">${esc(t.rejectAll)}</button>` +
    `<button type="button" class="tmc-btn" data-tmc="accept" aria-label="${esc(t.acceptAllAria)}">${esc(t.acceptAll)}</button>` +
    `</div>` +
    `<button type="button" class="tmc-manage" data-tmc="customize" aria-haspopup="dialog">${esc(t.manage)}</button>`;

  /* ---------- preferences dialog (modal, native <dialog>: focus trap + Escape) ---------- */
  const dialog = document.createElement('dialog');
  dialog.className = 'tmc tmc-dialog';
  dialog.dir = dir;
  dialog.lang = lang;
  dialog.setAttribute('aria-labelledby', 'tmc-dialog-title');
  dialog.setAttribute('aria-describedby', 'tmc-dialog-desc');
  const catRow = (id: string, title: string, body: string, control: string) =>
    `<div class="tmc-cat"><div class="tmc-cat-text"><h3 id="tmc-cat-${id}">${esc(title)}</h3>` +
    `<p id="tmc-cat-${id}-desc">${esc(body)}</p></div>${control}</div>`;
  const toggle = (id: OptionalCategory) =>
    `<label class="tmc-switch"><input type="checkbox" role="switch" name="${id}" ` +
    `aria-labelledby="tmc-cat-${id}" aria-describedby="tmc-cat-${id}-desc"><span class="tmc-track" aria-hidden="true"></span>` +
    `<span class="tmc-state" aria-hidden="true"></span></label>`;
  const catCopy: Record<OptionalCategory, [string, string]> = {
    measurement: [t.measurementTitle, t.measurementBody],
    marketing: [t.marketingTitle, t.marketingBody],
  };
  dialog.innerHTML =
    `<div class="tmc-dialog-inner">` +
    `<div class="tmc-dialog-head"><div class="tmc-top">${SHIELD}<span class="tmc-label">${esc(t.label)}</span></div>` +
    `<button type="button" class="tmc-x" data-tmc="close" aria-label="${esc(t.close)}">${CLOSE}</button></div>` +
    `<h2 class="tmc-title" id="tmc-dialog-title">${esc(t.dialogTitle)}</h2>` +
    `<p class="tmc-body" id="tmc-dialog-desc">${esc(t.dialogBody)}</p>` +
    (zoneAllowsOptionalVendors(zone) ? '' : `<p class="tmc-note">${esc(t.restrictedNote)}</p>`) +
    `<div class="tmc-cats">` +
    catRow('necessary', t.necessaryTitle, t.necessaryBody, `<span class="tmc-always">${esc(t.alwaysActive)}</span>`) +
    categories.map((c) => catRow(c, catCopy[c][0], catCopy[c][1], toggle(c))).join('') +
    `</div>` +
    `<p class="tmc-note" data-tmc-gpc hidden>${esc(t.gpcNote)}</p>` +
    links +
    `<div class="tmc-actions">` +
    `<button type="button" class="tmc-btn" data-tmc="reject" aria-label="${esc(t.rejectAllAria)}">${esc(t.rejectAll)}</button>` +
    `<button type="button" class="tmc-btn" data-tmc="accept" aria-label="${esc(t.acceptAllAria)}">${esc(t.acceptAll)}</button>` +
    `</div>` +
    `<button type="button" class="tmc-save" data-tmc="save">${esc(t.save)}</button>` +
    `</div>`;

  const status = document.createElement('div');
  status.className = 'tmc-sr';
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');

  document.body.append(banner, dialog, status);

  /* ---------- state ---------- */
  let draft: PreferenceDraft | null = null;
  let stopDraft: (() => void) | null = null;
  let returnFocus: HTMLElement | null = null;
  let bannerTimer = 0;
  let saving = false;

  const switches = (): HTMLInputElement[] => Array.from(dialog.querySelectorAll<HTMLInputElement>('input[role="switch"]'));

  const paintSwitches = () => {
    if (!draft) return;
    const st = draft.getState();
    const snap = kernel.getSnapshot();
    const gpcDenies = snap.privacySignals.gpc.detected && snap.policyRule.privacySignals.gpc.denyCategories.length > 0;
    for (const input of switches()) {
      const name = input.name as OptionalCategory;
      const v = !!(st.values as Record<string, boolean>)[name];
      const lockedByGpc = gpcDenies && (snap.policyRule.privacySignals.gpc.denyCategories as readonly string[]).includes(name);
      input.checked = lockedByGpc ? false : v;
      input.disabled = lockedByGpc;
      const state = input.parentElement?.querySelector('.tmc-state');
      if (state) state.textContent = input.checked ? t.on : t.off;
    }
    const gpc = dialog.querySelector<HTMLElement>('[data-tmc-gpc]');
    if (gpc) gpc.hidden = !gpcDenies;
  };

  const announce = (msg: string) => {
    status.textContent = '';
    window.setTimeout(() => { status.textContent = msg; }, 60);
  };

  /* Coordinated positioning: on wide screens, narrow the banner so it does not cover the VSL player
     (or any element marked data-tmc-avoid) beside it. Never moves or changes the other component. */
  let fitRaf = 0;
  const fitBanner = () => {
    fitRaf = 0;
    if (banner.hidden) return;
    banner.style.width = '';
    if (window.innerWidth <= 600) return;
    const b = banner.getBoundingClientRect();
    let limit = Infinity;
    document.querySelectorAll<HTMLElement>('[data-tmc-avoid], .vsl').forEach((el) => {
      const r = el.getBoundingClientRect();
      if (!r.width || r.bottom <= b.top || r.top >= b.bottom) return; // no vertical overlap with the banner
      const margin = dir === 'rtl' ? window.innerWidth - r.right : r.left;
      limit = Math.min(limit, margin - 24 - 12);
    });
    if (limit < b.width && limit >= 296) banner.style.width = `${Math.floor(limit)}px`;
  };
  const queueFit = () => { if (!fitRaf) fitRaf = requestAnimationFrame(fitBanner); };
  window.addEventListener('resize', queueFit, { passive: true });
  window.addEventListener('scroll', queueFit, { passive: true });

  const showBanner = (on: boolean) => {
    window.clearTimeout(bannerTimer);
    const root = document.documentElement;
    if (on) {
      if (!banner.hidden && banner.classList.contains('is-in')) return;
      banner.hidden = false;
      root.classList.add('tmc-banner-open');
      fitBanner();
      if (reduced()) { banner.classList.add('is-in'); return; }
      requestAnimationFrame(() => requestAnimationFrame(() => banner.classList.add('is-in')));
    } else {
      if (banner.hidden) return;
      root.classList.remove('tmc-banner-open');
      banner.classList.remove('is-in');
      const done = () => { banner.hidden = true; };
      if (reduced()) done(); else bannerTimer = window.setTimeout(done, 170);
    }
  };

  const openDialog = () => {
    if (dialog.open) return;
    if (!draft) {
      draft = createPreferenceDraft(kernel);
      stopDraft = draft.subscribe(paintSwitches);
    }
    draft.reset(); // restore the saved choices every time it opens
    paintSwitches();
    dialog.showModal();
    dialog.classList.toggle('is-in', true);
    (dialog.querySelector<HTMLElement>('.tmc-x') as HTMLElement).focus();
  };

  const closeDialog = () => {
    if (dialog.open) dialog.close();
  };

  const restoreFocus = () => {
    const target = returnFocus && returnFocus.isConnected && !returnFocus.closest('[hidden]') ? returnFocus : null;
    returnFocus = null;
    if (target) target.focus();
    else if (!banner.hidden) banner.querySelector<HTMLElement>('[data-tmc="customize"]')?.focus();
  };

  // Escape / close button: nothing is saved; the banner comes back if a choice is still owed.
  dialog.addEventListener('close', () => {
    draft?.reset();
    if (kernel.getSnapshot().activeUI === 'dialog') void showConsentSurface(kernel, 'none');
    window.setTimeout(restoreFocus, 0);
  });
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) closeDialog(); // backdrop click = close without saving
  });
  // Keep Tab cycling inside the modal (a native modal dialog lets focus leave to the browser chrome).
  dialog.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab') return;
    const f = Array.from(dialog.querySelectorAll<HTMLElement>('button, a[href], input:not([disabled])')).filter((el) => el.offsetParent !== null || el.getClientRects().length > 0);
    if (!f.length) return;
    const first = f[0] as HTMLElement;
    const last = f[f.length - 1] as HTMLElement;
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });
  dialog.addEventListener('change', (e) => {
    const input = e.target as HTMLInputElement;
    if (input && input.getAttribute('role') === 'switch' && draft) {
      draft.set(input.name as OptionalCategory, input.checked);
      const state = input.parentElement?.querySelector('.tmc-state');
      if (state) state.textContent = input.checked ? t.on : t.off;
    }
  });

  const afterSave = (ok: boolean, method: RecordMethod) => {
    if (!ok) return;
    const recorded = sendConsentRecord(kernel, cfg, method, lang, path);
    announce(cfg.backend.mode === 'hosted' || recorded ? t.saved : t.savedLocalOnly);
  };

  const act = async (action: string, source: HTMLElement) => {
    if (saving && action !== 'customize' && action !== 'close') return;
    if (action === 'customize') {
      returnFocus = source;
      void showConsentSurface(kernel, 'dialog');
      return;
    }
    if (action === 'close') { closeDialog(); return; }
    saving = true;
    try {
      if (action === 'accept' || action === 'reject') {
        const r = await saveConsentBlanket(kernel, action === 'accept' ? 'all' : 'none', null);
        draft?.reset();
        closeDialog();
        afterSave(!!(r && r.ok), action === 'accept' ? 'accept_all' : 'reject_all');
      } else if (action === 'save' && draft) {
        const d = draft;
        const r = await saveConsentSurface(kernel, () => d.save(), () => !d.getState().isDirty);
        if (r && r.ok) closeDialog();
        afterSave(!!(r && r.ok), 'custom');
      }
    } finally {
      saving = false;
    }
  };

  const onClick = (e: Event) => {
    const btn = (e.target as HTMLElement).closest<HTMLElement>('[data-tmc]');
    if (!btn) return;
    void act(btn.dataset.tmc as string, btn);
  };
  banner.addEventListener('click', onClick);
  dialog.addEventListener('click', onClick);

  /* ---------- render from the c15t snapshot ---------- */
  const render = (snap: ConsentSnapshot) => {
    const resolved = snap.resolution.status === 'matched';
    // Outside Zone A no banner is shown: nothing optional can run there, so there is nothing to ask.
    const wantBanner = resolved && snap.activeUI === 'banner' && zoneAllowsOptionalVendors(zone);
    showBanner(wantBanner);
    if (resolved && snap.activeUI === 'dialog') openDialog();
    else if (dialog.open && snap.activeUI !== 'dialog') closeDialog();
  };
  const stop = kernel.subscribe(render);
  render(kernel.getSnapshot());

  return {
    openSettings: (trigger) => {
      returnFocus = trigger ?? (document.activeElement as HTMLElement | null);
      void showConsentSurface(kernel, 'dialog');
      // A failed or pending policy still lets the visitor see and reject (fail closed).
      if (!dialog.open) openDialog();
    },
    dispose: () => {
      stop();
      window.removeEventListener('resize', queueFit);
      window.removeEventListener('scroll', queueFit);
      stopDraft?.();
      banner.remove();
      dialog.remove();
      status.remove();
    },
  };
};

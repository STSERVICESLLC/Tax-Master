import { hosted, local } from '@c15t/core';
import { createConsentRuntime } from '@c15t/core/runtime';
import { mountEmbeds } from './embeds';
import { buildPolicyRules } from './policy';
import { STRINGS, pageLang } from './strings';
import type { OptionalCategory, PrivacyConfig, PrivacyZone } from './types';
import { mountConsentUI, type ConsentUI } from './ui';
import { buildScripts, sendEvent } from './vendors';
import { resolveZone } from './zones';

/* Tax Master privacy layer entry point: one c15t runtime per page, one consent state, privacy zones first. */

export const VERSION = '1.1.0';
export const STORAGE_KEY = 'tm-consent';

declare global {
  interface Window {
    TM_PRIVACY_CONFIG?: Partial<PrivacyConfig>;
    TMPrivacy?: TMPrivacyAPI;
  }
}

export interface TMPrivacyAPI {
  version: string;
  zone: PrivacyZone;
  /** Open the preferences dialog (Cookie Settings). */
  openSettings: (trigger?: HTMLElement | null) => void;
  /** Effective permissions right now (zone policy already applied: false outside Zone A). */
  permissions: () => { measurement: boolean; marketing: boolean };
  /** Send an allowlisted, non-sensitive marketing event. Returns false when nothing was sent. */
  track: (name: string, props?: unknown) => boolean;
}

const OPTIONAL: readonly OptionalCategory[] = ['measurement', 'marketing'];

/* Site root = two levels above this script (site/assets/privacy/tm-privacy.js). Captured while the script runs,
   so routes and legal links also work when the site is served under a sub-path (previews). */
const SCRIPT_SRC = (document.currentScript as HTMLScriptElement | null)?.src || location.origin + '/assets/privacy/tm-privacy.js';
const SITE_ROOT = new URL('../../', SCRIPT_SRC);

/** Current path relative to the site root, always starting with '/'. */
const sitePath = (): string => {
  const root = SITE_ROOT.pathname;
  const p = location.pathname;
  return p.startsWith(root) ? '/' + p.slice(root.length) : p;
};
const siteHref = (rel: string): string => new URL(rel.replace(/^\//, ''), SITE_ROOT).href;

/** Validate the editable config; anything missing or malformed falls back to the strictest value. */
const readConfig = (raw: Partial<PrivacyConfig> | undefined): PrivacyConfig => {
  const r = (raw || {}) as Partial<PrivacyConfig>;
  const days = Number(r.consentLifetimeDays);
  const cats = Array.isArray(r.categories) ? r.categories.filter((c): c is OptionalCategory => OPTIONAL.includes(c)) : [];
  const legal = r.legal || ({} as PrivacyConfig['legal']);
  const path = (p: PrivacyConfig['legal']['privacyPolicy'] | undefined, fallback: string) => ({
    en: siteHref(p?.en || fallback),
    he: siteHref(p?.he || p?.en || fallback),
    es: siteHref(p?.es || p?.en || fallback),
  });
  return {
    policyVersion: typeof r.policyVersion === 'string' && r.policyVersion ? r.policyVersion : 'unversioned',
    consentLifetimeDays: Number.isFinite(days) && days > 0 && days <= 395 ? Math.floor(days) : 180,
    backend: {
      mode: r.backend?.mode === 'hosted' && /^https:\/\//.test(r.backend.backendURL || '') ? 'hosted' : 'local',
      backendURL: r.backend?.backendURL || '',
    },
    records: {
      endpoint: typeof r.records?.endpoint === 'string' && /^\/[A-Za-z0-9/_-]+$/.test(r.records.endpoint) ? siteHref(r.records.endpoint) : '',
    },
    categories: cats.length ? cats : ['measurement', 'marketing'],
    marketingRoutes: Array.isArray(r.marketingRoutes) ? r.marketingRoutes.filter((x) => typeof x === 'string') : [],
    legal: {
      approved: legal.approved === true,
      privacyPolicy: path(legal.privacyPolicy, 'privacy-policy/'),
      cookiePolicy: path(legal.cookiePolicy, 'cookie-policy/'),
    },
    vendors: {
      ga4: { measurementId: String(r.vendors?.ga4?.measurementId || '') },
      metaPixel: { pixelId: String(r.vendors?.metaPixel?.pixelId || '') },
    },
  };
};

const boot = (): void => {
  if (window.TMPrivacy) return; // one runtime per page
  const cfg = readConfig(window.TM_PRIVACY_CONFIG);
  const zone = resolveZone(sitePath(), cfg.marketingRoutes);
  const lang = pageLang(document);
  const t = STRINGS[lang];
  document.documentElement.dataset.privacyZone = zone;

  const policyRules = buildPolicyRules(cfg, cfg.categories);
  const runtime = createConsentRuntime({
    mode:
      cfg.backend.mode === 'hosted'
        ? hosted({ backendURL: cfg.backend.backendURL })
        : local({ policyRules, acknowledgeNoRecords: true }),
    policyRules,
    scripts: buildScripts(cfg, zone),
    consentCategories: ['necessary', ...cfg.categories],
    storageConfig: { storageKey: STORAGE_KEY, defaultExpiryDays: cfg.consentLifetimeDays, crossSubdomain: false },
    reloadOnConsentRevoked: true, // a withdrawn vendor is removed by a fresh document, never just hidden
    windowDebug: false,
    journey: false,
    callbacks: {
      onError: () => {
        /* Fail closed: vendors only ever load through c15t after a recorded choice. Log nothing sensitive. */
      },
    },
  });
  const kernel = runtime.kernel;

  const permissions = () => {
    const p = kernel.getSnapshot().effectivePermissions;
    const allowed = zone === 'marketing' && kernel.getSnapshot().resolution.status === 'matched';
    return { measurement: allowed && !!p.measurement, marketing: allowed && !!p.marketing };
  };

  let ui: ConsentUI | null = null;
  try {
    ui = mountConsentUI({ kernel, cfg, zone, lang, t, categories: cfg.categories, path: sitePath() });
  } catch {
    ui = null;
  }
  runtime.start();

  // Cookie Settings: any element with data-tm-cookie-settings reopens the real preferences dialog.
  document.addEventListener('click', (e) => {
    const trigger = (e.target as HTMLElement).closest<HTMLElement>('[data-tm-cookie-settings]');
    if (!trigger) return;
    e.preventDefault();
    ui?.openSettings(trigger);
  });
  document.querySelectorAll<HTMLElement>('[data-tm-cookie-settings][hidden]').forEach((el) => { el.hidden = false; });

  mountEmbeds(zone, () => permissions(), t);

  window.TMPrivacy = {
    version: VERSION,
    zone,
    openSettings: (trigger) => ui?.openSettings(trigger ?? null),
    permissions,
    track: (name, props) => sendEvent(zone, permissions(), name, props),
  };

  window.addEventListener('pagehide', (event) => {
    if ((event as PageTransitionEvent).persisted) return;
    runtime.dispose();
  });
};

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
else boot();

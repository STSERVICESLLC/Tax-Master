import type { ConsentState, Script } from '@c15t/core';
import type { MarketingEventName, MarketingEvents, PrivacyConfig, PrivacyZone } from './types';
import { zoneAllowsOptionalVendors } from './zones';

/* -------------------------------------------------------------------------------------------------
   Vendor registry. The ONLY place a tracking vendor may be added (see docs/privacy/adding-a-vendor.md).
   Each vendor:
     - is registered with c15t's script loader under one consent category, so it never loads before consent;
     - is registered only when the page's privacy zone allows optional vendors (Zone A);
     - receives only the allowlisted events below, through track().
   No vendor tag may be added to HTML directly.
------------------------------------------------------------------------------------------------- */

type Gtag = (...args: unknown[]) => void;
type Fbq = ((...args: unknown[]) => void) & { callMethod?: unknown; queue?: unknown[]; loaded?: boolean; version?: string; push?: unknown };
interface VendorWindow extends Window {
  dataLayer?: unknown[];
  gtag?: Gtag;
  fbq?: Fbq;
  _fbq?: Fbq;
}
const w = window as VendorWindow;

const ID_GA4 = /^G-[A-Z0-9]{4,16}$/;
const ID_META = /^\d{6,20}$/;

/** URL without query string or fragment: campaign or partner parameters never reach a vendor. */
export const cleanPageLocation = (): string => location.origin + location.pathname;

/** Google Consent Mode v2 signals. Analytics never implies advertising. */
const googleConsent = (c: Partial<ConsentState>) => ({
  analytics_storage: c.measurement ? 'granted' : 'denied',
  ad_storage: c.marketing ? 'granted' : 'denied',
  ad_user_data: c.marketing ? 'granted' : 'denied',
  ad_personalization: c.marketing ? 'granted' : 'denied',
});

const ensureGtag = (): Gtag => {
  w.dataLayer = w.dataLayer || [];
  if (!w.gtag) {
    // eslint-disable-next-line prefer-rest-params
    w.gtag = function gtag() { (w.dataLayer as unknown[]).push(arguments); };
  }
  return w.gtag;
};

const ga4Scripts = (id: string): Script[] => [
  {
    id: 'tm-ga4',
    category: 'measurement',
    src: `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`,
    async: true,
    // Basic Consent Mode: gtag.js is not requested before Analytics consent. Defaults are still set to
    // denied before any config command, then updated from the visitor's actual choice.
    onBeforeLoad: ({ consents }) => {
      const gtag = ensureGtag();
      gtag('consent', 'default', { ...googleConsent({}), wait_for_update: 500 });
      gtag('consent', 'update', googleConsent(consents));
      gtag('set', 'ads_data_redaction', true);
      gtag('set', 'url_passthrough', false);
      gtag('js', new Date());
      gtag('config', id, {
        page_location: cleanPageLocation(),
        page_referrer: '',
        allow_google_signals: !!consents.marketing,
        allow_ad_personalization_signals: !!consents.marketing,
      });
    },
    onConsentChange: ({ consents }) => {
      ensureGtag()('consent', 'update', googleConsent(consents));
    },
  },
];

const metaScripts = (id: string): Script[] => [
  {
    id: 'tm-meta-pixel',
    category: 'marketing',
    src: 'https://connect.facebook.net/en_US/fbevents.js',
    async: true,
    onBeforeLoad: () => {
      if (!w.fbq) {
        const n: Fbq = function fbq(...args: unknown[]) {
          if (n.callMethod) (n.callMethod as (...a: unknown[]) => void)(...args);
          else (n.queue as unknown[]).push(args);
        } as Fbq;
        n.push = n;
        n.loaded = true;
        n.version = '2.0';
        n.queue = [];
        w.fbq = n;
        w._fbq = n;
      }
      // No automatic button/metadata collection and no advanced matching (no customer data parameters).
      w.fbq('set', 'autoConfig', false, id);
      w.fbq('init', id);
      w.fbq('track', 'PageView');
    },
  },
];

/** The c15t scripts for this page. Empty outside Zone A, whatever the visitor chose. */
export const buildScripts = (cfg: PrivacyConfig, zone: PrivacyZone): Script[] => {
  if (!zoneAllowsOptionalVendors(zone)) return [];
  const out: Script[] = [];
  const ga = (cfg.vendors.ga4.measurementId || '').trim();
  const meta = (cfg.vendors.metaPixel.pixelId || '').trim();
  if (ga && ID_GA4.test(ga) && cfg.categories.includes('measurement')) out.push(...ga4Scripts(ga));
  if (meta && ID_META.test(meta) && cfg.categories.includes('marketing')) out.push(...metaScripts(meta));
  return out;
};

/* ---------------------------------- allowlisted events ---------------------------------- */

const EVENT_SCHEMA: { [K in MarketingEventName]: { [P in keyof MarketingEvents[K]]: readonly string[] } } = {
  cta_click: { placement: ['hero', 'offer', 'closing', 'sticky', 'announce'] },
  vsl_start: { lang: ['en', 'he', 'es'] },
  vsl_complete: { lang: ['en', 'he', 'es'] },
};

/** Keep only allowlisted properties with allowlisted values. Anything else is dropped, never forwarded. */
export const sanitizeEvent = (name: string, props: unknown): Record<string, string> | null => {
  if (!Object.prototype.hasOwnProperty.call(EVENT_SCHEMA, name)) return null;
  const schema = EVENT_SCHEMA[name as MarketingEventName] as Record<string, readonly string[]>;
  const src = (props && typeof props === 'object' ? props : {}) as Record<string, unknown>;
  const out: Record<string, string> = {};
  for (const key of Object.keys(schema)) {
    const v = src[key];
    const allowed = schema[key] ?? [];
    if (typeof v === 'string' && allowed.includes(v)) out[key] = v;
  }
  return out;
};

/** Send an allowlisted event to the vendors the visitor allowed. No-op outside Zone A or without consent. */
export const sendEvent = (zone: PrivacyZone, consents: Partial<ConsentState>, name: string, props: unknown): boolean => {
  if (!zoneAllowsOptionalVendors(zone)) return false;
  const clean = sanitizeEvent(name, props);
  if (!clean) return false;
  let sent = false;
  if (consents.measurement && w.gtag) { w.gtag('event', name, clean); sent = true; }
  if (consents.marketing && w.fbq) { w.fbq('trackCustom', name, clean); sent = true; }
  return sent;
};

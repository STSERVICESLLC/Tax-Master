/** Shapes shared by the Tax Master privacy layer. Plain data, no behaviour. */

/** c15t optional category ids used by Tax Master. Analytics = measurement, Advertising = marketing. */
export type OptionalCategory = 'measurement' | 'marketing';

/** Visitor-facing languages. Spanish copy exists although no Spanish page does yet. */
export type Lang = 'en' | 'he' | 'es';

/**
 * Privacy zones. Only `marketing` may ever load optional vendors.
 *  - marketing:  Zone A, public marketing pages on the explicit allowlist.
 *  - onboarding: Zone B+C, tax onboarding including package selection and checkout (one document today).
 *  - checkout:   Zone C, a future standalone checkout or payment route.
 *  - private:    Zone D, customer portal / documents / account areas.
 *  - restricted: any route not on the allowlist (fail closed).
 */
export type PrivacyZone = 'marketing' | 'onboarding' | 'checkout' | 'private' | 'restricted';

export interface LocalizedPath {
  en: string;
  he: string;
  es: string;
}

export interface PrivacyConfig {
  policyVersion: string;
  consentLifetimeDays: number;
  backend: { mode: 'local' | 'hosted'; backendURL: string };
  /** Own consent-records endpoint (absolute URL). Empty = no server-side record. */
  records: { endpoint: string };
  categories: OptionalCategory[];
  marketingRoutes: string[];
  legal: { approved: boolean; privacyPolicy: LocalizedPath; cookiePolicy: LocalizedPath };
  vendors: {
    ga4: { measurementId: string };
    metaPixel: { pixelId: string };
  };
}

/** Allowlisted, non-sensitive marketing events. Nothing else can be sent. */
export interface MarketingEvents {
  cta_click: { placement: 'hero' | 'offer' | 'closing' | 'sticky' | 'announce' };
  vsl_start: { lang: 'en' | 'he' | 'es' };
  vsl_complete: { lang: 'en' | 'he' | 'es' };
}
export type MarketingEventName = keyof MarketingEvents;

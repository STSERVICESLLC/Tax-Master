import type { PrivacyZone } from './types';

/**
 * Restricted prefixes win over the marketing allowlist, so a misconfigured allowlist can never open
 * onboarding, checkout or a customer area to optional vendors.
 */
const RESTRICTED_PREFIXES: ReadonlyArray<readonly [string, PrivacyZone]> = [
  ['/tax-onboarding', 'onboarding'],
  ['/tax-master-onboarding', 'onboarding'],
  ['/onboarding', 'onboarding'],
  ['/checkout', 'checkout'],
  ['/pay', 'checkout'],
  ['/payment', 'checkout'],
  ['/portal', 'private'],
  ['/account', 'private'],
  ['/app', 'private'],
  ['/client', 'private'],
  ['/documents', 'private'],
];

const normalise = (path: string): string => {
  let p = path.split(/[?#]/)[0] || '/';
  try {
    p = decodeURIComponent(p);
  } catch {
    /* keep the raw path */
  }
  p = p.replace(/\/{2,}/g, '/').toLowerCase();
  return p.startsWith('/') ? p : '/' + p;
};

/** Resolve the privacy zone of a path. Unknown paths are `restricted` (fail closed). */
export const resolveZone = (path: string, marketingRoutes: readonly string[]): PrivacyZone => {
  const p = normalise(path);
  for (const [prefix, zone] of RESTRICTED_PREFIXES) {
    if (p === prefix || p.startsWith(prefix + '/') || p.startsWith(prefix + '.')) return zone;
  }
  const allow = new Set(marketingRoutes.map(normalise));
  return allow.has(p) ? 'marketing' : 'restricted';
};

/** Only Zone A may ever run optional analytics or advertising. Zone policy outranks visitor consent. */
export const zoneAllowsOptionalVendors = (zone: PrivacyZone): boolean => zone === 'marketing';

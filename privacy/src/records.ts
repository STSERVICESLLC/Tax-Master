import type { ConsentKernel } from '@c15t/core';
import type { Lang, PrivacyConfig } from './types';

/* Consent records: after each saved choice, send one small record to Tax Master's own endpoint
   (Netlify Function /api/consent, stored in Netlify Blobs). No IP, name, email or tax data is sent.
   Fire-and-forget: a failed send never blocks or changes the visitor's choice. */

export type RecordMethod = 'accept_all' | 'reject_all' | 'custom';

const randomId = (): string => {
  const b = new Uint8Array(16);
  crypto.getRandomValues(b);
  return Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
};

export const sendConsentRecord = (
  kernel: ConsentKernel,
  cfg: PrivacyConfig,
  method: RecordMethod,
  lang: Lang,
  path: string,
): boolean => {
  const endpoint = cfg.records.endpoint;
  if (!endpoint) return false;
  try {
    const snap = kernel.getSnapshot();
    const cats = snap.explicitChoice?.categories || {};
    const sid = snap.subject?.subjectId;
    const body = JSON.stringify({
      v: 1,
      id: typeof sid === 'string' && /^[A-Za-z0-9_-]{16,64}$/.test(sid) ? sid : randomId(),
      policyVersion: cfg.policyVersion,
      method,
      choices: { measurement: !!cats.measurement?.value, marketing: !!cats.marketing?.value },
      gpc: (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true,
      lang,
      path: /^\/[A-Za-z0-9/._-]{0,120}$/.test(path) ? path : '/',
      clientTime: new Date().toISOString(),
    });
    const blob = new Blob([body], { type: 'application/json' });
    if (navigator.sendBeacon && navigator.sendBeacon(endpoint, blob)) return true;
    void fetch(endpoint, { method: 'POST', body, headers: { 'Content-Type': 'application/json' }, keepalive: true, credentials: 'omit' }).catch(() => {});
    return true;
  } catch {
    return false;
  }
};

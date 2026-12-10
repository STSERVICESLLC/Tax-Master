import type { PolicyRule } from '@c15t/core';
import type { OptionalCategory, PrivacyConfig } from './types';

/**
 * Tax Master consent policy: a privacy-first opt-in baseline everywhere.
 *
 * The same strict opt-in rule is used for every jurisdiction (EEA, UK, Switzerland, US, Israel and unknown),
 * because the visitor's location is not known in local mode and the product policy is opt-in regardless.
 * Regional rules can be added later on a hosted backend; they may only ever be stricter, never looser,
 * without the owner's and counsel's approval. The page language is never used to infer a jurisdiction.
 */
export const buildPolicyRules = (cfg: PrivacyConfig, categories: OptionalCategory[]): PolicyRule[] => {
  const base = {
    model: 'opt-in' as const,
    prompt: 'choice' as const,
    categories: [...categories],
    scopeMode: 'strict' as const,
    preselectedCategories: [],
    actions: ['accept', 'reject', 'customize'] as Array<'accept' | 'reject' | 'customize'>,
    validity: { choiceDays: cfg.consentLifetimeDays, noticeDays: cfg.consentLifetimeDays },
    // GPC denies advertising (sale / sharing / targeted advertising). Analytics stays a separate choice.
    privacySignals: { gpc: { denyCategories: categories.filter((c) => c === 'marketing') } },
    // Bumping policyVersion changes the prompt fingerprint: returning visitors are asked again.
    copyRevision: cfg.policyVersion,
    i18n: { messageProfile: 'preferences' },
    // No IP address or user agent in consent proofs.
    proof: { storeIp: false, storeUserAgent: false, storeLanguage: true },
    review: {
      status: 'pending' as const,
      assumptions: [
        'Proposed product policy: opt-in everywhere, 180-day validity, GPC denies marketing. Not a legal verdict.',
      ],
    },
  };
  return [
    { id: 'tm-global-opt-in', match: { isDefault: true }, ...base },
    { id: 'tm-unknown-location-opt-in', match: { fallback: true }, ...base },
  ];
};

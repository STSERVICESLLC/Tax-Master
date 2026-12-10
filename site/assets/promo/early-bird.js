/* Tax Master Early Bird: the one place the campaign discount and deadline live.
   Read by the tax onboarding (/tax-onboarding/) and the tax season campaign page (/tax-season/).

   pct         exact discount label used in the onboarding packages and receipt (prices there are the
               owner-approved fixed amounts; this file does not change any price or calculation)
   displayPct  label for marketing copy (owner 2026-12-09 refinement copy uses 16.67%)
   endsAt      first moment the offer and the open enrollment route are over.
               2027-02-01T00:00:00-05:00 = through January 31, 2027 11:59:59 PM US Eastern, the same
               end-of-day ET convention the January 15 deadline used. Owner policy on time zone,
               inclusivity and in-progress sessions is still to be confirmed.

   This is a visitor-clock UI switch for review, not enforcement: a real checkout must re-check the
   deadline on the server. Review only: ?promoNow=2027-02-01T00:00:00-05:00 pretends it is that moment.
   reviewClock: ?promoNow is ignored on the production domains (taxmasterglobal.com/.co/.net), so nobody can
   bring the offer back on the live site by editing the URL. It still works locally and on Netlify previews. */
window.TM_EARLY_BIRD = Object.freeze({
  name: 'Early Bird Offer',
  pct: '16.67',
  displayPct: '16.67',
  untilText: 'January 31, 2027',
  untilTextHe: '31 בינואר 2027',
  untilShortHe: '31.1.2027',
  untilDayHe: '31 בינואר',
  untilDayEn: 'January 31',
  closedFromEn: 'February 1',
  closedFromHe: '1 בפברואר',
  endsAt: '2027-02-01T00:00:00-05:00',
  reviewClock: !/(^|\.)taxmasterglobal\.(com|co|net)$/i.test(location.hostname)
});

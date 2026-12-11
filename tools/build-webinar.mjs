// Builds the webinar landing pages from the live main pages, so the two never drift apart:
//   site/index.html     -> site/webinar/index.html     (English, /webinar/)
//   site/he/index.html  -> site/he/webinar/index.html  (Hebrew,  /he/webinar/)
// Same layout, VSL, pain points, sample reports, January 31 section, FAQ design, footer and consent layer.
// Only the webinar copy below is swapped in; event details come from site/assets/webinar/webinar.config.js.
// Re-run after any change to the main pages:   node tools/build-webinar.mjs
// Each swap must match exactly once, so a changed main page stops the build instead of producing a broken page.
import fs from 'fs';
import path from 'path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const V = '20261211-w10'; // cache-busting tag for the webinar assets

const ARROW = '<svg aria-hidden="true"><use href="#i-arrow"/></svg>';

const COPY = {
  en: {
    src: 'site/index.html', out: 'site/webinar/index.html',
    langLinkFrom: 'href="../he/"', langLinkTo: 'href="../he/webinar/"',
    alternates: '<link rel="alternate" hreflang="en" href="./">\n<link rel="alternate" hreflang="he" href="../he/webinar/">',
    title: 'Tax Season Webinar · January 6, 2027 | Tax Master',
    desc: 'Join Tax Master’s live tax season webinar for U.S. real estate investors on Wednesday, January 6, 2027.',
    ogDesc: 'Learn how to prepare your U.S. real estate investments for tax season. Register for the webinar on January 6, 2027.',
    announce: '<strong>Live Tax Season Webinar</strong><span aria-hidden="true"> · </span><span class="nw" data-ev="date">January 6, 2027</span>',
    sub: 'Join our live webinar and learn how to prepare your U.S. real estate investments for the upcoming tax season.',
    vslError: 'The video couldn’t load right now. You can still register for the webinar.',
    live: 'Live webinar', dateLong: 'Wednesday, January 6, 2027', tba: '<bdi>8:00 PM Israel time</bdi> / <bdi>1:00 PM EST</bdi>',
    partnerWith: 'In partnership with',
    cta: 'Register for the Webinar', micro: 'Register to receive your joining details.',
    pending: 'REGISTRATION LINK PENDING · DEV',
    quote: 'Get My Personalized Quote',
    closedNote: 'Registration for this webinar has closed.',
    liveNote: 'The webinar is live now.', liveMicro: 'Registered? Join with the details you received.',
    doneNote: 'This webinar has ended.', replay: 'Watch the Replay',
    cancelledNote: 'This webinar has been cancelled.',
    offerBody: 'The webinar on <span class="offer-when nw" data-ev="date">January 6, 2027</span> is a chance to understand how we work before open enrollment closes.',
    offerBonus: 'Join Tax Master by <span data-promo="day">January 31</span> and also receive a <span class="nw"><span data-promo="pct">16.67%</span> early-bird discount</span> on eligible Tax Master services. The discount is for Tax Master services, not for registering for the webinar.',
    faqTitle: 'Questions, answered.',
    faq: [
      ['Who is this webinar for?', 'Real estate investors with U.S. properties, whether you live in the U.S. or abroad, who want to go into tax season prepared.'],
      ['What will we cover?', 'Preparing your documents and financial records, understanding your U.S. tax filing obligations, common mistakes real estate investors should avoid, and understanding the actual financial performance of your properties.'],
      ['How do I participate?', 'Register through the Register for the Webinar button on this page. After you register, you’ll receive your joining details.'],
      ['Is it relevant to international investors?', 'Yes. Tax Master works with U.S. real estate investors, including investors who aren’t U.S. residents.'],
      ['Am I committing to Tax Master by registering?', 'No. Registering for the webinar doesn’t commit you to anything. If you’d like to work with us later, you can request a personalized quote and decide from there.'],
    ],
    faqAfter: ['What happens after January 31?', 'Tax Master’s open enrollment closes. Starting <span data-promo="from">February 1</span>, new clients are accepted only after an individual review, and the <span data-promo="pct">16.67%</span> early-bird discount ends. This deadline is separate from the webinar on <span class="nw" data-ev="date">January 6, 2027</span>.'],
    faqExpired: ['Can new clients still join?', 'Open enrollment has closed. New clients are now accepted only after an individual review.'],
    closingTitle: 'Get ready for tax season.',
    wq: { intro: 'You’ve bought properties, renovated them and rented them out.', a: 'But how much did you', b: 'actually make?',
      s1: 'Your tax return is only part of the picture.', s2: 'It’s time to understand how your investments are really performing.' },
    wmap: { eyebrow: 'What you’ll learn', a: 'Come with questions.', b: 'Leave with answers.', steps: [
      ['Get prepared', 'Know which documents and financial records to gather for tax season.'],
      ['Understand your obligations', 'Get clarity on U.S. tax reporting and filing requirements.'],
      ['Avoid common mistakes', 'Learn which mistakes real estate investors should watch out for.'],
      ['Understand your returns', 'Get a clearer picture of how your properties are actually performing.']] },
    shareAlt: 'Tax Master live webinar: Why should tax support stop after filing? Wednesday, January 6, 2027, 1:00 PM EST / 8:00 PM Israel time. In Hebrew.',
    dlg: { title: 'Register for the Webinar', when: 'Wednesday, January 6, 2027', first: 'First name', last: 'Last name', phone: 'Phone', email: 'Email', cc: 'Country code', phFirst: 'Daniel', phLast: 'Whitmore', phEmail: 'you@company.com',
      pinned: [['US', 'USA & Canada'], ['IL', 'Israel'], ['ES', 'Spain']],
      submit: 'Register for the Webinar', sending: 'Sending…', close: 'Close',
      privacy: 'We use this to send you the webinar details and to follow up about Tax Master. Nothing else. <a href="../privacy-policy/" target="_blank" rel="noopener">Privacy Policy</a>',
      errFirst: 'We need a first name.', errLast: 'We need a last name.', errEmail: 'We need an email.', badEmail: 'That email looks incomplete.',
      errPhone: 'We need a phone number.', badPhone: 'That doesn’t look like a valid {country} number.',
      calTitle: 'Add it to your calendar', calGoogle: 'Google', calOutlook: 'Outlook', calIcs: 'Apple (.ics)', calText: 'Tax Master: Live Tax Season Webinar', calDesc: 'Live webinar by Tax Master. Your joining details will be sent to you by email before the webinar.', calLoc: 'Online (joining details by email)', calLang: 'Presented in Hebrew.',
      okTitle: 'You’re registered.', okBody: 'Thank you. Your joining details will be sent to you before the webinar.', okClose: 'Back to the page',
      failTitle: 'We couldn’t complete your registration.', failBody: 'Please try again in a moment, or', failLink: 'register through our form' },
  },
  he: {
    src: 'site/he/index.html', out: 'site/he/webinar/index.html',
    langLinkFrom: 'href="../../"', langLinkTo: 'href="../../webinar/"',
    alternates: '<link rel="alternate" hreflang="he" href="./">\n<link rel="alternate" hreflang="en" href="../../webinar/">',
    title: 'וובינר עונת המס · 6 בינואר 2027 | Tax Master',
    desc: 'וובינר עונת המס בשידור חי של Tax Master למשקיעי נדל״ן בארה״ב, ביום רביעי, 6 בינואר 2027.',
    ogDesc: 'כל מה שחשוב לדעת לקראת עונת המס בארה״ב. להרשמה לוובינר ב־6 בינואר 2027.',
    announce: '<strong>וובינר עונת המס בשידור חי</strong><span aria-hidden="true"> · </span><span class="nw" data-ev="date">6 בינואר 2027</span>',
    sub: 'הצטרפו אלינו לוובינר שבו נעשה סדר בכל מה שחשוב לדעת לקראת עונת המס בארה״ב.',
    vslError: 'הסרטון לא נטען כרגע. אפשר להירשם לוובינר גם בלי לצפות בו.',
    live: 'בשידור חי', dateLong: 'יום רביעי, 6 בינואר 2027', tba: '<bdi>20:00 שעון ישראל</bdi> / <bdi>13:00 EST</bdi>',
    partnerWith: 'בשיתוף',
    cta: 'להרשמה לוובינר', micro: 'נרשמים ומקבלים את פרטי ההשתתפות.',
    pending: 'REGISTRATION LINK PENDING · DEV',
    quote: 'לקבלת הצעת מחיר מותאמת',
    closedNote: 'ההרשמה לוובינר הזה נסגרה.',
    liveNote: 'הוובינר משודר עכשיו.', liveMicro: 'נרשמתם? מצטרפים עם הפרטים שקיבלתם.',
    doneNote: 'הוובינר הסתיים.', replay: 'לצפייה בהקלטה',
    cancelledNote: 'הוובינר בוטל.',
    offerBody: 'הוובינר <span class="offer-when nw">ב־<span data-ev="date">6 בינואר 2027</span></span> הוא הזדמנות להכיר את הדרך שבה אנחנו עובדים, לפני שההרשמה הפתוחה נסגרת.',
    offerBonus: 'המצטרפים ל־<bdi>Tax Master</bdi> עד <span class="nw"><span data-promo="day">31 בינואר</span></span> נהנים גם מהנחת הצטרפות <span class="nw">של <bdi dir="ltr" data-promo="pct">16.67%</bdi></span> על שירותי <bdi>Tax Master</bdi> הזכאים. ההנחה חלה על השירותים, ואינה קשורה להרשמה לוובינר.',
    faqTitle: 'שאלות ותשובות.',
    faq: [
      ['למי הוובינר מתאים?', 'למשקיעי נדל״ן עם נכסים בארה״ב, בין אם אתם גרים בארה״ב ובין אם מחוץ לה, שרוצים להגיע מוכנים לעונת המס.'],
      ['על מה נדבר?', 'הכנת המסמכים והרשומות הכספיות, חובות הדיווח והגשת דוחות המס בארה״ב, טעויות נפוצות שמשקיעי נדל״ן צריכים להימנע מהן, ואיך להבין את הביצועים הכספיים האמיתיים של הנכסים שלכם.'],
      ['איך משתתפים?', 'נרשמים דרך כפתור ההרשמה בעמוד הזה, ולאחר ההרשמה מקבלים את פרטי ההשתתפות.'],
      ['הוובינר רלוונטי גם למשקיעים שאינם תושבי ארה״ב?', 'כן. <bdi>Tax Master</bdi> עובדת עם משקיעי נדל״ן בארה״ב, כולל משקיעים שאינם תושבי ארה״ב.'],
      ['ההרשמה לוובינר מחייבת אותי במשהו?', 'לא. ההרשמה לוובינר לא מחייבת בכלום. אם תרצו לעבוד איתנו בהמשך, תוכלו לבקש הצעת מחיר מותאמת ולהחליט.'],
    ],
    faqAfter: ['מה קורה אחרי 31 בינואר?', 'ההרשמה הפתוחה ל־<bdi>Tax Master</bdi> נסגרת. החל <span class="nw">מ־<span data-promo="from">1 בפברואר</span></span> לקוחות חדשים יתקבלו רק לאחר בחינה פרטנית, והנחת ההצטרפות <span class="nw">של <bdi dir="ltr" data-promo="pct">16.67%</bdi></span> מסתיימת. המועד הזה נפרד מהוובינר <span class="nw">ב־<span data-ev="date">6 בינואר 2027</span></span>.'],
    faqExpired: ['אפשר עדיין להצטרף?', 'ההרשמה הפתוחה הסתיימה. לקוחות חדשים מתקבלים כעת רק לאחר בחינה פרטנית.'],
    closingTitle: 'בואו נגיע מוכנים לעונת המס.',
    wq: { intro: 'השקעתם. רכשתם. שיפצתם. השכרתם.', a: 'אבל כמה באמת', b: 'הרווחתם?',
      s1: 'דוח המס הוא רק חלק מהתמונה.', s2: 'הגיע הזמן להבין מה באמת קורה בהשקעות שלכם.' },
    wmap: { eyebrow: 'מה מחכה לכם בוובינר', a: 'מגיעים עם שאלות.', b: 'יוצאים עם תשובות.', steps: [
      ['מגיעים מוכנים', 'אילו מסמכים ורשומות כספיות כדאי להכין לקראת עונת המס.'],
      ['מבינים את חובות הדיווח', 'מה חשוב לדעת על חובות הדיווח והגשת דוחות המס בארה״ב.'],
      ['נמנעים מטעויות', 'הטעויות הנפוצות שמשקיעי נדל״ן צריכים להכיר ולהימנע מהן.'],
      ['מבינים את הרווחיות', 'איך להבין טוב יותר את הביצועים הכספיים האמיתיים של הנכסים שלכם.']] },
    shareAlt: 'וובינר בשידור חי של Tax Master: למה שיהיה לכם עם מי לדבר רק בעונת המס? יום רביעי, 6 בינואר 2027, 20:00 שעון ישראל / 13:00 EST. בעברית.',
    dlg: { title: 'הרשמה לוובינר', when: 'יום רביעי, 6 בינואר 2027', first: 'שם פרטי', last: 'שם משפחה', phone: 'טלפון', email: 'אימייל', cc: 'קידומת מדינה', phFirst: 'דניאל', phLast: 'לוי', phEmail: 'you@company.com',
      pinned: [['US', 'ארה״ב וקנדה'], ['IL', 'ישראל'], ['ES', 'ספרד']],
      submit: 'להרשמה לוובינר', sending: 'שולחים…', close: 'סגירה',
      privacy: 'נשתמש בפרטים כדי לשלוח לכם את פרטי הוובינר ולחזור אליכם בנוגע ל־<bdi>Tax Master</bdi>. לא מעבר לזה. <a href="../../privacy-policy/" hreflang="en" target="_blank" rel="noopener">למדיניות הפרטיות</a>',
      errFirst: 'צריך שם פרטי.', errLast: 'צריך שם משפחה.', errEmail: 'צריך כתובת אימייל.', badEmail: 'כתובת האימייל נראית לא שלמה.',
      errPhone: 'צריך מספר טלפון.', badPhone: 'המספר לא נראה כמו מספר תקין ב{country}.',
      calTitle: 'הוסיפו ליומן', calGoogle: 'Google', calOutlook: 'Outlook', calIcs: 'Apple (.ics)', calText: 'Tax Master: וובינר עונת המס בשידור חי', calDesc: 'וובינר בשידור חי של Tax Master. פרטי ההשתתפות יישלחו אליכם באימייל לפני הוובינר.', calLoc: 'אונליין (פרטי ההשתתפות יישלחו באימייל)', calLang: 'הוובינר יתקיים בעברית.',
      okTitle: 'נרשמתם לוובינר.', okBody: 'תודה. פרטי ההשתתפות יישלחו אליכם לפני הוובינר.', okClose: 'חזרה לעמוד',
      failTitle: 'לא הצלחנו להשלים את ההרשמה.', failBody: 'נסו שוב בעוד רגע, או', failLink: 'הירשמו דרך הטופס שלנו' },
  },
};

for (const lang of ['en', 'he']) {
  const c = COPY[lang];
  let h = fs.readFileSync(path.join(ROOT, c.src), 'utf8');
  const once = (from, to, label) => {
    const n = typeof from === 'string' ? h.split(from).length - 1 : (h.match(new RegExp(from.source, from.flags.includes('g') ? from.flags : from.flags + 'g')) || []).length;
    if (n !== 1) throw new Error(`[${lang}] ${label || from}: expected 1 match, found ${n}. The main page changed; update tools/build-webinar.mjs.`);
    h = h.replace(from, () => to);
  };
  const between = (start, end, to, label) => {
    const a = h.indexOf(start), b = h.indexOf(end, a + start.length);
    if (a < 0 || b < 0 || h.indexOf(start, a + 1) >= 0) throw new Error(`[${lang}] ${label}: section markers not found once. Update tools/build-webinar.mjs.`);
    h = h.slice(0, a) + to + h.slice(b);
  };

  // 1. one folder deeper: every relative URL gets one more ../
  const rel = u => (/^(#|[a-z][a-z0-9+.-]*:|\/)/i.test(u) || u === '' ? u : '../' + u);
  h = h.replace(/\b(href|src)="([^"]*)"/g, (m, a, u) => `${a}="${rel(u)}"`);
  h = h.replace(/\bsrcset="([^"]*)"/g, (m, s) => `srcset="${s.split(',').map(p => { const t = p.trim().split(/\s+/); t[0] = rel(t[0]); return t.join(' '); }).join(', ')}"`);
  // language switch goes to the other webinar page
  once(c.langLinkFrom + ' data-lang-link', c.langLinkTo + ' data-lang-link', 'language link');

  // 2. head
  once(/<title>[^<]*<\/title>/, `<title>${c.title}</title>`, 'title');
  once(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${c.desc}">`, 'description');
  h = h.replace(/<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${c.title}">`);
  h = h.replace(/<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${c.ogDesc}">`);
  // share preview: this page's own URL and image (tools/build-share-images.mjs)
  const shareImg = `https://taxmasterglobal.com/assets/share/webinar-${lang}.jpg?v=1`;
  once(/<meta property="og:url" content="[^"]*">/, `<meta property="og:url" content="https://taxmasterglobal.com/${lang === 'he' ? 'he/' : ''}webinar/">`, 'og:url');
  once(/<meta property="og:image" content="[^"]*">/, `<meta property="og:image" content="${shareImg}">`, 'og:image');
  once(/<meta name="twitter:image" content="[^"]*">/, `<meta name="twitter:image" content="${shareImg}">`, 'twitter:image');
  once(/<meta property="og:image:alt" content="[^"]*">/, `<meta property="og:image:alt" content="${c.shareAlt}">`, 'og:image:alt');
  h = h.replace(/(<link rel="alternate" hreflang="[a-z]+" href="[^"]*">\n?)+/, c.alternates + '\n');
  once('<html lang=', `<!-- GENERATED by tools/build-webinar.mjs from ${c.src}. Do not edit by hand: edit the main page or the build script, then re-run it. -->\n<html data-event="open" lang=`, 'html tag');
  once(/(<link rel="stylesheet" href="[^"]*tax-season\.css[^"]*">)/, `$1\n<link rel="stylesheet" href="../${lang === 'he' ? '../' : ''}assets/webinar/webinar.css?v=${V}">`.replace('$1', h.match(/<link rel="stylesheet" href="[^"]*tax-season\.css[^"]*">/)[0]), 'stylesheet');
  once(/(<script src="[^"]*campaign\.config\.js[^"]*"><\/script>)/, h.match(/<script src="[^"]*campaign\.config\.js[^"]*"><\/script>/)[0] + `\n<script src="../${lang === 'he' ? '../' : ''}assets/webinar/webinar.config.js?v=${V}"></script>\n<script src="../${lang === 'he' ? '../' : ''}assets/webinar/webinar.js?v=${V}"></script>`, 'config script');
  once('<body class="tax-master-theme">', '<body class="tax-master-theme webinar-page">', 'body');

  // 3. announcement bar: the webinar while it is ahead; afterwards the main page's enrollment bar returns
  const announceRe = /<div class="announce" data-when="active">([\s\S]*?)<\/div>/;
  const enrollAnnounce = h.match(announceRe)[0].replace('<div class="announce" data-when="active">', '<div class="announce" data-when="active" data-event-when="completed cancelled">');
  once(announceRe, `<div class="announce" data-event-when="open closed live">\n  <p>${c.announce}</p>\n</div>\n${enrollAnnounce}`, 'announcement');

  // 4. hero: same headline, webinar supporting copy, event line, Register CTA
  once(/<p class="sub">[^<]*<\/p>/, `<p class="sub">${c.sub}</p>`, 'hero sub');
  once(/<p class="vsl-error" role="status" hidden>[\s\S]*?<\/p>\n/, `<p class="vsl-error" role="status" hidden>${c.vslError}</p>\n`, 'video error');
  const quoteCta = (where, extra = '') => `<a class="cta" data-cta href="../${lang === 'he' ? '../' : ''}tax-onboarding/" data-when="active" data-event-when="${where}" data-replay="no"${extra}>${c.quote} ${ARROW}</a>`;
  // desktop: video and registration side by side (owner brief "Webinar Hero Layout Refinement"); one wrapper, stacked below 1024px
  once('<div class="vsl" id="vsl"', '<div class="ev-stage">\n    <div class="vsl" id="vsl"', 'hero stage open');
  const [wd, dm] = [c.dateLong.slice(0, c.dateLong.indexOf(', ')), c.dateLong.slice(c.dateLong.indexOf(', ') + 2)];
  between('<div class="hero-action">', '</section>', `<div class="ev-panel">
    <div class="ev-info" aria-label="${lang === 'en' ? 'Webinar details' : 'פרטי הוובינר'}">
      <span class="ev-live">${c.live}</span>
      <span class="ev-date" data-ev="date-long"><span class="ev-wd" data-ev-part="weekday">${wd}</span><span class="ev-sep">, </span><span class="ev-dm" data-ev-part="date">${dm}</span></span>
      <span class="ev-meta"><span class="ev-time is-tba" data-ev="time">${c.tba}</span><span class="ev-lang" data-ev="language" hidden></span><span class="ev-partner" data-ev="partner" hidden>${c.partnerWith} <span data-ev="partner-mark"></span></span></span>
    </div>
    <div class="hero-action">
      <a class="cta" data-cta data-register href="#register" data-event-when="open">${c.cta} ${ARROW}</a>
      <p class="micro" data-event-when="open">${c.micro}</p>
      <span class="ev-pending" data-event-when="open">${c.pending}</span>
      <p class="closed-note" data-event-when="closed">${c.closedNote}</p>
      <p class="closed-note" data-event-when="live">${c.liveNote}</p>
      <p class="micro" data-event-when="live">${c.liveMicro}</p>
      <p class="closed-note" data-event-when="completed">${c.doneNote}</p>
      <p class="closed-note" data-event-when="cancelled">${c.cancelledNote}</p>
      <a class="cta" data-replay-link href="#replay" data-event-when="completed" data-replay="yes">${c.replay} ${ARROW}</a>
      ${quoteCta('closed completed cancelled')}
    </div>
    </div>
    </div>
  </div>
`, 'hero action');

  // 5. the pain points become one question, followed by the webinar roadmap (owner brief 2026-12-10, webinar only)
  const q = c.wq, mp = c.wmap;
  between('<!-- 02 The problem -->', '<!-- 03 Signature section', `<!-- 02 The question -->
<section class="wq" aria-labelledby="wq-title">
  <div class="wrap">
    <p class="wq-intro">${q.intro}</p>
    <h2 class="wq-title" id="wq-title">${q.a}<br> <span>${q.b}</span></h2>
    <p class="wq-fig" dir="ltr" aria-hidden="true"><span class="wq-cur">$</span><span class="wq-d">—</span><span class="wq-d">—</span><span class="wq-d">—</span></p>
    <p class="wq-support">${q.s1}<br> ${q.s2}</p>
  </div>
</section>

<!-- 02b What you'll learn: the webinar as one roadmap -->
<section class="wmap" aria-labelledby="wmap-title">
  <div class="wrap">
    <p class="eyebrow">${mp.eyebrow}</p>
    <h2 id="wmap-title">${mp.a}<br> <span>${mp.b}</span></h2>
    <ol class="wmap-list">
${mp.steps.map(([t, d], i) => `      <li class="wmap-step"><span class="wmap-n" aria-hidden="true">0${i + 1}</span><h3>${t}</h3><p>${d}</p></li>`).join('\n')}
    </ol>
  </div>
</section>

`, 'question + roadmap');

  // 6. January 31 section: same message and design, webinar CTA, discount clearly about services
  once(/<p class="offer-body">[^<]*<\/p>/, `<p class="offer-body">${c.offerBody}</p>`, 'offer body');
  once(/(<section class="offer"[\s\S]*?)<a class="cta" data-cta href="[^"]*">[^<]*<svg aria-hidden="true"><use href="#i-arrow"\/><\/svg><\/a>/,
    h.match(/<section class="offer"[\s\S]*?(?=<a class="cta")/)[0] + `<a class="cta" data-cta data-register href="#register" data-event-when="open">${c.cta} ${ARROW}</a>\n    ${quoteCta('closed live completed cancelled')}\n    <span class="ev-pending" data-event-when="open">${c.pending}</span>`, 'offer cta');
  once(/<p class="offer-bonus">[\s\S]*?<\/p>/, `<p class="offer-bonus">${c.offerBonus}</p>`, 'offer bonus');

  // 7. FAQ for webinar attendees
  between('<div class="faq-list">', '</div>\n  </div>\n</section>', `<div class="faq-list">
${c.faq.map(([q, a]) => `      <details><summary>${q}</summary><p>${a}</p></details>`).join('\n')}
      <details data-when="active"><summary>${c.faqAfter[0]}</summary><p>${c.faqAfter[1]}</p></details>
      <details data-when="expired" hidden><summary>${c.faqExpired[0]}</summary><p>${c.faqExpired[1]}</p></details>
    `, 'faq');
  once(/<h2 id="faq-title">[^<]*<\/h2>/, `<h2 id="faq-title">${c.faqTitle}</h2>`, 'faq title');

  // 8. closing: the webinar while registration is open; afterwards the main page's closing
  const closeRe = /(<section class="closing dark" aria-labelledby="closing-title">\n  <div class="wrap">\n)([\s\S]*?)(  <\/div>\n<\/section>)/;
  const m = h.match(closeRe);
  if (!m) throw new Error(`[${lang}] closing section not found`);
  const mainClosing = m[2].replace('<div data-when="active">', '<div data-when="active" data-event-when="closed live completed cancelled">').replace('<div data-when="expired" hidden>', '<div data-when="expired" data-event-when="closed live completed cancelled" hidden>').replace('id="closing-title"', 'id="closing-title-after"');
  h = h.replace(closeRe, () => `${m[1]}    <div data-event-when="open">
      <h2 id="closing-title">${c.closingTitle}</h2>
      <p class="closing-sub" data-ev="date">${lang === 'en' ? 'January 6, 2027' : '6 בינואר 2027'}</p>
      <a class="cta" data-cta data-register href="#register">${c.cta} ${ARROW}</a>
      <p class="micro">${c.micro}</p>
      <span class="ev-pending">${c.pending}</span>
    </div>
${mainClosing}${m[3]}`);

  // 9. phone sticky button: register, only while registration is open
  once(/<a class="sticky-cta cta" data-cta data-when="active" href="[^"]*" aria-hidden="true" tabindex="-1">[^<]*<svg/, `<a class="sticky-cta cta" data-cta data-register data-event-when="open" href="#register" aria-hidden="true" tabindex="-1">${c.cta} <svg`, 'sticky');

  // 10. registration popup (opened by every Register button when the event has a registerEndpoint)
  const d = c.dlg;
  once('</footer>\n', `</footer>

<dialog class="reg" id="reg-dialog" aria-labelledby="reg-title" aria-describedby="reg-when">
  <button type="button" class="reg-x" data-reg-close aria-label="${d.close}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button>
  <div class="reg-view" data-reg-view="form">
    <h2 id="reg-title">${d.title}</h2>
    <p class="reg-when" id="reg-when"><span data-ev="date-long">${d.when}</span></p>
    <form class="reg-form" novalidate>
      <div class="reg-row">
        <label class="reg-field"><span>${d.first}</span><input name="first" type="text" autocomplete="given-name" placeholder="${d.phFirst}" maxlength="60" required><em class="reg-err" data-err="first" data-empty="${d.errFirst}" hidden>${d.errFirst}</em></label>
        <label class="reg-field"><span>${d.last}</span><input name="last" type="text" autocomplete="family-name" placeholder="${d.phLast}" maxlength="60" required><em class="reg-err" data-err="last" data-empty="${d.errLast}" hidden>${d.errLast}</em></label>
      </div>
      <label class="reg-field"><span>${d.email}</span><input name="email" type="email" dir="ltr" inputmode="email" autocomplete="email" placeholder="${d.phEmail}" maxlength="254" required><em class="reg-err" data-err="email" data-empty="${d.errEmail}" data-bad="${d.badEmail}" hidden>${d.errEmail}</em></label>
      <div class="reg-field reg-phone">
        <label for="reg-phone">${d.phone}</label>
        <div class="reg-phone-row" dir="ltr">
          <span class="reg-cc" data-reg-cc-face aria-hidden="true"><span class="reg-cc-long">${lang === 'he' ? 'ישראל \u2066(+972)\u2069' : 'USA &amp; Canada (+1)'}</span><span class="reg-cc-short">${lang === 'he' ? 'IL +972' : 'US +1'}</span></span>
          <select name="country" aria-label="${d.cc}" autocomplete="tel-country-code" data-reg-cc>
            ${d.pinned.map(([cc, n]) => `<option value="${cc}" data-pinned="${n}"${cc === (lang === 'he' ? 'IL' : 'US') ? ' selected' : ''}>${n} ${lang === 'he' ? '\u2066' : ''}(+${{ US: 1, IL: 972, ES: 34 }[cc]})${lang === 'he' ? '\u2069' : ''}</option>`).join('\n            ')}
          </select>
          <input id="reg-phone" name="phone" type="tel" inputmode="tel" autocomplete="tel-national" maxlength="24" required>
        </div>
        <em class="reg-err" data-err="phone" data-empty="${d.errPhone}" data-bad="${d.badPhone}" hidden>${d.errPhone}</em>
      </div>
      <label class="reg-hp" aria-hidden="true">Company<input name="company" type="text" tabindex="-1" autocomplete="off"></label>
      <button class="cta reg-submit" type="submit" data-label="${d.submit}" data-sending="${d.sending}">${d.submit} ${ARROW}</button>
      <p class="reg-privacy">${d.privacy}</p>
    </form>
  </div>
  <div class="reg-view" data-reg-view="done" hidden>
    <span class="reg-tick" aria-hidden="true"><svg><use href="#i-tick"/></svg></span>
    <h2 tabindex="-1">${d.okTitle}</h2>
    <p>${d.okBody}</p>
    <div class="reg-cal" data-reg-cal hidden data-text="${d.calText}" data-desc="${d.calDesc}" data-loc="${d.calLoc}" data-lang-note="${d.calLang}">
      <p class="reg-cal-title" id="reg-cal-title">${d.calTitle}</p>
      <div class="reg-cal-links" role="group" aria-labelledby="reg-cal-title">
        <a class="reg-cal-btn" data-cal="google" target="_blank" rel="noopener">${d.calGoogle}</a>
        <a class="reg-cal-btn" data-cal="outlook" target="_blank" rel="noopener">${d.calOutlook}</a>
        <a class="reg-cal-btn" data-cal="ics" download="tax-master-webinar.ics">${d.calIcs}</a>
      </div>
    </div>
    <button type="button" class="cta reg-back" data-reg-close>${d.okClose}</button>
  </div>
  <div class="reg-view" data-reg-view="fail" hidden>
    <h2 tabindex="-1">${d.failTitle}</h2>
    <p>${d.failBody} <a data-reg-fallback href="#">${d.failLink}</a>.</p>
  </div>
</dialog>
`, 'dialog');

  if (/tax-onboarding\/" data-when="active">[^<]*(Quote|הצעת)/.test(h.replace(/data-event-when="[^"]*" data-replay="no"/g, ''))) throw new Error(`[${lang}] a quote CTA is left without a lifecycle state`);
  fs.mkdirSync(path.dirname(path.join(ROOT, c.out)), { recursive: true });
  fs.writeFileSync(path.join(ROOT, c.out), h);
  console.log('wrote', c.out);
}

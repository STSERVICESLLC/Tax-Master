import type { Lang } from './types';

/** Every visible string and accessibility label of the consent UI. Legal translations need review before launch. */
export interface Strings {
  label: string;
  title: string;
  body: string;
  privacyPolicy: string;
  cookiePolicy: string;
  rejectAll: string;
  rejectAllAria: string;
  acceptAll: string;
  acceptAllAria: string;
  manage: string;
  bannerRegion: string;
  dialogTitle: string;
  dialogBody: string;
  close: string;
  save: string;
  alwaysActive: string;
  on: string;
  off: string;
  necessaryTitle: string;
  necessaryBody: string;
  measurementTitle: string;
  measurementBody: string;
  marketingTitle: string;
  marketingBody: string;
  gpcNote: string;
  saved: string;
  savedLocalOnly: string;
  cookieSettings: string;
  draftNotice: string;
  embedTitle: string;
  embedBody: string;
  embedLoad: string;
  restrictedNote: string;
}

const en: Strings = {
  label: 'Privacy preferences',
  title: 'Your privacy comes first.',
  body: 'Essential cookies keep our website running. You decide whether to allow analytics and advertising cookies.',
  privacyPolicy: 'Privacy Policy',
  cookiePolicy: 'Cookie Policy',
  rejectAll: 'Reject all',
  rejectAllAria: 'Reject all optional cookies',
  acceptAll: 'Accept all',
  acceptAllAria: 'Accept all optional cookies',
  manage: 'Manage preferences',
  bannerRegion: 'Cookie consent',
  dialogTitle: 'Privacy preferences',
  dialogBody: 'Choose which cookies you allow. You can update your preferences at any time.',
  close: 'Close without saving',
  save: 'Save my preferences',
  alwaysActive: 'Always active',
  on: 'On',
  off: 'Off',
  necessaryTitle: 'Essential cookies',
  necessaryBody: 'Required for security, website functionality and services you explicitly request.',
  measurementTitle: 'Analytics cookies',
  measurementBody: 'Help us understand and improve the website experience.',
  marketingTitle: 'Marketing cookies',
  marketingBody: 'Help us measure advertising performance and deliver relevant campaigns.',
  gpcNote: 'Your browser sends a Global Privacy Control signal, so marketing cookies stay off.',
  saved: 'Your privacy preferences are saved.',
  savedLocalOnly: 'Your preferences are saved in this browser.',
  cookieSettings: 'Cookie Settings',
  draftNotice: 'Draft for review. This document is not yet in effect.',
  embedTitle: 'Load video',
  embedBody: 'This video is provided by a third party and may use cookies.',
  embedLoad: 'Load video',
  restrictedNote: 'This part of Tax Master never uses analytics or advertising cookies, whatever you choose.',
};

const he: Strings = {
  label: 'העדפות פרטיות',
  title: 'הפרטיות שלכם קודמת לכל.',
  body: 'עוגיות חיוניות מאפשרות לאתר שלנו לפעול כראוי. אתם מחליטים אם לאפשר גם עוגיות לצורכי ניתוח נתונים ופרסום.',
  privacyPolicy: 'מדיניות פרטיות',
  cookiePolicy: 'מדיניות עוגיות',
  rejectAll: 'דחייה של הכול',
  rejectAllAria: 'דחייה של כל העוגיות שאינן חיוניות',
  acceptAll: 'אישור של הכול',
  acceptAllAria: 'אישור של כל העוגיות שאינן חיוניות',
  manage: 'ניהול העדפות',
  bannerRegion: 'הסכמה לעוגיות',
  dialogTitle: 'העדפות פרטיות',
  dialogBody: 'בחרו אילו עוגיות לאפשר. תוכלו לעדכן את ההעדפות שלכם בכל עת.',
  close: 'סגירה ללא שמירה',
  save: 'שמירת ההעדפות שלי',
  alwaysActive: 'פעילות תמיד',
  on: 'פעיל',
  off: 'כבוי',
  necessaryTitle: 'עוגיות חיוניות',
  necessaryBody: 'נדרשות לאבטחה, לתפקוד האתר ולשירותים שביקשתם במפורש.',
  measurementTitle: 'עוגיות ניתוח נתונים',
  measurementBody: 'עוזרות לנו להבין את חוויית השימוש באתר ולשפר אותה.',
  marketingTitle: 'עוגיות שיווק',
  marketingBody: 'עוזרות לנו למדוד את ביצועי הפרסום ולהציג קמפיינים רלוונטיים.',
  gpcNote: 'הדפדפן שלכם שולח אות Global Privacy Control, ולכן עוגיות השיווק נשארות כבויות.',
  saved: 'העדפות הפרטיות שלכם נשמרו.',
  savedLocalOnly: 'ההעדפות שלכם נשמרו בדפדפן הזה.',
  cookieSettings: 'הגדרות עוגיות',
  draftNotice: 'טיוטה לבדיקה. מסמך זה עדיין אינו בתוקף.',
  embedTitle: 'טעינת הסרטון',
  embedBody: 'הסרטון מסופק על ידי צד שלישי ועשוי להשתמש בעוגיות.',
  embedLoad: 'טעינת הסרטון',
  restrictedNote: 'בחלק זה של Tax Master לא נעשה שימוש בעוגיות ניתוח נתונים או פרסום, בלי קשר לבחירה שלכם.',
};

const es: Strings = {
  label: 'Preferencias de privacidad',
  title: 'Tu privacidad es lo primero.',
  body: 'Las cookies esenciales permiten que nuestro sitio web funcione correctamente. Tú decides si quieres permitir también las cookies de análisis y publicidad.',
  privacyPolicy: 'Política de privacidad',
  cookiePolicy: 'Política de cookies',
  rejectAll: 'Rechazar todas',
  rejectAllAria: 'Rechazar todas las cookies opcionales',
  acceptAll: 'Aceptar todas',
  acceptAllAria: 'Aceptar todas las cookies opcionales',
  manage: 'Gestionar preferencias',
  bannerRegion: 'Consentimiento de cookies',
  dialogTitle: 'Preferencias de privacidad',
  dialogBody: 'Elige qué cookies permites. Puedes actualizar tus preferencias en cualquier momento.',
  close: 'Cerrar sin guardar',
  save: 'Guardar mis preferencias',
  alwaysActive: 'Siempre activas',
  on: 'Activadas',
  off: 'Desactivadas',
  necessaryTitle: 'Cookies esenciales',
  necessaryBody: 'Necesarias para la seguridad, el funcionamiento del sitio web y los servicios que solicitas expresamente.',
  measurementTitle: 'Cookies de análisis',
  measurementBody: 'Nos ayudan a entender y mejorar la experiencia en el sitio web.',
  marketingTitle: 'Cookies de marketing',
  marketingBody: 'Nos ayudan a medir el rendimiento de la publicidad y a mostrar campañas relevantes.',
  gpcNote: 'Tu navegador envía una señal Global Privacy Control, así que las cookies de marketing permanecen desactivadas.',
  saved: 'Tus preferencias de privacidad se han guardado.',
  savedLocalOnly: 'Tus preferencias se han guardado en este navegador.',
  cookieSettings: 'Configuración de cookies',
  draftNotice: 'Borrador para revisión. Este documento aún no está en vigor.',
  embedTitle: 'Cargar video',
  embedBody: 'Este video lo proporciona un tercero y puede usar cookies.',
  embedLoad: 'Cargar video',
  restrictedNote: 'Esta parte de Tax Master nunca usa cookies de análisis ni de publicidad, sea cual sea tu elección.',
};

export const STRINGS: Record<Lang, Strings> = { en, he, es };

/** The page language decides the copy. It never decides the jurisdiction or the policy. */
export const pageLang = (doc: Document): Lang => {
  const l = (doc.documentElement.lang || 'en').toLowerCase();
  if (l.startsWith('he') || l.startsWith('iw')) return 'he';
  if (l.startsWith('es')) return 'es';
  return 'en';
};

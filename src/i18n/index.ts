import ar from './ar.json';
import en from './en.json';

export type Key = keyof typeof ar;

const LANG_KEY = 'ps-lang';
const texts: Record<'ar' | 'en', Record<Key, string>> = { ar, en };

// `/app/?lang=en` is how the English landing page opens the app. Unit tests have no window.
const asked = typeof location === 'undefined' ? null : new URLSearchParams(location.search).get('lang');
if (asked === 'ar' || asked === 'en') localStorage.setItem(LANG_KEY, asked);
export const lang = typeof location !== 'undefined' && localStorage.getItem(LANG_KEY) === 'en' ? 'en' : 'ar';
export const dir = lang === 'ar' ? 'rtl' : 'ltr';

/** For dates, times and durations. */
export const locale = lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB';

/** A reload, not live state: formatters and texts are read once at start. */
export function switchLanguage() {
  localStorage.setItem(LANG_KEY, lang === 'ar' ? 'en' : 'ar');
  const url = new URL(location.href);
  url.searchParams.delete('lang');
  location.replace(url);
}

/** The text for a key, with its {placeholders} filled. */
export const t = (key: Key, vars: Record<string, string | number> = {}) =>
  texts[lang][key].replace(/\{(\w+)\}/g, (hole, name: string) => String(vars[name] ?? hole));

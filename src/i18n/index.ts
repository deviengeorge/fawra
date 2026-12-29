import ar from './ar.json';

/** For dates, times and durations. */
export const locale = 'ar-EG-u-nu-latn';

export type Key = keyof typeof ar;

/** The text for a key, with its {placeholders} filled. A new language is one more JSON file with the same keys. */
export const t = (key: Key, vars: Record<string, string | number> = {}) =>
  ar[key].replace(/\{(\w+)\}/g, (hole, name: string) => String(vars[name] ?? hole));

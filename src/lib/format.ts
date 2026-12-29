import { locale } from '../i18n';

export function clock(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${Math.floor(s / 3600)}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`;
}

const dateFormat = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' });
export const date = (ms: number) => dateFormat.format(ms);

// the period editor needs seconds: a stopped clock is rarely on a whole minute
const exactFormat = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'medium' });
export const exactDate = (ms: number) => exactFormat.format(ms);

const timeFormat = new Intl.DateTimeFormat(locale, { timeStyle: 'short' });
export const time = (ms: number) => timeFormat.format(ms);

const unit = (u: 'hour' | 'minute' | 'second') =>
  new Intl.NumberFormat(locale, { style: 'unit', unit: u, unitDisplay: 'long' });
const units = { hour: unit('hour'), minute: unit('minute'), second: unit('second') };
const list = new Intl.ListFormat(locale, { type: 'conjunction' });

/** "ساعة و10 دقائق", with Arabic plural forms; seconds only under a minute. */
export function duration(ms: number) {
  if (ms < 60_000) return units.second.format(Math.round(ms / 1000));
  const minutes = Math.round(ms / 60_000);
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return list.format([...(h ? [units.hour.format(h)] : []), ...(m ? [units.minute.format(m)] : [])]);
}

export function clock(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${Math.floor(s / 3600)}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`;
}

const dateFormat = new Intl.DateTimeFormat('ar-EG-u-nu-latn', { dateStyle: 'medium', timeStyle: 'short' });
export const date = (ms: number) => dateFormat.format(ms);

const timeFormat = new Intl.DateTimeFormat('ar-EG-u-nu-latn', { timeStyle: 'short' });
export const time = (ms: number) => timeFormat.format(ms);

export const MODE = { single: 'سنجل', multi: 'مالتي' } as const;

import { expect, it } from 'vitest';
import { waLink } from './share';

it('turns local Egyptian numbers into wa.me form', () => {
  for (const phone of ['010 1234-5678', '+20 10 1234 5678', '002010 12345678'])
    expect(waLink(phone, 'x')).toBe('https://wa.me/201012345678?text=x');
  expect(waLink(undefined, 'a b')).toBe('https://wa.me/?text=a%20b');
});

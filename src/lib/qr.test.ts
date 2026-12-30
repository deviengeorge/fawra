import { expect, it } from 'vitest';
import { qrSVG } from './qr';

const link = 'https://fowra.vercel.app/app/?transfer=11111111-2222-3333-4444-555555555555';

it('draws a code a phone camera can read', () => {
  const svg = qrSVG(link);
  const [, size] = svg.match(/viewBox="0 0 (\d+) \1"/)!;
  // 10 units per module: few enough modules that each stays big on a phone
  expect(Number(size) / 10).toBeLessThanOrEqual(45);
  // dark on light, with a light margin of two modules around the pattern
  expect(svg).toContain('fill="#e8efe6"');
  expect(svg).toContain('fill="#10261c" d="M20,20');
});

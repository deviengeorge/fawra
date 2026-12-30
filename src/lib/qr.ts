import { renderSVG } from 'uqr';

/** Cameras need dark on light; the light stays off pure white for dim rooms. */
export const qrSVG = (text: string) => renderSVG(text, { border: 2, whiteColor: '#e8efe6', blackColor: '#10261c' });

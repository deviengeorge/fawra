// crypto.randomUUID needs https; this also works on a plain-http LAN dev server
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

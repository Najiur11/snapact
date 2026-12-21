// Checks a link before opening it. Not a virus scanner: it catches the common tricks
// (non-web schemes, look-alike domains, raw IP addresses, hidden user@host, shorteners).
const SHORTENERS = ['bit.ly', 'tinyurl.com', 't.co', 'goo.gl', 'ow.ly', 'is.gd', 'buff.ly', 'rebrand.ly', 'cutt.ly', 'shorturl.at', 'rb.gy'];

export type LinkCheck = { ok: boolean; url?: string; host?: string; warnings: string[] };

export function checkLink(raw: string): LinkCheck {
  let text = raw.trim();
  if (!/^[a-z][a-z0-9+.-]*:/i.test(text) && /^[\w-]+(\.[\w-]+)+/.test(text)) text = `https://${text}`;
  let u: URL;
  try {
    u = new URL(text);
  } catch {
    return { ok: false, warnings: ['This is not a valid web link.'] };
  }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') {
    return { ok: false, warnings: [`Links starting with "${u.protocol}" are blocked for your safety.`] };
  }
  const host = u.hostname.toLowerCase();
  const warnings: string[] = [];
  if (u.protocol === 'http:') warnings.push('This link is not encrypted (http).');
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host) || host.includes(':')) warnings.push('It points to a raw IP address instead of a website name.');
  if (host.split('.').some((p) => p.startsWith('xn--'))) warnings.push('The address uses look-alike characters.');
  if (u.username || u.password) warnings.push('The link hides a different address after "@".');
  if (SHORTENERS.includes(host)) warnings.push('It is a shortened link, so the real destination is hidden.');
  return { ok: true, url: u.toString(), host, warnings };
}

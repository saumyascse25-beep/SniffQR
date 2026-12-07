import { isIP } from 'node:net';

export function reply(res, status, payload) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(payload));
}

export function inputUrl(body) {
  const value = typeof body?.url === 'string' ? body.url.trim() : '';
  if (!value || value.length > 2048 || /[\u0000-\u001f\u007f]/.test(value)) return null;
  try {
    const url = new URL(value);
    if (!['http:', 'https:'].includes(url.protocol) || !url.hostname || url.username || url.password) return null;
    return url;
  } catch { return null; }
}

export function publicAddress(address) {
  const family = isIP(address);
  if (family === 4) {
    const [a,b,c] = address.split('.').map(Number);
    if (a === 0 || a === 10 || a === 127 || a >= 224) return false;
    if (a === 100 && b >= 64 && b <= 127) return false;
    if (a === 169 && b === 254) return false;
    if (a === 172 && b >= 16 && b <= 31) return false;
    if (a === 192 && (b === 168 || (b === 0 && c === 0) || (b === 0 && c === 2))) return false;
    if (a === 198 && (b === 18 || b === 19 || (b === 51 && c === 100))) return false;
    if (a === 203 && b === 0 && c === 113) return false;
    return family === 4;
  }
  if (family === 6) {
    const v = address.toLowerCase();
    if (v.startsWith('::ffff:')) return publicAddress(v.slice(7));
    // Public IPv6 unicast is in 2000::/3; exclude documentation space.
    return /^[23][0-9a-f]{0,3}:/i.test(v) && !v.startsWith('2001:db8:');
  }
  return false;
}

export function requestJson(url, options = {}, timeoutMs = 5000) {
  return fetch(url, { ...options, signal: AbortSignal.timeout(timeoutMs), headers: { Accept: 'application/json', ...options.headers } });
}

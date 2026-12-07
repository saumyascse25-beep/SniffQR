import { inputUrl, reply, requestJson, publicAddress } from '../server/shared.js';
import { isIP } from 'node:net';

export default async function handler(req, res) {
  if (req.method !== 'POST') return reply(res, 405, { error: 'Use POST.' });
  const url = inputUrl(req.body);
  if (!url) return reply(res, 400, { error: 'Provide a valid HTTP or HTTPS URL without credentials.' });
  if (!process.env.GOOGLE_SAFE_BROWSING_API_KEY) return reply(res, 503, { error: 'Safe Browsing is not configured on this deployment.' });
  try {
    const host = url.hostname.replace(/^\[|\]$/g, '');
    const addresses = await (await import('node:dns/promises')).lookup(host, { all: true });
    if (!addresses.length || addresses.some(item => !publicAddress(item.address))) return reply(res, 400, { error: 'Private or local network addresses are not checked.' });
    const response = await requestJson(`https://safebrowsing.googleapis.com/v4/threatMatches:find?key=${encodeURIComponent(process.env.GOOGLE_SAFE_BROWSING_API_KEY)}`, { method: 'POST', body: JSON.stringify({ client: { clientId: 'sniffqr', clientVersion: '1.0' }, threatInfo: { threatTypes: ['MALWARE', 'SOCIAL_ENGINEERING', 'UNWANTED_SOFTWARE', 'POTENTIALLY_HARMFUL_APPLICATION'], platformTypes: ['ANY_PLATFORM'], threatEntryTypes: ['URL'], threatEntries: [{ url: url.href }] } }), headers: { 'Content-Type': 'application/json' } }, 7000);
    if (!response.ok) return reply(res, 502, { error: 'Google Safe Browsing could not complete this check.' });
    const data = await response.json();
    const matches = (data.matches || []).map(item => item.threatType).filter(Boolean);
    return reply(res, 200, { available: true, unsafe: matches.length > 0, threats: [...new Set(matches)] });
  } catch {
    return reply(res, 502, { error: 'Could not reach Google Safe Browsing.' });
  }
}

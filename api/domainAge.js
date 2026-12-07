import { inputUrl, reply, requestJson, publicAddress } from '../server/shared.js';
import { isIP } from 'node:net';

export default async function handler(req, res) {
  if (req.method !== 'POST') return reply(res, 405, { error: 'Use POST.' });
  const url = inputUrl(req.body);
  if (!url) return reply(res, 400, { error: 'Provide a valid HTTP or HTTPS URL without credentials.' });
  const host = url.hostname.replace(/^\[|\]$/g, '').toLowerCase();
  if (isIP(host) || !host.includes('.') || !host.split('.').every(part => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(part))) return reply(res, 400, { error: 'A registered domain is required.' });
  try {
    const addresses = await (await import('node:dns/promises')).lookup(host, { all: true });
    if (!addresses.length || addresses.some(item => !publicAddress(item.address))) return reply(res, 400, { error: 'Private or local network addresses are not checked.' });
    const response = await requestJson(`https://rdap.org/domain/${encodeURIComponent(host)}`, {}, 6000);
    if (response.status === 404) return reply(res, 200, { notFound: true, registeredAt: null, ageDays: null, message: 'The registry did not provide a registration date.' });
    if (!response.ok) return reply(res, 502, { error: 'The domain registration service is unavailable.' });
    const data = await response.json();
    const event = (data.events || []).find(item => /registration/i.test(item.eventAction || ''));
    const registeredAt = event?.eventDate || null;
    const ageDays = registeredAt && Number.isFinite(Date.parse(registeredAt)) ? Math.max(0, Math.floor((Date.now() - Date.parse(registeredAt)) / 86400000)) : null;
    return reply(res, 200, { available: true, registeredAt, ageDays, newDomain: ageDays !== null && ageDays < 30 });
  } catch {
    return reply(res, 502, { error: 'Could not retrieve domain registration details.' });
  }
}

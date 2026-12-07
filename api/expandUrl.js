import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';
import http from 'node:http';
import https from 'node:https';
import { inputUrl, reply, publicAddress } from '../server/shared.js';

function readHeaders(url) {
  return new Promise(async (resolve, reject) => {
    try {
      const hostname = url.hostname.replace(/^\[|\]$/g, '');
      const addresses = isIP(hostname) ? [{ address: hostname, family: isIP(hostname) }] : await lookup(hostname, { all: true });
      if (!addresses.length || addresses.some(item => !publicAddress(item.address))) throw new Error('Private or local network addresses are not checked.');
      const selected = addresses[0];
      const transport = url.protocol === 'https:' ? https : http;
      const request = transport.request(url, {
        method: 'GET', agent: false, timeout: 3500,
        headers: { Range: 'bytes=0-0', 'User-Agent': 'SniffQR link checker', Accept: '*/*' },
        lookup: (_host, _options, callback) => callback(null, selected.address, selected.family),
        servername: isIP(hostname) ? undefined : hostname,
      }, response => {
        const result = { status: response.statusCode || 0, location: response.headers.location || null };
        response.destroy();
        resolve(result);
      });
      request.on('timeout', () => request.destroy(new Error('Request timed out.')));
      request.on('error', reject);
      request.end();
    } catch (error) { reject(error); }
  });
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return reply(res, 405, { error: 'Use POST.' });
  let current = inputUrl(req.body);
  if (!current) return reply(res, 400, { error: 'Provide a valid HTTP or HTTPS URL without credentials.' });
  let redirects = 0;
  try {
    while (redirects < 5) {
      const response = await readHeaders(current);
      if (response.location && [301,302,303,307,308].includes(response.status)) {
        current = new URL(response.location, current);
        if (!['http:', 'https:'].includes(current.protocol) || current.username || current.password) return reply(res, 400, { error: 'The destination uses an unsupported or credentialed URL.' });
        redirects++;
        continue;
      }
      return reply(res, 200, { available: true, finalUrl: current.href, redirects, status: response.status });
    }
    return reply(res, 200, { available: true, finalUrl: current.href, redirects, message: 'Stopped after five redirects.' });
  } catch (error) {
    const message = error.message?.includes('Private or local') ? error.message : 'Could not safely resolve this destination.';
    return reply(res, 502, { error: message });
  }
}

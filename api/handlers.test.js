import { describe, it, expect } from 'vitest';
import domainAge from './domainAge.js';
import safeBrowsing from './safeBrowsing.js';
import expandUrl from './expandUrl.js';

function response() {
  return {
    statusCode: 200,
    headers: {},
    setHeader(name, value) { this.headers[name] = value; },
    end(body) { this.body = JSON.parse(body); },
  };
}

describe('serverless check endpoints', () => {
  it('only accepts POST requests', async () => {
    const res = response();
    await safeBrowsing({ method: 'GET' }, res);
    expect(res.statusCode).toBe(405);
  });
  it('rejects local destinations before making a network request', async () => {
    const req = { method: 'POST', body: { url: 'http://127.0.0.1' } };
    const ageResponse = response();
    const expandResponse = response();
    await domainAge(req, ageResponse);
    await expandUrl(req, expandResponse);
    expect(ageResponse.statusCode).toBe(400);
    expect(expandResponse.statusCode).toBe(502);
    expect(expandResponse.body.error).toMatch(/Private or local/);
  });
});

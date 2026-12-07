import { describe, it, expect } from 'vitest';
import { inputUrl, publicAddress } from './shared.js';

describe('server request guards', () => {
  it('accepts public web URLs without embedded credentials', () => {
    expect(inputUrl({ url: 'https://example.com/path' })?.hostname).toBe('example.com');
  });
  it('rejects credentials, non-web schemes, control characters, and oversized input', () => {
    expect(inputUrl({ url: 'https://user:pass@example.com' })).toBeNull();
    expect(inputUrl({ url: 'file:///etc/passwd' })).toBeNull();
    expect(inputUrl({ url: 'https://example.com/\nheader' })).toBeNull();
    expect(inputUrl({ url: `https://example.com/${'x'.repeat(2050)}` })).toBeNull();
  });
  it('blocks private, loopback, link-local and reserved IPv4 destinations', () => {
    for (const address of ['10.0.0.1','127.0.0.1','169.254.1.1','172.16.0.1','192.168.1.1','100.64.0.1','198.51.100.1']) expect(publicAddress(address)).toBe(false);
  });
  it('blocks private IPv6 and accepts a public IPv6 address', () => {
    expect(publicAddress('::1')).toBe(false);
    expect(publicAddress('fc00::1')).toBe(false);
    expect(publicAddress('2001:4860:4860::8888')).toBe(true);
  });
});

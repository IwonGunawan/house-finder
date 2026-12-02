import { normalizeListingUrl } from './listing-url.js';

describe('normalizeListingUrl', () => {
  it('lowercases the host and drops the fragment and tracking parameters', () => {
    expect(
      normalizeListingUrl(
        'HTTPS://Example.COM/rumah/123/?utm_source=newsletter&b=2&a=1#top',
      ),
    ).toBe('https://example.com/rumah/123?a=1&b=2');
  });

  it('removes trailing slashes from the path', () => {
    expect(normalizeListingUrl('https://example.com/rumah///')).toBe(
      'https://example.com/rumah',
    );
  });

  it('keeps the root path as a single slash', () => {
    expect(normalizeListingUrl('https://example.com/')).toBe(
      'https://example.com/',
    );
  });
});

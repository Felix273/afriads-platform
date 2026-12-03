const { test, describe } = require('node:test');
const assert = require('node:assert');

describe('Security & Ad Serving Validation', () => {
  const getSafeRedirectUrl = (rawUrl) => {
    if (!rawUrl || typeof rawUrl !== 'string') return null;
    try {
      const parsed = new URL(rawUrl.trim());
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        return parsed.href;
      }
    } catch (err) {
      return null;
    }
    return null;
  };

  test('Safe redirect validator permits valid http and https URLs', () => {
    assert.strictEqual(getSafeRedirectUrl('https://example.com'), 'https://example.com/');
    assert.strictEqual(getSafeRedirectUrl('http://my-shop.co.ke/page'), 'http://my-shop.co.ke/page');
  });

  test('Safe redirect validator blocks dangerous schemes (XSS / open redirect)', () => {
    assert.strictEqual(getSafeRedirectUrl('javascript:alert(1)'), null);
    assert.strictEqual(getSafeRedirectUrl('data:text/html,<script>evil()</script>'), null);
    assert.strictEqual(getSafeRedirectUrl('file:///etc/passwd'), null);
    assert.strictEqual(getSafeRedirectUrl('not-a-valid-url'), null);
    assert.strictEqual(getSafeRedirectUrl(''), null);
  });
});

const { resolveGeoLocation, isBotUserAgent, resolveClientIp } = require('../services/geoService');

describe('GeoLocation & Bot Detection Tests', () => {
  test('resolveGeoLocation extracts edge headers accurately', () => {
    const mockReq = {
      headers: {
        'cf-ipcountry': 'KE',
        'cf-ipcity': 'Mombasa'
      }
    };
    const geo = resolveGeoLocation(mockReq);
    assert.strictEqual(geo.countryCode, 'KE');
    assert.strictEqual(geo.countryName, 'Kenya');
    assert.strictEqual(geo.city, 'Mombasa');
  });

  test('resolveGeoLocation defaults safely to Kenya / Nairobi when headers are missing', () => {
    const mockReq = { headers: {} };
    const geo = resolveGeoLocation(mockReq);
    assert.strictEqual(geo.countryCode, 'KE');
    assert.strictEqual(geo.countryName, 'Kenya');
    assert.strictEqual(geo.city, 'Nairobi');
  });

  test('isBotUserAgent flags automated crawlers and allows legitimate mobile browsers', () => {
    // Bots
    assert.strictEqual(isBotUserAgent('Googlebot/2.1 (+http://www.google.com/bot.html)'), true);
    assert.strictEqual(isBotUserAgent('python-requests/2.28.1'), true);
    assert.strictEqual(isBotUserAgent('curl/7.88.1'), true);
    assert.strictEqual(isBotUserAgent('Mozilla/5.0 (compatible; HeadlessChrome/100.0)'), true);

    // Legitimate mobile browsers
    assert.strictEqual(isBotUserAgent('Mozilla/5.0 (Linux; Android 10; SM-A205F) AppleWebKit/537.36 Chrome/110.0.0.0 Mobile Safari/537.36'), false);
    assert.strictEqual(isBotUserAgent('Mozilla/5.0 (iPhone; CPU iPhone OS 16_5 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1'), false);
  });
});

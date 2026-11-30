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

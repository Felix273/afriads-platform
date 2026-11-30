const { test, describe } = require('node:test');
const assert = require('node:assert');
const {
  normalizePhoneNumber,
  extractCallbackItems,
  assertConfigured
} = require('../services/mpesaService');

describe('M-Pesa Service Tests', () => {
  test('normalizePhoneNumber normalizes valid Kenyan phone numbers', () => {
    assert.strictEqual(normalizePhoneNumber('254712345678'), '254712345678');
    assert.strictEqual(normalizePhoneNumber('0712345678'), '254712345678');
    assert.strictEqual(normalizePhoneNumber('+254 712 345 678'), '254712345678');
    assert.strictEqual(normalizePhoneNumber('0112345678'), '254112345678');
  });

  test('normalizePhoneNumber returns null for invalid numbers', () => {
    assert.strictEqual(normalizePhoneNumber('12345'), null);
    assert.strictEqual(normalizePhoneNumber('abcdef'), null);
    assert.strictEqual(normalizePhoneNumber(''), null);
    assert.strictEqual(normalizePhoneNumber(null), null);
  });

  test('extractCallbackItems correctly flattens Daraja callback metadata', () => {
    const sampleMetadata = {
      Item: [
        { Name: 'Amount', Value: 100 },
        { Name: 'MpesaReceiptNumber', Value: 'QWE123RTY' },
        { Name: 'PhoneNumber', Value: 254712345678 }
      ]
    };
    const extracted = extractCallbackItems(sampleMetadata);
    assert.strictEqual(extracted.Amount, 100);
    assert.strictEqual(extracted.MpesaReceiptNumber, 'QWE123RTY');
    assert.strictEqual(extracted.PhoneNumber, 254712345678);
  });

  test('assertConfigured throws when required Daraja keys are missing', () => {
    assert.throws(
      () => assertConfigured({}),
      /M-Pesa is not configured/
    );
  });
});

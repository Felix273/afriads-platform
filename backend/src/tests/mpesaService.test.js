const { test, describe } = require('node:test');
const assert = require('node:assert');
const {
  normalizePhoneNumber,
  normalizeMpesaAmount,
  extractCallbackItems,
  assertConfigured,
  initiateSTKPush
} = require('../services/mpesaService');
const axios = require('axios');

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

  test('normalizeMpesaAmount rounds up to the whole shilling Daraja charges', () => {
    assert.strictEqual(normalizeMpesaAmount(500), 500);
    assert.strictEqual(normalizeMpesaAmount(500.01), 501);
  });

  test('normalizeMpesaAmount rejects invalid amounts', () => {
    for (const amount of [0, -1, 'not-a-number', Infinity, NaN]) {
      assert.throws(() => normalizeMpesaAmount(amount), /at least KES 1/);
    }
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

  test('assertConfigured rejects the application URL as the Daraja sandbox base URL', () => {
    assert.throws(
      () => assertConfigured({
        environment: 'sandbox',
        baseUrl: 'https://afriads-backend.onrender.com',
        consumerKey: 'sandbox-key',
        consumerSecret: 'sandbox-secret',
        passkey: 'sandbox-passkey',
        callbackUrl: 'https://afriads-backend.onrender.com/api/payments/mpesa/callback'
      }),
      /MPESA_BASE_URL must be https:\/\/sandbox\.safaricom\.co\.ke/
    );
  });

  test('initiateSTKPush sends the persisted whole-shilling amount and rejects Daraja errors', async (t) => {
    const configKeys = [
      'MPESA_CONSUMER_KEY',
      'MPESA_CONSUMER_SECRET',
      'MPESA_PASSKEY',
      'MPESA_CALLBACK_URL'
    ];
    const originalConfig = Object.fromEntries(
      configKeys.map((key) => [key, process.env[key]])
    );
    const originalGet = axios.get;
    const originalPost = axios.post;
    t.after(() => {
      for (const key of configKeys) {
        if (originalConfig[key] === undefined) delete process.env[key];
        else process.env[key] = originalConfig[key];
      }
      axios.get = originalGet;
      axios.post = originalPost;
    });

    process.env.MPESA_CONSUMER_KEY = 'sandbox-key';
    process.env.MPESA_CONSUMER_SECRET = 'sandbox-secret';
    process.env.MPESA_PASSKEY = 'sandbox-passkey';
    process.env.MPESA_CALLBACK_URL = 'https://example.test/api/payments/mpesa/callback';

    axios.get = async () => ({ data: { access_token: 'sandbox-token' } });
    axios.post = async (_url, payload) => {
      assert.strictEqual(payload.Amount, 501);
      return {
        data: {
          ResponseCode: '0',
          MerchantRequestID: 'merchant-request-id',
          CheckoutRequestID: 'checkout-request-id'
        }
      };
    };

    const result = await initiateSTKPush({
      amount: 500.01,
      phoneNumber: '0712345678',
      accountReference: 'AFRIADS-123',
      transactionDescription: 'wallet topup'
    });
    assert.strictEqual(result.request.amount, 501);

    axios.post = async () => ({
      data: { ResponseCode: '1', ResponseDescription: 'Request rejected' }
    });
    await assert.rejects(
      () => initiateSTKPush({
        amount: 500,
        phoneNumber: '0712345678',
        accountReference: 'AFRIADS-123'
      }),
      (error) => error.statusCode === 502 && /Request rejected/.test(error.message)
    );
  });
});

const { initiateB2CPayout, querySTKPushStatus } = require('../services/mpesaService');

describe('M-Pesa B2C & Query Method Tests', () => {
  test('initiateB2CPayout rejects invalid phone numbers', async () => {
    await assert.rejects(
      async () => {
        await initiateB2CPayout({ amount: 500, phoneNumber: 'invalid_phone' });
      },
      /valid Kenyan M-Pesa phone number/
    );
  });

  test('initiateB2CPayout validates required Daraja configuration', async () => {
    await assert.rejects(
      async () => {
        await initiateB2CPayout({ amount: 500, phoneNumber: '0712345678' });
      },
      /M-Pesa is not configured/
    );
  });

  test('querySTKPushStatus validates required Daraja configuration', async () => {
    await assert.rejects(
      async () => {
        await querySTKPushStatus('ws_CO_12345');
      },
      /M-Pesa is not configured/
    );
  });
});

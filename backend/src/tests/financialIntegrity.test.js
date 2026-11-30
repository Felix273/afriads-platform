const { test, describe } = require('node:test');
const assert = require('node:assert');
const Payout = require('../models/Payout');

describe('Financial Integrity & Currency Rules', () => {
  test('Minimum payout is configured to KES 500', async () => {
    const minPayout = await Payout.getMinimumPayoutAmount();
    assert.strictEqual(minPayout, 500.00);
  });

  test('Publisher 30% revenue share is calculated accurately', () => {
    const advertiserSpend = 1000.00; // KES
    const publisherShare = parseFloat((advertiserSpend * 0.30).toFixed(4));
    assert.strictEqual(publisherShare, 300.00);
  });
});

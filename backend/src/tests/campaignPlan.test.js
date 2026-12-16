const { test } = require('node:test');
const assert = require('node:assert/strict');
const { pool } = require('../config/database');
const { createCampaign } = require('../controllers/campaignController');

test('createCampaign persists the submitted campaign plan', async () => {
  const originalQuery = pool.query;
  const queries = [];
  const campaignPlan = {
    objective: 'traffic',
    market: 'Uganda',
    channels: ['display', 'native'],
    brandSafety: false,
    reportingCadence: 'weekly',
  };

  pool.query = async (text, params) => {
    queries.push({ text, params });
    if (text.includes('SELECT balance FROM users')) {
      return { rows: [{ balance: '100000' }] };
    }
    return { rows: [{ id: 9202, campaign_plan: params[8] }] };
  };

  const response = {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };

  try {
    await createCampaign({
      user: { id: 9201 },
      body: {
        name: 'Plan persistence test',
        total_budget: '50000',
        bid_type: 'cpm',
        bid_amount: '250',
        campaign_plan: campaignPlan,
      },
    }, response);

    const insert = queries.find(({ text }) => text.includes('INSERT INTO campaigns'));
    assert.equal(response.statusCode, 201);
    assert.ok(insert.text.includes('campaign_plan'));
    assert.deepEqual(insert.params[8], campaignPlan);
    assert.deepEqual(response.body.data.campaign_plan, campaignPlan);
  } finally {
    pool.query = originalQuery;
  }
});
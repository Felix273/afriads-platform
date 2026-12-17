const axios = require('axios');

const getMpesaConfig = () => {
  const environment = process.env.MPESA_ENVIRONMENT || 'sandbox';
  const sandboxBaseUrl = 'https://sandbox.safaricom.co.ke';
  const liveBaseUrl = 'https://api.safaricom.co.ke';

  return {
    environment,
    baseUrl: process.env.MPESA_BASE_URL || (environment === 'live' ? liveBaseUrl : sandboxBaseUrl),
    consumerKey: process.env.MPESA_CONSUMER_KEY,
    consumerSecret: process.env.MPESA_CONSUMER_SECRET,
    businessShortCode: process.env.MPESA_BUSINESS_SHORT_CODE || '174379',
    passkey: process.env.MPESA_PASSKEY,
    transactionType: process.env.MPESA_TRANSACTION_TYPE || 'CustomerPayBillOnline',
    callbackUrl: process.env.MPESA_CALLBACK_URL,
    accountReferencePrefix: process.env.MPESA_ACCOUNT_REFERENCE_PREFIX || 'AFRIADS'
  };
};

const getConfigurationIssues = (config) => {
  const issues = [];

  if (!config.consumerKey) issues.push('MPESA_CONSUMER_KEY');
  if (!config.consumerSecret) issues.push('MPESA_CONSUMER_SECRET');
  if (!config.passkey) issues.push('MPESA_PASSKEY');
  if (!config.callbackUrl) issues.push('MPESA_CALLBACK_URL');

  const expectedBaseUrl = config.environment === 'live'
    ? 'https://api.safaricom.co.ke'
    : config.environment === 'sandbox'
      ? 'https://sandbox.safaricom.co.ke'
      : null;

  if (!expectedBaseUrl) {
    issues.push('MPESA_ENVIRONMENT must be sandbox or live');
  } else {
    try {
      if (new URL(config.baseUrl).origin !== expectedBaseUrl) {
        issues.push(`MPESA_BASE_URL must be ${expectedBaseUrl}`);
      }
    } catch {
      issues.push(`MPESA_BASE_URL must be ${expectedBaseUrl}`);
    }
  }

  return issues;
};

const assertConfigured = (config) => {
  const issues = getConfigurationIssues(config);

  if (issues.length > 0) {
    const error = new Error(`M-Pesa is not configured. Check: ${issues.join(', ')}`);
    error.statusCode = 503;
    throw error;
  }
};

const getConfigStatus = () => {
  const config = getMpesaConfig();
  const missing = getConfigurationIssues(config);

  return {
    environment: config.environment,
    base_url: config.baseUrl,
    business_short_code: config.businessShortCode,
    transaction_type: config.transactionType,
    callback_url: config.callbackUrl || null,
    configured: missing.length === 0,
    missing
  };
};

const formatTimestamp = (date = new Date()) => {
  const pad = (value) => String(value).padStart(2, '0');
  return [
    date.getFullYear(),
    pad(date.getMonth() + 1),
    pad(date.getDate()),
    pad(date.getHours()),
    pad(date.getMinutes()),
    pad(date.getSeconds())
  ].join('');
};

const normalizePhoneNumber = (phoneNumber) => {
  if (!phoneNumber) return null;

  const digits = String(phoneNumber).replace(/\D/g, '');

  if (digits.startsWith('254') && digits.length === 12) return digits;
  if (digits.startsWith('0') && digits.length === 10) return `254${digits.slice(1)}`;
  if ((digits.startsWith('7') || digits.startsWith('1')) && digits.length === 9) return `254${digits}`;

  return null;
};

const normalizeMpesaAmount = (amount) => {
  const numericAmount = Number(amount);
  if (!Number.isFinite(numericAmount) || numericAmount < 1) {
    const error = new Error('M-Pesa amount must be at least KES 1');
    error.statusCode = 400;
    throw error;
  }

  return Math.ceil(numericAmount);
};

const sanitizeMpesaText = (value, fallback, maxLength) => {
  const text = String(value || fallback)
    .replace(/[^a-zA-Z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  return (text || fallback).slice(0, maxLength);
};

const buildAccountReference = (accountReference, fallbackPrefix) => {
  const digits = String(accountReference || '').replace(/\D/g, '');
  const prefix = String(fallbackPrefix || 'AFRIADS').replace(/[^a-zA-Z0-9]/g, '').slice(0, 8) || 'AFRIADS';

  return `${prefix}${digits}`.slice(0, 12);
};

const getAccessToken = async () => {
  const config = getMpesaConfig();
  assertConfigured(config);

  const auth = Buffer
    .from(`${config.consumerKey}:${config.consumerSecret}`)
    .toString('base64');

  let response;
  try {
    response = await axios.get(
      `${config.baseUrl}/oauth/v1/generate?grant_type=client_credentials`,
      {
        headers: {
          Authorization: `Basic ${auth}`,
          Accept: 'application/json'
        },
        timeout: 15000
      }
    );
  } catch (err) {
    console.error('Daraja token call failed:', {
      status: err.response?.status,
      data: err.response?.data,
      keyLength: (config.consumerKey || '').length,
      secretLength: (config.consumerSecret || '').length
    });
    throw err;
  }

  return response.data.access_token;
};

const initiateSTKPush = async ({ amount, phoneNumber, accountReference, transactionDescription }) => {
  const normalizedPhone = normalizePhoneNumber(phoneNumber);
  if (!normalizedPhone) {
    const error = new Error('Use a valid Kenyan M-Pesa phone number, for example 254712345678');
    error.statusCode = 400;
    throw error;
  }

  const config = getMpesaConfig();
  assertConfigured(config);

  const token = await getAccessToken();
  const timestamp = formatTimestamp();
  const password = Buffer
    .from(`${config.businessShortCode}${config.passkey}${timestamp}`)
    .toString('base64');
  const roundedAmount = normalizeMpesaAmount(amount);
  const reference = buildAccountReference(accountReference, config.accountReferencePrefix);
  const description = sanitizeMpesaText(
    transactionDescription,
    'AfriAds wallet top up',
    100
  );

  const payload = {
    BusinessShortCode: config.businessShortCode,
    Password: password,
    Timestamp: timestamp,
    TransactionType: config.transactionType,
    Amount: roundedAmount,
    PartyA: normalizedPhone,
    PartyB: config.businessShortCode,
    PhoneNumber: normalizedPhone,
    CallBackURL: config.callbackUrl,
    AccountReference: reference,
    TransactionDesc: description
  };

  let response;
  try {
    response = await axios.post(
      `${config.baseUrl}/mpesa/stkpush/v1/processrequest`,
      payload,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        timeout: 20000
      }
    );
  } catch (err) {
    console.error('STK push call failed:', {
      status: err.response?.status,
      data: err.response?.data,
      headers: err.response?.headers,
      sentCallback: payload.CallBackURL,
      sentShortCode: payload.BusinessShortCode,
      sentAmount: payload.Amount,
      sentPhone: payload.PhoneNumber,
      sentReference: payload.AccountReference,
      sentDesc: payload.TransactionDesc
    });
    throw err;
  }

  if (String(response.data?.ResponseCode) !== '0') {
    const error = new Error(
      response.data?.ResponseDescription ||
      response.data?.errorMessage ||
      'Daraja did not accept the M-Pesa STK Push request'
    );
    error.statusCode = 502;
    error.response = { data: response.data };
    throw error;
  }

  return {
    request: {
      amount: roundedAmount,
      phone_number: normalizedPhone,
      account_reference: reference,
      callback_url: config.callbackUrl,
      environment: config.environment
    },
    response: response.data
  };
};

const extractCallbackItems = (callbackMetadata) => {
  const items = callbackMetadata?.Item || [];
  return items.reduce((acc, item) => {
    acc[item.Name] = item.Value;
    return acc;
  }, {});
};

const querySTKPushStatus = async (checkoutRequestId) => {
  const config = getMpesaConfig();
  assertConfigured(config);

  const token = await getAccessToken();
  const timestamp = formatTimestamp();
  const password = Buffer
    .from(`${config.businessShortCode}${config.passkey}${timestamp}`)
    .toString('base64');

  const payload = {
    BusinessShortCode: config.businessShortCode,
    Password: password,
    Timestamp: timestamp,
    CheckoutRequestID: checkoutRequestId
  };

  const response = await axios.post(
    `${config.baseUrl}/mpesa/stkpushquery/v1/query`,
    payload,
    {
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      timeout: 15000
    }
  );

  return response.data;
};

const initiateB2CPayout = async ({
  amount,
  phoneNumber,
  remarks = 'AfriAds publisher payout',
  occasion = 'Earnings'
}) => {
  const normalizedPhone = normalizePhoneNumber(phoneNumber);
  if (!normalizedPhone) {
    const error = new Error('Use a valid Kenyan M-Pesa phone number, for example 254712345678');
    error.statusCode = 400;
    throw error;
  }

  const config = getMpesaConfig();
  assertConfigured(config);

  const b2cShortCode = process.env.MPESA_B2C_SHORT_CODE || config.businessShortCode;
  const initiatorName = process.env.MPESA_B2C_INITIATOR_NAME || 'testapi';
  const securityCredential = process.env.MPESA_B2C_SECURITY_CREDENTIAL || process.env.MPESA_PASSKEY;
  const commandId = process.env.MPESA_B2C_COMMAND_ID || 'BusinessPayment';
  const resultUrl = process.env.MPESA_B2C_RESULT_URL || `${(config.callbackUrl || '').replace(/\/mpesa\/callback.*$/, '')}/api/payouts/mpesa/b2c/result`;
  const timeoutUrl = process.env.MPESA_B2C_TIMEOUT_URL || `${(config.callbackUrl || '').replace(/\/mpesa\/callback.*$/, '')}/api/payouts/mpesa/b2c/timeout`;

  const token = await getAccessToken();

  const payload = {
    InitiatorName: initiatorName,
    SecurityCredential: securityCredential,
    CommandID: commandId,
    Amount: Math.floor(Number(amount)),
    PartyA: b2cShortCode,
    PartyB: normalizedPhone,
    Remarks: sanitizeMpesaText(remarks, 'AfriAds payout', 100),
    QueueTimeOutURL: timeoutUrl,
    ResultURL: resultUrl,
    Occasion: sanitizeMpesaText(occasion, 'Earnings', 100)
  };

  const response = await axios.post(
    `${config.baseUrl}/mpesa/b2c/v1/paymentrequest`,
    payload,
    {
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      timeout: 20000
    }
  );

  return {
    request: payload,
    response: response.data
  };
};

module.exports = {
  getMpesaConfig,
  getConfigStatus,
  assertConfigured,
  normalizePhoneNumber,
  normalizeMpesaAmount,
  initiateSTKPush,
  querySTKPushStatus,
  initiateB2CPayout,
  extractCallbackItems
};

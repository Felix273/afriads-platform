// controllers/paymentController.js
const Payment = require('../models/Payment');
const Notification = require('../models/Notification');
const ActivityLog = require('../models/ActivityLog');
const { pool } = require('../config/database');
const {
  getMpesaConfig,
  getConfigStatus,
  assertConfigured,
  initiateSTKPush,
  querySTKPushStatus,
  normalizePhoneNumber,
  normalizeMpesaAmount,
  extractCallbackItems
} = require('../services/mpesaService');

const completePayment = async ({ payment, status, paidAt = null, metadata = {}, ipAddress = null }) => {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const lockedResult = await client.query(
      'SELECT * FROM payments WHERE id = $1 FOR UPDATE',
      [payment.id]
    );

    if (lockedResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return null;
    }

    const lockedPayment = lockedResult.rows[0];
    const wasCompleted = lockedPayment.status === 'completed';

    const updatedResult = await client.query(
      `UPDATE payments
       SET status = $1,
           paid_at = COALESCE($2, paid_at),
           metadata = COALESCE(metadata, '{}'::JSONB) || $3::JSONB,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $4
       RETURNING *`,
      [status, paidAt, JSON.stringify(metadata), lockedPayment.id]
    );

    const updatedPayment = updatedResult.rows[0];

    if (status === 'completed' && !wasCompleted) {
      const userRes = await client.query(
        'UPDATE users SET balance = balance + $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING balance',
        [lockedPayment.amount, lockedPayment.user_id]
      );
      const balanceAfter = userRes.rows[0]?.balance || 0;

      await client.query(
        `INSERT INTO transactions (user_id, transaction_type, amount, balance_after, description, reference_id, status)
         VALUES ($1, 'deposit', $2, $3, $4, $5, 'completed')`,
        [
          lockedPayment.user_id,
          lockedPayment.amount,
          balanceAfter,
          `Wallet top-up via ${lockedPayment.payment_method || 'mpesa'}`,
          lockedPayment.transaction_id || String(lockedPayment.id)
        ]
      );
    }

    await client.query('COMMIT');

    if (status === 'completed' && !wasCompleted) {
      await Notification.notifyPaymentReceived(lockedPayment.user_id, lockedPayment.amount);

      await ActivityLog.create({
        user_id: lockedPayment.user_id,
        action: 'payment_completed',
        entity_type: 'payment',
        entity_id: lockedPayment.id,
        description: `Payment completed: KES ${lockedPayment.amount}`,
        ip_address: ipAddress,
        metadata
      });
    }

    return updatedPayment;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

class PaymentController {
  // TEMPORARY diagnostic: tests Daraja from the Render server. Remove after debugging.
  async mpesaProbe(req, res) {
    const axios = require('axios');
    const cfg = getMpesaConfig();
    const out = { base_url: cfg.baseUrl, node: process.version, tz: process.env.TZ || 'unset' };

    try {
      const ip = await axios.get('https://api.ipify.org?format=json', { timeout: 8000 });
      out.outbound_ip = ip.data.ip;
    } catch (e) {
      out.outbound_ip_error = e.message;
    }

    try {
      const auth = Buffer.from(`${cfg.consumerKey}:${cfg.consumerSecret}`).toString('base64');
      const r = await axios.get(`${cfg.baseUrl}/oauth/v1/generate?grant_type=client_credentials`, {
        headers: { Authorization: `Basic ${auth}`, Accept: 'application/json' },
        timeout: 15000
      });
      out.token = { status: r.status, got_access_token: !!r.data?.access_token };
    } catch (e) {
      out.token = {
        status: e.response?.status,
        body: e.response?.data,
        server: e.response?.headers?.server,
        message: e.message
      };
    }

    const k = cfg.consumerKey || '';
    const s = cfg.consumerSecret || '';
    out.creds = {
      key_len: k.length,
      secret_len: s.length,
      key_has_ws: /\s/.test(k),
      secret_has_ws: /\s/.test(s),
      key_has_quotes: /["']/.test(k),
      secret_has_quotes: /["']/.test(s)
    };
    const basic = Buffer.from(`${k}:${s}`).toString('base64');
    const url = `${cfg.baseUrl}/oauth/v1/generate?grant_type=client_credentials`;

    try {
      const r = await axios.get(url, {
        headers: { Authorization: `Basic ${basic}`, Accept: '*/*', 'User-Agent': 'curl/8.5.0' },
        timeout: 15000
      });
      out.token_curl_ua = { status: r.status, got_access_token: !!r.data?.access_token };
    } catch (e) {
      out.token_curl_ua = { status: e.response?.status, body: e.response?.data, message: e.message };
    }

    try {
      const r = await fetch(url, { headers: { Authorization: `Basic ${basic}`, 'User-Agent': 'curl/8.5.0' } });
      const t = await r.text();
      out.token_fetch = { status: r.status, body: t.slice(0, 200), server: r.headers.get('server') };
    } catch (e) {
      out.token_fetch = { error: e.message };
    }

    res.json(out);
  }

  async getMpesaStatus(req, res) {
    try {
      const status = getConfigStatus();

      res.json({
        success: true,
        mpesa: status
      });
    } catch (error) {
      console.error('Get M-Pesa status error:', error);
      res.status(500).json({ error: 'Failed to retrieve M-Pesa status' });
    }
  }

  // Create a new payment
  async createPayment(req, res) {
    try {
      const { amount, currency, payment_method, description, phone_number } = req.body;
      const userId = req.user.id;

      // Validation
      const numericAmount = Number(amount);
      if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
        return res.status(400).json({ error: 'Invalid amount' });
      }

      if (!payment_method) {
        return res.status(400).json({ error: 'Payment method is required' });
      }

      const normalizedMethod = payment_method.toLowerCase();
      const transactionId = `${normalizedMethod.toUpperCase()}-${Date.now()}-${userId}`;
      let mpesaResult = null;
      const paymentAmount = normalizedMethod === 'mpesa'
        ? normalizeMpesaAmount(numericAmount)
        : numericAmount;

      if (normalizedMethod === 'mpesa' && !normalizePhoneNumber(phone_number)) {
        return res.status(400).json({
          error: 'A valid Kenyan M-Pesa phone number is required, for example 254712345678'
        });
      }

      if (
        normalizedMethod === 'mpesa' &&
        currency &&
        String(currency).toUpperCase() !== 'KES'
      ) {
        return res.status(400).json({ error: 'M-Pesa payments must use KES' });
      }

      if (normalizedMethod === 'mpesa') {
        assertConfigured(getMpesaConfig());
      }

      // Create payment record
      const payment = await Payment.create({
        user_id: userId,
        amount: paymentAmount,
        currency: normalizedMethod === 'mpesa' ? 'KES' : (currency || 'KES'),
        payment_method: normalizedMethod,
        transaction_id: transactionId,
        payment_gateway: normalizedMethod,
        description,
        metadata: normalizedMethod === 'mpesa' ? {
          account_reference: transactionId,
          phone_number: normalizePhoneNumber(phone_number),
          environment: process.env.MPESA_ENVIRONMENT || 'sandbox'
        } : null,
        status: 'pending'
      });

      if (normalizedMethod === 'mpesa') {
        try {
          mpesaResult = await initiateSTKPush({
            amount: paymentAmount,
            phoneNumber: phone_number,
            accountReference: transactionId,
            transactionDescription: description || 'AfriAds wallet top up'
          });
        } catch (mpesaError) {
          const mpesaErrorData = mpesaError.response?.data || null;
          const mpesaInitiationError = mpesaErrorData || {
            message: mpesaError.message,
            status: mpesaError.response?.status || mpesaError.statusCode || null
          };

          console.error('M-Pesa STK Push initiation failed:', {
            status: mpesaError.response?.status || mpesaError.statusCode || null,
            data: mpesaErrorData,
            message: mpesaError.message
          });

          await Payment.updateStatus(payment.id, 'failed', null, {
            mpesa_initiation_error: mpesaInitiationError
          });

          return res.status(mpesaError.response?.status || mpesaError.statusCode || 502).json({
            success: false,
            error: mpesaErrorData?.errorMessage || mpesaError.message || 'Failed to initiate M-Pesa payment',
            payment_id: payment.id,
            mpesa_error: mpesaInitiationError
          });
        }

        await Payment.updateStatus(payment.id, 'pending', null, {
          mpesa_request: mpesaResult.request,
          mpesa_response: mpesaResult.response,
          MerchantRequestID: mpesaResult.response.MerchantRequestID,
          CheckoutRequestID: mpesaResult.response.CheckoutRequestID
        });

        payment.metadata = {
          ...(payment.metadata || {}),
          mpesa_request: mpesaResult.request,
          mpesa_response: mpesaResult.response,
          MerchantRequestID: mpesaResult.response.MerchantRequestID,
          CheckoutRequestID: mpesaResult.response.CheckoutRequestID
        };
      }

      // Log activity
      await ActivityLog.logPayment(userId, payment.id, paymentAmount, req.ip);

      res.status(201).json({
        success: true,
        payment,
        payment_instructions: normalizedMethod === 'mpesa' ? {
          method: 'mpesa',
          checkout_request_id: mpesaResult?.response?.CheckoutRequestID,
          merchant_request_id: mpesaResult?.response?.MerchantRequestID,
          account_reference: transactionId,
          phone_number: normalizePhoneNumber(phone_number),
          amount: paymentAmount,
          customer_message: mpesaResult?.response?.CustomerMessage || 'Check your phone and enter your M-Pesa PIN.'
        } : null,
        message: 'Payment initiated successfully'
      });
    } catch (error) {
      console.error('Create payment error:', error);
      res.status(error.statusCode || 500).json({ error: error.message || 'Failed to create payment' });
    }
  }

  // Get user's payments
  async getPayments(req, res) {
    try {
      const userId = req.user.id;
      const payments = await Payment.findByUserId(userId);

      res.json({
        success: true,
        payments,
        count: payments.length
      });
    } catch (error) {
      console.error('Get payments error:', error);
      res.status(500).json({ error: 'Failed to retrieve payments' });
    }
  }

  // Get payment by ID
  async getPaymentById(req, res) {
    try {
      const { id } = req.params;
      const userId = req.user.id;

      const payment = await Payment.findById(id);

      if (!payment) {
        return res.status(404).json({ error: 'Payment not found' });
      }

      // Check ownership (or admin)
      if (payment.user_id !== userId && req.user.user_type !== 'admin') {
        return res.status(403).json({ error: 'Access denied' });
      }

      res.json({
        success: true,
        payment
      });
    } catch (error) {
      console.error('Get payment error:', error);
      res.status(500).json({ error: 'Failed to retrieve payment' });
    }
  }

  // Get payment statistics
  async getPaymentStats(req, res) {
    try {
      const userId = req.user.id;
      const { start_date, end_date } = req.query;

      const stats = await Payment.getStats(userId, start_date, end_date);

      res.json({
        success: true,
        stats
      });
    } catch (error) {
      console.error('Get payment stats error:', error);
      res.status(500).json({ error: 'Failed to retrieve payment statistics' });
    }
  }

  async getPaymentStatus(req, res) {
    try {
      const { id } = req.params;
      const payment = await Payment.findById(id);

      if (!payment) {
        return res.status(404).json({ error: 'Payment not found' });
      }

      if (payment.user_id !== req.user.id && req.user.user_type !== 'admin') {
        return res.status(403).json({ error: 'Access denied' });
      }

      res.json({
        success: true,
        payment: {
          id: payment.id,
          amount: payment.amount,
          currency: payment.currency,
          status: payment.status,
          transaction_id: payment.transaction_id,
          payment_method: payment.payment_method,
          paid_at: payment.paid_at,
          metadata: payment.metadata
        }
      });
    } catch (error) {
      console.error('Get payment status error:', error);
      res.status(500).json({ error: 'Failed to retrieve payment status' });
    }
  }

  async queryPaymentMpesa(req, res) {
    try {
      const { id } = req.params;
      const payment = await Payment.findById(id);

      if (!payment) {
        return res.status(404).json({ error: 'Payment not found' });
      }

      if (payment.user_id !== req.user.id && req.user.user_type !== 'admin') {
        return res.status(403).json({ error: 'Access denied' });
      }

      if (payment.status === 'completed') {
        return res.json({
          success: true,
          payment,
          message: 'Payment is already completed'
        });
      }

      const checkoutRequestId =
        payment.metadata?.CheckoutRequestID ||
        payment.metadata?.mpesa_response?.CheckoutRequestID;

      if (!checkoutRequestId) {
        return res.status(400).json({ error: 'Payment has no M-Pesa CheckoutRequestID' });
      }

      const queryResult = await querySTKPushStatus(checkoutRequestId);
      const resultCode = Number(queryResult.ResultCode);

      if (resultCode === 0) {
        const updated = await completePayment({
          payment,
          status: 'completed',
          paidAt: new Date(),
          metadata: { mpesa_query_result: queryResult },
          ipAddress: req.ip
        });

        return res.json({
          success: true,
          payment: updated,
          message: 'Payment confirmed via M-Pesa query'
        });
      } else if (resultCode !== 1032 && queryResult.ResultDesc) {
        // If terminal failure from telco (e.g. cancelled/timeout)
        await Payment.updateStatus(payment.id, 'failed', null, { mpesa_query_result: queryResult });
        return res.json({
          success: false,
          error: queryResult.ResultDesc,
          payment_status: 'failed'
        });
      }

      return res.json({
        success: false,
        query_result: queryResult,
        message: queryResult.ResultDesc || 'Payment is still pending on handset'
      });
    } catch (error) {
      console.error('Query M-Pesa status error:', error);
      res.status(500).json({ error: error.message || 'Failed to query M-Pesa status' });
    }
  }

  // Handle payment webhook (strictly verified against configured gateway secret)
  async handleWebhook(req, res) {
    try {
      const configuredSecret = process.env.PAYMENT_WEBHOOK_SECRET || process.env.STRIPE_WEBHOOK_SECRET;
      const incomingSecret = req.headers['x-webhook-secret'] || req.headers['stripe-signature'];

      if (!configuredSecret || !incomingSecret || incomingSecret !== configuredSecret) {
        return res.status(403).json({
          success: false,
          error: 'Unauthorized: Missing or invalid webhook signature'
        });
      }

      const { transaction_id, status, amount, metadata } = req.body;

      if (!transaction_id || !status) {
        return res.status(400).json({ error: 'transaction_id and status are required' });
      }

      const payment = await Payment.findByTransactionId(transaction_id);

      if (!payment) {
        return res.status(404).json({ error: 'Payment not found' });
      }

      const updatedPayment = await completePayment({
        payment,
        status,
        paidAt: status === 'completed' ? new Date() : null,
        metadata: { amount, transaction_id, webhook_metadata: metadata },
        ipAddress: req.ip
      });

      res.json({
        success: true,
        payment: updatedPayment
      });
    } catch (error) {
      console.error('Webhook error:', error);
      res.status(500).json({ error: 'Webhook processing failed' });
    }
  }

  async handleMpesaCallback(req, res) {
    try {
      const callback = req.body?.Body?.stkCallback;

      if (!callback) {
        return res.status(400).json({ ResultCode: 1, ResultDesc: 'Invalid callback payload' });
      }

      const merchantRequestId = callback.MerchantRequestID;
      const checkoutRequestId = callback.CheckoutRequestID;
      const resultCode = Number(callback.ResultCode);
      const callbackItems = extractCallbackItems(callback.CallbackMetadata);
      const payment = await Payment.findByMpesaRequest(merchantRequestId, checkoutRequestId);

      if (!payment) {
        await ActivityLog.create({
          action: 'mpesa_callback_unmatched',
          description: `Unmatched M-Pesa callback ${checkoutRequestId || merchantRequestId}`,
          ip_address: req.ip,
          metadata: { callback }
        });

        return res.json({ ResultCode: 0, ResultDesc: 'Accepted' });
      }

      const status = resultCode === 0 ? 'completed' : 'failed';
      const paidAt = resultCode === 0 ? new Date() : null;

      await completePayment({
        payment,
        status,
        paidAt,
        metadata: {
          mpesa_callback: callback,
          mpesa_receipt_number: callbackItems.MpesaReceiptNumber,
          mpesa_phone_number: callbackItems.PhoneNumber,
          mpesa_callback_amount: callbackItems.Amount,
          mpesa_result_code: resultCode,
          mpesa_result_desc: callback.ResultDesc
        },
        ipAddress: req.ip
      });

      if (resultCode !== 0) {
        await ActivityLog.create({
          user_id: payment.user_id,
          action: 'payment_failed',
          entity_type: 'payment',
          entity_id: payment.id,
          description: `M-Pesa payment failed: ${callback.ResultDesc}`,
          ip_address: req.ip,
          metadata: { resultCode, resultDesc: callback.ResultDesc }
        });
      }

      res.json({ ResultCode: 0, ResultDesc: 'Accepted' });
    } catch (error) {
      console.error('M-Pesa callback error:', error);
      res.status(500).json({ ResultCode: 1, ResultDesc: 'Callback processing failed' });
    }
  }

  // Admin: Get all payments
  async getAllPayments(req, res) {
    try {
      // Check admin permission
      if (req.user.user_type !== 'admin') {
        return res.status(403).json({ error: 'Admin access required' });
      }

      const { page = 1, limit = 50, status } = req.query;
      const offset = (page - 1) * limit;

      let query = `
        SELECT p.*, u.email, u.company_name, u.user_type
        FROM payments p
        JOIN users u ON p.user_id = u.id
      `;
      const values = [];
      let paramCount = 0;

      if (status) {
        paramCount++;
        query += ` WHERE p.status = $${paramCount}`;
        values.push(status);
      }

      query += ` ORDER BY p.created_at DESC LIMIT $${++paramCount} OFFSET $${++paramCount}`;
      values.push(limit, offset);

      const result = await pool.query(query, values);

      // Get total count
      let countQuery = 'SELECT COUNT(*) FROM payments';
      if (status) {
        countQuery += ' WHERE status = $1';
      }
      const countResult = await pool.query(
        countQuery,
        status ? [status] : []
      );
      const totalCount = parseInt(countResult.rows[0].count);

      res.json({
        success: true,
        payments: result.rows,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total: totalCount,
          pages: Math.ceil(totalCount / limit)
        }
      });
    } catch (error) {
      console.error('Get all payments error:', error);
      res.status(500).json({ error: 'Failed to retrieve payments' });
    }
  }
}

module.exports = new PaymentController();

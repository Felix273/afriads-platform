const { initiateB2CPayout, normalizePhoneNumber } = require('../services/mpesaService');
// controllers/payoutController.js
const Payout = require('../models/Payout');
const Notification = require('../models/Notification');
const ActivityLog = require('../models/ActivityLog');
const { pool } = require('../config/database');

class PayoutController {
  // Request a payout (amount validated; pending requests count as held funds)
  async requestPayout(req, res) {
    const { payout_method, account_details, description } = req.body;
    const userId = req.user.id;
    const amount = Math.round(Number(req.body.amount) * 100) / 100;

    if (!Number.isFinite(amount) || amount <= 0) {
      return res.status(400).json({ error: 'Invalid amount' });
    }

    const client = await pool.connect();
    let payout = null;

    try {
      await client.query('BEGIN');

      const userResult = await client.query(
        'SELECT balance, user_type FROM users WHERE id = $1 FOR UPDATE',
        [userId]
      );
      const user = userResult.rows[0];

      if (!user || user.user_type !== 'publisher') {
        await client.query('ROLLBACK');
        return res.status(403).json({ error: 'Only publishers can request payouts' });
      }

      const minimumPayout = await Payout.getMinimumPayoutAmount();
      if (amount < minimumPayout) {
        await client.query('ROLLBACK');
        return res.status(400).json({ error: `Minimum payout amount is KES ${minimumPayout}` });
      }

      const heldResult = await client.query(
        "SELECT COALESCE(SUM(amount), 0) AS held FROM payouts WHERE publisher_id = $1 AND status = 'pending'",
        [userId]
      );
      const available = Number(user.balance) - Number(heldResult.rows[0].held);

      if (available < amount) {
        await client.query('ROLLBACK');
        return res.status(400).json({
          error: 'Insufficient balance',
          available: Math.max(available, 0),
          requested: amount
        });
      }

      const inserted = await client.query(
        `INSERT INTO payouts (
           publisher_id, amount, currency, payout_method,
           account_details, status, description, requested_at
         )
         VALUES ($1, $2, 'KES', $3, $4, 'pending', $5, CURRENT_TIMESTAMP)
         RETURNING *`,
        [
          userId,
          amount,
          payout_method || 'mpesa',
          account_details ? JSON.stringify(account_details) : null,
          description || null
        ]
      );
      payout = inserted.rows[0];

      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK').catch(() => {});
      console.error('Request payout error:', error);
      return res.status(500).json({ error: 'Failed to request payout' });
    } finally {
      client.release();
    }

    try {
      await ActivityLog.logPayoutRequest(userId, payout.id, amount, req.ip);

      await Notification.create({
        user_id: userId,
        type: 'payout_requested',
        title: 'Payout Request Submitted',
        message: `Your payout request of KES ${amount} has been submitted and is pending approval.`,
        data: { payout_id: payout.id, amount }
      });
    } catch (sideEffectError) {
      console.error('Request payout side-effect error:', sideEffectError);
    }

    res.status(201).json({
      success: true,
      payout,
      message: 'Payout request submitted successfully'
    });
  }

  // Get user's payouts
  async getPayouts(req, res) {
    try {
      const userId = req.user.id;
      const payouts = await Payout.findByPublisherId(userId);

      res.json({
        success: true,
        payouts,
        count: payouts.length
      });
    } catch (error) {
      console.error('Get payouts error:', error);
      res.status(500).json({ error: 'Failed to retrieve payouts' });
    }
  }

  // Get payout by ID
  async getPayoutById(req, res) {
    try {
      const { id } = req.params;
      const userId = req.user.id;

      const payout = await Payout.findById(id);

      if (!payout) {
        return res.status(404).json({ error: 'Payout not found' });
      }

      // Check ownership (or admin)
      if (payout.publisher_id !== userId && req.user.user_type !== 'admin') {
        return res.status(403).json({ error: 'Access denied' });
      }

      res.json({
        success: true,
        payout
      });
    } catch (error) {
      console.error('Get payout error:', error);
      res.status(500).json({ error: 'Failed to retrieve payout' });
    }
  }

  // Get payout statistics
  async getPayoutStats(req, res) {
    try {
      const userId = req.user.id;
      const { start_date, end_date } = req.query;

      const stats = await Payout.getStats(userId, start_date, end_date);

      res.json({
        success: true,
        stats
      });
    } catch (error) {
      console.error('Get payout stats error:', error);
      res.status(500).json({ error: 'Failed to retrieve payout statistics' });
    }
  }

  // Get minimum payout amount
  async getMinimumPayout(req, res) {
    try {
      const minimum = await Payout.getMinimumPayoutAmount();
      
      res.json({
        success: true,
        minimum_payout: minimum
      });
    } catch (error) {
      console.error('Get minimum payout error:', error);
      res.status(500).json({ error: 'Failed to retrieve minimum payout' });
    }
  }

  // Cancel pending payout
  async cancelPayout(req, res) {
    try {
      const { id } = req.params;
      const userId = req.user.id;

      const payout = await Payout.findById(id);

      if (!payout) {
        return res.status(404).json({ error: 'Payout not found' });
      }

      // Check ownership
      if (payout.publisher_id !== userId) {
        return res.status(403).json({ error: 'Access denied' });
      }

      // Can only cancel pending payouts
      if (payout.status !== 'pending') {
        return res.status(400).json({ 
          error: `Cannot cancel payout with status: ${payout.status}` 
        });
      }

      // Update status
      const updatedPayout = await Payout.updateStatus(id, 'cancelled');

      // Log activity
      await ActivityLog.create({
        user_id: userId,
        action: 'cancel_payout',
        entity_type: 'payout',
        entity_id: id,
        description: `Cancelled payout request: KES ${payout.amount}`,
        ip_address: req.ip
      });

      res.json({
        success: true,
        payout: updatedPayout,
        message: 'Payout cancelled successfully'
      });
    } catch (error) {
      console.error('Cancel payout error:', error);
      res.status(500).json({ error: 'Failed to cancel payout' });
    }
  }

  // Admin: Get pending payouts
  async getPendingPayouts(req, res) {
    try {
      // Check admin permission
      if (req.user.user_type !== 'admin') {
        return res.status(403).json({ error: 'Admin access required' });
      }

      const payouts = await Payout.getPendingPayouts();

      res.json({
        success: true,
        payouts,
        count: payouts.length
      });
    } catch (error) {
      console.error('Get pending payouts error:', error);
      res.status(500).json({ error: 'Failed to retrieve pending payouts' });
    }
  }

  // Public: Safaricom B2C Result Callback (guarded by a secret token in the URL)
  async handleB2CResult(req, res) {
    const crypto = require('crypto');
    const expected = Buffer.from(process.env.MPESA_B2C_CALLBACK_TOKEN || '');
    const given = Buffer.from(String(req.query?.token || ''));

    if (expected.length === 0 || given.length !== expected.length || !crypto.timingSafeEqual(given, expected)) {
      console.warn('Rejected B2C result callback: missing or invalid token');
      return res.status(403).json({ ResultCode: 1, ResultDesc: 'Forbidden' });
    }

    const result = req.body?.Result;
    if (!result || !result.ConversationID) {
      return res.status(400).json({ ResultCode: 1, ResultDesc: 'Invalid B2C payload' });
    }

    const conversationId = String(result.ConversationID);
    const resultCode = Number(result.ResultCode);
    const transactionId = result.TransactionID || null;
    const resultDesc = result.ResultDesc;
    const client = await pool.connect();
    let payout = null;
    let outcome = null;

    try {
      await client.query('BEGIN');

      const found = await client.query(
        'SELECT * FROM payouts WHERE transaction_id = $1 FOR UPDATE',
        [conversationId]
      );
      payout = found.rows[0];

      if (!payout || payout.status !== 'processing') {
        await client.query('ROLLBACK');
        if (!payout) console.warn('Unmatched B2C callback conversation:', conversationId);
        return res.json({ ResultCode: 0, ResultDesc: 'Accepted' });
      }

      if (resultCode === 0) {
        await client.query(
          `UPDATE payouts
           SET status = 'completed', completed_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP,
               transaction_id = COALESCE($1, transaction_id)
           WHERE id = $2`,
          [transactionId, payout.id]
        );
        outcome = 'completed';
      } else {
        await client.query(
          `UPDATE payouts SET status = 'failed', updated_at = CURRENT_TIMESTAMP WHERE id = $1`,
          [payout.id]
        );
        const userRes = await client.query(
          'UPDATE users SET balance = balance + $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING balance',
          [payout.amount, payout.publisher_id]
        );
        await client.query(
          `INSERT INTO transactions (user_id, transaction_type, amount, balance_after, description, reference_id, status)
           VALUES ($1, 'deposit', $2, $3, $4, $5, 'completed')`,
          [
            payout.publisher_id,
            payout.amount,
            userRes.rows[0]?.balance || 0,
            `Refund for failed M-Pesa B2C payout: ${resultDesc}`,
            String(payout.id)
          ]
        );
        outcome = 'failed';
      }

      await client.query('COMMIT');
    } catch (err) {
      await client.query('ROLLBACK');
      console.error('Handle B2C callback error:', err);
      return res.status(500).json({ ResultCode: 1, ResultDesc: 'Processing error' });
    } finally {
      client.release();
    }

    try {
      if (outcome === 'completed') {
        await Notification.notifyPayoutProcessed(payout.publisher_id, payout.amount);
        await ActivityLog.create({
          user_id: payout.publisher_id,
          action: 'mpesa_b2c_success',
          entity_type: 'payout',
          entity_id: payout.id,
          description: `M-Pesa B2C payout of KES ${payout.amount} confirmed (${transactionId})`,
          metadata: { result }
        });
      } else if (outcome === 'failed') {
        await Notification.create({
          user_id: payout.publisher_id,
          type: 'payout_failed',
          title: 'Payout Disbursement Failed',
          message: `Your M-Pesa payout of KES ${payout.amount} could not be completed (${resultDesc}). Your balance has been refunded.`,
          data: { payout_id: payout.id, amount: payout.amount, error: resultDesc }
        });
      }
    } catch (notifyErr) {
      console.error('B2C post-processing error:', notifyErr);
    }

    return res.json({ ResultCode: 0, ResultDesc: 'Accepted' });
  }

  // Public: Safaricom B2C Timeout Callback
  async handleB2CTimeout(req, res) {
    console.warn('M-Pesa B2C queue timeout received:', req.body);
    return res.json({ ResultCode: 0, ResultDesc: 'Accepted' });
  }

  // Admin: Approve payout (atomic; supports automated Daraja B2C disbursement)
  async approvePayout(req, res) {
    if (req.user.user_type !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }

    const { id } = req.params;
    const { transaction_id, auto_disburse = false } = req.body;
    const client = await pool.connect();
    let payout = null;
    let targetPhone = null;
    let disburse = false;

    try {
      await client.query('BEGIN');

      const pRes = await client.query('SELECT * FROM payouts WHERE id = $1 FOR UPDATE', [id]);
      payout = pRes.rows[0];

      if (!payout) {
        await client.query('ROLLBACK');
        return res.status(404).json({ error: 'Payout not found' });
      }

      if (payout.status !== 'pending') {
        await client.query('ROLLBACK');
        return res.status(400).json({ error: `Payout is already ${payout.status}` });
      }

      const uRes = await client.query(
        'SELECT balance, phone FROM users WHERE id = $1 FOR UPDATE',
        [payout.publisher_id]
      );
      const publisher = uRes.rows[0];

      if (!publisher || Number(publisher.balance) < Number(payout.amount)) {
        await client.query('ROLLBACK');
        return res.status(400).json({ error: 'Publisher balance is lower than the payout amount' });
      }

      targetPhone = payout.account_details?.mpesa_number || payout.account_details?.phone || publisher.phone;
      disburse = Boolean(auto_disburse) && payout.payout_method === 'mpesa';

      if (disburse && !targetPhone) {
        await client.query('ROLLBACK');
        return res.status(400).json({ error: 'No M-Pesa phone number available for automatic disbursement' });
      }

      const balRes = await client.query(
        'UPDATE users SET balance = balance - $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING balance',
        [payout.amount, payout.publisher_id]
      );

      await client.query(
        `INSERT INTO transactions (user_id, transaction_type, amount, balance_after, description, reference_id, status)
         VALUES ($1, 'withdrawal', $2, $3, $4, $5, 'completed')`,
        [
          payout.publisher_id,
          payout.amount,
          balRes.rows[0].balance,
          `Payout processed via ${payout.payout_method || 'mpesa'}`,
          transaction_id || String(payout.id)
        ]
      );

      await client.query(
        `UPDATE payouts
         SET status = $1,
             processed_at = CURRENT_TIMESTAMP,
             completed_at = CASE WHEN $1 = 'completed' THEN CURRENT_TIMESTAMP ELSE completed_at END,
             transaction_id = COALESCE($2, transaction_id),
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $3`,
        [disburse ? 'processing' : 'completed', transaction_id || null, payout.id]
      );

      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      console.error('Approve payout error:', error);
      return res.status(500).json({ error: 'Failed to approve payout' });
    } finally {
      client.release();
    }

    try {
      if (!disburse) {
        const updatedPayout = await Payout.findById(payout.id);
        await Notification.notifyPayoutProcessed(payout.publisher_id, payout.amount);
        await ActivityLog.create({
          user_id: req.user.id,
          action: 'approve_payout',
          entity_type: 'payout',
          entity_id: payout.id,
          description: `Approved payout: KES ${payout.amount} for publisher ${payout.publisher_id}`,
          ip_address: req.ip,
          metadata: { transaction_id }
        });

        return res.json({
          success: true,
          payout: updatedPayout,
          message: 'Payout approved and processed successfully'
        });
      }

      const b2cResult = await initiateB2CPayout({
        amount: payout.amount,
        phoneNumber: targetPhone,
        remarks: `AfriAds payout #${payout.id}`
      });

      const conversationId = b2cResult.response?.ConversationID;
      if (String(b2cResult.response?.ResponseCode) !== '0' || !conversationId) {
        throw new Error(b2cResult.response?.ResponseDescription || 'Daraja did not accept the B2C request');
      }

      await pool.query(
        `UPDATE payouts
         SET notes = COALESCE(notes, '') || $1, transaction_id = $2, updated_at = CURRENT_TIMESTAMP
         WHERE id = $3`,
        [` [M-Pesa B2C ConversationID: ${conversationId}]`, conversationId, payout.id]
      );

      await ActivityLog.create({
        user_id: req.user.id,
        action: 'approve_payout',
        entity_type: 'payout',
        entity_id: payout.id,
        description: `Approved payout KES ${payout.amount}; B2C disbursement initiated`,
        ip_address: req.ip,
        metadata: { conversationId }
      });

      return res.json({
        success: true,
        payout: { ...payout, status: 'processing', conversation_id: conversationId },
        message: 'M-Pesa B2C disbursement initiated. The payout completes when Safaricom confirms.'
      });
    } catch (stepError) {
      if (!disburse) {
        console.error('Approve payout post-processing error:', stepError);
        return res.status(500).json({ error: 'Payout was approved but post-processing failed' });
      }

      // The B2C request failed: put the money back and leave the payout pending
      const undo = await pool.connect();
      try {
        await undo.query('BEGIN');
        const refund = await undo.query(
          'UPDATE users SET balance = balance + $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING balance',
          [payout.amount, payout.publisher_id]
        );
        await undo.query(
          `INSERT INTO transactions (user_id, transaction_type, amount, balance_after, description, reference_id, status)
           VALUES ($1, 'deposit', $2, $3, $4, $5, 'completed')`,
          [
            payout.publisher_id,
            payout.amount,
            refund.rows[0].balance,
            'Reversal: M-Pesa disbursement could not be started',
            String(payout.id)
          ]
        );
        await undo.query(
          `UPDATE payouts SET status = 'pending', processed_at = NULL, updated_at = CURRENT_TIMESTAMP WHERE id = $1`,
          [payout.id]
        );
        await undo.query('COMMIT');
      } catch (undoError) {
        await undo.query('ROLLBACK');
        console.error('CRITICAL: payout reversal failed, check payout', payout.id, undoError);
      } finally {
        undo.release();
      }

      console.error('B2C disbursement failed:', stepError.response?.data || stepError.message);
      return res.status(502).json({
        error: 'M-Pesa disbursement failed. The payout was left pending and the balance restored.',
        detail: stepError.response?.data?.errorMessage || stepError.message
      });
    }
  }

  // Admin: Reject payout
  async rejectPayout(req, res) {
    try {
      // Check admin permission
      if (req.user.user_type !== 'admin') {
        return res.status(403).json({ error: 'Admin access required' });
      }

      const { id } = req.params;
      const { reason } = req.body;

      const payout = await Payout.findById(id);

      if (!payout) {
        return res.status(404).json({ error: 'Payout not found' });
      }

      if (payout.status !== 'pending') {
        return res.status(400).json({ 
          error: `Payout is already ${payout.status}` 
        });
      }

      // Update status
      const updatedPayout = await Payout.updateStatus(id, 'failed');

      // Notify publisher
      await Notification.create({
        user_id: payout.publisher_id,
        type: 'payout_rejected',
        title: 'Payout Request Rejected',
        message: `Your payout request of KES ${payout.amount} has been rejected. ${reason || ''}`,
        data: { payout_id: id, amount: payout.amount, reason }
      });

      // Log activity
      await ActivityLog.create({
        user_id: req.user.id,
        action: 'reject_payout',
        entity_type: 'payout',
        entity_id: id,
        description: `Rejected payout: KES ${payout.amount} for publisher ${payout.publisher_id}`,
        ip_address: req.ip,
        metadata: { reason }
      });

      res.json({
        success: true,
        payout: updatedPayout,
        message: 'Payout rejected successfully'
      });
    } catch (error) {
      console.error('Reject payout error:', error);
      res.status(500).json({ error: 'Failed to reject payout' });
    }
  }
}

module.exports = new PayoutController();

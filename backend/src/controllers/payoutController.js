const { initiateB2CPayout, normalizePhoneNumber } = require('../services/mpesaService');
// controllers/payoutController.js
const Payout = require('../models/Payout');
const Notification = require('../models/Notification');
const ActivityLog = require('../models/ActivityLog');
const { pool } = require('../config/database');

class PayoutController {
  // Request a payout
  async requestPayout(req, res) {
    try {
      const { amount, payout_method, account_details, description } = req.body;
      const userId = req.user.id;

      // Validation
      if (!amount || amount <= 0) {
        return res.status(400).json({ error: 'Invalid amount' });
      }

      // Check minimum payout
      const minimumPayout = await Payout.getMinimumPayoutAmount();
      if (amount < minimumPayout) {
        return res.status(400).json({ 
          error: `Minimum payout amount is KES ${minimumPayout}` 
        });
      }

      // Check user balance
      const userResult = await pool.query(
        'SELECT balance, user_type FROM users WHERE id = $1',
        [userId]
      );
      const user = userResult.rows[0];

      if (user.user_type !== 'publisher') {
        return res.status(403).json({ error: 'Only publishers can request payouts' });
      }

      if (user.balance < amount) {
        return res.status(400).json({ 
          error: 'Insufficient balance',
          available: user.balance,
          requested: amount
        });
      }

      // Create payout request
      const payout = await Payout.create({
        publisher_id: userId,
        amount,
        currency: 'KES',
        payout_method: payout_method || 'mpesa',
        account_details,
        description
      });

      // Log activity
      await ActivityLog.logPayoutRequest(userId, payout.id, amount, req.ip);

      // Notify user
      await Notification.create({
        user_id: userId,
        type: 'payout_requested',
        title: 'Payout Request Submitted',
        message: `Your payout request of KES ${amount} has been submitted and is pending approval.`,
        data: { payout_id: payout.id, amount }
      });

      res.status(201).json({
        success: true,
        payout,
        message: 'Payout request submitted successfully'
      });
    } catch (error) {
      console.error('Request payout error:', error);
      res.status(500).json({ error: 'Failed to request payout' });
    }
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

  // Public: Safaricom B2C Result Callback
  async handleB2CResult(req, res) {
    try {
      const result = req.body?.Result;
      if (!result) {
        return res.status(400).json({ ResultCode: 1, ResultDesc: 'Invalid B2C payload' });
      }

      const conversationId = result.ConversationID;
      const resultCode = Number(result.ResultCode);
      const transactionId = result.TransactionID;
      const resultDesc = result.ResultDesc;

      // Find payout by conversation id in notes or transaction_id
      const payoutRes = await pool.query(
        `SELECT * FROM payouts 
         WHERE transaction_id = $1 OR notes LIKE $2
         ORDER BY id DESC LIMIT 1`,
        [conversationId, `%${conversationId}%`]
      );

      if (payoutRes.rows.length === 0) {
        console.warn('Unmatched B2C callback conversation:', conversationId);
        return res.json({ ResultCode: 0, ResultDesc: 'Accepted' });
      }

      const payout = payoutRes.rows[0];

      if (resultCode === 0) {
        // Successful B2C disbursement
        await Payout.updateStatus(payout.id, 'completed', transactionId);
        await Notification.notifyPayoutProcessed(payout.publisher_id, payout.amount);

        await ActivityLog.create({
          user_id: payout.publisher_id,
          action: 'mpesa_b2c_success',
          entity_type: 'payout',
          entity_id: payout.id,
          description: `M-Pesa B2C payout of KES ${payout.amount} confirmed (${transactionId})`,
          metadata: { result }
        });
      } else {
        // Failed B2C disbursement: auto-refund publisher balance
        await Payout.updateStatus(payout.id, 'failed');
        const userRes = await pool.query(
          'UPDATE users SET balance = balance + $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING balance',
          [payout.amount, payout.publisher_id]
        );
        const balanceAfter = userRes.rows[0]?.balance || 0;

        await pool.query(
          `INSERT INTO transactions (user_id, transaction_type, amount, balance_after, description, reference_id, status)
           VALUES ($1, 'deposit', $2, $3, $4, $5, 'completed')`,
          [
            payout.publisher_id,
            payout.amount,
            balanceAfter,
            `Refund for failed M-Pesa B2C payout: ${resultDesc}`,
            String(payout.id)
          ]
        );

        await Notification.create({
          user_id: payout.publisher_id,
          type: 'payout_failed',
          title: 'Payout Disbursement Failed',
          message: `Your M-Pesa payout of KES ${payout.amount} could not be completed (${resultDesc}). Your balance has been refunded.`,
          data: { payout_id: payout.id, amount: payout.amount, error: resultDesc }
        });
      }

      return res.json({ ResultCode: 0, ResultDesc: 'Accepted' });
    } catch (err) {
      console.error('Handle B2C callback error:', err);
      return res.status(500).json({ ResultCode: 1, ResultDesc: 'Processing error' });
    }
  }

  // Public: Safaricom B2C Timeout Callback
  async handleB2CTimeout(req, res) {
    console.warn('M-Pesa B2C queue timeout received:', req.body);
    return res.json({ ResultCode: 0, ResultDesc: 'Accepted' });
  }

  // Admin: Approve payout (Supports automated Daraja B2C disbursement)
  async approvePayout(req, res) {
    try {
      if (req.user.user_type !== 'admin') {
        return res.status(403).json({ error: 'Admin access required' });
      }

      const { id } = req.params;
      const { transaction_id, auto_disburse = false } = req.body;

      const payout = await Payout.findById(id);

      if (!payout) {
        return res.status(404).json({ error: 'Payout not found' });
      }

      if (payout.status !== 'pending') {
        return res.status(400).json({ 
          error: `Payout is already ${payout.status}` 
        });
      }

      // Update to processing
      await Payout.updateStatus(id, 'processing');

      // Deduct from publisher balance and record withdrawal transaction
      const userRes = await pool.query(
        'UPDATE users SET balance = balance - $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING balance, phone',
        [payout.amount, payout.publisher_id]
      );
      const balanceAfter = userRes.rows[0]?.balance || 0;
      const userPhone = userRes.rows[0]?.phone;

      await pool.query(
        `INSERT INTO transactions (user_id, transaction_type, amount, balance_after, description, reference_id, status)
         VALUES ($1, 'withdrawal', $2, $3, $4, $5, 'completed')`,
        [
          payout.publisher_id,
          payout.amount,
          balanceAfter,
          `Payout processed via ${payout.payout_method || 'mpesa'}`,
          transaction_id || String(payout.id)
        ]
      );

      // Automated Safaricom B2C disbursement if requested & configured
      let b2cResult = null;
      const targetPhone = payout.account_details?.mpesa_number || payout.account_details?.phone || userPhone;

      if (auto_disburse && payout.payout_method === 'mpesa' && targetPhone) {
        try {
          b2cResult = await initiateB2CPayout({
            amount: payout.amount,
            phoneNumber: targetPhone,
            remarks: `AfriAds payout #${payout.id}`
          });

          const conversationId = b2cResult.response?.ConversationID || `B2C-${Date.now()}`;
          await pool.query(
            `UPDATE payouts 
             SET notes = COALESCE(notes, '') || $1,
                 transaction_id = $2
             WHERE id = $3`,
            [` [M-Pesa B2C ConversationID: ${conversationId}]`, conversationId, payout.id]
          );

          return res.json({
            success: true,
            payout: { ...payout, status: 'processing', conversation_id: conversationId },
            message: 'M-Pesa B2C disbursement initiated successfully. Payout will auto-complete upon Safaricom callback.'
          });
        } catch (b2cErr) {
          console.warn('B2C auto-disbursement warning, falling back to manual completion:', b2cErr.message);
        }
      }

      // Default / manual completion
      const updatedPayout = await Payout.updateStatus(id, 'completed', transaction_id);
      await Notification.notifyPayoutProcessed(payout.publisher_id, payout.amount);

      await ActivityLog.create({
        user_id: req.user.id,
        action: 'approve_payout',
        entity_type: 'payout',
        entity_id: id,
        description: `Approved payout: KES ${payout.amount} for publisher ${payout.publisher_id}`,
        ip_address: req.ip,
        metadata: { transaction_id }
      });

      res.json({
        success: true,
        payout: updatedPayout,
        message: 'Payout approved and processed successfully'
      });
    } catch (error) {
      console.error('Approve payout error:', error);
      res.status(500).json({ error: 'Failed to approve payout' });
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

// routes/payoutRoutes.js
const express = require('express');
const router = express.Router();
const payoutController = require('../controllers/payoutController');
const { authenticate, isAdmin } = require('../middleware/auth');

// Public callbacks for Safaricom Daraja B2C payouts (Safaricom does not send user JWT)
router.post('/mpesa/b2c/result', payoutController.handleB2CResult);
router.post('/mpesa/b2c/timeout', payoutController.handleB2CTimeout);

// All routes below require authentication
router.use(authenticate);

// Request a payout
router.post('/', payoutController.requestPayout);

// Get user's payout history
router.get('/', payoutController.getPayouts);

// Get payout statistics
router.get('/stats/summary', payoutController.getPayoutStats);

// Get minimum payout amount
router.get('/info/minimum', payoutController.getMinimumPayout);

// Admin routes
router.get('/admin/pending', isAdmin, payoutController.getPendingPayouts);
router.put('/admin/:id/approve', isAdmin, payoutController.approvePayout);
router.put('/admin/:id/reject', isAdmin, payoutController.rejectPayout);

// Get specific payout by ID
router.get('/:id', payoutController.getPayoutById);

// Cancel pending payout
router.delete('/:id', payoutController.cancelPayout);

module.exports = router;

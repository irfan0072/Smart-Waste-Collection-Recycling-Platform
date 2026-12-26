import { Router } from 'express';
import Stripe from 'stripe';
import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { CollectionRequest } from '../models/Request.js';
import { Payment } from '../models/Payment.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { generateTransactionId } from '../utils/requestNumber.js';
import { createNotification, notifyAdmins } from '../utils/notifications.js';

const router = Router();

const stripe = env.stripeSecretKey ? new Stripe(env.stripeSecretKey) : null;

async function markRequestPaid(paymentId: string, verifiedMethod = 'Stripe Card'): Promise<void> {
  const payment = await Payment.findById(paymentId);
  if (!payment || payment.status === 'PAID') return; // Idempotency guard

  const existingPaid = await Payment.findOne({
    requestId: payment.requestId,
    status: 'PAID',
  });
  if (existingPaid) return;

  payment.status = 'PAID';
  payment.paymentMethod = verifiedMethod;
  payment.verifiedAt = new Date();
  await payment.save();

  const request = await CollectionRequest.findById(payment.requestId);
  if (request && request.paymentStatus !== 'PAID') {
    request.paymentStatus = 'PAID';
    request.status = 'PAID';
    request.paidAt = new Date();
    request.statusHistory.push({
      status: 'PAID',
      note: `Payment verified (${payment.transactionId}) — $${payment.amount.toFixed(2)}.`,
      timestamp: new Date(),
    });
    await request.save();

    await Promise.all([
      createNotification({
        userId: request.customerId,
        title: 'Payment Verified',
        message: `Thank you! Payment of $${payment.amount.toFixed(2)} for ${request.requestNumber} is verified.`,
        type: 'PAYMENT_COMPLETED',
        link: `/dashboard/requests/${request._id}`,
      }),
      request.assignedOperatorId
        ? createNotification({
            userId: request.assignedOperatorId,
            title: 'Request Paid — Ready for Recycling',
            message: `Customer paid for ${request.requestNumber}. You can now record recycling quantities.`,
            type: 'PAYMENT_COMPLETED',
            link: `/operator/recycling`,
          })
        : Promise.resolve(),
      notifyAdmins(
        'Payment Received',
        `$${payment.amount.toFixed(2)} verified for ${request.requestNumber}.`,
        'PAYMENT_COMPLETED',
        '/admin/requests'
      ),
    ]);
  }
}

// Create Checkout Session (Customer only)
router.post('/create-session', requireAuth, requireRole('customer'), async (req, res, next) => {
  try {
    const { requestId } = req.body as { requestId?: string };
    if (!requestId) {
      res.status(400).json({ success: false, message: 'requestId is required.' });
      return;
    }

    const request = await CollectionRequest.findOne({
      _id: requestId,
      customerId: req.user!.id,
    });

    if (!request) {
      res.status(404).json({ success: false, message: 'Collection request not found.' });
      return;
    }

    if (request.paymentStatus === 'PAID') {
      res.status(409).json({
        success: false,
        message: 'This collection request has already been paid.',
      });
      return;
    }

    if (request.status !== 'AWAITING_PAYMENT' || !request.finalFee || request.finalFee <= 0) {
      res.status(400).json({
        success: false,
        message: 'Payment is only available after the operator records actual weight and final fee is calculated.',
      });
      return;
    }

    const transactionId = generateTransactionId();
    const amountCents = Math.round(request.finalFee * 100);

    if (stripe) {
      const session = await stripe.checkout.sessions.create({
        payment_method_types: ['card'],
        mode: 'payment',
        customer_email: req.user!.email,
        line_items: [
          {
            price_data: {
              currency: 'usd',
              product_data: {
                name: `EcoLoop Waste Collection — ${request.requestNumber}`,
                description: `Actual collected weight: ${request.totalActualWeightKg} kg (${request.areaName})`,
              },
              unit_amount: amountCents,
            },
            quantity: 1,
          },
        ],
        metadata: {
          requestId: String(request._id),
          requestNumber: request.requestNumber,
          transactionId,
          customerId: req.user!.id,
        },
        success_url: `${env.frontendUrl}/dashboard/payments?status=success&session_id={CHECKOUT_SESSION_ID}&requestId=${request._id}`,
        cancel_url: `${env.frontendUrl}/dashboard/payments?status=cancelled&requestId=${request._id}`,
      });

      const payment = await Payment.create({
        requestId: request._id as mongoose.Types.ObjectId,
        requestNumber: request.requestNumber,
        customerId: request.customerId,
        customerName: request.customerName,
        customerEmail: request.customerEmail,
        amount: request.finalFee,
        currency: 'usd',
        gateway: 'stripe',
        stripeSessionId: session.id,
        transactionId,
        status: 'PENDING',
        paymentMethod: 'Stripe Checkout',
      });

      request.paymentStatus = 'PENDING';
      await request.save();

      res.json({
        success: true,
        url: session.url,
        sessionId: session.id,
        paymentId: payment._id,
        gateway: 'stripe',
      });
      return;
    }

    // Safe Stripe test-mode simulation when STRIPE_SECRET_KEY is not configured yet
    const simSessionId = `cs_test_sim_${transactionId}`;
    const payment = await Payment.create({
      requestId: request._id as mongoose.Types.ObjectId,
      requestNumber: request.requestNumber,
      customerId: request.customerId,
      customerName: request.customerName,
      customerEmail: request.customerEmail,
      amount: request.finalFee,
      currency: 'usd',
      gateway: 'stripe_test_sim',
      stripeSessionId: simSessionId,
      transactionId,
      status: 'PENDING',
      paymentMethod: 'Stripe Test Mode',
    });

    request.paymentStatus = 'PENDING';
    await request.save();

    res.json({
      success: true,
      sessionId: simSessionId,
      paymentId: payment._id,
      amount: request.finalFee,
      transactionId,
      gateway: 'stripe_test_sim',
      url: `${env.frontendUrl}/dashboard/payments?status=confirm&session_id=${simSessionId}&requestId=${request._id}`,
    });
  } catch (err) {
    next(err);
  }
});

// Server-side verification endpoint (never trusts frontend success flag alone)
router.post('/verify', requireAuth, requireRole('customer'), async (req, res, next) => {
  try {
    const { sessionId, action } = req.body as { sessionId?: string; action?: 'complete' | 'fail' | 'cancel' };
    if (!sessionId) {
      res.status(400).json({ success: false, message: 'sessionId is required.' });
      return;
    }

    const payment = await Payment.findOne({
      stripeSessionId: sessionId,
      customerId: req.user!.id,
    });

    if (!payment) {
      res.status(404).json({ success: false, message: 'Payment session not found.' });
      return;
    }

    if (payment.status === 'PAID') {
      res.json({
        success: true,
        alreadyVerified: true,
        message: 'Payment already verified.',
        data: payment,
      });
      return;
    }

    if (payment.gateway === 'stripe' && stripe) {
      const session = await stripe.checkout.sessions.retrieve(sessionId);
      if (session.payment_status === 'paid') {
        await markRequestPaid(String(payment._id), 'Stripe Card');
        const updated = await Payment.findById(payment._id).lean();
        res.json({ success: true, message: 'Payment verified with Stripe.', data: updated });
        return;
      }

      payment.status = session.status === 'expired' ? 'CANCELLED' : 'FAILED';
      await payment.save();
      await CollectionRequest.findByIdAndUpdate(payment.requestId, { paymentStatus: 'FAILED' });

      res.status(400).json({
        success: false,
        message: 'Payment has not been completed with Stripe yet.',
        data: payment,
      });
      return;
    }

    // Safe local test-mode verification handler
    if (payment.gateway === 'stripe_test_sim') {
      if (action === 'fail' || action === 'cancel') {
        payment.status = action === 'cancel' ? 'CANCELLED' : 'FAILED';
        await payment.save();
        await CollectionRequest.findByIdAndUpdate(payment.requestId, { paymentStatus: 'FAILED' });
        res.json({
          success: false,
          message: `Payment ${action === 'cancel' ? 'cancelled' : 'failed'}. You can retry anytime.`,
          data: payment,
        });
        return;
      }

      await markRequestPaid(String(payment._id), 'Stripe Test Card');
      const updated = await Payment.findById(payment._id).lean();
      res.json({
        success: true,
        message: 'Payment verified in Stripe Test Mode.',
        data: updated,
      });
      return;
    }

    res.status(400).json({ success: false, message: 'Unable to verify payment.' });
  } catch (err) {
    next(err);
  }
});

export default router;

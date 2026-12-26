'use client';

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { CheckCircle2, XCircle, Loader2, CreditCard } from 'lucide-react';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { apiFetch } from '@/lib/api';
import { useToast } from '@/components/ui/Toast';
import type { PaymentRecord } from '@/lib/types';
import { formatCurrency, formatDateTime } from '@/lib/format';
import { PaymentStatusBadge } from '@/components/ui/Badges';
import { SkeletonTable } from '@/components/ui/Skeleton';

function PaymentsContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { showToast } = useToast();
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [verifying, setVerifying] = useState(false);

  const sessionId = searchParams.get('session_id');
  const statusParam = searchParams.get('status');

  const loadPayments = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<{ success: boolean; data: PaymentRecord[] }>(
        '/api/customer/payments'
      );
      setPayments(res.data);
    } catch {
      setPayments([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPayments();
  }, [loadPayments]);

  // Real Stripe redirect auto-verification
  useEffect(() => {
    if (statusParam === 'success' && sessionId) {
      setVerifying(true);
      apiFetch<{ success: boolean; message: string }>('/api/payments/verify', {
        method: 'POST',
        body: JSON.stringify({ sessionId }),
      })
        .then((res) => {
          showToast(res.message || 'Payment verified!', 'success');
          router.replace('/dashboard/payments');
          loadPayments();
        })
        .catch((err) => {
          showToast(err instanceof Error ? err.message : 'Verification failed.', 'error');
        })
        .finally(() => setVerifying(false));
    }
  }, [statusParam, sessionId, router, showToast, loadPayments]);

  const handleSimAction = async (action: 'complete' | 'fail' | 'cancel') => {
    if (!sessionId) return;
    setVerifying(true);
    try {
      const res = await apiFetch<{ success: boolean; message: string }>('/api/payments/verify', {
        method: 'POST',
        body: JSON.stringify({ sessionId, action }),
      });
      showToast(res.message, res.success ? 'success' : 'error');
      router.replace('/dashboard/payments');
      loadPayments();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Verification error.', 'error');
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#15221b]">Payment History</h1>
        <p className="text-sm text-[#58695f]">
          Server-verified transactions for your waste collection requests
        </p>
      </div>

      {statusParam === 'confirm' && sessionId && (
        <div className="card border-[#1c4e36] bg-[#e6f0ea]/60 p-6 space-y-4">
          <div className="flex items-center gap-3">
            <CreditCard className="h-6 w-6 text-[#1c4e36]" />
            <div>
              <h2 className="font-semibold text-[#15221b]">Stripe Test Mode Checkout</h2>
              <p className="text-xs text-[#485a50]">
                No live Stripe secret key is set yet. Simulate the verified server callback below:
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              disabled={verifying}
              onClick={() => handleSimAction('complete')}
              className="btn-primary text-sm"
            >
              {verifying ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
              Verify & Complete Payment
            </button>
            <button
              type="button"
              disabled={verifying}
              onClick={() => handleSimAction('fail')}
              className="btn-secondary text-sm !text-rose-700"
            >
              <XCircle className="h-4 w-4" />
              Simulate Failed
            </button>
            <button
              type="button"
              disabled={verifying}
              onClick={() => handleSimAction('cancel')}
              className="btn-secondary text-sm"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {loading ? (
        <SkeletonTable rows={4} />
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#f6f7f4] text-xs font-semibold uppercase text-[#58695f]">
                <tr>
                  <th className="px-5 py-3">Transaction ID</th>
                  <th className="px-5 py-3">Request #</th>
                  <th className="px-5 py-3">Method</th>
                  <th className="px-5 py-3">Date</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eff2ec]">
                {payments.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-12 text-center text-[#58695f]">
                      No payment records yet.
                    </td>
                  </tr>
                ) : (
                  payments.map((p) => (
                    <tr key={p._id} className="hover:bg-[#f6f7f4]/60">
                      <td className="px-5 py-3.5 font-mono text-xs text-[#15221b]">
                        {p.transactionId}
                      </td>
                      <td className="px-5 py-3.5 font-medium text-[#1c4e36]">{p.requestNumber}</td>
                      <td className="px-5 py-3.5 text-[#485a50]">{p.paymentMethod}</td>
                      <td className="px-5 py-3.5 text-[#485a50]">
                        {formatDateTime(p.verifiedAt || p.createdAt)}
                      </td>
                      <td className="px-5 py-3.5">
                        <PaymentStatusBadge status={p.status} />
                      </td>
                      <td className="px-5 py-3.5 text-right font-semibold text-[#15221b]">
                        {formatCurrency(p.amount)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

export default function CustomerPaymentsPage() {
  return (
    <DashboardShell allowedRole="customer">
      <Suspense fallback={<SkeletonTable rows={4} />}>
        <PaymentsContent />
      </Suspense>
    </DashboardShell>
  );
}

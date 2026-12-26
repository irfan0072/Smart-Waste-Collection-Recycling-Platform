'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, CreditCard, Loader2, XCircle } from 'lucide-react';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { apiFetch } from '@/lib/api';
import { useToast } from '@/components/ui/Toast';
import type { CollectionRequest } from '@/lib/types';
import { formatCurrency, formatDate, formatWeight } from '@/lib/format';
import { RequestStatusBadge, PaymentStatusBadge } from '@/components/ui/Badges';
import { StatusTimeline } from '@/components/ui/StatusTimeline';

export default function CustomerRequestDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { showToast } = useToast();
  const [request, setRequest] = useState<CollectionRequest | null>(null);
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch<{ success: boolean; data: CollectionRequest }>(
        `/api/customer/requests/${id}`
      );
      setRequest(res.data);
    } catch {
      showToast('Request not found.', 'error');
    } finally {
      setLoading(false);
    }
  }, [id, showToast]);

  useEffect(() => {
    load();
  }, [load]);

  const handlePayNow = async () => {
    if (!request) return;
    setPaying(true);
    try {
      const res = await apiFetch<{ success: boolean; url: string }>('/api/payments/create-session', {
        method: 'POST',
        body: JSON.stringify({ requestId: request._id }),
      });
      if (res.url) {
        if (res.url.startsWith('http://localhost:3000') || res.url.startsWith('/')) {
          router.push(res.url.replace(/^http:\/\/localhost:3000/, ''));
        } else {
          window.location.href = res.url;
        }
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to start payment.', 'error');
    } finally {
      setPaying(false);
    }
  };

  const handleCancel = async () => {
    if (!request || !confirm('Are you sure you want to cancel this pickup request?')) return;
    setCancelling(true);
    try {
      await apiFetch(`/api/customer/requests/${request._id}/cancel`, {
        method: 'PATCH',
        body: JSON.stringify({ reason: 'Cancelled by customer.' }),
      });
      showToast('Pickup request cancelled.', 'success');
      load();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to cancel.', 'error');
    } finally {
      setCancelling(false);
    }
  };

  return (
    <DashboardShell allowedRole="customer">
      <div className="w-full space-y-6">
        <Link
          href="/dashboard/requests"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#58695f] hover:text-[#1c4e36]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to my requests
        </Link>

        {loading || !request ? (
          <div className="card p-10 text-center text-sm text-[#58695f]">
            {loading ? 'Loading request details...' : 'Request not found.'}
          </div>
        ) : (
          <>
            <div className="card p-6 space-y-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#58695f]">
                    Collection Request
                  </p>
                  <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#15221b]">
                    {request.requestNumber}
                  </h1>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <RequestStatusBadge status={request.status} />
                  <PaymentStatusBadge status={request.paymentStatus} />
                </div>
              </div>

              <StatusTimeline status={request.status} />

              <div className="flex flex-wrap items-center gap-3 pt-2">
                {request.status === 'AWAITING_PAYMENT' && request.paymentStatus !== 'PAID' && (
                  <button
                    type="button"
                    onClick={handlePayNow}
                    disabled={paying}
                    className="btn-primary"
                  >
                    {paying ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <CreditCard className="h-4 w-4" />
                    )}
                    Pay Now ({formatCurrency(request.finalFee)})
                  </button>
                )}
                {['REQUESTED', 'APPROVED', 'SCHEDULED'].includes(request.status) && (
                  <button
                    type="button"
                    onClick={handleCancel}
                    disabled={cancelling}
                    className="btn-secondary !text-rose-700 !border-rose-200 hover:!bg-rose-50"
                  >
                    <XCircle className="h-4 w-4" />
                    Cancel Request
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
              <div className="card p-5 space-y-2 lg:col-span-2">
                <h2 className="text-sm font-semibold text-[#15221b]">Pickup Details</h2>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-sm pt-2">
                  <div>
                    <p className="text-xs text-[#58695f]">Address</p>
                    <p className="font-medium text-[#15221b]">{request.pickupAddress}</p>
                  </div>
                  <div>
                    <p className="text-xs text-[#58695f]">Area</p>
                    <p className="font-medium text-[#15221b]">
                      {request.areaName}, {request.city}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#58695f]">Scheduled Pickup</p>
                    <p className="font-medium text-[#15221b]">
                      {formatDate(request.confirmedPickupDate || request.preferredPickupDate)} (
                      {request.confirmedTimeSlot || request.preferredTimeSlot})
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#58695f]">Assigned Operator</p>
                    <p className="font-medium text-[#15221b]">
                      {request.assignedOperatorName || 'Pending assignment'}
                    </p>
                  </div>
                </div>
                {request.collectionNotes && (
                  <div className="pt-3 border-t border-[#eff2ec] text-sm">
                    <p className="text-xs text-[#58695f]">Collection Notes</p>
                    <p className="text-[#15221b]">{request.collectionNotes}</p>
                  </div>
                )}
                {request.rejectionReason && (
                  <div className="rounded-lg bg-rose-50 p-3 text-sm text-rose-800">
                    <strong>Rejection Reason:</strong> {request.rejectionReason}
                  </div>
                )}
              </div>

              <div className="card p-5 space-y-3">
                <h2 className="text-sm font-semibold text-[#15221b]">Fee Summary</h2>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-[#58695f]">Estimated Fee</span>
                    <span className="font-medium">{formatCurrency(request.estimatedFee)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#58695f]">Actual Weight</span>
                    <span className="font-medium">
                      {request.totalActualWeightKg > 0
                        ? formatWeight(request.totalActualWeightKg)
                        : 'Pending'}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-[#eff2ec] pt-2 font-semibold text-[#1c4e36]">
                    <span>Final Fee</span>
                    <span>
                      {request.finalFee !== undefined
                        ? formatCurrency(request.finalFee)
                        : 'Pending weighing'}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="card overflow-hidden">
              <div className="border-b border-[#eff2ec] px-5 py-4">
                <h2 className="text-sm font-semibold text-[#15221b]">Waste Breakdown & Recycling Summary</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[#f6f7f4] text-xs font-semibold uppercase text-[#58695f]">
                    <tr>
                      <th className="px-5 py-3">Category</th>
                      <th className="px-5 py-3">Est.</th>
                      <th className="px-5 py-3">Actual</th>
                      <th className="px-5 py-3">Rate/kg</th>
                      <th className="px-5 py-3">Recycled</th>
                      <th className="px-5 py-3">Non-Recycled</th>
                      <th className="px-5 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#eff2ec]">
                    {request.items.map((item) => (
                      <tr key={item._id}>
                        <td className="px-5 py-3 font-medium text-[#15221b]">{item.categoryName}</td>
                        <td className="px-5 py-3">{formatWeight(item.estimatedWeightKg)}</td>
                        <td className="px-5 py-3">
                          {item.actualWeightKg !== undefined ? formatWeight(item.actualWeightKg) : '—'}
                        </td>
                        <td className="px-5 py-3">{formatCurrency(item.unitPricePerKg)}</td>
                        <td className="px-5 py-3 text-emerald-800 font-medium">
                          {item.recyclableWeightKg !== undefined
                            ? formatWeight(item.recyclableWeightKg)
                            : '—'}
                        </td>
                        <td className="px-5 py-3">
                          {item.nonRecyclableWeightKg !== undefined
                            ? formatWeight(item.nonRecyclableWeightKg)
                            : '—'}
                        </td>
                        <td className="px-5 py-3">
                          <span
                            className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                              item.processingStatus === 'PROCESSED'
                                ? 'bg-emerald-50 text-emerald-800'
                                : 'bg-stone-100 text-stone-700'
                            }`}
                          >
                            {item.processingStatus}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </div>
    </DashboardShell>
  );
}

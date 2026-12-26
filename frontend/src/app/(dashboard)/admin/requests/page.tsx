'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Search, Loader2 } from 'lucide-react';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { apiFetch } from '@/lib/api';
import { useToast } from '@/components/ui/Toast';
import type { CollectionRequest, OperatorWithStats, Pagination } from '@/lib/types';
import { formatCurrency, formatDate, formatWeight } from '@/lib/format';
import { RequestStatusBadge, PaymentStatusBadge } from '@/components/ui/Badges';
import { Modal } from '@/components/ui/Modal';
import { SkeletonTable } from '@/components/ui/Skeleton';

export default function AdminRequestsPage() {
  const { showToast } = useToast();
  const [requests, setRequests] = useState<CollectionRequest[]>([]);
  const [operators, setOperators] = useState<OperatorWithStats[]>([]);
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('ALL');
  const [paymentStatus, setPaymentStatus] = useState('ALL');
  const [page, setPage] = useState(1);

  const [approveTarget, setApproveTarget] = useState<CollectionRequest | null>(null);
  const [selectedOperatorId, setSelectedOperatorId] = useState('');
  const [rejectTarget, setRejectTarget] = useState<CollectionRequest | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [acting, setActing] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        page: String(page),
        limit: '10',
        status,
        paymentStatus,
        ...(search.trim() ? { search: search.trim() } : {}),
      });
      const [reqRes, opRes] = await Promise.all([
        apiFetch<{ success: boolean; data: CollectionRequest[]; pagination: Pagination }>(
          `/api/admin/requests?${qs.toString()}`
        ),
        apiFetch<{ success: boolean; data: OperatorWithStats[] }>('/api/admin/operators'),
      ]);
      setRequests(reqRes.data);
      setPagination(reqRes.pagination);
      const activeOps = opRes.data.filter((o) => o.isActive);
      setOperators(activeOps);
      if (activeOps.length > 0 && !selectedOperatorId) {
        setSelectedOperatorId(activeOps[0].id || activeOps[0]._id || '');
      }
    } catch {
      setRequests([]);
    } finally {
      setLoading(false);
    }
  }, [page, status, paymentStatus, search, selectedOperatorId]);

  useEffect(() => {
    const t = setTimeout(load, 200);
    return () => clearTimeout(t);
  }, [load]);

  const handleApprove = async () => {
    if (!approveTarget || !selectedOperatorId) return;
    setActing(true);
    try {
      await apiFetch(`/api/admin/requests/${approveTarget._id}/approve`, {
        method: 'PATCH',
        body: JSON.stringify({ operatorId: selectedOperatorId }),
      });
      showToast('Request approved & operator assigned!', 'success');
      setApproveTarget(null);
      load();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Approval failed.', 'error');
    } finally {
      setActing(false);
    }
  };

  const handleReject = async () => {
    if (!rejectTarget || rejectReason.trim().length < 3) return;
    setActing(true);
    try {
      await apiFetch(`/api/admin/requests/${rejectTarget._id}/reject`, {
        method: 'PATCH',
        body: JSON.stringify({ reason: rejectReason.trim() }),
      });
      showToast('Request rejected.', 'success');
      setRejectTarget(null);
      setRejectReason('');
      load();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Rejection failed.', 'error');
    } finally {
      setActing(false);
    }
  };

  return (
    <DashboardShell allowedRole="admin">
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#15221b]">Manage Collection Requests</h1>
          <p className="text-sm text-[#58695f]">
            Review requests, assign or reassign active Operators, or reject before collection
          </p>
        </div>

        <div className="card p-4 grid grid-cols-1 gap-3 sm:grid-cols-12">
          <div className="relative sm:col-span-6">
            <Search className="h-4 w-4 text-[#7c8c82] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setPage(1);
                setSearch(e.target.value);
              }}
              placeholder="Search request #, customer name, or area..."
              className="input pl-9"
            />
          </div>
          <div className="sm:col-span-3">
            <select
              value={status}
              onChange={(e) => {
                setPage(1);
                setStatus(e.target.value);
              }}
              className="input"
            >
              {[
                'ALL',
                'REQUESTED',
                'APPROVED',
                'SCHEDULED',
                'AWAITING_PAYMENT',
                'PAID',
                'COMPLETED',
                'REJECTED',
                'CANCELLED',
              ].map((s) => (
                <option key={s} value={s}>
                  {s === 'ALL' ? 'All Request Statuses' : s.replace('_', ' ')}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-3">
            <select
              value={paymentStatus}
              onChange={(e) => {
                setPage(1);
                setPaymentStatus(e.target.value);
              }}
              className="input"
            >
              {['ALL', 'UNPAID', 'PENDING', 'PAID', 'FAILED'].map((p) => (
                <option key={p} value={p}>
                  {p === 'ALL' ? 'All Payment Statuses' : p}
                </option>
              ))}
            </select>
          </div>
        </div>

        {loading ? (
          <SkeletonTable rows={6} />
        ) : (
          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#f6f7f4] text-xs font-semibold uppercase text-[#58695f]">
                  <tr>
                    <th className="px-5 py-3">Request #</th>
                    <th className="px-5 py-3">Customer</th>
                    <th className="px-5 py-3">Area & Date</th>
                    <th className="px-5 py-3">Weight / Fee</th>
                    <th className="px-5 py-3">Operator</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3">Payment</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#eff2ec]">
                  {requests.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="px-6 py-12 text-center text-[#58695f]">
                        No matching collection requests.
                      </td>
                    </tr>
                  ) : (
                    requests.map((r) => (
                      <tr key={r._id} className="hover:bg-[#f6f7f4]/60">
                        <td className="px-5 py-3.5 font-medium text-[#1c4e36]">{r.requestNumber}</td>
                        <td className="px-5 py-3.5">
                          <p className="font-medium text-[#15221b]">{r.customerName}</p>
                          <p className="text-xs text-[#58695f]">{r.customerEmail}</p>
                        </td>
                        <td className="px-5 py-3.5 text-[#485a50]">
                          <p>{r.areaName}</p>
                          <p className="text-xs text-[#58695f]">
                            {formatDate(r.confirmedPickupDate || r.preferredPickupDate)}
                          </p>
                        </td>
                        <td className="px-5 py-3.5 text-[#485a50]">
                          <p>
                            {r.totalActualWeightKg > 0
                              ? formatWeight(r.totalActualWeightKg)
                              : `${formatWeight(r.totalEstimatedWeightKg)} est.`}
                          </p>
                          <p className="text-xs font-semibold text-[#15221b]">
                            {formatCurrency(r.finalFee ?? r.estimatedFee)}
                          </p>
                        </td>
                        <td className="px-5 py-3.5 text-[#485a50]">
                          {r.assignedOperatorName || '—'}
                        </td>
                        <td className="px-5 py-3.5">
                          <RequestStatusBadge status={r.status} />
                        </td>
                        <td className="px-5 py-3.5">
                          <PaymentStatusBadge status={r.paymentStatus} />
                        </td>
                        <td className="px-5 py-3.5 text-right space-x-2 whitespace-nowrap">
                          {['REQUESTED', 'APPROVED', 'SCHEDULED'].includes(r.status) && (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  setApproveTarget(r);
                                  setSelectedOperatorId(
                                    r.assignedOperatorId ||
                                      operators[0]?.id ||
                                      operators[0]?._id ||
                                      ''
                                  );
                                }}
                                className="btn-primary !py-1.5 !px-3 text-xs"
                              >
                                {r.assignedOperatorId ? 'Reassign' : 'Approve'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setRejectTarget(r)}
                                className="btn-secondary !py-1.5 !px-3 text-xs !text-rose-700"
                              >
                                Reject
                              </button>
                            </>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            {pagination.totalPages > 1 && (
              <div className="flex items-center justify-between border-t border-[#eff2ec] px-5 py-3 text-xs text-[#58695f]">
                <span>
                  Page {pagination.page} of {pagination.totalPages} ({pagination.total} total)
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => p - 1)}
                    className="btn-secondary !py-1.5 !px-3 text-xs"
                  >
                    Prev
                  </button>
                  <button
                    type="button"
                    disabled={page >= pagination.totalPages}
                    onClick={() => setPage((p) => p + 1)}
                    className="btn-secondary !py-1.5 !px-3 text-xs"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        <Modal
          open={Boolean(approveTarget)}
          onClose={() => setApproveTarget(null)}
          title={
            approveTarget?.assignedOperatorId ? 'Reassign Operator' : 'Approve & Assign Operator'
          }
          subtitle={approveTarget ? `Request ${approveTarget.requestNumber}` : undefined}
        >
          <div className="space-y-4">
            <div>
              <label className="label">Select Active Operator</label>
              <select
                value={selectedOperatorId}
                onChange={(e) => setSelectedOperatorId(e.target.value)}
                className="input"
              >
                {operators.map((op) => {
                  const oid = op.id || op._id || '';
                  return (
                    <option key={oid} value={oid}>
                      {op.name} ({op.email})
                    </option>
                  );
                })}
              </select>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setApproveTarget(null)} className="btn-secondary text-sm">
                Cancel
              </button>
              <button
                type="button"
                disabled={acting || !selectedOperatorId}
                onClick={handleApprove}
                className="btn-primary text-sm"
              >
                {acting && <Loader2 className="h-4 w-4 animate-spin" />}
                Confirm
              </button>
            </div>
          </div>
        </Modal>

        <Modal
          open={Boolean(rejectTarget)}
          onClose={() => setRejectTarget(null)}
          title="Reject Collection Request"
          subtitle={rejectTarget ? `Request ${rejectTarget.requestNumber}` : undefined}
        >
          <div className="space-y-4">
            <div>
              <label className="label">Rejection Reason</label>
              <textarea
                rows={3}
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="Explain why this request is rejected..."
                className="input"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setRejectTarget(null)} className="btn-secondary text-sm">
                Cancel
              </button>
              <button
                type="button"
                disabled={acting || rejectReason.trim().length < 3}
                onClick={handleReject}
                className="btn-primary !bg-rose-700 hover:!bg-rose-800 text-sm"
              >
                {acting && <Loader2 className="h-4 w-4 animate-spin" />}
                Reject Request
              </button>
            </div>
          </div>
        </Modal>
      </div>
    </DashboardShell>
  );
}

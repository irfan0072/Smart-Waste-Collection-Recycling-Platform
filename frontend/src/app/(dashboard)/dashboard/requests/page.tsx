'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Search, PlusCircle } from 'lucide-react';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { apiFetch } from '@/lib/api';
import type { CollectionRequest, Pagination } from '@/lib/types';
import { formatCurrency, formatDate, formatWeight } from '@/lib/format';
import { RequestStatusBadge, PaymentStatusBadge } from '@/components/ui/Badges';
import { SkeletonTable } from '@/components/ui/Skeleton';

const STATUSES = [
  'ALL',
  'REQUESTED',
  'APPROVED',
  'SCHEDULED',
  'COLLECTED',
  'AWAITING_PAYMENT',
  'PAID',
  'COMPLETED',
  'REJECTED',
  'CANCELLED',
];

export default function CustomerRequestsPage() {
  const [requests, setRequests] = useState<CollectionRequest[]>([]);
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('ALL');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        page: String(page),
        limit: '10',
        status,
        sort,
        ...(search.trim() ? { search: search.trim() } : {}),
      });
      const res = await apiFetch<{
        success: boolean;
        data: CollectionRequest[];
        pagination: Pagination;
      }>(`/api/customer/requests?${qs.toString()}`);
      setRequests(res.data);
      setPagination(res.pagination);
    } catch {
      setRequests([]);
    } finally {
      setLoading(false);
    }
  }, [page, status, sort, search]);

  useEffect(() => {
    const t = setTimeout(load, 200);
    return () => clearTimeout(t);
  }, [load]);

  return (
    <DashboardShell allowedRole="customer">
      <div className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="font-display text-2xl font-bold text-[#15221b]">My Collection Requests</h1>
            <p className="text-sm text-[#58695f]">Track every pickup from submission to recycling</p>
          </div>
          <Link href="/dashboard/request-pickup" className="btn-primary text-sm shrink-0">
            <PlusCircle className="h-4 w-4" />
            New Request
          </Link>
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
              placeholder="Search by request number..."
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
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s === 'ALL' ? 'All statuses' : s.replace('_', ' ')}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-3">
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="input"
            >
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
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
                    <th className="px-5 py-3">Categories</th>
                    <th className="px-5 py-3">Weight</th>
                    <th className="px-5 py-3">Pickup Date</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3">Payment</th>
                    <th className="px-5 py-3 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#eff2ec]">
                  {requests.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-6 py-12 text-center text-[#58695f]">
                        No matching collection requests found.
                      </td>
                    </tr>
                  ) : (
                    requests.map((r) => (
                      <tr key={r._id} className="hover:bg-[#f6f7f4]/60">
                        <td className="px-5 py-3.5 font-medium text-[#1c4e36]">
                          <Link href={`/dashboard/requests/${r._id}`} className="hover:underline">
                            {r.requestNumber}
                          </Link>
                        </td>
                        <td className="px-5 py-3.5 text-[#485a50]">
                          {r.items.map((i) => i.categoryName).join(', ')}
                        </td>
                        <td className="px-5 py-3.5 text-[#485a50]">
                          {r.totalActualWeightKg > 0
                            ? formatWeight(r.totalActualWeightKg)
                            : `${formatWeight(r.totalEstimatedWeightKg)} est.`}
                        </td>
                        <td className="px-5 py-3.5 text-[#485a50]">
                          {formatDate(r.confirmedPickupDate || r.preferredPickupDate)}
                        </td>
                        <td className="px-5 py-3.5">
                          <RequestStatusBadge status={r.status} />
                        </td>
                        <td className="px-5 py-3.5">
                          <PaymentStatusBadge status={r.paymentStatus} />
                        </td>
                        <td className="px-5 py-3.5 text-right font-semibold text-[#15221b]">
                          {formatCurrency(r.finalFee ?? r.estimatedFee)}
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
      </div>
    </DashboardShell>
  );
}

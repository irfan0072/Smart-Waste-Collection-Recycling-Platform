'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Search } from 'lucide-react';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { apiFetch } from '@/lib/api';
import type { CollectionRequest, Pagination } from '@/lib/types';
import { formatDate, formatWeight } from '@/lib/format';
import { RequestStatusBadge } from '@/components/ui/Badges';
import { SkeletonTable } from '@/components/ui/Skeleton';

export default function OperatorRequestsPage() {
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
  const [page, setPage] = useState(1);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        page: String(page),
        limit: '10',
        status,
        ...(search.trim() ? { search: search.trim() } : {}),
      });
      const res = await apiFetch<{
        success: boolean;
        data: CollectionRequest[];
        pagination: Pagination;
      }>(`/api/operator/requests?${qs.toString()}`);
      setRequests(res.data);
      setPagination(res.pagination);
    } catch {
      setRequests([]);
    } finally {
      setLoading(false);
    }
  }, [page, status, search]);

  useEffect(() => {
    const t = setTimeout(load, 200);
    return () => clearTimeout(t);
  }, [load]);

  return (
    <DashboardShell allowedRole="operator">
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#15221b]">My Assigned Collections</h1>
          <p className="text-sm text-[#58695f]">
            Confirm pickup schedules, collect waste, and record actual weights
          </p>
        </div>

        <div className="card p-4 grid grid-cols-1 gap-3 sm:grid-cols-12">
          <div className="relative sm:col-span-8">
            <Search className="h-4 w-4 text-[#7c8c82] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setPage(1);
                setSearch(e.target.value);
              }}
              placeholder="Search by request #, customer, or area..."
              className="input pl-9"
            />
          </div>
          <div className="sm:col-span-4">
            <select
              value={status}
              onChange={(e) => {
                setPage(1);
                setStatus(e.target.value);
              }}
              className="input"
            >
              {['ALL', 'APPROVED', 'SCHEDULED', 'AWAITING_PAYMENT', 'PAID', 'COMPLETED'].map((s) => (
                <option key={s} value={s}>
                  {s === 'ALL' ? 'All statuses' : s.replace('_', ' ')}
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
                    <th className="px-5 py-3">Pickup Address</th>
                    <th className="px-5 py-3">Preferred Date</th>
                    <th className="px-5 py-3">Weight</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#eff2ec]">
                  {requests.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-6 py-12 text-center text-[#58695f]">
                        No assigned requests found.
                      </td>
                    </tr>
                  ) : (
                    requests.map((r) => (
                      <tr key={r._id} className="hover:bg-[#f6f7f4]/60">
                        <td className="px-5 py-3.5 font-medium text-[#1c4e36]">{r.requestNumber}</td>
                        <td className="px-5 py-3.5">{r.customerName}</td>
                        <td className="px-5 py-3.5 text-[#485a50]">
                          {r.pickupAddress} ({r.areaName})
                        </td>
                        <td className="px-5 py-3.5 text-[#485a50]">
                          {formatDate(r.confirmedPickupDate || r.preferredPickupDate)}
                        </td>
                        <td className="px-5 py-3.5 text-[#485a50]">
                          {r.totalActualWeightKg > 0
                            ? formatWeight(r.totalActualWeightKg)
                            : `${formatWeight(r.totalEstimatedWeightKg)} est.`}
                        </td>
                        <td className="px-5 py-3.5">
                          <RequestStatusBadge status={r.status} />
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <Link
                            href={`/operator/requests/${r._id}`}
                            className="btn-secondary !py-1.5 !px-3 text-xs"
                          >
                            Manage
                          </Link>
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
                  Page {pagination.page} of {pagination.totalPages}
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

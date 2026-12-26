'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import {
  ClipboardList,
  Clock,
  Calendar,
  CheckCircle2,
  Scale,
  DollarSign,
  PlusCircle,
  ArrowRight,
} from 'lucide-react';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { useAuth } from '@/context/AuthContext';
import { apiFetch } from '@/lib/api';
import { formatCurrency, formatDate, formatWeight } from '@/lib/format';
import type { CollectionRequest } from '@/lib/types';
import { RequestStatusBadge, PaymentStatusBadge } from '@/components/ui/Badges';
import { SkeletonCard, SkeletonTable } from '@/components/ui/Skeleton';

interface OverviewData {
  summary: {
    totalRequests: number;
    pendingRequests: number;
    scheduledPickups: number;
    completedCollections: number;
    totalWasteCollectedKg: number;
    totalRecycledKg: number;
    totalAmountPaid: number;
  };
  monthlyActivity: Array<{ period: string; collectedKg: number; recycledKg: number }>;
  recentRequests: CollectionRequest[];
}

export default function CustomerDashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState<OverviewData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user || user.role !== 'customer') return;
    apiFetch<{ success: boolean; data: OverviewData }>('/api/customer/overview')
      .then((res) => setData(res.data))
      .catch(() => null)
      .finally(() => setLoading(false));
  }, [user]);

  const cards = data
    ? [
        { label: 'Total Requests', value: data.summary.totalRequests, icon: ClipboardList },
        { label: 'Pending Requests', value: data.summary.pendingRequests, icon: Clock },
        { label: 'Scheduled Pickups', value: data.summary.scheduledPickups, icon: Calendar },
        { label: 'Completed Collections', value: data.summary.completedCollections, icon: CheckCircle2 },
        {
          label: 'Total Waste Collected',
          value: formatWeight(data.summary.totalWasteCollectedKg),
          icon: Scale,
        },
        {
          label: 'Total Amount Paid',
          value: formatCurrency(data.summary.totalAmountPaid),
          icon: DollarSign,
        },
      ]
    : [];

  return (
    <DashboardShell allowedRole="customer">
      <div className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#2e6b47]">
              Your Sustainability
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#15221b]">
              Good day, {user?.name?.split(' ')[0]}
            </h1>
          </div>
          <Link href="/dashboard/request-pickup" className="btn-primary text-sm shrink-0">
            <PlusCircle className="h-4 w-4" />
            Request a pickup
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {cards.map((c) => {
              const Icon = c.icon;
              return (
                <div key={c.label} className="card p-5 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-medium text-[#58695f]">{c.label}</p>
                    <p className="mt-1 font-display text-2xl font-bold text-[#15221b]">{c.value}</p>
                  </div>
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#e6f0ea] text-[#1c4e36]">
                    <Icon className="h-5 w-5" />
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="card p-6 lg:col-span-8">
            <div className="mb-4">
              <h2 className="text-base font-semibold text-[#15221b]">Collection Activity</h2>
              <p className="text-xs text-[#58695f]">Collected vs recycled kilograms over time</p>
            </div>
            <div className="h-64">
              {data && data.monthlyActivity.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.monthlyActivity}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#eff2ec" />
                    <XAxis dataKey="period" tick={{ fontSize: 12, fill: '#58695f' }} />
                    <YAxis tick={{ fontSize: 12, fill: '#58695f' }} />
                    <Tooltip />
                    <Bar dataKey="collectedKg" name="Collected (kg)" fill="#b7cbbd" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="recycledKg" name="Recycled (kg)" fill="#1c4e36" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full items-center justify-center text-sm text-[#58695f]">
                  Submit your first pickup request to see activity charts.
                </div>
              )}
            </div>
          </div>

          <div className="card p-6 lg:col-span-4 flex flex-col justify-between">
            <div>
              <h2 className="text-base font-semibold text-[#15221b]">Waste Diversion</h2>
              <p className="text-xs text-[#58695f]">Share of collected waste recycled</p>
            </div>
            <div className="my-6 text-center">
              <div className="mx-auto flex h-32 w-32 items-center justify-center rounded-full border-[10px] border-[#e6f0ea] ring-4 ring-[#1c4e36]/15">
                <span className="font-display text-3xl font-bold text-[#1c4e36]">
                  {data && data.summary.totalWasteCollectedKg > 0
                    ? `${Math.round(
                        (data.summary.totalRecycledKg / data.summary.totalWasteCollectedKg) * 100
                      )}%`
                    : '0%'}
                </span>
              </div>
              <p className="mt-4 text-xs text-[#58695f]">
                {formatWeight(data?.summary.totalRecycledKg)} recycled out of{' '}
                {formatWeight(data?.summary.totalWasteCollectedKg)} collected
              </p>
            </div>
            <Link href="/dashboard/requests" className="btn-secondary w-full text-sm">
              Track all requests
            </Link>
          </div>
        </div>

        {loading ? (
          <SkeletonTable rows={4} />
        ) : (
          <div className="card overflow-hidden">
            <div className="flex items-center justify-between border-b border-[#eff2ec] px-6 py-4">
              <h2 className="text-base font-semibold text-[#15221b]">Recent Collection Requests</h2>
              <Link
                href="/dashboard/requests"
                className="inline-flex items-center gap-1 text-xs font-medium text-[#1c4e36] hover:underline"
              >
                View all
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#f6f7f4] text-xs font-semibold uppercase text-[#58695f]">
                  <tr>
                    <th className="px-6 py-3">Request #</th>
                    <th className="px-6 py-3">Area</th>
                    <th className="px-6 py-3">Pickup Date</th>
                    <th className="px-6 py-3">Status</th>
                    <th className="px-6 py-3">Payment</th>
                    <th className="px-6 py-3 text-right">Fee</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#eff2ec]">
                  {(data?.recentRequests || []).length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-6 py-10 text-center text-[#58695f]">
                        No requests yet. Click &quot;Request a pickup&quot; to get started!
                      </td>
                    </tr>
                  ) : (
                    data!.recentRequests.map((r) => (
                      <tr key={r._id} className="hover:bg-[#f6f7f4]/60">
                        <td className="px-6 py-3.5 font-medium text-[#1c4e36]">
                          <Link href={`/dashboard/requests/${r._id}`} className="hover:underline">
                            {r.requestNumber}
                          </Link>
                        </td>
                        <td className="px-6 py-3.5 text-[#485a50]">{r.areaName}</td>
                        <td className="px-6 py-3.5 text-[#485a50]">
                          {formatDate(r.confirmedPickupDate || r.preferredPickupDate)}
                        </td>
                        <td className="px-6 py-3.5">
                          <RequestStatusBadge status={r.status} />
                        </td>
                        <td className="px-6 py-3.5">
                          <PaymentStatusBadge status={r.paymentStatus} />
                        </td>
                        <td className="px-6 py-3.5 text-right font-medium text-[#15221b]">
                          {formatCurrency(r.finalFee ?? r.estimatedFee)}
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
    </DashboardShell>
  );
}

'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import {
  Users,
  Truck,
  ClipboardList,
  Clock,
  Calendar,
  CheckCircle2,
  Scale,
  Recycle,
  DollarSign,
} from 'lucide-react';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { useAuth } from '@/context/AuthContext';
import { apiFetch } from '@/lib/api';
import { formatCurrency, formatWeight } from '@/lib/format';
import { SkeletonCard } from '@/components/ui/Skeleton';

const COLORS = ['#1c4e36', '#3d8c63', '#6ca887', '#a2c7b1', '#d1dfd7', '#b4690e'];

interface AdminOverview {
  summary: {
    totalCustomers: number;
    totalOperators: number;
    totalRequests: number;
    pendingRequests: number;
    scheduledPickups: number;
    completedRequests: number;
    totalWasteCollectedKg: number;
    totalRecycledKg: number;
    totalNonRecycledKg: number;
    totalRevenue: number;
  };
  monthlyRequests: Array<{ period: string; requests: number; collectedKg: number; recycledKg: number }>;
  monthlyRevenue: Array<{ period: string; revenue: number; count: number }>;
  wasteByCategory: Array<{ name: string; collectedKg: number; estimatedKg: number; recycledKg: number }>;
  recycledVsNonRecycled: Array<{ name: string; value: number }>;
  statusDistribution: Array<{ status: string; count: number }>;
  areaWiseStats: Array<{ area: string; requests: number; collectedKg: number; recycledKg: number }>;
  centerPerformance: Array<{ center: string; recycledKg: number; nonRecycledKg: number; itemsProcessed: number }>;
}

export default function AdminDashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState<AdminOverview | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user || user.role !== 'admin') return;
    apiFetch<{ success: boolean; data: AdminOverview }>('/api/admin/overview')
      .then((res) => setData(res.data))
      .catch(() => null)
      .finally(() => setLoading(false));
  }, [user]);

  const cards = data
    ? [
        { label: 'Total Customers', value: data.summary.totalCustomers, icon: Users },
        { label: 'Total Operators', value: data.summary.totalOperators, icon: Truck },
        { label: 'Total Requests', value: data.summary.totalRequests, icon: ClipboardList },
        { label: 'Pending Requests', value: data.summary.pendingRequests, icon: Clock },
        { label: 'Scheduled Pickups', value: data.summary.scheduledPickups, icon: Calendar },
        { label: 'Completed Requests', value: data.summary.completedRequests, icon: CheckCircle2 },
        { label: 'Total Waste Collected', value: formatWeight(data.summary.totalWasteCollectedKg), icon: Scale },
        { label: 'Total Recycled Waste', value: formatWeight(data.summary.totalRecycledKg), icon: Recycle },
        { label: 'Total Revenue', value: formatCurrency(data.summary.totalRevenue), icon: DollarSign },
      ]
    : [];

  return (
    <DashboardShell allowedRole="admin">
      <div className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#2e6b47]">
              Platform Analytics
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#15221b]">
              Admin Overview
            </h1>
          </div>
          <Link href="/admin/requests" className="btn-primary text-sm shrink-0">
            Review Requests
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {cards.map((c) => {
              const Icon = c.icon;
              return (
                <div key={c.label} className="card p-5 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-medium text-[#58695f]">{c.label}</p>
                    <p className="mt-1 font-display text-2xl font-bold text-[#15221b]">{c.value}</p>
                  </div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#e6f0ea] text-[#1c4e36]">
                    <Icon className="h-5 w-5" />
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Row 1: Monthly Requests & Monthly Revenue */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="card p-6">
            <h2 className="text-base font-semibold text-[#15221b]">Monthly Collection Requests</h2>
            <p className="text-xs text-[#58695f] mb-4">Collected vs recycled weight over time</p>
            <div className="h-64">
              {data && data.monthlyRequests.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.monthlyRequests}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#eff2ec" />
                    <XAxis dataKey="period" tick={{ fontSize: 12, fill: '#58695f' }} />
                    <YAxis tick={{ fontSize: 12, fill: '#58695f' }} />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                    <Bar dataKey="collectedKg" name="Collected (kg)" fill="#b7cbbd" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="recycledKg" name="Recycled (kg)" fill="#1c4e36" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full items-center justify-center text-sm text-[#58695f]">
                  No request data yet.
                </div>
              )}
            </div>
          </div>

          <div className="card p-6">
            <h2 className="text-base font-semibold text-[#15221b]">Monthly Revenue</h2>
            <p className="text-xs text-[#58695f] mb-4">Verified Stripe payments over time</p>
            <div className="h-64">
              {data && data.monthlyRevenue.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={data.monthlyRevenue}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#eff2ec" />
                    <XAxis dataKey="period" tick={{ fontSize: 12, fill: '#58695f' }} />
                    <YAxis tick={{ fontSize: 12, fill: '#58695f' }} />
                    <Tooltip formatter={(val: number) => formatCurrency(val)} />
                    <Line
                      type="monotone"
                      dataKey="revenue"
                      stroke="#1c4e36"
                      strokeWidth={3}
                      dot={{ r: 4, fill: '#1c4e36' }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full items-center justify-center text-sm text-[#58695f]">
                  No verified revenue yet.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Row 2: Waste Category Distribution, Recycled vs Non-Recycled, Status Distribution */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="card p-6">
            <h2 className="text-base font-semibold text-[#15221b]">Waste Category Distribution</h2>
            <div className="h-56 mt-4">
              {data && data.wasteByCategory.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={data.wasteByCategory.map((c) => ({
                        name: c.name,
                        value: c.collectedKg || c.estimatedKg,
                      }))}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={45}
                      outerRadius={78}
                      paddingAngle={2}
                    >
                      {data.wasteByCategory.map((c, idx) => (
                        <Cell key={c.name} fill={COLORS[idx % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(v: number) => `${v} kg`} />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full items-center justify-center text-sm text-[#58695f]">No data</div>
              )}
            </div>
          </div>

          <div className="card p-6">
            <h2 className="text-base font-semibold text-[#15221b]">Recycled vs Non-Recycled</h2>
            <div className="h-56 mt-4">
              {data && (data.summary.totalRecycledKg > 0 || data.summary.totalNonRecycledKg > 0) ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={data.recycledVsNonRecycled}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={45}
                      outerRadius={78}
                    >
                      <Cell fill="#1c4e36" />
                      <Cell fill="#d97706" />
                    </Pie>
                    <Tooltip formatter={(v: number) => `${v} kg`} />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full items-center justify-center text-sm text-[#58695f]">No data</div>
              )}
            </div>
          </div>

          <div className="card p-6">
            <h2 className="text-base font-semibold text-[#15221b]">Request Status Distribution</h2>
            <div className="mt-4 space-y-2.5">
              {(data?.statusDistribution || []).length === 0 ? (
                <p className="text-sm text-[#58695f]">No requests yet.</p>
              ) : (
                data!.statusDistribution.map((s) => (
                  <div key={s.status} className="flex items-center justify-between text-sm">
                    <span className="text-[#485a50]">{s.status.replace('_', ' ')}</span>
                    <span className="rounded-full bg-[#e6f0ea] px-2.5 py-0.5 text-xs font-semibold text-[#1c4e36]">
                      {s.count}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Row 3: Area-wise & Recycling Center Performance */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="card p-6">
            <h2 className="text-base font-semibold text-[#15221b] mb-3">Area-wise Collection Stats</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#f6f7f4] text-xs font-semibold uppercase text-[#58695f]">
                  <tr>
                    <th className="px-4 py-2.5">Area</th>
                    <th className="px-4 py-2.5">Requests</th>
                    <th className="px-4 py-2.5">Collected</th>
                    <th className="px-4 py-2.5">Recycled</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#eff2ec]">
                  {(data?.areaWiseStats || []).map((a) => (
                    <tr key={a.area}>
                      <td className="px-4 py-2.5 font-medium text-[#15221b]">{a.area}</td>
                      <td className="px-4 py-2.5">{a.requests}</td>
                      <td className="px-4 py-2.5">{formatWeight(a.collectedKg)}</td>
                      <td className="px-4 py-2.5 text-emerald-800">{formatWeight(a.recycledKg)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="card p-6">
            <h2 className="text-base font-semibold text-[#15221b] mb-3">Recycling Center Performance</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#f6f7f4] text-xs font-semibold uppercase text-[#58695f]">
                  <tr>
                    <th className="px-4 py-2.5">Center</th>
                    <th className="px-4 py-2.5">Items</th>
                    <th className="px-4 py-2.5">Recycled</th>
                    <th className="px-4 py-2.5">Non-Recycled</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#eff2ec]">
                  {(data?.centerPerformance || []).length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-4 py-6 text-center text-[#58695f]">
                        No processed recycling batches yet.
                      </td>
                    </tr>
                  ) : (
                    data!.centerPerformance.map((c) => (
                      <tr key={c.center}>
                        <td className="px-4 py-2.5 font-medium text-[#15221b]">{c.center}</td>
                        <td className="px-4 py-2.5">{c.itemsProcessed}</td>
                        <td className="px-4 py-2.5 text-emerald-800">{formatWeight(c.recycledKg)}</td>
                        <td className="px-4 py-2.5">{formatWeight(c.nonRecycledKg)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}

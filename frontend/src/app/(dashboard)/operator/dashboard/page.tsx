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
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import { Truck, Calendar, PackageCheck, CheckCircle2, ClipboardList, Recycle } from 'lucide-react';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { useAuth } from '@/context/AuthContext';
import { apiFetch } from '@/lib/api';
import { formatWeight } from '@/lib/format';
import { SkeletonCard } from '@/components/ui/Skeleton';

const PIE_COLORS = ['#1c4e36', '#3d8c63', '#70b08d', '#a9cbb6', '#d1e1d7', '#89a396'];

interface OperatorOverview {
  summary: {
    totalAssigned: number;
    newAssigned: number;
    scheduledPickups: number;
    collectedRequests: number;
    completedRequests: number;
    totalCollectedKg: number;
    totalRecycledKg: number;
  };
  categoryDistribution: Array<{ name: string; value: number }>;
  monthlyActivity: Array<{ period: string; collectedKg: number; recycledKg: number }>;
}

export default function OperatorDashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState<OperatorOverview | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user || user.role !== 'operator') return;
    apiFetch<{ success: boolean; data: OperatorOverview }>('/api/operator/overview')
      .then((res) => setData(res.data))
      .catch(() => null)
      .finally(() => setLoading(false));
  }, [user]);

  const cards = data
    ? [
        { label: 'Total Assigned', value: data.summary.totalAssigned, icon: ClipboardList },
        { label: 'New Assigned', value: data.summary.newAssigned, icon: Truck },
        { label: 'Scheduled Pickups', value: data.summary.scheduledPickups, icon: Calendar },
        { label: 'Collected Requests', value: data.summary.collectedRequests, icon: PackageCheck },
        { label: 'Completed Requests', value: data.summary.completedRequests, icon: CheckCircle2 },
        {
          label: 'Total Waste Collected',
          value: formatWeight(data.summary.totalCollectedKg),
          icon: Recycle,
        },
      ]
    : [];

  return (
    <DashboardShell allowedRole="operator">
      <div className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#2e6b47]">
              Field Operations
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#15221b]">
              Welcome, {user?.name?.split(' ')[0]}
            </h1>
          </div>
          <div className="flex gap-2">
            <Link href="/operator/requests" className="btn-primary text-sm">
              My Collections
            </Link>
            <Link href="/operator/recycling" className="btn-secondary text-sm">
              Recycling Queue
            </Link>
          </div>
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
          <div className="card p-6 lg:col-span-7">
            <h2 className="text-base font-semibold text-[#15221b]">Collection Statistics</h2>
            <p className="text-xs text-[#58695f] mb-4">Monthly collected vs recycled weight (kg)</p>
            <div className="h-64">
              {data && data.monthlyActivity.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.monthlyActivity}>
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
                  No assigned collection activity yet.
                </div>
              )}
            </div>
          </div>

          <div className="card p-6 lg:col-span-5">
            <h2 className="text-base font-semibold text-[#15221b]">Waste Category Distribution</h2>
            <p className="text-xs text-[#58695f] mb-4">Share by category across assigned pickups</p>
            <div className="h-64">
              {data && data.categoryDistribution.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={data.categoryDistribution}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={52}
                      outerRadius={82}
                      paddingAngle={3}
                    >
                      {data.categoryDistribution.map((entry, idx) => (
                        <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(val: number) => `${val} kg`} />
                    <Legend wrapperStyle={{ fontSize: 12 }} />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full items-center justify-center text-sm text-[#58695f]">
                  No category data yet.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}

'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Recycle, Truck, ShieldCheck } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import type { Category } from '@/lib/types';
import { formatCurrency } from '@/lib/format';

export default function ServicesPage() {
  const { user } = useAuth();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<{ success: boolean; data: Category[] }>('/api/public/categories')
      .then((res) => setCategories(res.data))
      .catch(() => setCategories([]))
      .finally(() => setLoading(false));
  }, []);

  const pickupHref =
    user?.role === 'customer' ? '/dashboard/request-pickup' : user ? '/waste-categories' : '/login';

  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 space-y-12">
      <div className="max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#2e6b47]">Our Services</p>
        <h1 className="mt-2 font-display text-4xl font-bold text-[#15221b]">
          Collection & recycling services built around active waste categories
        </h1>
        <p className="mt-3 text-sm sm:text-base text-[#58695f]">
          Every service card below is dynamically powered by the active waste categories managed by
          the EcoLoop Admin dashboard.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        <div className="card p-5 flex items-start gap-4 bg-[#eff2ec]">
          <Truck className="h-6 w-6 text-[#1c4e36] shrink-0 mt-0.5" />
          <div>
            <h3 className="text-sm font-semibold text-[#15221b]">Scheduled Doorstep Pickup</h3>
            <p className="mt-1 text-xs text-[#58695f]">
              Choose your preferred date and time slot across any active service area.
            </p>
          </div>
        </div>
        <div className="card p-5 flex items-start gap-4 bg-[#eff2ec]">
          <ShieldCheck className="h-6 w-6 text-[#1c4e36] shrink-0 mt-0.5" />
          <div>
            <h3 className="text-sm font-semibold text-[#15221b]">Verified Weighing & Billing</h3>
            <p className="mt-1 text-xs text-[#58695f]">
              Operators record actual weights so you only pay for what is collected.
            </p>
          </div>
        </div>
        <div className="card p-5 flex items-start gap-4 bg-[#eff2ec]">
          <Recycle className="h-6 w-6 text-[#1c4e36] shrink-0 mt-0.5" />
          <div>
            <h3 className="text-sm font-semibold text-[#15221b]">Partner Hub Processing</h3>
            <p className="mt-1 text-xs text-[#58695f]">
              Recyclable vs non-recyclable totals are logged and visible on your receipt.
            </p>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="card p-5 space-y-3">
              <div className="skeleton h-44 w-full rounded-xl" />
              <div className="skeleton h-5 w-32" />
              <div className="skeleton h-4 w-full" />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((cat) => (
            <div key={cat._id} className="card flex flex-col overflow-hidden">
              <img src={cat.image} alt={cat.name} className="h-44 w-full object-cover" />
              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-lg font-semibold text-[#15221b]">{cat.name} Collection</h3>
                  <span className="rounded-full bg-[#e6f0ea] px-2.5 py-0.5 text-xs font-semibold text-[#1c4e36] whitespace-nowrap">
                    {formatCurrency(cat.pricePerKg)}/kg
                  </span>
                </div>
                <p className="mt-2 flex-1 text-sm text-[#58695f]">{cat.description}</p>
                {cat.examples?.length > 0 && (
                  <p className="mt-3 text-xs text-[#58695f]">
                    <strong className="text-[#15221b]">Accepts:</strong>{' '}
                    {cat.examples.slice(0, 3).join(', ')}
                  </p>
                )}
                <Link href={pickupHref} className="btn-primary mt-5 w-full text-sm">
                  Request Pickup
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

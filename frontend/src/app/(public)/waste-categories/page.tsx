'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import type { Category } from '@/lib/types';
import { formatCurrency } from '@/lib/format';
import { Modal } from '@/components/ui/Modal';

export default function WasteCategoriesPage() {
  const { user } = useAuth();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Category | null>(null);

  useEffect(() => {
    apiFetch<{ success: boolean; data: Category[] }>('/api/public/categories')
      .then((res) => setCategories(res.data))
      .catch(() => setCategories([]))
      .finally(() => setLoading(false));
  }, []);

  const pickupHref =
    user?.role === 'customer' ? '/dashboard/request-pickup' : user ? '/waste-categories' : '/login';

  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 space-y-10">
      <div className="max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#2e6b47]">
          Waste Categories
        </p>
        <h1 className="mt-2 font-display text-4xl font-bold text-[#15221b]">
          Active Materials & Pricing
        </h1>
        <p className="mt-3 text-sm sm:text-base text-[#58695f]">
          Browse all active waste categories fetched live from MongoDB. Click any card for accepted
          examples and preparation guidance.
        </p>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="card p-5 space-y-3">
              <div className="skeleton h-48 w-full rounded-xl" />
              <div className="skeleton h-5 w-36" />
              <div className="skeleton h-4 w-full" />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((cat) => (
            <div key={cat._id} className="card flex flex-col overflow-hidden">
              <img src={cat.image} alt={cat.name} className="h-48 w-full object-cover" />
              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-lg font-semibold text-[#15221b]">{cat.name}</h3>
                  <span className="rounded-full bg-[#e6f0ea] px-2.5 py-1 text-xs font-semibold text-[#1c4e36]">
                    {formatCurrency(cat.pricePerKg)} / kg
                  </span>
                </div>
                <p className="mt-2 flex-1 text-sm text-[#58695f]">{cat.description}</p>
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {cat.examples?.slice(0, 3).map((ex) => (
                    <span
                      key={ex}
                      className="rounded-md bg-[#eff2ec] px-2 py-0.5 text-xs text-[#485a50]"
                    >
                      {ex}
                    </span>
                  ))}
                </div>
                <div className="mt-5 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSelected(cat)}
                    className="btn-secondary flex-1 text-sm"
                  >
                    View Details
                  </button>
                  <Link href={pickupHref} className="btn-primary flex-1 text-sm">
                    Request Pickup
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.name || ''}
        subtitle={
          selected ? `Collection Rate: ${formatCurrency(selected.pricePerKg)} per kg` : undefined
        }
      >
        {selected && (
          <div className="space-y-5">
            <img
              src={selected.image}
              alt={selected.name}
              className="h-52 w-full rounded-xl object-cover"
            />
            <p className="text-sm leading-relaxed text-[#58695f]">{selected.description}</p>
            <div>
              <h4 className="text-sm font-semibold text-[#15221b] mb-2">
                Accepted Waste Examples
              </h4>
              <ul className="space-y-1.5">
                {(selected.examples || []).map((ex) => (
                  <li key={ex} className="flex items-center gap-2 text-sm text-[#485a50]">
                    <CheckCircle2 className="h-4 w-4 text-[#2e6b47] shrink-0" />
                    {ex}
                  </li>
                ))}
              </ul>
            </div>
            <Link
              href={pickupHref}
              onClick={() => setSelected(null)}
              className="btn-primary w-full"
            >
              Request Pickup for {selected.name}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        )}
      </Modal>
    </div>
  );
}

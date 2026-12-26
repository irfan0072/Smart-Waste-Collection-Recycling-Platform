'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  CreditCard,
  Leaf,
  Recycle,
  ShieldCheck,
  Sparkles,
  Truck,
  Users,
  Scale,
  MapPin,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import type { Category } from '@/lib/types';
import { formatCurrency } from '@/lib/format';

interface PublicStats {
  customers: number;
  operators: number;
  activeCategories: number;
  activeAreas: number;
  completedRequests: number;
  totalCollectedKg: number;
  totalRecycledKg: number;
}

const STEPS = [
  {
    num: '01',
    title: 'Submit a Pickup Request',
    desc: 'Choose active waste categories, enter estimated weights, and select your service area and time slot.',
    icon: ClipboardCheck,
  },
  {
    num: '02',
    title: 'Admin Approves & Assigns',
    desc: 'Our operations team reviews your pickup and assigns a verified nearby operator.',
    icon: ShieldCheck,
  },
  {
    num: '03',
    title: 'Operator Collects & Weighs',
    desc: 'Your operator confirms the schedule, picks up the waste, and records the actual weight.',
    icon: Truck,
  },
  {
    num: '04',
    title: 'Pay the Verified Fee',
    desc: 'Your final fee is calculated transparently from actual weight × unit price and paid via Stripe.',
    icon: CreditCard,
  },
  {
    num: '05',
    title: 'Sorted & Recycled',
    desc: 'Recyclable vs non-recyclable weights are logged at recovery hubs and shared right in your dashboard.',
    icon: Recycle,
  },
];

const BENEFITS = [
  {
    title: 'Transparent Weight-Based Pricing',
    desc: 'Every final fee is calculated automatically on the backend from actual collected weight and locked category rates.',
    icon: Scale,
  },
  {
    title: 'Verified Recycling Tracking',
    desc: 'See exactly how many kilograms from your pickup were recycled versus non-recyclable.',
    icon: Recycle,
  },
  {
    title: 'Dedicated Service Areas',
    desc: 'Reliable pickup routes managed by vetted local operators across active city neighborhoods.',
    icon: MapPin,
  },
  {
    title: 'Built-in AI Sorting Guide',
    desc: 'Ask EcoLoop AI how to rinse, sort, and prepare plastics, glass, paper, metal, or e-waste.',
    icon: Sparkles,
  },
];

export default function HomePage() {
  const { user } = useAuth();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loadingCats, setLoadingCats] = useState(true);
  const [stats, setStats] = useState<PublicStats | null>(null);

  useEffect(() => {
    Promise.all([
      apiFetch<{ success: boolean; data: Category[] }>('/api/public/categories')
        .then((r) => setCategories(r.data))
        .catch(() => setCategories([]))
        .finally(() => setLoadingCats(false)),
      apiFetch<{ success: boolean; data: PublicStats }>('/api/public/stats')
        .then((r) => setStats(r.data))
        .catch(() => null),
    ]);
  }, []);

  const pickupHref =
    user?.role === 'customer' ? '/dashboard/request-pickup' : user ? '/waste-categories' : '/login';

  return (
    <div className="overflow-x-hidden">
      {/* Section 1: Hero */}
      <section className="relative border-b border-[#dfe5db] bg-gradient-to-b from-[#edf3ee] to-[#f6f7f4]">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:py-24 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="lg:col-span-7 space-y-6"
          >
            <span className="inline-flex items-center gap-2 rounded-full border border-[#c8dacd] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#1c4e36]">
              <Leaf className="h-3.5 w-3.5" />
              Smart Waste Collection & Verified Recycling
            </span>
            <h1 className="font-display text-4xl font-bold leading-[1.1] text-[#15221b] sm:text-5xl lg:text-6xl">
              Turn everyday waste into measurable recycling impact.
            </h1>
            <p className="max-w-xl text-base leading-relaxed text-[#58695f] sm:text-lg">
              EcoLoop helps households and businesses schedule door-to-door pickups, pay fair
              weight-based fees, and track every kilogram through certified recycling hubs.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link href={pickupHref} className="btn-primary !px-6 !py-3 text-sm sm:text-base">
                Request Waste Pickup
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/services" className="btn-secondary !px-6 !py-3 text-sm sm:text-base">
                Explore Services
              </Link>
            </div>
            <div className="flex flex-wrap items-center gap-6 pt-4 text-sm text-[#58695f]">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-[#2e6b47]" />
                No hidden fees
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-[#2e6b47]" />
                Live pickup timeline
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-[#2e6b47]" />
                AI sorting guidance
              </span>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="lg:col-span-5"
          >
            <div className="relative rounded-3xl border border-[#dfe5db] bg-white p-4 shadow-xl shadow-[#1c4e36]/5">
              <div className="grid grid-cols-2 gap-3">
                <img
                  src="/images/cat-plastic.jpg"
                  alt="Sorted recyclable plastic bottles"
                  className="h-44 w-full rounded-2xl object-cover"
                />
                <img
                  src="/images/cat-glass.jpg"
                  alt="Sorted glass bottles and jars"
                  className="h-44 w-full rounded-2xl object-cover"
                />
                <div className="col-span-2 rounded-2xl bg-[#1c4e36] p-5 text-white">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs uppercase tracking-wider text-emerald-200">
                        Platform Recovery Rate
                      </p>
                      <p className="mt-1 font-display text-3xl font-bold">
                        {stats && stats.totalCollectedKg > 0
                          ? `${Math.round((stats.totalRecycledKg / stats.totalCollectedKg) * 100)}%`
                          : '83%'}
                      </p>
                    </div>
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15">
                      <Recycle className="h-6 w-6" />
                    </div>
                  </div>
                  <p className="mt-2 text-xs text-emerald-100">
                    Tracked across active areas and partner recycling hubs.
                  </p>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Section 2: Dynamic Waste Categories */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end mb-10">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#2e6b47]">
              Accepted Materials
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold text-[#15221b]">
              Dynamic Waste Categories
            </h2>
            <p className="mt-2 max-w-xl text-sm text-[#58695f]">
              Loaded live from our database — active materials ready for scheduled collection and
              certified sorting.
            </p>
          </div>
          <Link href="/waste-categories" className="btn-secondary text-sm shrink-0">
            View all categories
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {loadingCats ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="card p-4 space-y-3">
                <div className="skeleton h-48 w-full rounded-xl" />
                <div className="skeleton h-5 w-32" />
                <div className="skeleton h-4 w-full" />
              </div>
            ))}
          </div>
        ) : categories.length === 0 ? (
          <div className="card p-10 text-center">
            <p className="text-sm text-[#58695f]">
              Connect MongoDB and run the backend seed script to display live categories here.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((cat) => (
              <article
                key={cat._id}
                className="card group flex flex-col overflow-hidden transition-shadow hover:shadow-md"
              >
                <div className="relative h-48 w-full overflow-hidden bg-[#eff2ec]">
                  <img
                    src={cat.image}
                    alt={cat.name}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <span className="absolute right-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-xs font-semibold text-[#1c4e36] shadow-sm">
                    {formatCurrency(cat.pricePerKg)} / kg
                  </span>
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <h3 className="text-lg font-semibold text-[#15221b]">{cat.name}</h3>
                  <p className="mt-1.5 flex-1 text-sm leading-relaxed text-[#58695f]">
                    {cat.description}
                  </p>
                  <div className="mt-4 flex items-center justify-between pt-3 border-t border-[#eff2ec]">
                    <Link
                      href="/waste-categories"
                      className="text-sm font-medium text-[#1c4e36] hover:underline inline-flex items-center gap-1"
                    >
                      Learn More
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                    <Link href={pickupHref} className="text-xs font-medium text-[#58695f] hover:text-[#15221b]">
                      Schedule pickup
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Section 3: Why Choose Us */}
      <section className="border-y border-[#dfe5db] bg-white">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <div className="max-w-2xl mb-10">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#2e6b47]">
              Why EcoLoop
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold text-[#15221b]">
              Built for households, businesses, and local recovery teams
            </h2>
          </div>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {BENEFITS.map((b) => {
              const Icon = b.icon;
              return (
                <div key={b.title} className="rounded-2xl border border-[#eff2ec] bg-[#f6f7f4] p-6">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#e6f0ea] text-[#1c4e36] mb-4">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-base font-semibold text-[#15221b]">{b.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#58695f]">{b.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Section 4: How It Works */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#2e6b47]">
            Simple 5-Step Flow
          </p>
          <h2 className="mt-2 font-display text-3xl font-bold text-[#15221b]">How It Works</h2>
          <p className="mt-2 text-sm text-[#58695f]">
            From your doorstep to verified recycling records, every step is transparent and tracked.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-5">
          {STEPS.map((s) => {
            const Icon = s.icon;
            return (
              <div key={s.num} className="card p-5 flex flex-col">
                <div className="flex items-center justify-between mb-4">
                  <span className="font-display text-2xl font-bold text-[#cbd8cf]">{s.num}</span>
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#e6f0ea] text-[#1c4e36]">
                    <Icon className="h-5 w-5" />
                  </div>
                </div>
                <h3 className="text-sm font-semibold text-[#15221b]">{s.title}</h3>
                <p className="mt-2 text-xs leading-relaxed text-[#58695f]">{s.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Section 5: Recycling Awareness */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8 lg:pb-20">
        <div className="overflow-hidden rounded-3xl bg-[#1c4e36] text-white grid grid-cols-1 lg:grid-cols-12">
          <div className="p-8 sm:p-12 lg:col-span-7 space-y-5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-emerald-100">
              <Recycle className="h-3.5 w-3.5" />
              Recycling Awareness
            </span>
            <h2 className="font-display text-3xl font-bold leading-tight sm:text-4xl">
              One clean rinse doubles the chance your waste gets recycled.
            </h2>
            <p className="text-sm sm:text-base leading-relaxed text-emerald-100/90 max-w-xl">
              Food residue and mixed materials send millions of tons of recyclable plastic and paper
              to landfills every year. Keeping dry paper separate and rinsing bottles helps our
              recovery hubs turn your waste back into usable materials.
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 pt-2">
              <div className="rounded-xl bg-white/10 p-4">
                <p className="font-display text-2xl font-bold">75%</p>
                <p className="mt-1 text-xs text-emerald-100">Energy saved recycling aluminum</p>
              </div>
              <div className="rounded-xl bg-white/10 p-4">
                <p className="font-display text-2xl font-bold">100%</p>
                <p className="mt-1 text-xs text-emerald-100">Infinitely recyclable glass</p>
              </div>
              <div className="rounded-xl bg-white/10 p-4">
                <p className="font-display text-2xl font-bold">17 trees</p>
                <p className="mt-1 text-xs text-emerald-100">Saved per ton of recycled paper</p>
              </div>
            </div>
          </div>
          <div className="relative min-h-[260px] lg:col-span-5 bg-[#153c29]">
            <img
              src="/images/cat-plastic.jpg"
              alt="Clean sorted recyclables"
              className="h-full w-full object-cover opacity-85"
            />
          </div>
        </div>
      </section>

      {/* Section 6 (Custom Addition 1): Live Platform Impact */}
      <section className="border-y border-[#dfe5db] bg-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 gap-6 lg:grid-cols-4">
            <div className="text-center">
              <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-[#e6f0ea] text-[#1c4e36]">
                <Users className="h-5 w-5" />
              </div>
              <p className="font-display text-3xl font-bold text-[#15221b]">
                {stats ? stats.customers : '—'}
              </p>
              <p className="text-xs text-[#58695f] mt-1">Registered Customers</p>
            </div>
            <div className="text-center">
              <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-[#e6f0ea] text-[#1c4e36]">
                <MapPin className="h-5 w-5" />
              </div>
              <p className="font-display text-3xl font-bold text-[#15221b]">
                {stats ? stats.activeAreas : '—'}
              </p>
              <p className="text-xs text-[#58695f] mt-1">Active Service Areas</p>
            </div>
            <div className="text-center">
              <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-[#e6f0ea] text-[#1c4e36]">
                <Truck className="h-5 w-5" />
              </div>
              <p className="font-display text-3xl font-bold text-[#15221b]">
                {stats ? `${stats.totalCollectedKg} kg` : '—'}
              </p>
              <p className="text-xs text-[#58695f] mt-1">Waste Collected</p>
            </div>
            <div className="text-center">
              <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-[#e6f0ea] text-[#1c4e36]">
                <Recycle className="h-5 w-5" />
              </div>
              <p className="font-display text-3xl font-bold text-[#15221b]">
                {stats ? `${stats.totalRecycledKg} kg` : '—'}
              </p>
              <p className="text-xs text-[#58695f] mt-1">Verified Recycled</p>
            </div>
          </div>
        </div>
      </section>

      {/* Section 7 (Custom Addition 2): Final Call to Action */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="card p-8 sm:p-12 text-center bg-[#eff2ec] border-[#d3dfd5]">
          <h2 className="font-display text-3xl font-bold text-[#15221b]">
            Ready to schedule your next pickup?
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm text-[#58695f]">
            Create a free customer account in under a minute, pick your waste categories, and track
            your recycling impact from pickup to processing.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link href={pickupHref} className="btn-primary !px-6 !py-3">
              Request Waste Pickup
            </Link>
            <Link href="/about" className="btn-secondary !px-6 !py-3">
              Learn about EcoLoop
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

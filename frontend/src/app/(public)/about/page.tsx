import Link from 'next/link';
import { Leaf, Recycle, ShieldCheck, Users } from 'lucide-react';

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8 space-y-14">
      <div className="text-center space-y-4">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#e6f0ea] px-3 py-1 text-xs font-semibold text-[#1c4e36]">
          <Leaf className="h-3.5 w-3.5" />
          About EcoLoop
        </span>
        <h1 className="font-display text-4xl font-bold text-[#15221b]">
          Building accountable, transparent urban recycling.
        </h1>
        <p className="mx-auto max-w-2xl text-base leading-relaxed text-[#58695f]">
          EcoLoop bridges households, local businesses, trained field operators, and certified
          recovery hubs in a single workflow—so waste isn&apos;t just picked up, it&apos;s properly
          weighed, priced fairly, sorted, and tracked.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        <div className="card p-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#e6f0ea] text-[#1c4e36] mb-4">
            <Users className="h-5 w-5" />
          </div>
          <h3 className="text-lg font-semibold text-[#15221b]">Three-Role Clarity</h3>
          <p className="mt-2 text-sm text-[#58695f]">
            Customers request and pay, Admins govern categories, areas, and approvals, and Operators
            handle pickup, weighing, and recycling records.
          </p>
        </div>
        <div className="card p-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#e6f0ea] text-[#1c4e36] mb-4">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <h3 className="text-lg font-semibold text-[#15221b]">Backend-Verified Pricing</h3>
          <p className="mt-2 text-sm text-[#58695f]">
            Unit prices are snapshotted when a request is submitted and final fees are computed
            strictly from actual collected weight on the server.
          </p>
        </div>
        <div className="card p-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#e6f0ea] text-[#1c4e36] mb-4">
            <Recycle className="h-5 w-5" />
          </div>
          <h3 className="text-lg font-semibold text-[#15221b]">Closed-Loop Reporting</h3>
          <p className="mt-2 text-sm text-[#58695f]">
            Operators must balance recyclable and non-recyclable weights against actual collected
            totals before marking any request completed.
          </p>
        </div>
      </div>

      <div className="card p-8 bg-[#eff2ec] text-center space-y-4">
        <h2 className="font-display text-2xl font-bold text-[#15221b]">
          Explore our active waste categories
        </h2>
        <p className="text-sm text-[#58695f] max-w-lg mx-auto">
          See current pricing per kilogram and accepted materials for your neighborhood.
        </p>
        <div className="flex items-center justify-center gap-3">
          <Link href="/waste-categories" className="btn-primary">
            View Categories
          </Link>
          <Link href="/services" className="btn-secondary">
            Explore Services
          </Link>
        </div>
      </div>
    </div>
  );
}

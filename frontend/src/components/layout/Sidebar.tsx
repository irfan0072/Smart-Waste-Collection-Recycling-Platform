'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Leaf,
  LayoutDashboard,
  ClipboardList,
  PlusCircle,
  CreditCard,
  User,
  LogOut,
  X,
  Truck,
  Recycle,
  Layers,
  Users,
  MapPin,
  Building2,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import type { UserRole } from '@/lib/types';

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const ROLE_NAV: Record<UserRole, NavItem[]> = {
  customer: [
    { href: '/dashboard', label: 'Overview', icon: LayoutDashboard },
    { href: '/dashboard/request-pickup', label: 'Request Pickup', icon: PlusCircle },
    { href: '/dashboard/requests', label: 'My Requests', icon: ClipboardList },
    { href: '/dashboard/payments', label: 'Payments', icon: CreditCard },
    { href: '/dashboard/profile', label: 'Profile', icon: User },
  ],
  operator: [
    { href: '/operator/dashboard', label: 'Overview', icon: LayoutDashboard },
    { href: '/operator/requests', label: 'My Collections', icon: Truck },
    { href: '/operator/recycling', label: 'Recycling Queue', icon: Recycle },
    { href: '/operator/profile', label: 'Profile', icon: User },
  ],
  admin: [
    { href: '/admin/dashboard', label: 'Overview', icon: LayoutDashboard },
    { href: '/admin/requests', label: 'Requests', icon: ClipboardList },
    { href: '/admin/categories', label: 'Categories', icon: Layers },
    { href: '/admin/operators', label: 'Operators', icon: Users },
    { href: '/admin/areas', label: 'Service Areas', icon: MapPin },
    { href: '/admin/recycling-centers', label: 'Recycling Centers', icon: Building2 },
    { href: '/admin/profile', label: 'Profile', icon: User },
  ],
};

interface SidebarProps {
  role: UserRole;
  open: boolean;
  onClose: () => void;
}

export function Sidebar({ role, open, onClose }: SidebarProps) {
  const { user, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const navItems = ROLE_NAV[role];

  return (
    <aside
      className={`fixed inset-y-0 left-0 z-40 flex h-screen w-64 shrink-0 flex-col overflow-hidden border-r border-[#dfe5db] bg-white transition-transform duration-200 lg:relative lg:translate-x-0 ${
        open ? 'translate-x-0' : '-translate-x-full'
      }`}
    >
      {/* Fixed Brand Header */}
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-[#eff2ec] px-5">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#1c4e36] text-white">
            <Leaf className="h-4 w-4" />
          </div>
          <div>
            <p className="font-display text-lg font-bold leading-none text-[#15221b]">EcoLoop</p>
            <p className="text-[11px] font-medium capitalize text-[#58695f]">{role} Portal</p>
          </div>
        </Link>
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg p-1 text-[#58695f] lg:hidden"
          aria-label="Close sidebar"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Only nav items inside the sidebar can scroll */}
      <nav className="min-h-0 flex-1 space-y-1 overflow-y-auto p-3">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isRoot =
            item.href === '/dashboard' ||
            item.href === '/operator/dashboard' ||
            item.href === '/admin/dashboard';
          const active = isRoot
            ? pathname === item.href
            : pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onClose}
              className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                active
                  ? 'bg-[#e6f0ea] text-[#1c4e36]'
                  : 'text-[#485a50] hover:bg-[#eff2ec] hover:text-[#15221b]'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      {/* Fixed Profile & Sign Out Footer */}
      {user && (
        <div className="shrink-0 space-y-2 border-t border-[#eff2ec] p-3">
          <div className="flex items-center gap-2.5 rounded-xl bg-[#f6f7f4] px-3 py-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#1c4e36] text-xs font-semibold text-white">
              {user.name.slice(0, 1).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-[#15221b]">{user.name}</p>
              <p className="truncate text-xs text-[#58695f]">{user.email}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              router.replace('/');
              logout();
            }}
            className="flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2 text-sm font-medium text-rose-700 hover:bg-rose-50"
          >
            <LogOut className="h-4 w-4" />
            Sign out
          </button>
        </div>
      )}
    </aside>
  );
}

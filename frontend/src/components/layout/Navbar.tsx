'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Leaf, Menu, X, ChevronDown, LayoutDashboard, User, LogOut } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { dashboardPathForRole } from '@/lib/format';

const NAV_LINKS = [
  { href: '/', label: 'Home' },
  { href: '/about', label: 'About Us' },
  { href: '/services', label: 'Services' },
  { href: '/waste-categories', label: 'Categories' },
];

export function Navbar() {
  const { user, loading, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    setMenuOpen(false);
    setMobileOpen(false);
    router.push('/');
  };

  return (
    <header className="sticky top-0 z-30 border-b border-[#dfe5db] bg-[#f6f7f4]/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1c4e36] text-white">
            <Leaf className="h-5 w-5" />
          </div>
          <span className="font-display text-xl font-bold text-[#15221b]">EcoLoop</span>
        </Link>

        <nav className="hidden md:flex items-center gap-1">
          {NAV_LINKS.map((link) => {
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
                  active
                    ? 'bg-[#e6f0ea] text-[#1c4e36]'
                    : 'text-[#485a50] hover:bg-[#eff2ec] hover:text-[#15221b]'
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden md:flex items-center gap-2.5">
          {loading ? (
            <div className="skeleton h-9 w-36" />
          ) : user ? (
            <>
              <Link
                href={dashboardPathForRole(user.role)}
                className="btn-secondary !py-2 !px-3.5 text-sm"
              >
                <LayoutDashboard className="h-4 w-4" />
                Dashboard
              </Link>
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setMenuOpen((o) => !o)}
                  className="flex items-center gap-2 rounded-xl border border-[#dfe5db] bg-white px-2.5 py-1.5 text-sm hover:bg-[#eff2ec]"
                >
                  <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#e6f0ea] text-xs font-semibold text-[#1c4e36]">
                    {user.name.slice(0, 1).toUpperCase()}
                  </div>
                  <span className="max-w-[120px] truncate font-medium text-[#15221b]">
                    {user.name}
                  </span>
                  <ChevronDown className="h-4 w-4 text-[#58695f]" />
                </button>
                {menuOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-10"
                      onClick={() => setMenuOpen(false)}
                    />
                    <div className="absolute right-0 z-20 mt-2 w-52 rounded-xl border border-[#dfe5db] bg-white p-1.5 shadow-lg">
                      <div className="border-b border-[#eff2ec] px-3 py-2">
                        <p className="text-sm font-medium text-[#15221b] truncate">{user.name}</p>
                        <p className="text-xs text-[#58695f] capitalize">{user.role}</p>
                      </div>
                      <Link
                        href={
                          user.role === 'admin'
                            ? '/admin/profile'
                            : user.role === 'operator'
                              ? '/operator/profile'
                              : '/dashboard/profile'
                        }
                        onClick={() => setMenuOpen(false)}
                        className="mt-1 flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-[#15221b] hover:bg-[#eff2ec]"
                      >
                        <User className="h-4 w-4 text-[#58695f]" />
                        Profile
                      </Link>
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-rose-700 hover:bg-rose-50"
                      >
                        <LogOut className="h-4 w-4" />
                        Logout
                      </button>
                    </div>
                  </>
                )}
              </div>
            </>
          ) : (
            <>
              <Link href="/login" className="btn-secondary !py-2 !px-4 text-sm">
                Login
              </Link>
              <Link href="/register" className="btn-primary !py-2 !px-4 text-sm">
                Register
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((o) => !o)}
          className="md:hidden rounded-lg p-2 text-[#15221b] hover:bg-[#eff2ec]"
          aria-label="Toggle menu"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-[#dfe5db] bg-white px-4 py-4 space-y-2">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setMobileOpen(false)}
              className={`block rounded-lg px-3 py-2.5 text-sm font-medium ${
                pathname === link.href ? 'bg-[#e6f0ea] text-[#1c4e36]' : 'text-[#15221b]'
              }`}
            >
              {link.label}
            </Link>
          ))}
          <div className="pt-2 border-t border-[#eff2ec] flex flex-col gap-2">
            {user ? (
              <>
                <Link
                  href={dashboardPathForRole(user.role)}
                  onClick={() => setMobileOpen(false)}
                  className="btn-primary text-sm"
                >
                  Dashboard ({user.role})
                </Link>
                <button type="button" onClick={handleLogout} className="btn-secondary text-sm">
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link href="/login" onClick={() => setMobileOpen(false)} className="btn-secondary text-sm">
                  Login
                </Link>
                <Link href="/register" onClick={() => setMobileOpen(false)} className="btn-primary text-sm">
                  Register
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

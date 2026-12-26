'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Bell, Menu, CheckCheck } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { apiFetch } from '@/lib/api';
import type { NotificationItem, UserRole } from '@/lib/types';
import { formatDateTime } from '@/lib/format';
import { Sidebar } from '@/components/layout/Sidebar';

export function DashboardShell({
  allowedRole,
  children,
}: {
  allowedRole: UserRole;
  children: React.ReactNode;
}) {
  const { user, loading } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const loadNotifications = useCallback(async () => {
    if (!user) return;
    try {
      const res = await apiFetch<{
        success: boolean;
        data: NotificationItem[];
        unreadCount: number;
      }>('/api/notifications?limit=15');
      setNotifications(res.data);
      setUnreadCount(res.unreadCount);
    } catch {
      // silent
    }
  }, [user]);

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace(`/login?next=${encodeURIComponent(pathname)}`);
      return;
    }
    if (user.role !== allowedRole) {
      router.replace('/forbidden');
    }
  }, [user, loading, allowedRole, pathname, router]);

  useEffect(() => {
    if (user) loadNotifications();
  }, [user, pathname, loadNotifications]);

  const markAllRead = async () => {
    await apiFetch('/api/notifications/read-all', { method: 'PATCH' });
    setUnreadCount(0);
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
  };

  if (loading || !user || user.role !== allowedRole) {
    return (
      <div className="flex h-screen items-center justify-center bg-[#f6f7f4]">
        <div className="space-y-3 text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-[#e6f0ea] border-t-[#1c4e36]" />
          <p className="text-sm text-[#58695f]">Loading workspace...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen overflow-hidden bg-[#f6f7f4]">
      {/* Mobile Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Separate Non-Scrolling Sidebar Component (only inner nav list scrolls) */}
      <Sidebar
        role={allowedRole}
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      {/* Right Pane: fixed header + independently scrolling content */}
      <div className="flex h-screen min-w-0 flex-1 flex-col overflow-hidden">
        <header className="z-20 flex h-16 shrink-0 items-center justify-between border-b border-[#dfe5db] bg-white px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg p-2 text-[#15221b] hover:bg-[#eff2ec] lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="text-xs font-medium uppercase tracking-wider text-[#58695f]">
              {allowedRole} workspace
            </span>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="hidden text-xs font-medium text-[#58695f] hover:text-[#1c4e36] sm:inline-flex"
            >
              Back to site
            </Link>

            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((o) => !o)}
                className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-[#dfe5db] bg-white text-[#485a50] hover:bg-[#eff2ec]"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#1c4e36] px-1 text-[10px] font-bold text-white">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>
              {notifOpen && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setNotifOpen(false)} />
                  <div className="absolute right-0 z-20 mt-2 w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-[#dfe5db] bg-white shadow-xl">
                    <div className="flex items-center justify-between border-b border-[#eff2ec] px-4 py-3">
                      <span className="text-sm font-semibold text-[#15221b]">Notifications</span>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={markAllRead}
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#1c4e36] hover:underline"
                        >
                          <CheckCheck className="h-3.5 w-3.5" />
                          Mark all read
                        </button>
                      )}
                    </div>
                    <div className="max-h-80 divide-y divide-[#eff2ec] overflow-y-auto">
                      {notifications.length === 0 ? (
                        <p className="px-4 py-8 text-center text-sm text-[#58695f]">
                          You&apos;re all caught up.
                        </p>
                      ) : (
                        notifications.map((n) => (
                          <button
                            key={n._id}
                            type="button"
                            onClick={async () => {
                              if (!n.isRead) {
                                await apiFetch(`/api/notifications/${n._id}/read`, {
                                  method: 'PATCH',
                                });
                                setNotifications((prev) =>
                                  prev.map((x) =>
                                    x._id === n._id ? { ...x, isRead: true } : x
                                  )
                                );
                                setUnreadCount((c) => Math.max(0, c - 1));
                              }
                              setNotifOpen(false);
                              if (n.link) router.push(n.link);
                            }}
                            className={`w-full px-4 py-3 text-left hover:bg-[#f6f7f4] ${
                              !n.isRead ? 'bg-[#e6f0ea]/40' : ''
                            }`}
                          >
                            <p className="text-sm font-medium text-[#15221b]">{n.title}</p>
                            <p className="mt-0.5 text-xs text-[#58695f]">{n.message}</p>
                            <p className="mt-1 text-[11px] text-[#7c8c82]">
                              {formatDateTime(n.createdAt)}
                            </p>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        <main className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}

import type { PaymentStatus, RequestStatus, UserRole } from './types';

export function formatCurrency(amount?: number | null): string {
  const num = Number(amount || 0);
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num);
}

export function formatWeight(kg?: number | null): string {
  const num = Number(kg || 0);
  return `${num % 1 === 0 ? num : num.toFixed(1)} kg`;
}

export function formatDate(dateStr?: string | null): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatDateTime(dateStr?: string | null): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function dashboardPathForRole(role?: UserRole): string {
  if (role === 'admin') return '/admin/dashboard';
  if (role === 'operator') return '/operator/dashboard';
  return '/dashboard';
}

export const REQUEST_STATUS_STYLES: Record<
  RequestStatus,
  { label: string; bg: string; text: string; dot: string }
> = {
  REQUESTED: { label: 'Requested', bg: 'bg-amber-50', text: 'text-amber-800', dot: 'bg-amber-500' },
  APPROVED: { label: 'Approved', bg: 'bg-blue-50', text: 'text-blue-800', dot: 'bg-blue-500' },
  REJECTED: { label: 'Rejected', bg: 'bg-rose-50', text: 'text-rose-800', dot: 'bg-rose-500' },
  SCHEDULED: { label: 'Scheduled', bg: 'bg-indigo-50', text: 'text-indigo-800', dot: 'bg-indigo-500' },
  COLLECTED: { label: 'Collected', bg: 'bg-cyan-50', text: 'text-cyan-800', dot: 'bg-cyan-500' },
  AWAITING_PAYMENT: {
    label: 'Awaiting Payment',
    bg: 'bg-orange-50',
    text: 'text-orange-800',
    dot: 'bg-orange-500',
  },
  PAID: { label: 'Paid', bg: 'bg-emerald-50', text: 'text-emerald-800', dot: 'bg-emerald-500' },
  COMPLETED: { label: 'Completed', bg: 'bg-[#e6f0ea]', text: 'text-[#1c4e36]', dot: 'bg-[#1c4e36]' },
  CANCELLED: { label: 'Cancelled', bg: 'bg-stone-100', text: 'text-stone-700', dot: 'bg-stone-500' },
};

export const PAYMENT_STATUS_STYLES: Record<
  PaymentStatus | 'CANCELLED',
  { label: string; bg: string; text: string }
> = {
  UNPAID: { label: 'Unpaid', bg: 'bg-stone-100', text: 'text-stone-700' },
  PENDING: { label: 'Pending', bg: 'bg-amber-50', text: 'text-amber-800' },
  PAID: { label: 'Paid', bg: 'bg-emerald-50', text: 'text-emerald-800' },
  FAILED: { label: 'Failed', bg: 'bg-rose-50', text: 'text-rose-800' },
  CANCELLED: { label: 'Cancelled', bg: 'bg-stone-100', text: 'text-stone-700' },
};

export const TIME_SLOTS = [
  '08:00 - 11:00',
  '09:00 - 12:00',
  '12:00 - 15:00',
  '13:00 - 16:00',
  '16:00 - 19:00',
];

import type { PaymentStatus, RequestStatus } from '@/lib/types';
import { PAYMENT_STATUS_STYLES, REQUEST_STATUS_STYLES } from '@/lib/format';

export function RequestStatusBadge({ status }: { status: RequestStatus }) {
  const s = REQUEST_STATUS_STYLES[status] || REQUEST_STATUS_STYLES.REQUESTED;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium whitespace-nowrap ${s.bg} ${s.text}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${s.dot}`} />
      {s.label}
    </span>
  );
}

export function PaymentStatusBadge({ status }: { status: PaymentStatus | 'CANCELLED' }) {
  const s = PAYMENT_STATUS_STYLES[status] || PAYMENT_STATUS_STYLES.UNPAID;
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium whitespace-nowrap ${s.bg} ${s.text}`}
    >
      {s.label}
    </span>
  );
}

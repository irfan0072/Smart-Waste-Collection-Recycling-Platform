import { CheckCircle2, XCircle, Circle } from 'lucide-react';
import type { RequestStatus } from '@/lib/types';

const WORKFLOW_STEPS: Array<{ key: RequestStatus; label: string }> = [
  { key: 'REQUESTED', label: 'Requested' },
  { key: 'APPROVED', label: 'Approved' },
  { key: 'SCHEDULED', label: 'Scheduled' },
  { key: 'COLLECTED', label: 'Collected' },
  { key: 'AWAITING_PAYMENT', label: 'Fee Ready' },
  { key: 'PAID', label: 'Paid' },
  { key: 'COMPLETED', label: 'Completed' },
];

export function StatusTimeline({ status }: { status: RequestStatus }) {
  if (status === 'REJECTED' || status === 'CANCELLED') {
    return (
      <div className="flex items-center gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
        <XCircle className="h-5 w-5 shrink-0" />
        <span>
          This collection request is <strong>{status}</strong>.
        </span>
      </div>
    );
  }

  const currentIdx = WORKFLOW_STEPS.findIndex((s) => s.key === status);

  return (
    <div className="overflow-x-auto pb-2">
      <div className="flex min-w-[600px] items-center justify-between gap-2">
        {WORKFLOW_STEPS.map((step, idx) => {
          const isDone = idx < currentIdx || status === 'COMPLETED';
          const isCurrent = idx === currentIdx && status !== 'COMPLETED';
          return (
            <div key={step.key} className="flex flex-1 flex-col items-center relative">
              {idx > 0 && (
                <div
                  className={`absolute top-3.5 -left-1/2 w-full h-0.5 ${
                    idx <= currentIdx ? 'bg-[#1c4e36]' : 'bg-[#dfe5db]'
                  }`}
                />
              )}
              <div
                className={`relative z-10 flex h-7 w-7 items-center justify-center rounded-full border-2 ${
                  isDone
                    ? 'bg-[#1c4e36] border-[#1c4e36] text-white'
                    : isCurrent
                      ? 'bg-white border-[#1c4e36] text-[#1c4e36]'
                      : 'bg-white border-[#dfe5db] text-[#94a39a]'
                }`}
              >
                {isDone ? (
                  <CheckCircle2 className="h-4 w-4" />
                ) : (
                  <Circle className="h-3 w-3 fill-current" />
                )}
              </div>
              <span
                className={`mt-2 text-xs font-medium whitespace-nowrap ${
                  isDone || isCurrent ? 'text-[#15221b]' : 'text-[#7c8c82]'
                }`}
              >
                {step.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

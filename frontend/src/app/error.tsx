'use client';

import Link from 'next/link';
import { AlertTriangle } from 'lucide-react';

export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#f6f7f4] px-4 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-100 text-rose-700 mb-5">
        <AlertTriangle className="h-7 w-7" />
      </div>
      <h1 className="font-display text-3xl font-bold text-[#15221b]">Something went wrong</h1>
      <p className="mt-2 max-w-md text-sm text-[#58695f]">
        An unexpected error occurred (500). You can try reloading the page or head back home.
      </p>
      <div className="mt-6 flex items-center gap-3">
        <button type="button" onClick={reset} className="btn-primary">
          Try again
        </button>
        <Link href="/" className="btn-secondary">
          Go Home
        </Link>
      </div>
    </div>
  );
}

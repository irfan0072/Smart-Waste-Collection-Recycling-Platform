import Link from 'next/link';
import { ShieldAlert } from 'lucide-react';

export default function ForbiddenPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#f6f7f4] px-4 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-100 text-amber-800 mb-5">
        <ShieldAlert className="h-7 w-7" />
      </div>
      <h1 className="font-display text-3xl font-bold text-[#15221b]">Access Denied</h1>
      <p className="mt-2 max-w-md text-sm text-[#58695f]">
        You don&apos;t have permission to access this dashboard area with your current role.
      </p>
      <Link href="/" className="btn-primary mt-6">
        Return Home
      </Link>
    </div>
  );
}

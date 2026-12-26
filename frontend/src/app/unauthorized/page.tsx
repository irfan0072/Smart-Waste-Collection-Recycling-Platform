import Link from 'next/link';
import { Lock } from 'lucide-react';

export default function UnauthorizedPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#f6f7f4] px-4 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#e6f0ea] text-[#1c4e36] mb-5">
        <Lock className="h-7 w-7" />
      </div>
      <h1 className="font-display text-3xl font-bold text-[#15221b]">Unauthorized</h1>
      <p className="mt-2 max-w-md text-sm text-[#58695f]">
        Please sign in to access this protected EcoLoop page.
      </p>
      <Link href="/login" className="btn-primary mt-6">
        Go to Login
      </Link>
    </div>
  );
}

import Link from 'next/link';
import { Leaf } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#f6f7f4] px-4 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#e6f0ea] text-[#1c4e36] mb-5">
        <Leaf className="h-7 w-7" />
      </div>
      <h1 className="font-display text-5xl font-bold text-[#15221b]">404</h1>
      <p className="mt-3 text-lg font-medium text-[#15221b]">Page not found</p>
      <p className="mt-1 max-w-md text-sm text-[#58695f]">
        The page you&apos;re looking for might have been moved or doesn&apos;t exist.
      </p>
      <Link href="/" className="btn-primary mt-6">
        Return Home
      </Link>
    </div>
  );
}

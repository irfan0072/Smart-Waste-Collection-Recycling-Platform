'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Leaf, Loader2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/components/ui/Toast';
import { dashboardPathForRole } from '@/lib/format';

function isAllowedNextForRole(next: string | null, role: 'admin' | 'operator' | 'customer'): boolean {
  if (!next || !next.startsWith('/')) return false;
  if (role === 'admin') return next.startsWith('/admin');
  if (role === 'operator') return next.startsWith('/operator');
  return next.startsWith('/dashboard');
}

function LoginForm() {
  const { user, loading, login, loginWithGoogle } = useAuth();
  const { showToast } = useToast();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  React.useEffect(() => {
    if (!loading && user) {
      router.replace(dashboardPathForRole(user.role));
    }
  }, [user, loading, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const signedIn = await login(email, password);
      showToast(`Welcome back, ${signedIn.name}!`, 'success');
      const next = searchParams.get('next');
      if (isAllowedNextForRole(next, signedIn.role)) {
        router.push(next!);
      } else {
        router.push(dashboardPathForRole(signedIn.role));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleDemo = async () => {
    setError('');
    setSubmitting(true);
    try {
      if (process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID) {
        const apiBase =
          process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, '') || 'http://localhost:5001';
        const res = await fetch(`${apiBase}/api/better-auth/sign-in/social`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({
            provider: 'google',
            callbackURL: `${window.location.origin}/dashboard`,
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (data?.url) {
          window.location.href = data.url;
          return;
        }
        throw new Error(data?.message || 'Google OAuth redirect failed.');
      }

      const user = await loginWithGoogle({
        name: 'Google Eco User',
        email: 'google.customer@ecoloop.demo',
      });
      showToast(`Signed in with Google (demo mode) as ${user.name}`, 'success');
      router.push(dashboardPathForRole(user.role));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google sign-in failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[calc(100vh-12rem)] max-w-md flex-col justify-center px-4 py-12">
      <div className="card p-7 sm:p-8 space-y-6">
        <div className="text-center space-y-2">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-[#1c4e36] text-white">
            <Leaf className="h-6 w-6" />
          </div>
          <h1 className="font-display text-2xl font-bold text-[#15221b]">Sign in to EcoLoop</h1>
          <p className="text-sm text-[#58695f]">Access your role-based waste collection dashboard</p>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="email" className="label">
              Email Address
            </label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="input"
            />
          </div>
          <div>
            <label htmlFor="password" className="label">
              Password
            </label>
            <input
              id="password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="input"
            />
          </div>
          <button type="submit" disabled={submitting} className="btn-primary w-full py-2.5">
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            Sign In
          </button>
        </form>

        <div className="relative">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-[#dfe5db]" />
          </div>
          <div className="relative flex justify-center text-xs uppercase">
            <span className="bg-white px-2 text-[#7c8c82]">or continue with</span>
          </div>
        </div>

        <button
          type="button"
          onClick={handleGoogleDemo}
          disabled={submitting}
          className="btn-secondary w-full py-2.5 text-sm"
        >
          <svg className="h-4 w-4" viewBox="0 0 24 24">
            <path
              fill="#4285F4"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            />
            <path
              fill="#34A853"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="#FBBC05"
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
            />
            <path
              fill="#EA4335"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
            />
          </svg>
          Continue with Google
        </button>

        <div className="rounded-xl bg-[#f6f7f4] p-3.5 text-xs text-[#485a50] space-y-1">
          <p className="font-semibold text-[#15221b]">Demo Credentials (after seeding):</p>
          <div className="flex flex-wrap gap-1.5 pt-1">
            <button
              type="button"
              onClick={() => {
                setEmail('customer@ecoloop.demo');
                setPassword('Customer@123');
              }}
              className="rounded-md bg-white border border-[#dfe5db] px-2 py-1 hover:bg-[#e6f0ea]"
            >
              Customer
            </button>
            <button
              type="button"
              onClick={() => {
                setEmail('operator@ecoloop.demo');
                setPassword('Operator@123');
              }}
              className="rounded-md bg-white border border-[#dfe5db] px-2 py-1 hover:bg-[#e6f0ea]"
            >
              Operator
            </button>
            <button
              type="button"
              onClick={() => {
                setEmail('admin@ecoloop.demo');
                setPassword('Admin@12345');
              }}
              className="rounded-md bg-white border border-[#dfe5db] px-2 py-1 hover:bg-[#e6f0ea]"
            >
              Admin
            </button>
          </div>
        </div>

        <p className="text-center text-sm text-[#58695f]">
          New to EcoLoop?{' '}
          <Link href="/register" className="font-medium text-[#1c4e36] hover:underline">
            Create a customer account
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-sm text-[#58695f]">Loading...</div>}>
      <LoginForm />
    </Suspense>
  );
}

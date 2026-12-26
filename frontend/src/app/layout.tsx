import type { Metadata } from 'next';
import { Inter, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';
import { AuthProvider } from '@/context/AuthContext';
import { ToastProvider } from '@/components/ui/Toast';
import { RecyclingChatbot } from '@/components/ai/RecyclingChatbot';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-plus-jakarta',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'EcoLoop — Smart Waste Collection & Recycling Platform',
  description:
    'Request door-to-door waste collection, track sorting and recycling transparently, and reduce improper waste disposal with EcoLoop.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${plusJakarta.variable}`}>
      <body className="min-h-screen antialiased">
        <AuthProvider>
          <ToastProvider>
            {children}
            <RecyclingChatbot />
          </ToastProvider>
        </AuthProvider>
      </body>
    </html>
  );
}

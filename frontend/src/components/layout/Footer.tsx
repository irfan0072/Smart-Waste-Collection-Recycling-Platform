import Link from 'next/link';
import { Leaf, Mail, Phone, MapPin } from 'lucide-react';

export function Footer() {
  return (
    <footer className="border-t border-[#dfe5db] bg-[#15221b] text-[#d6e0d9]">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-4">
            <Link href="/" className="inline-flex items-center gap-2.5 text-white">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#3d8c63] text-white">
                <Leaf className="h-5 w-5" />
              </div>
              <span className="font-display text-xl font-bold">EcoLoop</span>
            </Link>
            <p className="text-sm leading-relaxed text-[#a8b8ae]">
              Smart waste collection and verified recycling platform connecting households, businesses,
              and local recovery hubs for a cleaner planet.
            </p>
            <div className="flex items-center gap-3 pt-1">
              {/* Latest X logo */}
              <a
                href="https://x.com"
                target="_blank"
                rel="noreferrer"
                aria-label="X"
                className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 hover:bg-white/20 transition-colors"
              >
                <svg className="h-4 w-4 fill-current" viewBox="0 0 24 24">
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                </svg>
              </a>
              <a
                href="https://linkedin.com"
                target="_blank"
                rel="noreferrer"
                aria-label="LinkedIn"
                className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 hover:bg-white/20 transition-colors text-xs font-bold"
              >
                in
              </a>
              <a
                href="https://facebook.com"
                target="_blank"
                rel="noreferrer"
                aria-label="Facebook"
                className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 hover:bg-white/20 transition-colors text-xs font-bold"
              >
                f
              </a>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-white mb-4">Quick Links</h4>
            <ul className="space-y-2.5 text-sm">
              <li><Link href="/" className="hover:text-white transition-colors">Home</Link></li>
              <li><Link href="/about" className="hover:text-white transition-colors">About Us</Link></li>
              <li><Link href="/services" className="hover:text-white transition-colors">Services</Link></li>
              <li><Link href="/waste-categories" className="hover:text-white transition-colors">Waste Categories</Link></li>
              <li><Link href="/register" className="hover:text-white transition-colors">Request Pickup</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-white mb-4">Waste Categories</h4>
            <ul className="space-y-2.5 text-sm">
              <li><Link href="/waste-categories" className="hover:text-white transition-colors">Plastic</Link></li>
              <li><Link href="/waste-categories" className="hover:text-white transition-colors">Paper & Cardboard</Link></li>
              <li><Link href="/waste-categories" className="hover:text-white transition-colors">Glass</Link></li>
              <li><Link href="/waste-categories" className="hover:text-white transition-colors">Metal</Link></li>
              <li><Link href="/waste-categories" className="hover:text-white transition-colors">Organic & E-Waste</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-white mb-4">Contact</h4>
            <ul className="space-y-3 text-sm text-[#a8b8ae]">
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 text-[#6ec293]" />
                <span>hello@ecoloop.demo</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 text-[#6ec293]" />
                <span>+1 (555) 204-8890</span>
              </li>
              <li className="flex items-start gap-2.5">
                <MapPin className="h-4 w-4 text-[#6ec293] mt-0.5 shrink-0" />
                <span>Plot 12, Tejgaon Eco Corridor, Dhaka</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-6 text-xs text-[#9cb0a4] sm:flex-row sm:pr-36">
          <p>© {new Date().getFullYear()} EcoLoop. All rights reserved.</p>
          <div className="flex items-center gap-6">
            <Link href="/privacy" className="hover:text-white transition-colors">Privacy Policy</Link>
            <Link href="/terms" className="hover:text-white transition-colors">Terms & Conditions</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

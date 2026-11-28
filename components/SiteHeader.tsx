'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X } from 'lucide-react';
import { useMember } from './MemberProvider';

const NAV_LINKS = [
  { label: 'Schedule', href: '/#schedule' },
  { label: 'Trainers', href: '/#trainers' },
  { label: 'Memberships', href: '/#memberships' },
  { label: 'Facility', href: '/#facility' },
  { label: 'Member Portal', href: '/portal' },
];

export function SiteHeader() {
  const pathname = usePathname();
  const { mode, profile } = useMember();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isSignedIn = mode !== 'signed-out' && profile !== null;
  const firstName = profile?.fullName.split(' ')[0] ?? 'Member';

  return (
    <header className="sticky top-0 z-40 bg-[#F7F7F5] border-b border-[#E2E2DE]">
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <Link
          href="/"
          className="font-display text-2xl font-bold tracking-tight text-[#141517] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#195338]"
        >
          DFC Gym
        </Link>

        {/* Zone 2: 5 concise single-line text links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-[15px] font-medium text-[#52565E]"
        >
          {NAV_LINKS.map((item) => {
            const isActive = item.href === '/portal' && pathname === '/portal';
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`whitespace-nowrap shrink-0 py-1 transition-colors underline-offset-4 hover:text-[#141517] hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#195338] ${
                  isActive ? 'text-[#141517] underline' : ''
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="hidden md:flex items-center shrink-0">
          {isSignedIn ? (
            <Link
              href="/portal"
              className="px-4 py-2 text-sm font-medium text-white bg-[#195338] hover:bg-[#123F2A] rounded-sm transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#195338]"
            >
              Portal ({firstName})
            </Link>
          ) : (
            <Link
              href="/join"
              className="px-4 py-2 text-sm font-medium text-white bg-[#195338] hover:bg-[#123F2A] rounded-sm transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#195338]"
            >
              Join DFC
            </Link>
          )}
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-controls="mobile-nav-menu"
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          className="md:hidden inline-flex items-center justify-center w-11 h-11 text-[#141517] hover:bg-[#EFEFED] rounded-sm transition-colors"
        >
          {mobileOpen ? <X className="w-5 h-5" aria-hidden="true" /> : <Menu className="w-5 h-5" aria-hidden="true" />}
        </button>
      </div>

      {/* Mobile navigation drawer */}
      {mobileOpen && (
        <nav
          id="mobile-nav-menu"
          aria-label="Mobile navigation"
          className="md:hidden bg-white border-t border-[#E2E2DE] px-5 py-5"
        >
          <div className="flex flex-col gap-1">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="py-3 text-base font-medium text-[#141517] border-b border-[#EFEFED] last:border-b-0"
              >
                {item.label}
              </Link>
            ))}
            <div className="pt-4">
              <Link
                href={isSignedIn ? '/portal' : '/join'}
                onClick={() => setMobileOpen(false)}
                className="w-full inline-flex items-center justify-center px-5 py-3 text-sm font-medium text-white bg-[#195338] hover:bg-[#123F2A] rounded-sm transition-colors"
              >
                {isSignedIn ? `Open Member Portal (${firstName})` : 'Join DFC Gym'}
              </Link>
            </div>
          </div>
        </nav>
      )}
    </header>
  );
}

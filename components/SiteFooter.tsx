import React from 'react';
import Link from 'next/link';
import { GYM_INFO } from '@/lib/gym-data';

export function SiteFooter() {
  return (
    <footer className="bg-[#141517] text-[#E6E6E2] border-t border-[#26282C]">
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8 py-14 sm:py-16">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-[#2A2D32]">
          <div className="md:col-span-5 space-y-4">
            <Link href="/" className="font-display text-2xl font-bold tracking-tight text-white">
              {GYM_INFO.name}
            </Link>
            <p className="text-[15px] leading-relaxed text-[#B4B7BE] max-w-sm">
              Independent neighbourhood strength and conditioning club in the {GYM_INFO.neighbourhood}. Open seven days a week with straightforward month-to-month memberships.
            </p>
            <p className="text-sm text-[#9A9EA6]">
              {GYM_INFO.streetAddress} · {GYM_INFO.cityPostal}
            </p>
          </div>

          <div className="md:col-span-3 space-y-3">
            <h2 className="text-sm font-semibold text-white">Hours</h2>
            <dl className="space-y-2 text-sm text-[#B4B7BE] tabular-nums">
              <div>
                <dt className="text-[#8E939B]">Monday – Friday</dt>
                <dd className="text-[#E6E6E2]">{GYM_INFO.weekdayHours}</dd>
              </div>
              <div>
                <dt className="text-[#8E939B]">Saturday – Sunday</dt>
                <dd className="text-[#E6E6E2]">{GYM_INFO.weekendHours}</dd>
              </div>
              <div>
                <dt className="text-[#8E939B]">Quietest Floor Hours</dt>
                <dd>{GYM_INFO.quietHours}</dd>
              </div>
            </dl>
          </div>

          <div className="md:col-span-2 space-y-3">
            <h2 className="text-sm font-semibold text-white">Club</h2>
            <ul className="space-y-2.5 text-sm text-[#B4B7BE]">
              <li>
                <Link href="/#schedule" className="hover:text-white transition-colors">
                  Class Schedule
                </Link>
              </li>
              <li>
                <Link href="/#trainers" className="hover:text-white transition-colors">
                  Coaches
                </Link>
              </li>
              <li>
                <Link href="/#memberships" className="hover:text-white transition-colors">
                  Memberships
                </Link>
              </li>
              <li>
                <Link href="/#facility" className="hover:text-white transition-colors">
                  Facility & Sauna
                </Link>
              </li>
              <li>
                <Link href="/#visit" className="hover:text-white transition-colors">
                  Free Day Pass
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2 space-y-3">
            <h2 className="text-sm font-semibold text-white">Members</h2>
            <ul className="space-y-2.5 text-sm text-[#B4B7BE]">
              <li>
                <Link href="/portal" className="hover:text-white transition-colors">
                  Member Login
                </Link>
              </li>
              <li>
                <Link href="/join" className="hover:text-white transition-colors">
                  Join Online
                </Link>
              </li>
              <li>
                <a href={`tel:${GYM_INFO.phone.replace(/[^\d+]/g, '')}`} className="hover:text-white transition-colors tabular-nums">
                  {GYM_INFO.phone}
                </a>
              </li>
              <li>
                <a href={`mailto:${GYM_INFO.email}`} className="hover:text-white transition-colors">
                  {GYM_INFO.email}
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 text-xs text-[#8E939B]">
          <p>© {new Date().getFullYear()} DFC Gym LLC. All rights reserved.</p>
          <p>Month-to-month billing · Tokenized payment processing · Zero lock-in contracts</p>
        </div>
      </div>
    </footer>
  );
}

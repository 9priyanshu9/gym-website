import React from 'react';
import Link from 'next/link';
import { FACILITY_SPECS, GYM_INFO } from '@/lib/gym-data';
import { ResilientImage } from '@/components/ResilientImage';
import { ClassScheduleSection } from '@/components/ClassScheduleSection';
import { TrainersSection } from '@/components/TrainersSection';
import { PricingSection } from '@/components/PricingSection';
import { GuestPassSection } from '@/components/GuestPassSection';

export default function HomePage() {
  return (
    <>
      {/* Editorial Opening Section — Compact, asymmetric, real facts above the fold */}
      <section className="pt-10 pb-14 sm:pt-14 sm:pb-20 bg-[#F7F7F5]">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            <div className="lg:col-span-5 flex flex-col justify-between py-2">
              <div>
                <p className="text-sm font-medium text-[#195338]">
                  {GYM_INFO.streetAddress} · {GYM_INFO.neighbourhood}
                </p>
                <h1
                  className="mt-3 font-display font-bold tracking-tight text-[#141517] leading-[1.02] text-balance"
                  style={{ fontSize: 'clamp(2.5rem, 4.2vw, 3.75rem)' }}
                >
                  A neighbourhood strength gym built for consistent training.
                </h1>
                <p className="mt-5 text-[17px] leading-[1.65] text-[#2C2F35] max-w-[46ch]">
                  Six calibrated power racks, a 40-meter sled turf, small-group coaching capped at 14 spots, and a cedar sauna downstairs. Month-to-month billing with self-serve progress and receipt tracking in your member portal.
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-5">
                  <Link
                    href="/join"
                    className="px-6 py-3 text-sm font-medium text-white bg-[#195338] hover:bg-[#123F2A] rounded-sm transition-colors whitespace-nowrap"
                  >
                    Start a Membership
                  </Link>
                  <Link
                    href="#schedule"
                    className="text-sm font-medium text-[#141517] underline underline-offset-4 hover:text-[#195338] transition-colors whitespace-nowrap"
                  >
                    View this week&apos;s classes
                  </Link>
                </div>
              </div>

              <p className="mt-8 pt-6 border-t border-[#E2E2DE] text-xs text-[#52565E]">
                Already a member?{' '}
                <Link href="/portal" className="font-medium text-[#141517] underline underline-offset-4 hover:text-[#195338]">
                  Sign in to manage billing &amp; log workouts
                </Link>
              </p>
            </div>

            <div className="lg:col-span-7">
              <div className="aspect-[16/10] lg:aspect-auto lg:h-full w-full overflow-hidden bg-[#E7E7E2] border border-[#E2E2DE]">
                <ResilientImage
                  src={GYM_INFO.heroImage}
                  alt="DFC Gym main strength floor with six matte black power racks, maple platforms, and morning window light"
                  fallbackLabel="DFC Gym Strength Floor"
                  loading="eager"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>

          {/* Full-width 4-column practical club facts strip below the hero split */}
          <dl className="mt-10 pt-7 pb-7 border-y border-[#E2E2DE] grid grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8">
            <div className="tabular-nums">
              <dt className="text-xs font-medium text-[#52565E]">Open Daily</dt>
              <dd className="mt-1 text-base font-semibold text-[#141517]">5:30 AM – 10:00 PM</dd>
              <dd className="text-xs text-[#52565E]">7:00 AM – 8:00 PM weekends</dd>
            </div>
            <div className="tabular-nums">
              <dt className="text-xs font-medium text-[#52565E]">Active Member Cap</dt>
              <dd className="mt-1 text-base font-semibold text-[#141517]">340 neighbours max</dd>
              <dd className="text-xs text-[#52565E]">Open racks even at 6:00 PM</dd>
            </div>
            <div className="tabular-nums">
              <dt className="text-xs font-medium text-[#52565E]">Small-Group Classes</dt>
              <dd className="mt-1 text-base font-semibold text-[#141517]">16 weekly sessions</dd>
              <dd className="text-xs text-[#52565E]">Strength, Turf, Boxing, Mobility</dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-[#52565E]">Membership Terms</dt>
              <dd className="mt-1 text-base font-semibold text-[#141517]">Month-to-month</dd>
              <dd className="text-xs text-[#52565E]">Pause or cancel in your portal</dd>
            </div>
          </dl>
        </div>
      </section>

      {/* Facility & General Gym Features — Asymmetric Editorial Split */}
      <section id="facility" className="scroll-mt-16 py-20 sm:py-28 bg-[#F7F7F5]">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
            <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-6">
              <div>
                <p className="text-sm font-medium text-[#195338]">The Facility</p>
                <h2 className="mt-2 font-display text-4xl sm:text-5xl font-bold tracking-tight text-[#141517] text-balance">
                  Real iron, natural daylight, and everything maintained daily
                </h2>
                <p className="mt-4 text-base text-[#52565E] leading-relaxed">
                  Housed in a converted 1924 brick warehouse on Mercer Ave, DFC Gym is laid out for purposeful training—no broken treadmills, no dim nightclub lighting, and no waiting in line for a barbell.
                </p>
              </div>

              <div className="aspect-[4/3] w-full overflow-hidden bg-[#E7E7E2] border border-[#E2E2DE]">
                <ResilientImage
                  src={GYM_INFO.facilityImage}
                  alt="DFC Gym conditioning lane with black indoor sled turf, Concept2 rowers, and cast-iron kettlebells"
                  fallbackLabel="Conditioning Turf & Kettlebells"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>

            <div className="lg:col-span-7 divide-y divide-[#E2E2DE] border-t border-b border-[#E2E2DE]">
              {FACILITY_SPECS.map((spec, idx) => (
                <div
                  key={spec.label}
                  className="py-7 grid grid-cols-1 sm:grid-cols-12 gap-3 sm:gap-6 items-baseline"
                >
                  <div className="sm:col-span-4 flex items-baseline gap-3">
                    <span className="text-xs font-medium text-[#52565E] tabular-nums">
                      {String(idx + 1).padStart(2, '0')}.
                    </span>
                    <h3 className="text-base font-semibold text-[#141517]">{spec.label}</h3>
                  </div>
                  <p className="sm:col-span-8 text-[15px] leading-relaxed text-[#2C2F35]">
                    {spec.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Weekly Class Schedule */}
      <ClassScheduleSection />

      {/* Coaching Staff Bios */}
      <TrainersSection />

      {/* Memberships & Comparison Table */}
      <PricingSection />

      {/* Free 1-Day Pass, Hours, Directions & FAQ */}
      <GuestPassSection />
    </>
  );
}

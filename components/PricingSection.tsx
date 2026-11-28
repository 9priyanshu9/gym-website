'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  BillingCadence,
  MEMBERSHIP_PLANS,
  PLAN_COMPARISON_ROWS,
} from '@/lib/gym-data';
import { calculatePlanPricing, formatCurrencyCents } from '@/lib/billing';

export function PricingSection() {
  const [cadence, setCadence] = useState<BillingCadence>('monthly');

  return (
    <section id="memberships" className="scroll-mt-16 py-20 sm:py-28 border-t border-[#E2E2DE] bg-white">
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6 pb-12 border-b border-[#E2E2DE]">
          <div className="max-w-2xl">
            <p className="text-sm font-medium text-[#195338]">Memberships</p>
            <h2 className="mt-2 font-display text-4xl sm:text-5xl font-bold tracking-tight text-[#141517] text-balance">
              Plain pricing, billed monthly with zero lock-in
            </h2>
            <p className="mt-3 text-base text-[#52565E]">
              Every tier includes full locker room and dry cedar sauna access, a 45-minute coach onboarding session, and self-serve billing in your Member Portal.
            </p>
          </div>

          <div
            role="group"
            aria-label="Billing cadence"
            className="inline-flex items-center p-1 bg-[#F7F7F5] border border-[#E2E2DE] w-fit shrink-0"
          >
            <button
              type="button"
              onClick={() => setCadence('monthly')}
              aria-pressed={cadence === 'monthly'}
              className={`px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                cadence === 'monthly'
                  ? 'bg-[#141517] text-white'
                  : 'text-[#52565E] hover:text-[#141517]'
              }`}
            >
              Monthly
            </button>
            <button
              type="button"
              onClick={() => setCadence('annual')}
              aria-pressed={cadence === 'annual'}
              className={`px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                cadence === 'annual'
                  ? 'bg-[#141517] text-white'
                  : 'text-[#52565E] hover:text-[#141517]'
              }`}
            >
              Annual (Save 15%)
            </button>
          </div>
        </div>

        {/* 3-tier architectural grid */}
        <div className="mt-10 grid grid-cols-1 lg:grid-cols-3 gap-6">
          {MEMBERSHIP_PLANS.map((plan) => {
            const pricing = calculatePlanPricing(plan.id, cadence);
            return (
              <div
                key={plan.id}
                className={`p-7 sm:p-8 flex flex-col justify-between border ${
                  plan.featured
                    ? 'border-[#141517] bg-[#F7F7F5]'
                    : 'border-[#E2E2DE] bg-white'
                }`}
              >
                <div>
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="text-xs font-medium text-[#52565E]">{plan.audience}</p>
                    {plan.featured && (
                      <span className="text-xs font-semibold text-[#195338]">Most chosen</span>
                    )}
                  </div>

                  <h3 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#141517]">
                    {plan.name}
                  </h3>

                  <div className="mt-5 pb-5 border-b border-[#E2E2DE]">
                    <div className="flex items-baseline gap-1.5 tabular-nums">
                      <span className="font-display text-5xl font-bold text-[#141517]">
                        {formatCurrencyCents(pricing.monthlyEquivalentCents)}
                      </span>
                      <span className="text-sm text-[#52565E]">/ month</span>
                    </div>
                    <p className="mt-1.5 text-xs text-[#52565E] tabular-nums">
                      {cadence === 'annual'
                        ? `Billed ${formatCurrencyCents(pricing.totalCents)} once per year — saves ${formatCurrencyCents(pricing.annualSavingsCents)}`
                        : 'Billed monthly · Pause or cancel with 7 days notice'}
                    </p>
                  </div>

                  <p className="mt-5 text-[15px] leading-relaxed text-[#2C2F35]">
                    {plan.summary}
                  </p>

                  <ul className="mt-6 space-y-2.5 text-sm text-[#2C2F35]">
                    {plan.inclusions.map((item) => (
                      <li key={item} className="pl-4 relative before:content-['—'] before:absolute before:left-0 before:text-[#195338]">
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-8 pt-6 border-t border-[#E2E2DE]">
                  <Link
                    href={`/join?plan=${plan.id}&cadence=${cadence}`}
                    className={`w-full inline-flex items-center justify-center px-5 py-3 text-sm font-medium rounded-sm transition-colors whitespace-nowrap ${
                      plan.featured
                        ? 'bg-[#195338] text-white hover:bg-[#123F2A]'
                        : 'bg-[#141517] text-white hover:bg-[#2A2D32]'
                    }`}
                  >
                    Start {plan.name}
                  </Link>
                </div>
              </div>
            );
          })}
        </div>

        {/* Concrete Comparison Matrix */}
        <div className="mt-14">
          <h3 className="font-display text-2xl font-bold tracking-tight text-[#141517] mb-4">
            What is included in each tier
          </h3>
          <div className="overflow-x-auto border-t border-[#E2E2DE]">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#141517] text-[#141517]">
                  <th className="py-3.5 pr-4 font-semibold">Access & Policy</th>
                  <th className="py-3.5 px-4 font-semibold whitespace-nowrap">Open Floor</th>
                  <th className="py-3.5 px-4 font-semibold whitespace-nowrap">All-Access Classes</th>
                  <th className="py-3.5 pl-4 font-semibold whitespace-nowrap">Coached Unlimited</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E2DE] text-[#2C2F35]">
                {PLAN_COMPARISON_ROWS.map((row) => (
                  <tr key={row.feature}>
                    <td className="py-3.5 pr-4 font-medium text-[#141517]">{row.feature}</td>
                    <td className="py-3.5 px-4 tabular-nums">{row.openFloor}</td>
                    <td className="py-3.5 px-4 tabular-nums font-medium text-[#195338]">{row.allAccess}</td>
                    <td className="py-3.5 pl-4 tabular-nums">{row.coached}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
}

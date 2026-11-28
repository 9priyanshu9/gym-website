'use client';

import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { GYM_FAQS, GYM_INFO } from '@/lib/gym-data';

export function GuestPassSection() {
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [preferredTime, setPreferredTime] = useState('Weekday evening (5–8 PM)');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [passCode, setPassCode] = useState<string | null>(null);

  async function handleGuestPassSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);

    try {
      const response = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          inquiryType: 'guest-pass',
          fullName,
          email,
          phone,
          preferredTime,
          notes,
        }),
      });
      const data = await response.json();
      if (!response.ok || !data.ok) {
        setErrorMsg(data.error || 'Please enter your full name and a valid email address.');
        return;
      }
      setPassCode(data.referenceCode);
      setFullName('');
      setEmail('');
      setPhone('');
      setNotes('');
    } catch {
      setErrorMsg('Unable to submit right now. Please try again or call the front desk.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section id="visit" className="scroll-mt-16 py-20 sm:py-28 border-t border-[#E2E2DE] bg-[#F7F7F5]">
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
          {/* Left column: Location, Hours & Practical FAQ */}
          <div className="lg:col-span-6 space-y-12">
            <div>
              <p className="text-sm font-medium text-[#195338]">Visit DFC Gym</p>
              <h2 className="mt-2 font-display text-4xl sm:text-5xl font-bold tracking-tight text-[#141517] text-balance">
                Come train for a day before you decide
              </h2>
              <p className="mt-4 text-base text-[#52565E] leading-relaxed">
                {GYM_INFO.transitNote}
              </p>

              <dl className="mt-6 pt-6 border-t border-[#E2E2DE] grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm">
                <div>
                  <dt className="font-semibold text-[#141517]">Address</dt>
                  <dd className="mt-1 text-[#52565E]">
                    {GYM_INFO.streetAddress}
                    <br />
                    {GYM_INFO.cityPostal}
                  </dd>
                </div>
                <div className="tabular-nums">
                  <dt className="font-semibold text-[#141517]">Open Hours</dt>
                  <dd className="mt-1 text-[#52565E]">
                    Mon–Fri: {GYM_INFO.weekdayHours}
                    <br />
                    Sat–Sun: {GYM_INFO.weekendHours}
                  </dd>
                </div>
              </dl>
            </div>

            {/* Practical FAQ */}
            <div>
              <h3 className="font-display text-2xl font-bold tracking-tight text-[#141517] pb-4 border-b border-[#E2E2DE]">
                Common questions
              </h3>
              <div className="divide-y divide-[#E2E2DE]">
                {GYM_FAQS.map((faq, idx) => {
                  const isOpen = openFaqIdx === idx;
                  return (
                    <div key={faq.question} className="py-4">
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                        className="w-full flex items-center justify-between gap-4 text-left text-[15px] font-semibold text-[#141517] hover:text-[#195338] transition-colors"
                      >
                        <span>{faq.question}</span>
                        <ChevronDown
                          aria-hidden="true"
                          className={`w-4 h-4 shrink-0 text-[#52565E] transition-transform duration-150 ${
                            isOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                      {isOpen && (
                        <p className="mt-3 text-sm leading-relaxed text-[#52565E] pr-6">
                          {faq.answer}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right column: Free 1-Day Guest Pass & Tour Form */}
          <div className="lg:col-span-6 bg-white border border-[#E2E2DE] p-7 sm:p-10">
            <h3 className="font-display text-3xl font-bold tracking-tight text-[#141517]">
              Book a free 1-day neighbourhood pass
            </h3>
            <p className="mt-2 text-sm text-[#52565E] leading-relaxed">
              Includes full open floor access, locker room & cedar sauna use, and an optional 10-minute walkthrough with a coach.
            </p>

            {passCode ? (
              <div
                role="status"
                aria-live="polite"
                className="mt-8 p-6 bg-[#F7F7F5] border border-[#195338] space-y-3"
              >
                <p className="text-xs font-semibold text-[#195338]">Guest Pass Confirmed</p>
                <p className="font-display text-3xl font-bold text-[#141517] tabular-nums">
                  {passCode}
                </p>
                <p className="text-sm text-[#52565E] leading-relaxed">
                  Show this reference code and a neighbourhood ID at the Mercer Ave front desk. Valid for 14 days from today.
                </p>
                <button
                  type="button"
                  onClick={() => setPassCode(null)}
                  className="mt-2 px-4 py-2 text-sm font-medium border border-[#141517] text-[#141517] hover:bg-[#141517] hover:text-white transition-colors"
                >
                  Request another pass
                </button>
              </div>
            ) : (
              <form onSubmit={handleGuestPassSubmit} className="mt-7 space-y-4" noValidate>
                {errorMsg && (
                  <p role="alert" className="text-sm text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] px-4 py-2.5">
                    {errorMsg}
                  </p>
                )}

                <div>
                  <label htmlFor="guest-name" className="block text-sm font-medium text-[#141517] mb-1.5">
                    Full name
                  </label>
                  <input
                    id="guest-name"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Casey Morgan"
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D4D4CE] focus:outline-none focus:border-[#195338]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="guest-email" className="block text-sm font-medium text-[#141517] mb-1.5">
                      Email address
                    </label>
                    <input
                      id="guest-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="casey@example.com"
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D4D4CE] focus:outline-none focus:border-[#195338]"
                    />
                  </div>
                  <div>
                    <label htmlFor="guest-phone" className="block text-sm font-medium text-[#141517] mb-1.5">
                      Phone (optional)
                    </label>
                    <input
                      id="guest-phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="(312) 555-0190"
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D4D4CE] focus:outline-none focus:border-[#195338]"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="guest-window" className="block text-sm font-medium text-[#141517] mb-1.5">
                    When would you like to visit?
                  </label>
                  <select
                    id="guest-window"
                    value={preferredTime}
                    onChange={(e) => setPreferredTime(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D4D4CE] focus:outline-none focus:border-[#195338]"
                  >
                    <option value="Weekday morning (6–10 AM)">Weekday morning (6–10 AM)</option>
                    <option value="Weekday midday (11 AM–3 PM)">Weekday midday (11 AM–3 PM)</option>
                    <option value="Weekday evening (5–8 PM)">Weekday evening (5–8 PM)</option>
                    <option value="Saturday or Sunday (8 AM–4 PM)">Saturday or Sunday (8 AM–4 PM)</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="guest-notes" className="block text-sm font-medium text-[#141517] mb-1.5">
                    Anything we should know? (optional)
                  </label>
                  <textarea
                    id="guest-notes"
                    rows={3}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Interested in morning Barbell Foundations or open gym before work."
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D4D4CE] focus:outline-none focus:border-[#195338]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full mt-2 px-5 py-3 text-sm font-medium text-white bg-[#195338] hover:bg-[#123F2A] rounded-sm transition-colors disabled:opacity-60"
                >
                  {submitting ? 'Generating guest pass...' : 'Claim free 1-day pass'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

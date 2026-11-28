'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Lock, Printer } from 'lucide-react';
import {
  BillingCadence,
  MEMBERSHIP_PLANS,
  PlanId,
} from '@/lib/gym-data';
import {
  calculatePlanPricing,
  computeNextBillingDate,
  detectCardBrand,
  formatCardNumberInput,
  formatCurrencyCents,
} from '@/lib/billing';
import { CompletedCheckoutPayload, useMember } from './MemberProvider';

const VALID_PLANS: PlanId[] = ['open-floor', 'all-access', 'coached-unlimited'];

export function MembershipCheckout() {
  const searchParams = useSearchParams();
  const { profile, mode, recordMembershipCheckout } = useMember();

  const initialPlanParam = searchParams.get('plan') as PlanId | null;
  const initialCadenceParam = searchParams.get('cadence') as BillingCadence | null;

  const [planId, setPlanId] = useState<PlanId>(
    initialPlanParam && VALID_PLANS.includes(initialPlanParam) ? initialPlanParam : 'all-access'
  );
  const [cadence, setCadence] = useState<BillingCadence>(
    initialCadenceParam === 'annual' ? 'annual' : 'monthly'
  );

  const [fullName, setFullName] = useState(() => profile?.fullName ?? '');
  const [email, setEmail] = useState(() => profile?.email ?? '');
  const [phone, setPhone] = useState(() => profile?.phone ?? '');
  const [emergencyContact, setEmergencyContact] = useState(() => profile?.emergencyContact ?? '');

  const [cardholderName, setCardholderName] = useState(() => profile?.fullName ?? '');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvc, setCardCvc] = useState('');
  const [postalCode, setPostalCode] = useState('');

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [receipt, setReceipt] = useState<CompletedCheckoutPayload | null>(null);

  const pricing = calculatePlanPricing(planId, cadence);
  const selectedPlan = MEMBERSHIP_PLANS.find((p) => p.id === planId) ?? MEMBERSHIP_PLANS[1];
  const detectedBrand = detectCardBrand(cardNumber);
  const previewNextBilling = computeNextBillingDate(new Date(), cadence);

  async function handleCheckoutSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFieldErrors({});
    setFormError(null);
    setSubmitting(true);

    try {
      const response = await fetch('/api/payments/charge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName,
          email,
          phone,
          emergencyContact,
          planId,
          billingCadence: cadence,
          cardholderName,
          cardNumber,
          cardExpiry,
          cardCvc,
          postalCode,
        }),
      });

      const data = await response.json();
      if (!response.ok || !data.ok) {
        setFormError(data.error || 'Please review the highlighted fields.');
        if (data.fieldErrors && typeof data.fieldErrors === 'object') {
          setFieldErrors(data.fieldErrors);
        }
        return;
      }

      const completed: CompletedCheckoutPayload = {
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        emergencyContact: emergencyContact.trim(),
        planId: data.planId,
        planName: data.planName,
        billingCadence: data.billingCadence,
        amountCents: data.amountCents,
        receiptNumber: data.receiptNumber,
        paymentTokenId: data.paymentTokenId,
        cardBrand: data.cardBrand,
        cardLast4: data.cardLast4,
        cardExp: data.cardExp,
        billingPeriod: data.billingPeriod,
        nextBillingDate: data.nextBillingDate,
        chargedAtIso: data.chargedAtIso,
      };

      await recordMembershipCheckout(completed);
      setReceipt(completed);
      // Clear sensitive card inputs immediately from client memory
      setCardNumber('');
      setCardCvc('');
      setCardExpiry('');
    } catch {
      setFormError('Network error communicating with the payment gateway. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  if (receipt) {
    return (
      <section className="py-12 sm:py-16 bg-[#F7F7F5]">
        <div className="max-w-[780px] mx-auto px-5 sm:px-8">
          <div className="bg-white border border-[#E2E2DE] p-7 sm:p-10">
            <p className="text-sm font-semibold text-[#195338]">Membership Activated</p>
            <h1 className="mt-2 font-display text-4xl sm:text-5xl font-bold tracking-tight text-[#141517]">
              Welcome to DFC Gym, {receipt.fullName.split(' ')[0]}
            </h1>
            <p className="mt-3 text-base text-[#52565E] leading-relaxed">
              Your {receipt.planName} membership is active and your tokenized payment method has been saved for recurring billing. Your keycard will be ready at the Mercer Ave desk on your first visit.
            </p>

            <dl className="mt-8 pt-6 border-t border-[#E2E2DE] grid grid-cols-1 sm:grid-cols-2 gap-y-5 gap-x-8 text-sm">
              <div>
                <dt className="text-xs text-[#52565E]">Receipt Number</dt>
                <dd className="mt-1 font-semibold text-[#141517] tabular-nums">
                  {receipt.receiptNumber}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#52565E]">Amount Paid</dt>
                <dd className="mt-1 font-semibold text-[#141517] tabular-nums">
                  {formatCurrencyCents(receipt.amountCents)} ({receipt.billingCadence})
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#52565E]">Payment Method</dt>
                <dd className="mt-1 font-medium text-[#141517] tabular-nums">
                  {receipt.cardBrand} ending in {receipt.cardLast4} · Exp {receipt.cardExp}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#52565E]">Next Scheduled Billing</dt>
                <dd className="mt-1 font-medium text-[#141517] tabular-nums">
                  {receipt.nextBillingDate}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs text-[#52565E]">Covered Billing Period</dt>
                <dd className="mt-1 font-medium text-[#141517]">{receipt.billingPeriod}</dd>
              </div>
            </dl>

            <div className="mt-9 pt-6 border-t border-[#E2E2DE] flex flex-wrap items-center gap-4">
              <Link
                href="/portal"
                className="px-6 py-3 text-sm font-medium text-white bg-[#195338] hover:bg-[#123F2A] rounded-sm transition-colors"
              >
                Open Member Portal
              </Link>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-[#141517] border border-[#141517] hover:bg-[#F7F7F5] rounded-sm transition-colors"
              >
                <Printer className="w-4 h-4" aria-hidden="true" />
                Print receipt
              </button>
              <Link
                href="/#schedule"
                className="text-sm font-medium text-[#52565E] hover:text-[#141517] underline underline-offset-4"
              >
                Reserve your first class
              </Link>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="py-10 sm:py-16 bg-[#F7F7F5]">
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
        <div className="pb-8 border-b border-[#E2E2DE] flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-[#195338]">Membership Signup</p>
            <h1 className="mt-1 font-display text-4xl sm:text-5xl font-bold tracking-tight text-[#141517]">
              Join DFC Gym
            </h1>
          </div>
          <p className="text-sm text-[#52565E]">
            {mode === 'firebase'
              ? 'Signed in — this membership will sync to your Member Portal automatically.'
              : 'Takes under two minutes. Pause or cancel anytime from your Member Portal.'}
          </p>
        </div>

        <form
          onSubmit={handleCheckoutSubmit}
          noValidate
          className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start"
        >
          {/* Left Column: Plan Selection, Member Details, Secure Payment Gateway */}
          <div className="lg:col-span-7 space-y-10">
            {formError && (
              <div
                role="alert"
                className="p-4 bg-[#FEF2F2] border border-[#FECACA] text-sm text-[#B91C1C]"
              >
                {formError}
              </div>
            )}

            {/* Step 1: Plan & Billing Cadence */}
            <section aria-labelledby="step-1-heading" className="bg-white border border-[#E2E2DE] p-6 sm:p-8">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-5 border-b border-[#E2E2DE]">
                <h2 id="step-1-heading" className="font-display text-2xl font-bold tracking-tight text-[#141517]">
                  1. Choose your plan
                </h2>
                <div
                  role="group"
                  aria-label="Billing interval"
                  className="inline-flex p-1 bg-[#F7F7F5] border border-[#E2E2DE] w-fit"
                >
                  <button
                    type="button"
                    onClick={() => setCadence('monthly')}
                    aria-pressed={cadence === 'monthly'}
                    className={`px-3.5 py-1.5 text-xs font-medium transition-colors ${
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
                    className={`px-3.5 py-1.5 text-xs font-medium transition-colors ${
                      cadence === 'annual'
                        ? 'bg-[#141517] text-white'
                        : 'text-[#52565E] hover:text-[#141517]'
                    }`}
                  >
                    Annual (-15%)
                  </button>
                </div>
              </div>

              <div className="mt-5 space-y-3">
                {MEMBERSHIP_PLANS.map((plan) => {
                  const p = calculatePlanPricing(plan.id, cadence);
                  const active = planId === plan.id;
                  return (
                    <label
                      key={plan.id}
                      className={`block p-4 border cursor-pointer transition-colors ${
                        active
                          ? 'border-[#195338] bg-[#F7F7F5]'
                          : 'border-[#E2E2DE] bg-white hover:border-[#B5B5AE]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex items-start gap-3">
                          <input
                            type="radio"
                            name="planId"
                            value={plan.id}
                            checked={active}
                            onChange={() => setPlanId(plan.id)}
                            className="mt-1 accent-[#195338]"
                          />
                          <div>
                            <span className="text-base font-semibold text-[#141517] block">
                              {plan.name}
                            </span>
                            <span className="text-xs text-[#52565E] block mt-0.5">
                              {plan.summary}
                            </span>
                          </div>
                        </div>
                        <div className="text-right tabular-nums shrink-0">
                          <span className="text-base font-bold text-[#141517] block">
                            {formatCurrencyCents(p.monthlyEquivalentCents)}/mo
                          </span>
                          {cadence === 'annual' && (
                            <span className="text-xs text-[#195338] block">
                              {formatCurrencyCents(p.totalCents)}/yr
                            </span>
                          )}
                        </div>
                      </div>
                    </label>
                  );
                })}
              </div>
            </section>

            {/* Step 2: Member Information */}
            <section aria-labelledby="step-2-heading" className="bg-white border border-[#E2E2DE] p-6 sm:p-8">
              <h2 id="step-2-heading" className="font-display text-2xl font-bold tracking-tight text-[#141517] pb-5 border-b border-[#E2E2DE]">
                2. Member details
              </h2>

              <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="sm:col-span-2">
                  <label htmlFor="join-fullname" className="block text-sm font-medium text-[#141517] mb-1.5">
                    Full name
                  </label>
                  <input
                    id="join-fullname"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Alex Rivera"
                    aria-invalid={Boolean(fieldErrors.fullName)}
                    className={`w-full px-3.5 py-2.5 text-sm bg-white border focus:outline-none ${
                      fieldErrors.fullName
                        ? 'border-[#B91C1C]'
                        : 'border-[#D4D4CE] focus:border-[#195338]'
                    }`}
                  />
                  {fieldErrors.fullName && (
                    <p className="mt-1 text-xs text-[#B91C1C]">{fieldErrors.fullName}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="join-email" className="block text-sm font-medium text-[#141517] mb-1.5">
                    Email address
                  </label>
                  <input
                    id="join-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="alex@example.com"
                    aria-invalid={Boolean(fieldErrors.email)}
                    className={`w-full px-3.5 py-2.5 text-sm bg-white border focus:outline-none ${
                      fieldErrors.email
                        ? 'border-[#B91C1C]'
                        : 'border-[#D4D4CE] focus:border-[#195338]'
                    }`}
                  />
                  {fieldErrors.email && (
                    <p className="mt-1 text-xs text-[#B91C1C]">{fieldErrors.email}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="join-phone" className="block text-sm font-medium text-[#141517] mb-1.5">
                    Phone number (optional)
                  </label>
                  <input
                    id="join-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="(312) 555-0148"
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D4D4CE] focus:outline-none focus:border-[#195338]"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="join-emergency" className="block text-sm font-medium text-[#141517] mb-1.5">
                    Emergency contact name &amp; phone (optional)
                  </label>
                  <input
                    id="join-emergency"
                    type="text"
                    value={emergencyContact}
                    onChange={(e) => setEmergencyContact(e.target.value)}
                    placeholder="Sam Rivera — (312) 555-0182"
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D4D4CE] focus:outline-none focus:border-[#195338]"
                  />
                </div>
              </div>
            </section>

            {/* Step 3: Secure Tokenized Payment Gateway */}
            <section aria-labelledby="step-3-heading" className="bg-white border border-[#E2E2DE] p-6 sm:p-8">
              <div className="flex items-center justify-between gap-4 pb-5 border-b border-[#E2E2DE]">
                <h2 id="step-3-heading" className="font-display text-2xl font-bold tracking-tight text-[#141517]">
                  3. Payment details
                </h2>
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#195338]">
                  <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                  Tokenized checkout
                </span>
              </div>

              <p className="mt-4 text-xs text-[#52565E] leading-relaxed">
                Card details are verified server-side and immediately replaced with a single-use billing token. DFC Gym never stores your full card number or security code. For sandbox testing, use Visa test card <span className="font-medium text-[#141517] tabular-nums">4242 4242 4242 4242</span> with any future expiry.
              </p>

              <div className="mt-5 grid grid-cols-1 sm:grid-cols-12 gap-5">
                <div className="sm:col-span-12">
                  <label htmlFor="cardholder-name" className="block text-sm font-medium text-[#141517] mb-1.5">
                    Name on card
                  </label>
                  <input
                    id="cardholder-name"
                    type="text"
                    required
                    autoComplete="cc-name"
                    value={cardholderName}
                    onChange={(e) => setCardholderName(e.target.value)}
                    placeholder="Alex Rivera"
                    aria-invalid={Boolean(fieldErrors.cardholderName)}
                    className={`w-full px-3.5 py-2.5 text-sm bg-white border focus:outline-none ${
                      fieldErrors.cardholderName
                        ? 'border-[#B91C1C]'
                        : 'border-[#D4D4CE] focus:border-[#195338]'
                    }`}
                  />
                  {fieldErrors.cardholderName && (
                    <p className="mt-1 text-xs text-[#B91C1C]">{fieldErrors.cardholderName}</p>
                  )}
                </div>

                <div className="sm:col-span-12">
                  <div className="flex items-center justify-between mb-1.5">
                    <label htmlFor="card-number" className="block text-sm font-medium text-[#141517]">
                      Card number
                    </label>
                    {detectedBrand !== 'Unknown' && (
                      <span className="text-xs font-medium text-[#195338]">{detectedBrand}</span>
                    )}
                  </div>
                  <input
                    id="card-number"
                    type="text"
                    inputMode="numeric"
                    required
                    autoComplete="cc-number"
                    value={cardNumber}
                    onChange={(e) => setCardNumber(formatCardNumberInput(e.target.value))}
                    placeholder="4242 4242 4242 4242"
                    aria-invalid={Boolean(fieldErrors.cardNumber)}
                    className={`w-full px-3.5 py-2.5 text-sm tabular-nums bg-white border focus:outline-none ${
                      fieldErrors.cardNumber
                        ? 'border-[#B91C1C]'
                        : 'border-[#D4D4CE] focus:border-[#195338]'
                    }`}
                  />
                  {fieldErrors.cardNumber && (
                    <p className="mt-1 text-xs text-[#B91C1C]">{fieldErrors.cardNumber}</p>
                  )}
                </div>

                <div className="sm:col-span-4">
                  <label htmlFor="card-expiry" className="block text-sm font-medium text-[#141517] mb-1.5">
                    Expiry (MM/YY)
                  </label>
                  <input
                    id="card-expiry"
                    type="text"
                    inputMode="numeric"
                    required
                    autoComplete="cc-exp"
                    value={cardExpiry}
                    onChange={(e) => setCardExpiry(e.target.value.slice(0, 7))}
                    placeholder="09/29"
                    aria-invalid={Boolean(fieldErrors.cardExpiry)}
                    className={`w-full px-3.5 py-2.5 text-sm tabular-nums bg-white border focus:outline-none ${
                      fieldErrors.cardExpiry
                        ? 'border-[#B91C1C]'
                        : 'border-[#D4D4CE] focus:border-[#195338]'
                    }`}
                  />
                  {fieldErrors.cardExpiry && (
                    <p className="mt-1 text-xs text-[#B91C1C]">{fieldErrors.cardExpiry}</p>
                  )}
                </div>

                <div className="sm:col-span-4">
                  <label htmlFor="card-cvc" className="block text-sm font-medium text-[#141517] mb-1.5">
                    Security code
                  </label>
                  <input
                    id="card-cvc"
                    type="password"
                    inputMode="numeric"
                    required
                    autoComplete="cc-csc"
                    maxLength={4}
                    value={cardCvc}
                    onChange={(e) => setCardCvc(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    placeholder="424"
                    aria-invalid={Boolean(fieldErrors.cardCvc)}
                    className={`w-full px-3.5 py-2.5 text-sm tabular-nums bg-white border focus:outline-none ${
                      fieldErrors.cardCvc
                        ? 'border-[#B91C1C]'
                        : 'border-[#D4D4CE] focus:border-[#195338]'
                    }`}
                  />
                  {fieldErrors.cardCvc && (
                    <p className="mt-1 text-xs text-[#B91C1C]">{fieldErrors.cardCvc}</p>
                  )}
                </div>

                <div className="sm:col-span-4">
                  <label htmlFor="postal-code" className="block text-sm font-medium text-[#141517] mb-1.5">
                    ZIP / Postal code
                  </label>
                  <input
                    id="postal-code"
                    type="text"
                    required
                    autoComplete="postal-code"
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value.slice(0, 16))}
                    placeholder="60614"
                    aria-invalid={Boolean(fieldErrors.postalCode)}
                    className={`w-full px-3.5 py-2.5 text-sm tabular-nums bg-white border focus:outline-none ${
                      fieldErrors.postalCode
                        ? 'border-[#B91C1C]'
                        : 'border-[#D4D4CE] focus:border-[#195338]'
                    }`}
                  />
                  {fieldErrors.postalCode && (
                    <p className="mt-1 text-xs text-[#B91C1C]">{fieldErrors.postalCode}</p>
                  )}
                </div>
              </div>
            </section>
          </div>

          {/* Right Column: Sticky Order Summary */}
          <aside className="lg:col-span-5 lg:sticky lg:top-24 bg-white border border-[#141517] p-6 sm:p-8">
            <h2 className="font-display text-2xl font-bold tracking-tight text-[#141517] pb-4 border-b border-[#E2E2DE]">
              Order summary
            </h2>

            <div className="mt-5 space-y-3 text-sm">
              <div className="flex items-baseline justify-between gap-4">
                <span className="font-semibold text-[#141517]">{selectedPlan.name}</span>
                <span className="font-semibold text-[#141517] tabular-nums">
                  {formatCurrencyCents(pricing.subtotalCents)}
                </span>
              </div>
              <p className="text-xs text-[#52565E]">
                {cadence === 'annual'
                  ? `Annual billing (${formatCurrencyCents(pricing.monthlyEquivalentCents)}/mo equivalent)`
                  : 'Recurring monthly billing'}
              </p>

              {pricing.annualSavingsCents > 0 && (
                <div className="flex items-baseline justify-between text-xs text-[#195338] pt-1">
                  <span>Annual 15% discount applied</span>
                  <span className="tabular-nums font-medium">
                    Saved {formatCurrencyCents(pricing.annualSavingsCents)}
                  </span>
                </div>
              )}

              <div className="flex items-baseline justify-between text-sm text-[#52565E] pt-2 border-t border-[#EFEFED]">
                <span>Enrollment &amp; keycard fee</span>
                <span className="tabular-nums text-[#141517]">$0</span>
              </div>
              <div className="flex items-baseline justify-between text-sm text-[#52565E]">
                <span>45-min coach onboarding</span>
                <span className="text-[#141517]">Included</span>
              </div>
            </div>

            <div className="mt-6 pt-5 border-t border-[#141517] flex items-baseline justify-between">
              <span className="text-base font-semibold text-[#141517]">Due today</span>
              <span className="font-display text-4xl font-bold text-[#141517] tabular-nums">
                {formatCurrencyCents(pricing.totalCents)}
              </span>
            </div>

            <p className="mt-2 text-xs text-[#52565E] tabular-nums">
              Next renewal on {previewNextBilling}. Cancel or pause anytime in your Member Portal with 7 days notice.
            </p>

            <button
              type="submit"
              disabled={submitting}
              className="mt-6 w-full px-5 py-3.5 text-sm font-medium text-white bg-[#195338] hover:bg-[#123F2A] rounded-sm transition-colors disabled:opacity-60"
            >
              {submitting
                ? 'Verifying & activating membership...'
                : `Pay ${formatCurrencyCents(pricing.totalCents)} & activate`}
            </button>

            <ul className="mt-6 pt-5 border-t border-[#E2E2DE] space-y-2 text-xs text-[#52565E]">
              {selectedPlan.inclusions.slice(0, 3).map((item) => (
                <li key={item} className="pl-4 relative before:content-['—'] before:absolute before:left-0 before:text-[#195338]">
                  {item}
                </li>
              ))}
            </ul>
          </aside>
        </form>
      </div>
    </section>
  );
}

'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { CreditCard, Lock, LogOut, Printer, Trash2, X } from 'lucide-react';
import {
  BillingCadence,
  BillingInvoiceData,
  MEMBERSHIP_PLANS,
  PlanId,
  WorkoutLogEntry,
} from '@/lib/gym-data';
import {
  calculatePlanPricing,
  detectCardBrand,
  formatCardNumberInput,
  formatCurrencyCents,
} from '@/lib/billing';
import {
  computeExercisePrs,
  computeMonthlySummary,
  estimateOneRepMax,
  getExerciseHistory,
} from '@/lib/progress';
import { useMember } from './MemberProvider';
import { ProgressChart } from './ProgressChart';

type PortalTab = 'progress' | 'billing' | 'classes';

const QUICK_EXERCISES = [
  'Back Squat',
  'Trap Bar Deadlift',
  'Barbell Bench Press',
  'Overhead Press',
  'Front Squat',
  '5000m RowErg',
];

export function MemberPortal() {
  const {
    mode,
    authLoading,
    authError,
    profile,
    invoices,
    workouts,
    bookings,
    signInWithGoogle,
    enterDemoPortal,
    signOut,
    cancelBooking,
    updatePaymentMethodOnFile,
    updateMembershipPlan,
    updateMembershipStatus,
    updateMemberDetails,
    addWorkoutLog,
    deleteWorkoutLog,
  } = useMember();

  const [activeTab, setActiveTab] = useState<PortalTab>('progress');

  // Progress tracking state
  const [selectedLift, setSelectedLift] = useState<string>('Back Squat');
  const [logFilter, setLogFilter] = useState<'all' | WorkoutLogEntry['category']>('all');
  const [logSearch, setLogSearch] = useState('');

  // New workout form state
  const [exercise, setExercise] = useState('Back Squat');
  const [category, setCategory] = useState<WorkoutLogEntry['category']>('strength');
  const [weightLbs, setWeightLbs] = useState('');
  const [reps, setReps] = useState('5');
  const [sets, setSets] = useState('3');
  const [durationMinutes, setDurationMinutes] = useState('50');
  const [rpe, setRpe] = useState('8');
  const [loggedDate, setLoggedDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState('');
  const [workoutFormError, setWorkoutFormError] = useState<string | null>(null);
  const [workoutNotice, setWorkoutNotice] = useState<string | null>(null);
  const [savingWorkout, setSavingWorkout] = useState(false);

  // Billing management state
  const [billingNotice, setBillingNotice] = useState<string | null>(null);
  const [showCardForm, setShowCardForm] = useState(false);
  const [cardholderName, setCardholderName] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvc, setCardCvc] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [cardErrors, setCardErrors] = useState<Record<string, string>>({});
  const [updatingCard, setUpdatingCard] = useState(false);

  const [showPlanSwitcher, setShowPlanSwitcher] = useState(false);
  const [switchPlanId, setSwitchPlanId] = useState<PlanId>('all-access');
  const [switchCadence, setSwitchCadence] = useState<BillingCadence>('monthly');
  const [selectedInvoice, setSelectedInvoice] = useState<BillingInvoiceData | null>(null);

  // Member contact & emergency info editor state
  const [showProfileEditor, setShowProfileEditor] = useState(false);
  const [editFullName, setEditFullName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editEmergencyContact, setEditEmergencyContact] = useState('');
  const [profileError, setProfileError] = useState<string | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);

  const prs = useMemo(() => computeExercisePrs(workouts), [workouts]);
  const monthlySummary = useMemo(() => computeMonthlySummary(workouts), [workouts]);

  const availableChartLifts = useMemo(() => {
    const names = prs.map((p) => p.exercise);
    return names.length > 0 ? names : ['Back Squat'];
  }, [prs]);

  const effectiveChartLift = availableChartLifts.includes(selectedLift)
    ? selectedLift
    : availableChartLifts[0];

  const chartPoints = useMemo(
    () => getExerciseHistory(workouts, effectiveChartLift),
    [workouts, effectiveChartLift]
  );

  const filteredWorkouts = useMemo(() => {
    return workouts.filter((w) => {
      if (logFilter !== 'all' && w.category !== logFilter) {
        return false;
      }
      if (logSearch.trim()) {
        const needle = logSearch.trim().toLowerCase();
        return (
          w.exercise.toLowerCase().includes(needle) ||
          w.notes.toLowerCase().includes(needle)
        );
      }
      return true;
    });
  }, [workouts, logFilter, logSearch]);

  const activePlan = useMemo(
    () => MEMBERSHIP_PLANS.find((p) => p.id === profile?.planId) ?? MEMBERSHIP_PLANS[1],
    [profile?.planId]
  );

  const currentPricing = useMemo(
    () =>
      calculatePlanPricing(
        profile?.planId ?? 'all-access',
        profile?.billingCadence ?? 'monthly'
      ),
    [profile?.planId, profile?.billingCadence]
  );

  const confirmedBookings = useMemo(
    () => bookings.filter((b) => b.status === 'confirmed'),
    [bookings]
  );

  const pastBookings = useMemo(
    () => bookings.filter((b) => b.status === 'cancelled'),
    [bookings]
  );

  async function handleLogWorkout(e: React.FormEvent) {
    e.preventDefault();
    setWorkoutFormError(null);
    setWorkoutNotice(null);

    if (exercise.trim().length < 2) {
      setWorkoutFormError('Enter an exercise or session name (at least 2 characters).');
      return;
    }

    const numericWeight = Number(weightLbs === '' ? 0 : weightLbs);
    const numericReps = Number(reps);
    const numericSets = Number(sets);
    const numericDuration = Number(durationMinutes);
    const numericRpe = Number(rpe);

    if (category === 'strength' && (Number.isNaN(numericWeight) || numericWeight <= 0)) {
      setWorkoutFormError('Enter a valid load in lbs for strength sets.');
      return;
    }
    if (Number.isNaN(numericSets) || numericSets < 1) {
      setWorkoutFormError('Sets must be at least 1.');
      return;
    }

    setSavingWorkout(true);
    try {
      await addWorkoutLog({
        exercise: exercise.trim(),
        category,
        weightLbs: Number.isNaN(numericWeight) ? 0 : numericWeight,
        reps: Number.isNaN(numericReps) ? 0 : numericReps,
        sets: numericSets,
        durationMinutes: Number.isNaN(numericDuration) ? 0 : numericDuration,
        rpe: Number.isNaN(numericRpe) ? 7 : numericRpe,
        notes,
        loggedDate,
      });

      setSelectedLift(exercise.trim());
      setWeightLbs('');
      setNotes('');
      setWorkoutNotice(
        `Logged ${exercise.trim()} (${numericWeight > 0 ? `${numericWeight} lbs × ${numericReps} × ${numericSets}` : `${numericDuration} min`}).`
      );
    } finally {
      setSavingWorkout(false);
    }
  }

  async function handleUpdateCard(e: React.FormEvent) {
    e.preventDefault();
    setCardErrors({});
    setBillingNotice(null);
    setUpdatingCard(true);

    try {
      const response = await fetch('/api/payments/method', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cardholderName,
          cardNumber,
          cardExpiry,
          cardCvc,
          postalCode,
        }),
      });
      const data = await response.json();
      if (!response.ok || !data.ok) {
        if (data.fieldErrors) {
          setCardErrors(data.fieldErrors);
        } else {
          setCardErrors({ form: data.error || 'Could not validate card details.' });
        }
        return;
      }

      await updatePaymentMethodOnFile({
        cardBrand: data.cardBrand,
        cardLast4: data.cardLast4,
        cardExp: data.cardExp,
        paymentTokenId: data.paymentTokenId,
      });

      setCardNumber('');
      setCardCvc('');
      setCardExpiry('');
      setShowCardForm(false);
      setBillingNotice(
        `Updated default payment method to ${data.cardBrand} ending in ${data.cardLast4} (Exp ${data.cardExp}).`
      );
    } catch {
      setCardErrors({ form: 'Network error updating payment card.' });
    } finally {
      setUpdatingCard(false);
    }
  }

  async function handleSavePlanSwitch(e: React.FormEvent) {
    e.preventDefault();
    await updateMembershipPlan(switchPlanId, switchCadence);
    const planLabel = MEMBERSHIP_PLANS.find((p) => p.id === switchPlanId)?.name ?? switchPlanId;
    setShowPlanSwitcher(false);
    setBillingNotice(`Membership updated to ${planLabel} (${switchCadence} billing).`);
  }

  async function handleSaveProfileDetails(e: React.FormEvent) {
    e.preventDefault();
    setProfileError(null);
    setBillingNotice(null);

    const trimmedName = editFullName.trim();
    if (trimmedName.length < 2) {
      setProfileError('Enter your full name (at least 2 characters).');
      return;
    }

    setSavingProfile(true);
    try {
      await updateMemberDetails({
        fullName: trimmedName,
        phone: editPhone.trim(),
        emergencyContact: editEmergencyContact.trim(),
      });
      setShowProfileEditor(false);
      setBillingNotice('Updated member contact and emergency details.');
    } finally {
      setSavingProfile(false);
    }
  }

  if (authLoading) {
    return (
      <section className="py-16 bg-[#F7F7F5]">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
          <div className="bg-white border border-[#E2E2DE] p-10 space-y-4">
            <div className="h-8 w-56 bg-[#EFEFED]" />
            <div className="h-4 w-80 bg-[#EFEFED]" />
          </div>
        </div>
      </section>
    );
  }

  // Signed-Out Gate
  if (mode === 'signed-out' || !profile) {
    return (
      <section className="py-12 sm:py-20 bg-[#F7F7F5]">
        <div className="max-w-[1000px] mx-auto px-5 sm:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
            <div className="lg:col-span-6 space-y-5">
              <p className="text-sm font-medium text-[#195338]">Member Portal</p>
              <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-[#141517] leading-[1.04] text-balance">
                Manage monthly billing, class spots, and strength logs
              </h1>
              <p className="text-base text-[#52565E] leading-relaxed">
                Sign in with your Google account to sync your workout logs, personal records, class bookings, and payment receipts across devices.
              </p>

              <ul className="pt-4 border-t border-[#E2E2DE] space-y-2.5 text-sm text-[#2C2F35]">
                <li className="pl-4 relative before:content-['—'] before:absolute before:left-0 before:text-[#195338]">
                  View or print monthly invoices and update your card on file
                </li>
                <li className="pl-4 relative before:content-['—'] before:absolute before:left-0 before:text-[#195338]">
                  Pause, resume, or switch plans anytime without calling the desk
                </li>
                <li className="pl-4 relative before:content-['—'] before:absolute before:left-0 before:text-[#195338]">
                  Track working sets, estimated 1RM trends, and 30-day volume
                </li>
              </ul>
            </div>

            <div className="lg:col-span-6 bg-white border border-[#E2E2DE] p-7 sm:p-10 space-y-6">
              <div>
                <h2 className="font-display text-3xl font-bold tracking-tight text-[#141517]">
                  Sign in to DFC Gym
                </h2>
                <p className="mt-1.5 text-sm text-[#52565E]">
                  Use the Google account connected to your membership.
                </p>
              </div>

              {authError && (
                <p role="alert" className="text-sm text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] px-4 py-3">
                  {authError}
                </p>
              )}

              <div className="space-y-3">
                <button
                  type="button"
                  onClick={() => void signInWithGoogle()}
                  className="w-full px-5 py-3 text-sm font-medium text-white bg-[#195338] hover:bg-[#123F2A] rounded-sm transition-colors"
                >
                  Continue with Google
                </button>

                <div className="relative py-2 flex items-center gap-3 text-xs text-[#52565E]">
                  <span className="h-px flex-1 bg-[#E2E2DE]" />
                  <span>or preview with sample member data</span>
                  <span className="h-px flex-1 bg-[#E2E2DE]" />
                </div>

                <button
                  type="button"
                  onClick={enterDemoPortal}
                  className="w-full px-5 py-3 text-sm font-medium text-[#141517] bg-[#F7F7F5] border border-[#141517] hover:bg-[#141517] hover:text-white rounded-sm transition-colors"
                >
                  Open Demo Member Portal (Alex Rivera)
                </button>
              </div>

              <p className="pt-4 border-t border-[#E2E2DE] text-xs text-[#52565E]">
                New to DFC Gym?{' '}
                <Link href="/join" className="font-medium text-[#141517] underline underline-offset-4 hover:text-[#195338]">
                  Start a month-to-month membership
                </Link>
              </p>
            </div>
          </div>
        </div>
      </section>
    );
  }

  const statusText =
    profile.status === 'active'
      ? 'Active'
      : profile.status === 'paused'
      ? 'Paused'
      : 'Cancelled';

  const statusClass =
    profile.status === 'active'
      ? 'text-[#195338]'
      : profile.status === 'paused'
      ? 'text-[#B45309]'
      : 'text-[#B91C1C]';

  return (
    <section className="py-10 sm:py-14 bg-[#F7F7F5]">
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
        {/* Portal Header */}
        <div className="pb-6 border-b border-[#E2E2DE] flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#52565E]">
              Member Portal
              <span aria-hidden="true"> · </span>
              {mode === 'demo' ? 'Demo Member Session' : 'Synced to Firebase'}
            </p>
            <h1 className="mt-1 font-display text-4xl font-bold tracking-tight text-[#141517]">
              {profile.fullName}
            </h1>
            <p className="mt-1 text-sm text-[#52565E]">
              {activePlan.name} ({profile.billingCadence})
              <span aria-hidden="true"> · </span>
              <span className={`font-semibold ${statusClass}`}>{statusText}</span>
              <span aria-hidden="true"> · </span>
              <span className="tabular-nums">Next billing {profile.nextBillingDate}</span>
            </p>
          </div>

          <div className="flex items-center gap-4">
            <Link
              href="/#schedule"
              className="px-4 py-2 text-sm font-medium text-[#141517] bg-white border border-[#D4D4CE] hover:border-[#141517] rounded-sm transition-colors whitespace-nowrap"
            >
              Reserve a class
            </Link>
            <button
              type="button"
              onClick={() => void signOut()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-[#52565E] hover:text-[#141517] transition-colors whitespace-nowrap"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
              Sign out
            </button>
          </div>
        </div>

        {/* Portal Navigation Tabs */}
        <div
          role="tablist"
          aria-label="Member portal sections"
          className="mt-6 flex items-center gap-2 border-b border-[#E2E2DE] overflow-x-auto"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'progress'}
            onClick={() => setActiveTab('progress')}
            className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'progress'
                ? 'border-[#195338] text-[#141517]'
                : 'border-transparent text-[#52565E] hover:text-[#141517]'
            }`}
          >
            Progress Tracking
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'billing'}
            onClick={() => setActiveTab('billing')}
            className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'billing'
                ? 'border-[#195338] text-[#141517]'
                : 'border-transparent text-[#52565E] hover:text-[#141517]'
            }`}
          >
            Monthly Billing ({invoices.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'classes'}
            onClick={() => setActiveTab('classes')}
            className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'classes'
                ? 'border-[#195338] text-[#141517]'
                : 'border-transparent text-[#52565E] hover:text-[#141517]'
            }`}
          >
            My Classes ({confirmedBookings.length})
          </button>
        </div>

        {/* TAB 1: PROGRESS TRACKING */}
        {activeTab === 'progress' && (
          <div className="mt-8 space-y-10">
            {/* 4-column tabular KPI strip */}
            <dl className="grid grid-cols-2 lg:grid-cols-4 border border-[#E2E2DE] bg-white divide-y lg:divide-y-0 lg:divide-x divide-[#E2E2DE]">
              <div className="p-5 sm:p-6 tabular-nums">
                <dt className="text-xs font-medium text-[#52565E]">Sessions (Last 30 Days)</dt>
                <dd className="mt-1.5 font-display text-4xl font-bold text-[#141517]">
                  {monthlySummary.totalSessionsLast30Days}
                </dd>
              </div>
              <div className="p-5 sm:p-6 tabular-nums">
                <dt className="text-xs font-medium text-[#52565E]">Total Volume Lifted</dt>
                <dd className="mt-1.5 font-display text-4xl font-bold text-[#141517]">
                  {monthlySummary.totalVolumeLbsLast30Days.toLocaleString()} lb
                </dd>
              </div>
              <div className="p-5 sm:p-6 tabular-nums">
                <dt className="text-xs font-medium text-[#52565E]">Active Training Time</dt>
                <dd className="mt-1.5 font-display text-4xl font-bold text-[#141517]">
                  {monthlySummary.totalMinutesLast30Days} min
                </dd>
              </div>
              <div className="p-5 sm:p-6 tabular-nums">
                <dt className="text-xs font-medium text-[#52565E]">Average Session RPE</dt>
                <dd className="mt-1.5 font-display text-4xl font-bold text-[#141517]">
                  {monthlySummary.averageRpe > 0 ? `${monthlySummary.averageRpe} / 10` : '—'}
                </dd>
              </div>
            </dl>

            {/* Asymmetric split: Chart + PRs (7 cols) vs Log a Workout Form (5 cols) */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-7 space-y-8">
                {/* Strength Trend Chart */}
                <div className="bg-white border border-[#E2E2DE] p-6 sm:p-7">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-5 border-b border-[#E2E2DE]">
                    <div>
                      <h2 className="font-display text-2xl font-bold tracking-tight text-[#141517]">
                        Estimated 1RM trend
                      </h2>
                      <p className="text-xs text-[#52565E] mt-0.5">
                        Calculated via Epley formula from logged working sets
                      </p>
                    </div>
                    <div>
                      <label htmlFor="chart-lift-select" className="sr-only">
                        Select lift to chart
                      </label>
                      <select
                        id="chart-lift-select"
                        value={effectiveChartLift}
                        onChange={(e) => setSelectedLift(e.target.value)}
                        className="px-3 py-1.5 text-sm bg-[#F7F7F5] border border-[#D4D4CE] text-[#141517] focus:outline-none focus:border-[#195338]"
                      >
                        {availableChartLifts.map((lift) => (
                          <option key={lift} value={lift}>
                            {lift}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="mt-5">
                    <ProgressChart exerciseName={effectiveChartLift} points={chartPoints} />
                  </div>
                </div>

                {/* Personal Records Table */}
                <div className="bg-white border border-[#E2E2DE] p-6 sm:p-7">
                  <h2 className="font-display text-2xl font-bold tracking-tight text-[#141517] pb-4 border-b border-[#E2E2DE]">
                    Personal records
                  </h2>
                  {prs.length === 0 ? (
                    <p className="py-8 text-sm text-[#52565E]">
                      No weighted lifts logged yet. Record your first strength session on the right to track personal records.
                    </p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-sm">
                        <thead>
                          <tr className="border-b border-[#E2E2DE] text-xs text-[#52565E]">
                            <th className="py-3 pr-4 font-medium">Exercise</th>
                            <th className="py-3 px-3 font-medium text-right">Best Set</th>
                            <th className="py-3 px-3 font-medium text-right">Est. 1RM</th>
                            <th className="py-3 pl-3 font-medium text-right">Date</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#EFEFED]">
                          {prs.map((pr) => (
                            <tr key={pr.exercise}>
                              <td className="py-3 pr-4 font-medium text-[#141517]">
                                <button
                                  type="button"
                                  onClick={() => setSelectedLift(pr.exercise)}
                                  className="hover:text-[#195338] underline-offset-4 hover:underline text-left"
                                >
                                  {pr.exercise}
                                </button>
                              </td>
                              <td className="py-3 px-3 text-right tabular-nums text-[#2C2F35]">
                                {pr.bestWeightLbs} lb × {pr.bestReps}
                              </td>
                              <td className="py-3 px-3 text-right tabular-nums font-semibold text-[#195338]">
                                {pr.estimatedOneRepMax} lb
                              </td>
                              <td className="py-3 pl-3 text-right tabular-nums text-[#52565E]">
                                {pr.loggedDate}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>

              {/* Log Workout Form */}
              <div className="lg:col-span-5 bg-white border border-[#E2E2DE] p-6 sm:p-7">
                <h2 className="font-display text-2xl font-bold tracking-tight text-[#141517] pb-4 border-b border-[#E2E2DE]">
                  Log a training session
                </h2>

                {workoutNotice && (
                  <p
                    role="status"
                    aria-live="polite"
                    className="mt-4 text-sm text-[#195338] bg-[#F7F7F5] border border-[#195338] px-3.5 py-2.5"
                  >
                    {workoutNotice}
                  </p>
                )}

                {workoutFormError && (
                  <p
                    role="alert"
                    className="mt-4 text-sm text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] px-3.5 py-2.5"
                  >
                    {workoutFormError}
                  </p>
                )}

                <form onSubmit={handleLogWorkout} className="mt-5 space-y-4" noValidate>
                  <div>
                    <label htmlFor="log-exercise" className="block text-sm font-medium text-[#141517] mb-1">
                      Exercise or session
                    </label>
                    <input
                      id="log-exercise"
                      type="text"
                      list="dfc-exercise-presets"
                      required
                      value={exercise}
                      onChange={(e) => setExercise(e.target.value)}
                      placeholder="Back Squat"
                      className="w-full px-3.5 py-2 text-sm bg-white border border-[#D4D4CE] focus:outline-none focus:border-[#195338]"
                    />
                    <datalist id="dfc-exercise-presets">
                      {QUICK_EXERCISES.map((ex) => (
                        <option key={ex} value={ex} />
                      ))}
                    </datalist>
                  </div>

                  <div className="grid grid-cols-2 gap-3.5">
                    <div>
                      <label htmlFor="log-category" className="block text-sm font-medium text-[#141517] mb-1">
                        Category
                      </label>
                      <select
                        id="log-category"
                        value={category}
                        onChange={(e) => setCategory(e.target.value as WorkoutLogEntry['category'])}
                        className="w-full px-3 py-2 text-sm bg-white border border-[#D4D4CE] focus:outline-none focus:border-[#195338]"
                      >
                        <option value="strength">Strength</option>
                        <option value="conditioning">Conditioning</option>
                        <option value="mobility">Mobility</option>
                        <option value="boxing">Boxing</option>
                      </select>
                    </div>
                    <div>
                      <label htmlFor="log-date" className="block text-sm font-medium text-[#141517] mb-1">
                        Date
                      </label>
                      <input
                        id="log-date"
                        type="date"
                        required
                        value={loggedDate}
                        onChange={(e) => setLoggedDate(e.target.value)}
                        className="w-full px-3 py-2 text-sm tabular-nums bg-white border border-[#D4D4CE] focus:outline-none focus:border-[#195338]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label htmlFor="log-weight" className="block text-sm font-medium text-[#141517] mb-1">
                        Weight (lb)
                      </label>
                      <input
                        id="log-weight"
                        type="number"
                        min={0}
                        max={2000}
                        value={weightLbs}
                        onChange={(e) => setWeightLbs(e.target.value)}
                        placeholder="235"
                        className="w-full px-3 py-2 text-sm tabular-nums bg-white border border-[#D4D4CE] focus:outline-none focus:border-[#195338]"
                      />
                    </div>
                    <div>
                      <label htmlFor="log-reps" className="block text-sm font-medium text-[#141517] mb-1">
                        Reps
                      </label>
                      <input
                        id="log-reps"
                        type="number"
                        min={0}
                        max={500}
                        value={reps}
                        onChange={(e) => setReps(e.target.value)}
                        className="w-full px-3 py-2 text-sm tabular-nums bg-white border border-[#D4D4CE] focus:outline-none focus:border-[#195338]"
                      />
                    </div>
                    <div>
                      <label htmlFor="log-sets" className="block text-sm font-medium text-[#141517] mb-1">
                        Sets
                      </label>
                      <input
                        id="log-sets"
                        type="number"
                        min={1}
                        max={50}
                        value={sets}
                        onChange={(e) => setSets(e.target.value)}
                        className="w-full px-3 py-2 text-sm tabular-nums bg-white border border-[#D4D4CE] focus:outline-none focus:border-[#195338]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3.5">
                    <div>
                      <label htmlFor="log-duration" className="block text-sm font-medium text-[#141517] mb-1">
                        Duration (min)
                      </label>
                      <input
                        id="log-duration"
                        type="number"
                        min={0}
                        max={360}
                        value={durationMinutes}
                        onChange={(e) => setDurationMinutes(e.target.value)}
                        className="w-full px-3 py-2 text-sm tabular-nums bg-white border border-[#D4D4CE] focus:outline-none focus:border-[#195338]"
                      />
                    </div>
                    <div>
                      <label htmlFor="log-rpe" className="block text-sm font-medium text-[#141517] mb-1">
                        Effort RPE (1–10)
                      </label>
                      <input
                        id="log-rpe"
                        type="number"
                        step="0.5"
                        min={1}
                        max={10}
                        value={rpe}
                        onChange={(e) => setRpe(e.target.value)}
                        className="w-full px-3 py-2 text-sm tabular-nums bg-white border border-[#D4D4CE] focus:outline-none focus:border-[#195338]"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="log-notes" className="block text-sm font-medium text-[#141517] mb-1">
                      Session notes (optional)
                    </label>
                    <textarea
                      id="log-notes"
                      rows={2}
                      maxLength={300}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Bar speed stayed consistent; move up 5 lb next Monday."
                      className="w-full px-3.5 py-2 text-sm bg-white border border-[#D4D4CE] focus:outline-none focus:border-[#195338]"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={savingWorkout}
                    className="w-full px-5 py-3 text-sm font-medium text-white bg-[#195338] hover:bg-[#123F2A] rounded-sm transition-colors disabled:opacity-60"
                  >
                    {savingWorkout ? 'Saving session...' : 'Save workout entry'}
                  </button>
                </form>
              </div>
            </div>

            {/* Workout History Table */}
            <div className="bg-white border border-[#E2E2DE] p-6 sm:p-7">
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-5 border-b border-[#E2E2DE]">
                <h2 className="font-display text-2xl font-bold tracking-tight text-[#141517]">
                  Workout log history
                </h2>
                <div className="flex flex-wrap items-center gap-3">
                  <label htmlFor="workout-search" className="sr-only">
                    Search workout history
                  </label>
                  <input
                    id="workout-search"
                    type="search"
                    value={logSearch}
                    onChange={(e) => setLogSearch(e.target.value)}
                    placeholder="Search exercise or notes..."
                    className="px-3 py-1.5 text-sm bg-[#F7F7F5] border border-[#D4D4CE] focus:outline-none focus:border-[#195338]"
                  />
                  <div className="flex items-center gap-1 bg-[#F7F7F5] p-1 border border-[#E2E2DE]">
                    {(['all', 'strength', 'conditioning', 'mobility', 'boxing'] as const).map(
                      (cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setLogFilter(cat)}
                          aria-pressed={logFilter === cat}
                          className={`px-2.5 py-1 text-xs font-medium capitalize transition-colors ${
                            logFilter === cat
                              ? 'bg-[#141517] text-white'
                              : 'text-[#52565E] hover:text-[#141517]'
                          }`}
                        >
                          {cat}
                        </button>
                      )
                    )}
                  </div>
                </div>
              </div>

              {filteredWorkouts.length === 0 ? (
                <p className="py-10 text-center text-sm text-[#52565E]">
                  No workout entries match your filter.
                </p>
              ) : (
                <div className="overflow-x-auto" data-testid="workout-history-table">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-[#E2E2DE] text-xs text-[#52565E]">
                        <th className="py-3 pr-4 font-medium">Date</th>
                        <th className="py-3 px-3 font-medium">Exercise</th>
                        <th className="py-3 px-3 font-medium text-right">Load / Work</th>
                        <th className="py-3 px-3 font-medium text-right">Est. 1RM</th>
                        <th className="py-3 px-3 font-medium text-right">RPE</th>
                        <th className="py-3 px-3 font-medium">Notes</th>
                        <th className="py-3 pl-3 font-medium text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EFEFED]">
                      {filteredWorkouts.map((entry) => {
                        const e1rm = estimateOneRepMax(entry.weightLbs, entry.reps);
                        return (
                          <tr key={entry.id}>
                            <td className="py-3.5 pr-4 tabular-nums text-[#52565E] whitespace-nowrap">
                              {entry.loggedDate}
                            </td>
                            <td className="py-3.5 px-3">
                              <span className="font-medium text-[#141517] block">
                                {entry.exercise}
                              </span>
                              <span className="text-xs text-[#52565E] capitalize">
                                {entry.category} · {entry.durationMinutes} min
                              </span>
                            </td>
                            <td className="py-3.5 px-3 text-right tabular-nums text-[#2C2F35] whitespace-nowrap">
                              {entry.weightLbs > 0
                                ? `${entry.weightLbs} lb × ${entry.reps} × ${entry.sets}`
                                : `${entry.sets} × ${entry.durationMinutes} min`}
                            </td>
                            <td className="py-3.5 px-3 text-right tabular-nums font-medium text-[#195338] whitespace-nowrap">
                              {e1rm > 0 ? `${e1rm} lb` : '—'}
                            </td>
                            <td className="py-3.5 px-3 text-right tabular-nums text-[#52565E]">
                              {entry.rpe}
                            </td>
                            <td className="py-3.5 px-3 text-xs text-[#52565E] max-w-[260px]">
                              {entry.notes || '—'}
                            </td>
                            <td className="py-3.5 pl-3 text-right">
                              <button
                                type="button"
                                onClick={() => void deleteWorkoutLog(entry.id)}
                                aria-label={`Delete ${entry.exercise} logged on ${entry.loggedDate}`}
                                className="inline-flex items-center justify-center w-9 h-9 text-[#52565E] hover:text-[#B91C1C] transition-colors"
                              >
                                <Trash2 className="w-4 h-4" aria-hidden="true" />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: MONTHLY BILLING & PLAN MANAGEMENT */}
        {activeTab === 'billing' && (
          <div className="mt-8 space-y-8">
            {billingNotice && (
              <div
                role="status"
                aria-live="polite"
                className="px-5 py-3.5 bg-white border border-[#195338] text-sm text-[#141517]"
              >
                {billingNotice}
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Active Plan & Status Card */}
              <div className="lg:col-span-7 bg-white border border-[#E2E2DE] p-6 sm:p-8 space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 pb-5 border-b border-[#E2E2DE]">
                  <div>
                    <p className="text-xs font-medium text-[#52565E]">Current Membership</p>
                    <h2 className="mt-1 font-display text-3xl font-bold tracking-tight text-[#141517]">
                      {activePlan.name}
                    </h2>
                    <p className="mt-1 text-sm text-[#52565E] tabular-nums">
                      {formatCurrencyCents(currentPricing.totalCents)} /{' '}
                      {profile.billingCadence === 'annual' ? 'year' : 'month'}
                      <span aria-hidden="true"> · </span>
                      <span className={`font-semibold ${statusClass}`}>{statusText}</span>
                    </p>
                  </div>
                  <div className="text-sm tabular-nums text-[#52565E]">
                    <span className="block text-xs">Next billing date</span>
                    <span className="font-semibold text-[#141517]">{profile.nextBillingDate}</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setSwitchPlanId(profile.planId);
                      setSwitchCadence(profile.billingCadence);
                      setShowPlanSwitcher((prev) => !prev);
                    }}
                    className="px-4 py-2 text-sm font-medium text-white bg-[#141517] hover:bg-[#195338] rounded-sm transition-colors"
                  >
                    {showPlanSwitcher ? 'Close plan options' : 'Change plan or cadence'}
                  </button>

                  {profile.status === 'active' ? (
                    <button
                      type="button"
                      onClick={async () => {
                        await updateMembershipStatus('paused');
                        setBillingNotice(
                          'Membership paused. No charges will run while paused; resume anytime.'
                        );
                      }}
                      className="px-4 py-2 text-sm font-medium text-[#141517] border border-[#D4D4CE] hover:border-[#141517] rounded-sm transition-colors"
                    >
                      Pause membership
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={async () => {
                        await updateMembershipStatus('active');
                        setBillingNotice('Membership reactivated for the current billing cycle.');
                      }}
                      className="px-4 py-2 text-sm font-medium text-white bg-[#195338] hover:bg-[#123F2A] rounded-sm transition-colors"
                    >
                      Resume membership
                    </button>
                  )}

                  {profile.status !== 'cancelled' && (
                    <button
                      type="button"
                      onClick={async () => {
                        await updateMembershipStatus('cancelled');
                        setBillingNotice(
                          'Cancellation scheduled. Your access remains active through the end of this billing period.'
                        );
                      }}
                      className="px-4 py-2 text-sm font-medium text-[#B91C1C] hover:underline underline-offset-4"
                    >
                      Cancel membership
                    </button>
                  )}
                </div>

                {showPlanSwitcher && (
                  <form
                    onSubmit={handleSavePlanSwitch}
                    className="pt-5 border-t border-[#E2E2DE] space-y-4"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label htmlFor="switch-plan" className="block text-sm font-medium text-[#141517] mb-1">
                          Select tier
                        </label>
                        <select
                          id="switch-plan"
                          value={switchPlanId}
                          onChange={(e) => setSwitchPlanId(e.target.value as PlanId)}
                          className="w-full px-3.5 py-2 text-sm bg-white border border-[#D4D4CE]"
                        >
                          {MEMBERSHIP_PLANS.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name} ({formatCurrencyCents(p.monthlyCents)}/mo)
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label htmlFor="switch-cadence" className="block text-sm font-medium text-[#141517] mb-1">
                          Billing interval
                        </label>
                        <select
                          id="switch-cadence"
                          value={switchCadence}
                          onChange={(e) => setSwitchCadence(e.target.value as BillingCadence)}
                          className="w-full px-3.5 py-2 text-sm bg-white border border-[#D4D4CE]"
                        >
                          <option value="monthly">Monthly</option>
                          <option value="annual">Annual (Save 15%)</option>
                        </select>
                      </div>
                    </div>
                    <button
                      type="submit"
                      className="px-5 py-2.5 text-sm font-medium text-white bg-[#195338] hover:bg-[#123F2A] rounded-sm transition-colors"
                    >
                      Save membership change
                    </button>
                  </form>
                )}
              </div>

              {/* Payment Method on File */}
              <div className="lg:col-span-5 bg-white border border-[#E2E2DE] p-6 sm:p-8 space-y-5">
                <div className="flex items-center justify-between pb-4 border-b border-[#E2E2DE]">
                  <h2 className="font-display text-2xl font-bold tracking-tight text-[#141517]">
                    Payment method
                  </h2>
                  <span className="inline-flex items-center gap-1 text-xs text-[#195338] font-medium">
                    <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                    Tokenized
                  </span>
                </div>

                {profile.paymentCardLast4 ? (
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3">
                      <CreditCard className="w-5 h-5 text-[#52565E] mt-0.5 shrink-0" aria-hidden="true" />
                      <div className="text-sm">
                        <p className="font-semibold text-[#141517] tabular-nums">
                          {profile.paymentCardBrand} ending in {profile.paymentCardLast4}
                        </p>
                        <p className="text-xs text-[#52565E] tabular-nums mt-0.5">
                          Expires {profile.paymentCardExp} · Auto-pay enabled
                        </p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-[#52565E]">
                    No card saved yet. Add a card below or complete signup at{' '}
                    <Link href="/join" className="underline text-[#141517]">
                      Join DFC
                    </Link>
                    .
                  </p>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setShowCardForm((prev) => !prev);
                    setCardErrors({});
                  }}
                  className="px-4 py-2 text-sm font-medium text-[#141517] border border-[#141517] hover:bg-[#141517] hover:text-white rounded-sm transition-colors"
                >
                  {showCardForm ? 'Cancel card update' : 'Update payment card'}
                </button>

                {showCardForm && (
                  <form
                    onSubmit={handleUpdateCard}
                    noValidate
                    className="pt-5 border-t border-[#E2E2DE] space-y-3.5"
                  >
                    {cardErrors.form && (
                      <p role="alert" className="text-xs text-[#B91C1C]">
                        {cardErrors.form}
                      </p>
                    )}
                    <div>
                      <label htmlFor="upd-cardholder" className="block text-xs font-medium text-[#141517] mb-1">
                        Name on card
                      </label>
                      <input
                        id="upd-cardholder"
                        type="text"
                        required
                        value={cardholderName}
                        onChange={(e) => setCardholderName(e.target.value)}
                        placeholder={profile.fullName}
                        className="w-full px-3 py-2 text-sm border border-[#D4D4CE]"
                      />
                      {cardErrors.cardholderName && (
                        <p className="text-xs text-[#B91C1C] mt-1">{cardErrors.cardholderName}</p>
                      )}
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label htmlFor="upd-cardnumber" className="block text-xs font-medium text-[#141517]">
                          New card number
                        </label>
                        {detectCardBrand(cardNumber) !== 'Unknown' && (
                          <span className="text-xs font-medium text-[#195338]">
                            {detectCardBrand(cardNumber)}
                          </span>
                        )}
                      </div>
                      <input
                        id="upd-cardnumber"
                        type="text"
                        inputMode="numeric"
                        required
                        value={cardNumber}
                        onChange={(e) => setCardNumber(formatCardNumberInput(e.target.value))}
                        placeholder="5555 5555 5555 4444"
                        className="w-full px-3 py-2 text-sm tabular-nums border border-[#D4D4CE]"
                      />
                      {cardErrors.cardNumber && (
                        <p className="text-xs text-[#B91C1C] mt-1">{cardErrors.cardNumber}</p>
                      )}
                    </div>

                    <div className="grid grid-cols-3 gap-2.5">
                      <div>
                        <label htmlFor="upd-exp" className="block text-xs font-medium text-[#141517] mb-1">
                          MM/YY
                        </label>
                        <input
                          id="upd-exp"
                          type="text"
                          required
                          value={cardExpiry}
                          onChange={(e) => setCardExpiry(e.target.value.slice(0, 7))}
                          placeholder="08/30"
                          className="w-full px-3 py-2 text-sm tabular-nums border border-[#D4D4CE]"
                        />
                      </div>
                      <div>
                        <label htmlFor="upd-cvc" className="block text-xs font-medium text-[#141517] mb-1">
                          CVC
                        </label>
                        <input
                          id="upd-cvc"
                          type="password"
                          required
                          maxLength={4}
                          value={cardCvc}
                          onChange={(e) => setCardCvc(e.target.value.replace(/\D/g, '').slice(0, 4))}
                          placeholder="424"
                          className="w-full px-3 py-2 text-sm tabular-nums border border-[#D4D4CE]"
                        />
                      </div>
                      <div>
                        <label htmlFor="upd-zip" className="block text-xs font-medium text-[#141517] mb-1">
                          ZIP
                        </label>
                        <input
                          id="upd-zip"
                          type="text"
                          required
                          value={postalCode}
                          onChange={(e) => setPostalCode(e.target.value.slice(0, 16))}
                          placeholder="60614"
                          className="w-full px-3 py-2 text-sm tabular-nums border border-[#D4D4CE]"
                        />
                      </div>
                    </div>
                    {(cardErrors.cardExpiry || cardErrors.cardCvc || cardErrors.postalCode) && (
                      <p className="text-xs text-[#B91C1C]">
                        {cardErrors.cardExpiry || cardErrors.cardCvc || cardErrors.postalCode}
                      </p>
                    )}

                    <button
                      type="submit"
                      disabled={updatingCard}
                      className="w-full px-4 py-2.5 text-sm font-medium text-white bg-[#195338] hover:bg-[#123F2A] rounded-sm transition-colors disabled:opacity-60"
                    >
                      {updatingCard ? 'Tokenizing card...' : 'Save new payment method'}
                    </button>
                  </form>
                )}
              </div>
            </div>

            {/* Monthly Invoice History Ledger */}
            <div className="bg-white border border-[#E2E2DE] p-6 sm:p-8">
              <h2 className="font-display text-2xl font-bold tracking-tight text-[#141517] pb-4 border-b border-[#E2E2DE]">
                Monthly billing &amp; receipts
              </h2>
              {invoices.length === 0 ? (
                <div className="py-10 text-center space-y-3">
                  <p className="text-sm text-[#52565E]">No invoices recorded on this account yet.</p>
                  <Link
                    href="/join"
                    className="inline-flex px-4 py-2 text-sm font-medium text-white bg-[#195338] rounded-sm"
                  >
                    Activate a membership plan
                  </Link>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-[#E2E2DE] text-xs text-[#52565E]">
                        <th className="py-3 pr-4 font-medium">Receipt</th>
                        <th className="py-3 px-3 font-medium">Billing Period</th>
                        <th className="py-3 px-3 font-medium">Plan</th>
                        <th className="py-3 px-3 font-medium">Payment Method</th>
                        <th className="py-3 px-3 font-medium text-right">Amount</th>
                        <th className="py-3 px-3 font-medium">Status</th>
                        <th className="py-3 pl-3 font-medium text-right">Receipt</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EFEFED]">
                      {invoices.map((inv) => (
                        <tr key={inv.id}>
                          <td className="py-3.5 pr-4 font-medium text-[#141517] tabular-nums whitespace-nowrap">
                            {inv.receiptNumber}
                          </td>
                          <td className="py-3.5 px-3 text-[#2C2F35] whitespace-nowrap">
                            {inv.billingPeriod}
                          </td>
                          <td className="py-3.5 px-3 text-[#2C2F35]">
                            {inv.planName} ({inv.billingCadence})
                          </td>
                          <td className="py-3.5 px-3 text-[#52565E] tabular-nums whitespace-nowrap">
                            {inv.cardBrand} ···· {inv.cardLast4}
                          </td>
                          <td className="py-3.5 px-3 text-right font-semibold text-[#141517] tabular-nums">
                            {formatCurrencyCents(inv.amountCents)}
                          </td>
                          <td className="py-3.5 px-3 capitalize font-medium text-[#195338]">
                            {inv.status}
                          </td>
                          <td className="py-3.5 pl-3 text-right">
                            <button
                              type="button"
                              onClick={() => setSelectedInvoice(inv)}
                              className="text-sm font-medium text-[#141517] underline underline-offset-4 hover:text-[#195338] whitespace-nowrap"
                            >
                              View receipt
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Member Profile & Emergency Contact */}
            <div className="bg-white border border-[#E2E2DE] p-6 sm:p-8 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-[#E2E2DE]">
                <div>
                  <h2 className="font-display text-2xl font-bold tracking-tight text-[#141517]">
                    Member details &amp; emergency contact
                  </h2>
                  <p className="text-xs text-[#52565E] mt-0.5">
                    Used by the front desk for check-in records and on-floor safety.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (!showProfileEditor) {
                      setEditFullName(profile.fullName);
                      setEditPhone(profile.phone);
                      setEditEmergencyContact(profile.emergencyContact);
                      setProfileError(null);
                    }
                    setShowProfileEditor((prev) => !prev);
                  }}
                  className="px-4 py-2 text-sm font-medium text-[#141517] border border-[#141517] hover:bg-[#141517] hover:text-white rounded-sm transition-colors w-fit"
                >
                  {showProfileEditor ? 'Cancel' : 'Edit details'}
                </button>
              </div>

              {!showProfileEditor ? (
                <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 text-sm">
                  <div>
                    <dt className="text-xs font-medium text-[#52565E]">Full name</dt>
                    <dd className="mt-1 font-medium text-[#141517]">{profile.fullName}</dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium text-[#52565E]">Account email</dt>
                    <dd className="mt-1 text-[#2C2F35] break-all">{profile.email}</dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium text-[#52565E]">Mobile phone</dt>
                    <dd className="mt-1 tabular-nums text-[#2C2F35]">
                      {profile.phone || 'Not provided'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium text-[#52565E]">Emergency contact</dt>
                    <dd className="mt-1 text-[#2C2F35]">
                      {profile.emergencyContact || 'Not provided'}
                    </dd>
                  </div>
                </dl>
              ) : (
                <form
                  onSubmit={handleSaveProfileDetails}
                  noValidate
                  className="space-y-4 max-w-2xl"
                >
                  {profileError && (
                    <p role="alert" className="text-xs text-[#B91C1C]">
                      {profileError}
                    </p>
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="profile-fullname" className="block text-xs font-medium text-[#141517] mb-1">
                        Full name
                      </label>
                      <input
                        id="profile-fullname"
                        type="text"
                        required
                        maxLength={100}
                        value={editFullName}
                        onChange={(e) => setEditFullName(e.target.value)}
                        className="w-full px-3 py-2 text-sm bg-white border border-[#D4D4CE] focus:outline-none focus:border-[#195338]"
                      />
                    </div>
                    <div>
                      <label htmlFor="profile-phone" className="block text-xs font-medium text-[#141517] mb-1">
                        Mobile phone
                      </label>
                      <input
                        id="profile-phone"
                        type="tel"
                        maxLength={30}
                        value={editPhone}
                        onChange={(e) => setEditPhone(e.target.value)}
                        placeholder="(312) 555-0194"
                        className="w-full px-3 py-2 text-sm tabular-nums bg-white border border-[#D4D4CE] focus:outline-none focus:border-[#195338]"
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="profile-emergency" className="block text-xs font-medium text-[#141517] mb-1">
                      Emergency contact (name &amp; phone)
                    </label>
                    <input
                      id="profile-emergency"
                      type="text"
                      maxLength={120}
                      value={editEmergencyContact}
                      onChange={(e) => setEditEmergencyContact(e.target.value)}
                      placeholder="Sam Rivera · (312) 555-0148"
                      className="w-full px-3 py-2 text-sm bg-white border border-[#D4D4CE] focus:outline-none focus:border-[#195338]"
                    />
                  </div>
                  <div className="flex items-center gap-3 pt-1">
                    <button
                      type="submit"
                      disabled={savingProfile}
                      className="px-5 py-2.5 text-sm font-medium text-white bg-[#195338] hover:bg-[#123F2A] rounded-sm transition-colors disabled:opacity-60"
                    >
                      {savingProfile ? 'Saving...' : 'Save member details'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: MY CLASS RESERVATIONS */}
        {activeTab === 'classes' && (
          <div className="mt-8 space-y-8">
            <div className="bg-white border border-[#E2E2DE] p-6 sm:p-8">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-[#E2E2DE]">
                <div>
                  <h2 className="font-display text-2xl font-bold tracking-tight text-[#141517]">
                    Upcoming reserved classes
                  </h2>
                  <p className="text-xs text-[#52565E] mt-0.5">
                    Free cancellation up to 2 hours before class start.
                  </p>
                </div>
                <Link
                  href="/#schedule"
                  className="px-4 py-2 text-sm font-medium text-white bg-[#195338] hover:bg-[#123F2A] rounded-sm transition-colors w-fit"
                >
                  Browse weekly schedule
                </Link>
              </div>

              {confirmedBookings.length === 0 ? (
                <div className="py-10 text-center">
                  <p className="text-sm text-[#52565E]">
                    You have no upcoming class reservations yet.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-[#EFEFED]">
                  {confirmedBookings.map((bk) => (
                    <div
                      key={bk.id}
                      className="py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
                    >
                      <div>
                        <p className="text-base font-semibold text-[#141517]">{bk.className}</p>
                        <p className="text-xs text-[#52565E] tabular-nums mt-0.5">
                          {bk.dayOfWeek} · {bk.sessionDate} · {bk.startTime} · Coach {bk.coachName}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void cancelBooking(bk.id)}
                        aria-label={`Cancel reservation for ${bk.className} on ${bk.sessionDate}`}
                        className="px-4 py-2 text-sm font-medium text-[#141517] border border-[#D4D4CE] hover:border-[#B91C1C] hover:text-[#B91C1C] rounded-sm transition-colors w-fit"
                      >
                        Cancel reservation
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {pastBookings.length > 0 && (
              <div className="bg-white border border-[#E2E2DE] p-6 sm:p-8">
                <h3 className="font-display text-xl font-bold tracking-tight text-[#141517] pb-3 border-b border-[#E2E2DE]">
                  Cancelled reservations
                </h3>
                <div className="divide-y divide-[#EFEFED]">
                  {pastBookings.map((bk) => (
                    <div key={bk.id} className="py-3.5 flex items-center justify-between gap-4 text-sm text-[#52565E]">
                      <span>
                        {bk.className} · {bk.dayOfWeek} {bk.startTime} ({bk.sessionDate})
                      </span>
                      <span className="text-xs font-medium text-[#52565E]">Cancelled</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Printable Invoice Receipt Modal */}
      {selectedInvoice && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="receipt-dialog-title"
          className="fixed inset-0 z-50 bg-[#141517]/60 flex items-center justify-center p-4"
        >
          <div className="bg-white border border-[#E2E2DE] max-w-md w-full p-7 relative">
            <button
              type="button"
              onClick={() => setSelectedInvoice(null)}
              aria-label="Close receipt modal"
              className="absolute top-4 right-4 w-9 h-9 inline-flex items-center justify-center text-[#52565E] hover:text-[#141517]"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>

            <p className="text-xs font-semibold text-[#195338]">DFC Gym · Payment Receipt</p>
            <h3
              id="receipt-dialog-title"
              className="mt-1 font-display text-3xl font-bold text-[#141517] tabular-nums"
            >
              {selectedInvoice.receiptNumber}
            </h3>

            <dl className="mt-6 pt-5 border-t border-[#E2E2DE] space-y-3 text-sm">
              <div className="flex justify-between">
                <dt className="text-[#52565E]">Member</dt>
                <dd className="font-medium text-[#141517]">{profile.fullName}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#52565E]">Plan</dt>
                <dd className="font-medium text-[#141517]">{selectedInvoice.planName}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#52565E]">Billing Period</dt>
                <dd className="text-[#141517]">{selectedInvoice.billingPeriod}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#52565E]">Card Charged</dt>
                <dd className="tabular-nums text-[#141517]">
                  {selectedInvoice.cardBrand} ···· {selectedInvoice.cardLast4}
                </dd>
              </div>
              <div className="flex justify-between pt-3 border-t border-[#E2E2DE]">
                <dt className="font-semibold text-[#141517]">Total Paid</dt>
                <dd className="font-bold text-[#141517] tabular-nums">
                  {formatCurrencyCents(selectedInvoice.amountCents)}
                </dd>
              </div>
            </dl>

            <div className="mt-6 pt-5 border-t border-[#E2E2DE] flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-[#141517] border border-[#141517] hover:bg-[#F7F7F5] rounded-sm"
              >
                <Printer className="w-4 h-4" aria-hidden="true" />
                Print
              </button>
              <button
                type="button"
                onClick={() => setSelectedInvoice(null)}
                className="px-4 py-2 text-sm font-medium text-white bg-[#141517] rounded-sm"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

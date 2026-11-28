'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  CLASS_SCHEDULE,
  ClassCategory,
  DAYS_OF_WEEK,
  DayOfWeek,
  GymClass,
} from '@/lib/gym-data';
import { canReserveClass, filterClasses, getSpotsRemaining } from '@/lib/schedule';
import { useMember } from './MemberProvider';

const CATEGORIES: Array<ClassCategory | 'All'> = [
  'All',
  'Strength',
  'Conditioning',
  'Mobility',
  'Boxing',
];

export function ClassScheduleSection() {
  const { reservedClassIds, toggleClassReservation, mode } = useMember();
  const [selectedDay, setSelectedDay] = useState<DayOfWeek | 'All'>('Mon');
  const [selectedCategory, setSelectedCategory] = useState<ClassCategory | 'All'>('All');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const visibleClasses = useMemo(
    () =>
      filterClasses(CLASS_SCHEDULE, {
        day: selectedDay,
        category: selectedCategory,
      }),
    [selectedDay, selectedCategory]
  );

  async function handleToggle(gymClass: GymClass) {
    setBusyId(gymClass.id);
    try {
      const result = await toggleClassReservation(gymClass);
      setFeedback(result.message);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section id="schedule" className="scroll-mt-16 py-20 sm:py-28 border-t border-[#E2E2DE] bg-white">
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end pb-10 border-b border-[#E2E2DE]">
          <div className="lg:col-span-7">
            <p className="text-sm font-medium text-[#195338]">Weekly Timetable</p>
            <h2 className="mt-2 font-display text-4xl sm:text-5xl font-bold tracking-tight text-[#141517] text-balance">
              Small-group classes, capped at 14 spots
            </h2>
          </div>
          <div className="lg:col-span-5">
            <p className="text-base text-[#52565E] leading-relaxed">
              Every session is coached from warm-up to cooldown with written weekly progressions. Reserve up to 14 days ahead with an All-Access or Coached membership.
            </p>
          </div>
        </div>

        {/* Filter Controls */}
        <div className="py-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-[#E2E2DE]">
          <div
            role="group"
            aria-label="Filter classes by day"
            className="flex flex-wrap items-center gap-1 bg-[#F7F7F5] p-1 border border-[#E2E2DE] w-fit"
          >
            <button
              type="button"
              onClick={() => setSelectedDay('All')}
              aria-pressed={selectedDay === 'All'}
              className={`px-3 py-1.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                selectedDay === 'All'
                  ? 'bg-[#141517] text-white'
                  : 'text-[#52565E] hover:text-[#141517]'
              }`}
            >
              All Days
            </button>
            {DAYS_OF_WEEK.map((day) => (
              <button
                key={day}
                type="button"
                onClick={() => setSelectedDay(day)}
                aria-pressed={selectedDay === day}
                className={`px-3 py-1.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  selectedDay === day
                    ? 'bg-[#141517] text-white'
                    : 'text-[#52565E] hover:text-[#141517]'
                }`}
              >
                {day}
              </button>
            ))}
          </div>

          <div
            role="group"
            aria-label="Filter classes by discipline"
            className="flex flex-wrap items-center gap-1 bg-[#F7F7F5] p-1 border border-[#E2E2DE] w-fit"
          >
            {CATEGORIES.map((category) => (
              <button
                key={category}
                type="button"
                onClick={() => setSelectedCategory(category)}
                aria-pressed={selectedCategory === category}
                className={`px-3 py-1.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  selectedCategory === category
                    ? 'bg-[#195338] text-white'
                    : 'text-[#52565E] hover:text-[#141517]'
                }`}
              >
                {category}
              </button>
            ))}
          </div>
        </div>

        {/* Live reservation confirmation notice */}
        {feedback && (
          <div
            role="status"
            aria-live="polite"
            className="mt-6 px-5 py-3.5 bg-[#F7F7F5] border border-[#195338] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-sm text-[#141517]"
          >
            <span>{feedback}</span>
            <Link
              href="/portal"
              className="font-medium text-[#195338] underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              {mode === 'signed-out' ? 'Sign in to Member Portal' : 'View in My Classes'}
            </Link>
          </div>
        )}

        {/* Timetable rows */}
        <div className="mt-2 divide-y divide-[#E2E2DE]" data-testid="schedule-list">
          {visibleClasses.length === 0 ? (
            <div className="py-14 text-center">
              <p className="text-base text-[#52565E]">
                No classes match that day and discipline combination.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSelectedDay('All');
                  setSelectedCategory('All');
                }}
                className="mt-4 px-4 py-2 text-sm font-medium border border-[#141517] text-[#141517] hover:bg-[#141517] hover:text-white transition-colors"
              >
                Reset schedule filters
              </button>
            </div>
          ) : (
            visibleClasses.map((gymClass) => {
              const isReserved = reservedClassIds.has(gymClass.id);
              const spotsLeft = getSpotsRemaining(gymClass, reservedClassIds);
              const reserveCheck = canReserveClass(gymClass, reservedClassIds);
              const isFull = !isReserved && !reserveCheck.allowed;

              return (
                <div
                  key={gymClass.id}
                  className="py-5 grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-6 items-start md:items-center"
                >
                  {/* Time & Day */}
                  <div className="md:col-span-2 tabular-nums">
                    <p className="text-sm font-semibold text-[#141517]">
                      {gymClass.day} · {gymClass.startTime}
                    </p>
                    <p className="text-xs text-[#52565E] mt-0.5">
                      {gymClass.durationMinutes} min
                    </p>
                  </div>

                  {/* Class Title, Discipline, Zone, Description */}
                  <div className="md:col-span-5">
                    <h3 className="text-base font-semibold text-[#141517]">
                      {gymClass.name}
                    </h3>
                    <p className="text-xs text-[#52565E] mt-1">
                      {gymClass.category}
                      <span aria-hidden="true"> · </span>
                      {gymClass.zone}
                      <span aria-hidden="true"> · </span>
                      {gymClass.level}
                    </p>
                    <p className="text-sm text-[#52565E] mt-1.5 leading-snug">
                      {gymClass.description}
                    </p>
                  </div>

                  {/* Coach */}
                  <div className="md:col-span-2">
                    <p className="text-xs text-[#52565E]">Coach</p>
                    <p className="text-sm font-medium text-[#141517]">{gymClass.coachName}</p>
                  </div>

                  {/* Spots + Action */}
                  <div className="md:col-span-3 flex items-center justify-between md:justify-end gap-4">
                    <span
                      className={`text-sm tabular-nums ${
                        isReserved
                          ? 'text-[#195338] font-medium'
                          : isFull
                          ? 'text-[#B91C1C] font-medium'
                          : 'text-[#52565E]'
                      }`}
                    >
                      {isReserved
                        ? 'Spot reserved'
                        : isFull
                        ? 'Class full'
                        : `${spotsLeft} of ${gymClass.capacity} open`}
                    </span>

                    <button
                      type="button"
                      disabled={isFull || busyId === gymClass.id}
                      onClick={() => void handleToggle(gymClass)}
                      aria-label={
                        isReserved
                          ? `Cancel reservation for ${gymClass.name} on ${gymClass.day} at ${gymClass.startTime}`
                          : `Reserve spot for ${gymClass.name} on ${gymClass.day} at ${gymClass.startTime}`
                      }
                      className={`px-4 py-2 text-sm font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#195338] ${
                        isReserved
                          ? 'bg-[#EFEFED] text-[#141517] border border-[#141517] hover:bg-[#E2E2DE]'
                          : isFull
                          ? 'bg-[#F7F7F5] text-[#8E939B] border border-[#E2E2DE] cursor-not-allowed'
                          : 'bg-[#141517] text-white hover:bg-[#195338]'
                      }`}
                    >
                      {busyId === gymClass.id
                        ? 'Updating...'
                        : isReserved
                        ? 'Cancel spot'
                        : isFull
                        ? 'Full'
                        : 'Reserve spot'}
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </section>
  );
}

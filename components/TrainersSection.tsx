'use client';

import React, { useState } from 'react';
import { X } from 'lucide-react';
import { TRAINERS, Trainer } from '@/lib/gym-data';
import { ResilientImage } from './ResilientImage';

export function TrainersSection() {
  const [selectedTrainer, setSelectedTrainer] = useState<Trainer | null>(null);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [preferredTime, setPreferredTime] = useState('Weekday mornings (6–9 AM)');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<{
    referenceCode: string;
    trainerName: string;
    preferredTime: string;
  } | null>(null);

  function openIntroModal(trainer: Trainer) {
    setSelectedTrainer(trainer);
    setErrorMsg(null);
    setConfirmation(null);
  }

  function closeModal() {
    setSelectedTrainer(null);
    setErrorMsg(null);
    setConfirmation(null);
  }

  async function handleSubmitIntro(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedTrainer) return;
    setErrorMsg(null);
    setSubmitting(true);

    try {
      const response = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          inquiryType: 'pt-intro',
          fullName,
          email,
          trainerName: selectedTrainer.name,
          preferredTime,
          notes,
        }),
      });
      const data = await response.json();
      if (!response.ok || !data.ok) {
        setErrorMsg(data.error || 'Please enter your name and a valid email address.');
        return;
      }
      setConfirmation({
        referenceCode: data.referenceCode,
        trainerName: selectedTrainer.name,
        preferredTime: data.preferredTime,
      });
      setFullName('');
      setEmail('');
      setNotes('');
    } catch {
      setErrorMsg('Network error submitting your request. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section id="trainers" className="scroll-mt-16 py-20 sm:py-28 border-t border-[#E2E2DE] bg-[#F7F7F5]">
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end pb-12 border-b border-[#E2E2DE]">
          <div className="lg:col-span-6">
            <p className="text-sm font-medium text-[#195338]">Coaching Staff</p>
            <h2 className="mt-2 font-display text-4xl sm:text-5xl font-bold tracking-tight text-[#141517] text-balance">
              Four full-time coaches who actually know your name
            </h2>
          </div>
          <div className="lg:col-span-6">
            <p className="text-base text-[#52565E] leading-relaxed">
              We don&apos;t rotate anonymous freelance instructors through a loudspeaker. Our staff coaches program every group cycle, run new-member movement screens, and take a limited roster of 1-on-1 clients.
            </p>
          </div>
        </div>

        <div className="mt-12 grid grid-cols-1 lg:grid-cols-2 gap-x-12 gap-y-14">
          {TRAINERS.map((trainer) => (
            <article
              key={trainer.id}
              className="grid grid-cols-1 sm:grid-cols-12 gap-6 items-start pb-10 border-b border-[#E2E2DE]"
            >
              <div className="sm:col-span-5">
                <div className="aspect-[3/4] w-full overflow-hidden bg-[#E7E7E2]">
                  <ResilientImage
                    src={trainer.imageUrl}
                    alt={trainer.imageAlt}
                    fallbackLabel={trainer.name}
                    className="w-full h-full object-cover object-top"
                  />
                </div>
              </div>

              <div className="sm:col-span-7 flex flex-col justify-between h-full">
                <div>
                  <p className="text-xs font-medium text-[#195338]">{trainer.role}</p>
                  <h3 className="mt-1 font-display text-3xl font-bold tracking-tight text-[#141517]">
                    {trainer.name}
                  </h3>
                  <p className="mt-1 text-xs text-[#52565E]">
                    {trainer.credentials}
                    <span aria-hidden="true"> · </span>
                    {trainer.experienceYears} years coaching
                  </p>

                  <p className="mt-4 text-[15px] leading-relaxed text-[#2C2F35]">
                    {trainer.bio}
                  </p>

                  <dl className="mt-5 pt-4 border-t border-[#E2E2DE] space-y-2 text-sm">
                    <div>
                      <dt className="inline font-medium text-[#141517]">Focus: </dt>
                      <dd className="inline text-[#52565E]">{trainer.specialties.join(' · ')}</dd>
                    </div>
                    <div>
                      <dt className="inline font-medium text-[#141517]">Classes: </dt>
                      <dd className="inline text-[#52565E]">{trainer.coachingNote}</dd>
                    </div>
                    <div>
                      <dt className="inline font-medium text-[#141517]">1-on-1 Hours: </dt>
                      <dd className="inline text-[#52565E]">{trainer.availability}</dd>
                    </div>
                  </dl>
                </div>

                <div className="mt-6">
                  <button
                    type="button"
                    onClick={() => openIntroModal(trainer)}
                    className="px-4 py-2 text-sm font-medium text-[#141517] bg-white border border-[#141517] hover:bg-[#141517] hover:text-white rounded-sm transition-colors whitespace-nowrap"
                  >
                    Book 1-on-1 intro with {trainer.name.split(' ')[0]}
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>

      {/* Accessible Trainer Intro Modal */}
      {selectedTrainer && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="trainer-modal-title"
          className="fixed inset-0 z-50 bg-[#141517]/60 flex items-center justify-center p-4"
        >
          <div className="bg-white border border-[#E2E2DE] max-w-lg w-full p-6 sm:p-8 relative">
            <button
              type="button"
              onClick={closeModal}
              aria-label="Close trainer inquiry modal"
              className="absolute top-5 right-5 w-10 h-10 inline-flex items-center justify-center text-[#52565E] hover:text-[#141517] hover:bg-[#F7F7F5]"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>

            <p className="text-xs font-medium text-[#195338]">1-on-1 Coaching Inquiry</p>
            <h3
              id="trainer-modal-title"
              className="mt-1 font-display text-3xl font-bold tracking-tight text-[#141517]"
            >
              Meet with {selectedTrainer.name}
            </h3>
            <p className="mt-2 text-sm text-[#52565E]">
              {selectedTrainer.role} · {selectedTrainer.availability}
            </p>

            {confirmation ? (
              <div className="mt-6 pt-6 border-t border-[#E2E2DE] space-y-4">
                <p className="text-base font-medium text-[#195338]">
                  Intro session request received ({confirmation.referenceCode})
                </p>
                <p className="text-sm text-[#52565E] leading-relaxed">
                  {confirmation.trainerName} will reach out within one business day with two open slots during your preferred window ({confirmation.preferredTime}).
                </p>
                <button
                  type="button"
                  onClick={closeModal}
                  className="px-5 py-2.5 text-sm font-medium bg-[#141517] text-white hover:bg-[#26282C] rounded-sm"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmitIntro} className="mt-6 space-y-4" noValidate>
                {errorMsg && (
                  <p role="alert" className="text-sm text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] px-3.5 py-2.5">
                    {errorMsg}
                  </p>
                )}

                <div>
                  <label htmlFor="pt-name" className="block text-sm font-medium text-[#141517] mb-1">
                    Full name
                  </label>
                  <input
                    id="pt-name"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Jordan Ellis"
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D4D4CE] focus:outline-none focus:border-[#195338]"
                  />
                </div>

                <div>
                  <label htmlFor="pt-email" className="block text-sm font-medium text-[#141517] mb-1">
                    Email address
                  </label>
                  <input
                    id="pt-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="jordan@example.com"
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D4D4CE] focus:outline-none focus:border-[#195338]"
                  />
                </div>

                <div>
                  <label htmlFor="pt-window" className="block text-sm font-medium text-[#141517] mb-1">
                    Preferred time window
                  </label>
                  <select
                    id="pt-window"
                    value={preferredTime}
                    onChange={(e) => setPreferredTime(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D4D4CE] focus:outline-none focus:border-[#195338]"
                  >
                    <option value="Weekday mornings (6–9 AM)">Weekday mornings (6–9 AM)</option>
                    <option value="Midday quiet hours (11 AM–3 PM)">Midday quiet hours (11 AM–3 PM)</option>
                    <option value="Weekday evenings (5–8 PM)">Weekday evenings (5–8 PM)</option>
                    <option value="Weekend mornings (8 AM–12 PM)">Weekend mornings (8 AM–12 PM)</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="pt-notes" className="block text-sm font-medium text-[#141517] mb-1">
                    Training goals or injury history (optional)
                  </label>
                  <textarea
                    id="pt-notes"
                    rows={3}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Looking to build back squat mechanics after a knee sprain last year..."
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D4D4CE] focus:outline-none focus:border-[#195338]"
                  />
                </div>

                <div className="pt-2 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={closeModal}
                    className="px-4 py-2.5 text-sm font-medium text-[#52565E] hover:text-[#141517]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-5 py-2.5 text-sm font-medium text-white bg-[#195338] hover:bg-[#123F2A] rounded-sm transition-colors disabled:opacity-60"
                  >
                    {submitting ? 'Sending...' : 'Request intro session'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

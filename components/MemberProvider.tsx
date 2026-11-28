'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
  testFirestoreConnection,
} from '@/lib/firebase';
import {
  BillingCadence,
  BillingInvoiceData,
  CardBrand,
  ClassBookingData,
  DEMO_BOOKINGS,
  DEMO_INVOICES,
  DEMO_MEMBER_PROFILE,
  DEMO_WORKOUT_LOGS,
  GymClass,
  MemberProfileData,
  MembershipStatus,
  PlanId,
  WorkoutLogEntry,
} from '@/lib/gym-data';
import { computeNextBillingDate } from '@/lib/billing';

export type SessionMode = 'signed-out' | 'demo' | 'firebase';

export interface CompletedCheckoutPayload {
  fullName: string;
  email: string;
  phone: string;
  emergencyContact: string;
  planId: PlanId;
  planName: string;
  billingCadence: BillingCadence;
  amountCents: number;
  receiptNumber: string;
  paymentTokenId: string;
  cardBrand: Exclude<CardBrand, 'None'>;
  cardLast4: string;
  cardExp: string;
  billingPeriod: string;
  nextBillingDate: string;
  chargedAtIso: string;
}

export interface NewWorkoutInput {
  exercise: string;
  category: 'strength' | 'conditioning' | 'mobility' | 'boxing';
  weightLbs: number;
  reps: number;
  sets: number;
  durationMinutes: number;
  rpe: number;
  notes: string;
  loggedDate: string;
}

interface MemberContextValue {
  mode: SessionMode;
  authLoading: boolean;
  authError: string | null;
  firebaseUser: User | null;
  profile: MemberProfileData | null;
  invoices: BillingInvoiceData[];
  workouts: WorkoutLogEntry[];
  bookings: ClassBookingData[];
  reservedClassIds: Set<string>;
  signInWithGoogle: () => Promise<void>;
  enterDemoPortal: () => void;
  signOut: () => Promise<void>;
  toggleClassReservation: (gymClass: GymClass) => Promise<{ reserved: boolean; message: string }>;
  cancelBooking: (bookingId: string) => Promise<void>;
  recordMembershipCheckout: (payload: CompletedCheckoutPayload) => Promise<void>;
  updatePaymentMethodOnFile: (method: {
    cardBrand: Exclude<CardBrand, 'None'>;
    cardLast4: string;
    cardExp: string;
    paymentTokenId: string;
  }) => Promise<void>;
  updateMembershipPlan: (planId: PlanId, cadence: BillingCadence) => Promise<void>;
  updateMembershipStatus: (status: MembershipStatus) => Promise<void>;
  updateMemberDetails: (details: {
    fullName: string;
    phone: string;
    emergencyContact: string;
  }) => Promise<void>;
  addWorkoutLog: (input: NewWorkoutInput) => Promise<void>;
  deleteWorkoutLog: (workoutId: string) => Promise<void>;
}

const MemberContext = createContext<MemberContextValue | null>(null);

function sanitizeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 100);
}

function getNextWeekdayDateIso(day: string): string {
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const targetIdx = days.indexOf(day);
  const now = new Date();
  const currentIdx = now.getUTCDay();
  let diff = targetIdx - currentIdx;
  if (diff <= 0) {
    diff += 7;
  }
  const next = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + diff));
  return next.toISOString().slice(0, 10);
}

export function MemberProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [mode, setMode] = useState<SessionMode>('signed-out');
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const [authError, setAuthError] = useState<string | null>(null);

  const [profile, setProfile] = useState<MemberProfileData | null>(null);
  const [invoices, setInvoices] = useState<BillingInvoiceData[]>([]);
  const [workouts, setWorkouts] = useState<WorkoutLogEntry[]>([]);
  const [bookings, setBookings] = useState<ClassBookingData[]>([]);

  // Public visitor quick-reserve state on landing schedule before signing in
  const [guestReservedIds, setGuestReservedIds] = useState<Set<string>>(() => new Set());

  useEffect(() => {
    void testFirestoreConnection();

    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      if (user) {
        setMode('firebase');
      } else {
        setMode((prev) => (prev === 'demo' ? 'demo' : 'signed-out'));
      }
      setAuthLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // Attach Firestore realtime listeners ONLY when authenticated with Firebase
  useEffect(() => {
    if (mode !== 'firebase' || !firebaseUser) {
      return;
    }

    const uid = firebaseUser.uid;
    const profilePath = `users/${uid}`;
    const invoicesPath = `users/${uid}/invoices`;
    const workoutsPath = `users/${uid}/workouts`;
    const bookingsPath = `users/${uid}/bookings`;

    const unsubProfile = onSnapshot(
      doc(db, 'users', uid),
      (snap) => {
        if (snap.exists()) {
          const d = snap.data();
          setProfile({
            userId: uid,
            fullName: String(d.fullName ?? firebaseUser.displayName ?? 'DFC Member'),
            email: String(d.email ?? firebaseUser.email ?? ''),
            phone: String(d.phone ?? ''),
            emergencyContact: String(d.emergencyContact ?? ''),
            planId: (d.planId as PlanId) ?? 'all-access',
            billingCadence: (d.billingCadence as BillingCadence) ?? 'monthly',
            status: (d.status as MembershipStatus) ?? 'active',
            nextBillingDate: String(d.nextBillingDate ?? computeNextBillingDate(new Date(), 'monthly')),
            paymentCardBrand: (d.paymentCardBrand as CardBrand) ?? 'None',
            paymentCardLast4: String(d.paymentCardLast4 ?? ''),
            paymentCardExp: String(d.paymentCardExp ?? ''),
            paymentTokenId: String(d.paymentTokenId ?? ''),
          });
        } else {
          // Initialize member document on first verified Google login
          const defaultProfile: MemberProfileData = {
            userId: uid,
            fullName: (firebaseUser.displayName || 'DFC Member').slice(0, 100),
            email: (firebaseUser.email || 'member@dfcgym.local').slice(0, 160),
            phone: '',
            emergencyContact: '',
            planId: 'open-floor',
            billingCadence: 'monthly',
            status: 'active',
            nextBillingDate: computeNextBillingDate(new Date(), 'monthly'),
            paymentCardBrand: 'None',
            paymentCardLast4: '',
            paymentCardExp: '',
            paymentTokenId: '',
          };
          setProfile(defaultProfile);
          if (firebaseUser.emailVerified) {
            void setDoc(doc(db, 'users', uid), {
              ...defaultProfile,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            }).catch((err) => handleFirestoreError(err, OperationType.CREATE, profilePath));
          }
        }
      },
      (err) => handleFirestoreError(err, OperationType.GET, profilePath)
    );

    const invoicesQuery = query(collection(db, 'users', uid, 'invoices'), where('userId', '==', uid));
    const unsubInvoices = onSnapshot(
      invoicesQuery,
      (snap) => {
        const list: BillingInvoiceData[] = snap.docs
          .map((d) => {
            const data = d.data();
            const createdIso =
              typeof data.createdAt?.toDate === 'function'
                ? data.createdAt.toDate().toISOString()
                : new Date().toISOString();
            return {
              id: d.id,
              userId: uid,
              receiptNumber: String(data.receiptNumber ?? ''),
              planId: (data.planId as PlanId) ?? 'all-access',
              planName: String(data.planName ?? 'All-Access Classes'),
              billingCadence: (data.billingCadence as BillingCadence) ?? 'monthly',
              amountCents: Number(data.amountCents ?? 0),
              status: (data.status as 'paid' | 'pending' | 'refunded') ?? 'paid',
              cardBrand: (data.cardBrand as Exclude<CardBrand, 'None'>) ?? 'Visa',
              cardLast4: String(data.cardLast4 ?? '0000'),
              billingPeriod: String(data.billingPeriod ?? ''),
              createdAtIso: createdIso,
            };
          })
          .sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));
        setInvoices(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, invoicesPath)
    );

    const workoutsQuery = query(collection(db, 'users', uid, 'workouts'), where('userId', '==', uid));
    const unsubWorkouts = onSnapshot(
      workoutsQuery,
      (snap) => {
        const list: WorkoutLogEntry[] = snap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              userId: uid,
              exercise: String(data.exercise ?? ''),
              category: (data.category as WorkoutLogEntry['category']) ?? 'strength',
              weightLbs: Number(data.weightLbs ?? 0),
              reps: Number(data.reps ?? 0),
              sets: Number(data.sets ?? 1),
              durationMinutes: Number(data.durationMinutes ?? 0),
              rpe: Number(data.rpe ?? 7),
              notes: String(data.notes ?? ''),
              loggedDate: String(data.loggedDate ?? new Date().toISOString().slice(0, 10)),
            };
          })
          .sort((a, b) => b.loggedDate.localeCompare(a.loggedDate));
        setWorkouts(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, workoutsPath)
    );

    const bookingsQuery = query(collection(db, 'users', uid, 'bookings'), where('userId', '==', uid));
    const unsubBookings = onSnapshot(
      bookingsQuery,
      (snap) => {
        const list: ClassBookingData[] = snap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              userId: uid,
              classId: String(data.classId ?? ''),
              className: String(data.className ?? ''),
              coachName: String(data.coachName ?? ''),
              dayOfWeek: data.dayOfWeek,
              startTime: String(data.startTime ?? ''),
              sessionDate: String(data.sessionDate ?? ''),
              status: (data.status as 'confirmed' | 'cancelled') ?? 'confirmed',
            };
          })
          .sort((a, b) => a.sessionDate.localeCompare(b.sessionDate));
        setBookings(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, bookingsPath)
    );

    return () => {
      unsubProfile();
      unsubInvoices();
      unsubWorkouts();
      unsubBookings();
    };
  }, [mode, firebaseUser]);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const message =
        err instanceof Error && err.message.includes('popup-closed')
          ? 'Sign-in window was closed before completing.'
          : 'Google sign-in could not be completed in this browser window. You can also explore the Demo Member Account below.';
      setAuthError(message);
    }
  }, []);

  const enterDemoPortal = useCallback(() => {
    setAuthError(null);
    setMode('demo');
    setProfile((prev) => prev ?? { ...DEMO_MEMBER_PROFILE });
    setInvoices((prev) => (prev.length > 0 ? prev : [...DEMO_INVOICES]));
    setWorkouts((prev) => (prev.length > 0 ? prev : [...DEMO_WORKOUT_LOGS]));
    setBookings((prev) => (prev.length > 0 ? prev : [...DEMO_BOOKINGS]));
  }, []);

  const signOut = useCallback(async () => {
    setAuthError(null);
    if (mode === 'firebase') {
      await firebaseSignOut(auth);
    }
    setMode('signed-out');
    setProfile(null);
    setInvoices([]);
    setWorkouts([]);
    setBookings([]);
  }, [mode]);

  const reservedClassIds = useMemo(() => {
    if (mode === 'signed-out') {
      return guestReservedIds;
    }
    const activeSet = new Set<string>();
    for (const b of bookings) {
      if (b.status === 'confirmed') {
        activeSet.add(b.classId);
      }
    }
    return activeSet;
  }, [mode, bookings, guestReservedIds]);

  const toggleClassReservation = useCallback(
    async (gymClass: GymClass): Promise<{ reserved: boolean; message: string }> => {
      if (mode === 'signed-out') {
        let nowReserved = false;
        setGuestReservedIds((prev) => {
          const next = new Set(prev);
          if (next.has(gymClass.id)) {
            next.delete(gymClass.id);
            nowReserved = false;
          } else {
            next.add(gymClass.id);
            nowReserved = true;
          }
          return next;
        });
        return {
          reserved: nowReserved,
          message: nowReserved
            ? `Spot held for ${gymClass.name} (${gymClass.day} ${gymClass.startTime}). Sign in to Member Portal to sync across devices.`
            : `Released spot for ${gymClass.name}.`,
        };
      }

      const existingActive = bookings.find(
        (b) => b.classId === gymClass.id && b.status === 'confirmed'
      );

      if (mode === 'demo') {
        if (existingActive) {
          setBookings((prev) =>
            prev.map((b) => (b.id === existingActive.id ? { ...b, status: 'cancelled' } : b))
          );
          return { reserved: false, message: `Cancelled reservation for ${gymClass.name}.` };
        }
        const newBooking: ClassBookingData = {
          id: `bk-${Date.now()}`,
          userId: profile?.userId ?? DEMO_MEMBER_PROFILE.userId,
          classId: gymClass.id,
          className: gymClass.name,
          coachName: gymClass.coachName,
          dayOfWeek: gymClass.day,
          startTime: gymClass.startTime,
          sessionDate: getNextWeekdayDateIso(gymClass.day),
          status: 'confirmed',
        };
        setBookings((prev) => [newBooking, ...prev]);
        return {
          reserved: true,
          message: `Confirmed for ${gymClass.name} on ${gymClass.day} at ${gymClass.startTime}.`,
        };
      }

      // Firebase mode
      if (!firebaseUser) {
        return { reserved: false, message: 'Sign in required.' };
      }
      const uid = firebaseUser.uid;
      if (existingActive) {
        const path = `users/${uid}/bookings/${existingActive.id}`;
        try {
          await updateDoc(doc(db, 'users', uid, 'bookings', existingActive.id), {
            status: 'cancelled',
            updatedAt: serverTimestamp(),
          });
          return { reserved: false, message: `Cancelled reservation for ${gymClass.name}.` };
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, path);
        }
      } else {
        const bookingId = sanitizeId(`bk_${gymClass.id}_${Date.now()}`);
        const path = `users/${uid}/bookings/${bookingId}`;
        try {
          await setDoc(doc(db, 'users', uid, 'bookings', bookingId), {
            userId: uid,
            classId: gymClass.id,
            className: gymClass.name.slice(0, 80),
            coachName: gymClass.coachName.slice(0, 80),
            dayOfWeek: gymClass.day,
            startTime: gymClass.startTime.slice(0, 20),
            sessionDate: getNextWeekdayDateIso(gymClass.day),
            status: 'confirmed',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          return {
            reserved: true,
            message: `Confirmed for ${gymClass.name} on ${gymClass.day} at ${gymClass.startTime}.`,
          };
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, path);
        }
      }
    },
    [mode, bookings, profile, firebaseUser]
  );

  const cancelBooking = useCallback(
    async (bookingId: string) => {
      if (mode === 'demo') {
        setBookings((prev) =>
          prev.map((b) => (b.id === bookingId ? { ...b, status: 'cancelled' } : b))
        );
        return;
      }
      if (mode === 'firebase' && firebaseUser) {
        const uid = firebaseUser.uid;
        const path = `users/${uid}/bookings/${bookingId}`;
        try {
          await updateDoc(doc(db, 'users', uid, 'bookings', bookingId), {
            status: 'cancelled',
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, path);
        }
      }
    },
    [mode, firebaseUser]
  );

  const recordMembershipCheckout = useCallback(
    async (payload: CompletedCheckoutPayload) => {
      const newInvoice: BillingInvoiceData = {
        id: sanitizeId(`inv_${Date.now()}`),
        userId: firebaseUser?.uid ?? DEMO_MEMBER_PROFILE.userId,
        receiptNumber: payload.receiptNumber,
        planId: payload.planId,
        planName: payload.planName,
        billingCadence: payload.billingCadence,
        amountCents: payload.amountCents,
        status: 'paid',
        cardBrand: payload.cardBrand,
        cardLast4: payload.cardLast4,
        billingPeriod: payload.billingPeriod,
        createdAtIso: payload.chargedAtIso,
      };

      if (mode === 'firebase' && firebaseUser) {
        const uid = firebaseUser.uid;
        const profilePath = `users/${uid}`;
        const invoicePath = `users/${uid}/invoices/${newInvoice.id}`;
        try {
          if (profile) {
            await updateDoc(doc(db, 'users', uid), {
              fullName: payload.fullName.slice(0, 100),
              phone: payload.phone.slice(0, 30),
              emergencyContact: payload.emergencyContact.slice(0, 120),
              planId: payload.planId,
              billingCadence: payload.billingCadence,
              status: 'active',
              nextBillingDate: payload.nextBillingDate,
              paymentCardBrand: payload.cardBrand,
              paymentCardLast4: payload.cardLast4,
              paymentCardExp: payload.cardExp,
              paymentTokenId: payload.paymentTokenId,
              updatedAt: serverTimestamp(),
            });
          } else {
            await setDoc(doc(db, 'users', uid), {
              userId: uid,
              fullName: payload.fullName.slice(0, 100),
              email: payload.email.slice(0, 160),
              phone: payload.phone.slice(0, 30),
              emergencyContact: payload.emergencyContact.slice(0, 120),
              planId: payload.planId,
              billingCadence: payload.billingCadence,
              status: 'active',
              nextBillingDate: payload.nextBillingDate,
              paymentCardBrand: payload.cardBrand,
              paymentCardLast4: payload.cardLast4,
              paymentCardExp: payload.cardExp,
              paymentTokenId: payload.paymentTokenId,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }

          await setDoc(doc(db, 'users', uid, 'invoices', newInvoice.id), {
            userId: uid,
            receiptNumber: payload.receiptNumber,
            planId: payload.planId,
            planName: payload.planName.slice(0, 60),
            billingCadence: payload.billingCadence,
            amountCents: payload.amountCents,
            status: 'paid',
            cardBrand: payload.cardBrand,
            cardLast4: payload.cardLast4,
            billingPeriod: payload.billingPeriod.slice(0, 40),
            createdAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `${profilePath} / ${invoicePath}`);
        }
        return;
      }

      // If user signed up while signed-out or in demo mode, activate their portal state immediately
      setMode('demo');
      setProfile({
        userId: DEMO_MEMBER_PROFILE.userId,
        fullName: payload.fullName,
        email: payload.email,
        phone: payload.phone,
        emergencyContact: payload.emergencyContact,
        planId: payload.planId,
        billingCadence: payload.billingCadence,
        status: 'active',
        nextBillingDate: payload.nextBillingDate,
        paymentCardBrand: payload.cardBrand,
        paymentCardLast4: payload.cardLast4,
        paymentCardExp: payload.cardExp,
        paymentTokenId: payload.paymentTokenId,
      });
      setInvoices((prev) => [newInvoice, ...prev]);
      setWorkouts((prev) => (prev.length > 0 ? prev : [...DEMO_WORKOUT_LOGS]));
      setBookings((prev) => (prev.length > 0 ? prev : [...DEMO_BOOKINGS]));
    },
    [mode, firebaseUser, profile]
  );

  const updatePaymentMethodOnFile = useCallback(
    async (method: {
      cardBrand: Exclude<CardBrand, 'None'>;
      cardLast4: string;
      cardExp: string;
      paymentTokenId: string;
    }) => {
      if (mode === 'demo') {
        setProfile((prev) =>
          prev
            ? {
                ...prev,
                paymentCardBrand: method.cardBrand,
                paymentCardLast4: method.cardLast4,
                paymentCardExp: method.cardExp,
                paymentTokenId: method.paymentTokenId,
              }
            : prev
        );
        return;
      }
      if (mode === 'firebase' && firebaseUser) {
        const uid = firebaseUser.uid;
        const path = `users/${uid}`;
        try {
          await updateDoc(doc(db, 'users', uid), {
            paymentCardBrand: method.cardBrand,
            paymentCardLast4: method.cardLast4,
            paymentCardExp: method.cardExp,
            paymentTokenId: method.paymentTokenId,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, path);
        }
      }
    },
    [mode, firebaseUser]
  );

  const updateMembershipPlan = useCallback(
    async (planId: PlanId, cadence: BillingCadence) => {
      const nextDate = computeNextBillingDate(new Date(), cadence);
      if (mode === 'demo') {
        setProfile((prev) =>
          prev
            ? { ...prev, planId, billingCadence: cadence, status: 'active', nextBillingDate: nextDate }
            : prev
        );
        return;
      }
      if (mode === 'firebase' && firebaseUser) {
        const uid = firebaseUser.uid;
        const path = `users/${uid}`;
        try {
          await updateDoc(doc(db, 'users', uid), {
            planId,
            billingCadence: cadence,
            status: 'active',
            nextBillingDate: nextDate,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, path);
        }
      }
    },
    [mode, firebaseUser]
  );

  const updateMembershipStatus = useCallback(
    async (status: MembershipStatus) => {
      const currentCadence = profile?.billingCadence ?? 'monthly';
      const nextDate = profile?.nextBillingDate ?? computeNextBillingDate(new Date(), currentCadence);
      if (mode === 'demo') {
        setProfile((prev) => (prev ? { ...prev, status } : prev));
        return;
      }
      if (mode === 'firebase' && firebaseUser) {
        const uid = firebaseUser.uid;
        const path = `users/${uid}`;
        try {
          await updateDoc(doc(db, 'users', uid), {
            planId: profile?.planId ?? 'all-access',
            billingCadence: currentCadence,
            status,
            nextBillingDate: nextDate,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, path);
        }
      }
    },
    [mode, firebaseUser, profile]
  );

  const updateMemberDetails = useCallback(
    async (details: { fullName: string; phone: string; emergencyContact: string }) => {
      const fullName = details.fullName.trim().slice(0, 100);
      const phone = details.phone.trim().slice(0, 30);
      const emergencyContact = details.emergencyContact.trim().slice(0, 120);

      if (fullName.length < 2) {
        return;
      }

      if (mode === 'demo') {
        setProfile((prev) =>
          prev
            ? {
                ...prev,
                fullName,
                phone,
                emergencyContact,
              }
            : prev
        );
        return;
      }

      if (mode === 'firebase' && firebaseUser) {
        const uid = firebaseUser.uid;
        const path = `users/${uid}`;
        try {
          await updateDoc(doc(db, 'users', uid), {
            fullName,
            phone,
            emergencyContact,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, path);
        }
      }
    },
    [mode, firebaseUser]
  );

  const addWorkoutLog = useCallback(
    async (input: NewWorkoutInput) => {
      const sanitized: Omit<WorkoutLogEntry, 'id' | 'userId'> = {
        exercise: input.exercise.trim().slice(0, 80),
        category: input.category,
        weightLbs: Math.max(0, Math.min(2000, Number(input.weightLbs) || 0)),
        reps: Math.max(0, Math.min(500, Math.round(Number(input.reps) || 0))),
        sets: Math.max(1, Math.min(50, Math.round(Number(input.sets) || 1))),
        durationMinutes: Math.max(0, Math.min(360, Math.round(Number(input.durationMinutes) || 0))),
        rpe: Math.max(1, Math.min(10, Number(input.rpe) || 7)),
        notes: input.notes.trim().slice(0, 300),
        loggedDate: input.loggedDate,
      };

      if (mode === 'demo') {
        const entry: WorkoutLogEntry = {
          id: `w-${Date.now()}`,
          userId: profile?.userId ?? DEMO_MEMBER_PROFILE.userId,
          ...sanitized,
        };
        setWorkouts((prev) => [entry, ...prev].sort((a, b) => b.loggedDate.localeCompare(a.loggedDate)));
        return;
      }

      if (mode === 'firebase' && firebaseUser) {
        const uid = firebaseUser.uid;
        const workoutId = sanitizeId(`w_${Date.now()}`);
        const path = `users/${uid}/workouts/${workoutId}`;
        try {
          await setDoc(doc(db, 'users', uid, 'workouts', workoutId), {
            userId: uid,
            ...sanitized,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, path);
        }
      }
    },
    [mode, firebaseUser, profile]
  );

  const deleteWorkoutLog = useCallback(
    async (workoutId: string) => {
      if (mode === 'demo') {
        setWorkouts((prev) => prev.filter((w) => w.id !== workoutId));
        return;
      }
      if (mode === 'firebase' && firebaseUser) {
        const uid = firebaseUser.uid;
        const path = `users/${uid}/workouts/${workoutId}`;
        try {
          await deleteDoc(doc(db, 'users', uid, 'workouts', workoutId));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, path);
        }
      }
    },
    [mode, firebaseUser]
  );

  const value = useMemo<MemberContextValue>(
    () => ({
      mode,
      authLoading,
      authError,
      firebaseUser,
      profile,
      invoices,
      workouts,
      bookings,
      reservedClassIds,
      signInWithGoogle,
      enterDemoPortal,
      signOut,
      toggleClassReservation,
      cancelBooking,
      recordMembershipCheckout,
      updatePaymentMethodOnFile,
      updateMembershipPlan,
      updateMembershipStatus,
      updateMemberDetails,
      addWorkoutLog,
      deleteWorkoutLog,
    }),
    [
      mode,
      authLoading,
      authError,
      firebaseUser,
      profile,
      invoices,
      workouts,
      bookings,
      reservedClassIds,
      signInWithGoogle,
      enterDemoPortal,
      signOut,
      toggleClassReservation,
      cancelBooking,
      recordMembershipCheckout,
      updatePaymentMethodOnFile,
      updateMembershipPlan,
      updateMembershipStatus,
      updateMemberDetails,
      addWorkoutLog,
      deleteWorkoutLog,
    ]
  );

  return <MemberContext.Provider value={value}>{children}</MemberContext.Provider>;
}

export function useMember() {
  const ctx = useContext(MemberContext);
  if (!ctx) {
    throw new Error('useMember must be used within MemberProvider');
  }
  return ctx;
}

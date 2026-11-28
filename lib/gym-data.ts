export type DayOfWeek = 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat' | 'Sun';
export type ClassCategory = 'Strength' | 'Conditioning' | 'Mobility' | 'Boxing';
export type PlanId = 'open-floor' | 'all-access' | 'coached-unlimited';
export type BillingCadence = 'monthly' | 'annual';
export type MembershipStatus = 'active' | 'paused' | 'cancelled';
export type CardBrand = 'Visa' | 'Mastercard' | 'Amex' | 'Discover' | 'None';

export interface GymClass {
  id: string;
  name: string;
  category: ClassCategory;
  day: DayOfWeek;
  startTime: string;
  durationMinutes: number;
  coachId: string;
  coachName: string;
  zone: string;
  capacity: number;
  bookedCount: number;
  level: string;
  description: string;
}

export interface Trainer {
  id: string;
  name: string;
  role: string;
  credentials: string;
  experienceYears: number;
  imageUrl: string;
  imageAlt: string;
  specialties: string[];
  bio: string;
  coachingNote: string;
  availability: string;
}

export interface MembershipPlan {
  id: PlanId;
  name: string;
  audience: string;
  monthlyCents: number;
  annualMonthlyEquivalentCents: number;
  annualTotalCents: number;
  summary: string;
  featured?: boolean;
  inclusions: string[];
}

export interface MemberProfileData {
  userId: string;
  fullName: string;
  email: string;
  phone: string;
  emergencyContact: string;
  planId: PlanId;
  billingCadence: BillingCadence;
  status: MembershipStatus;
  nextBillingDate: string;
  paymentCardBrand: CardBrand;
  paymentCardLast4: string;
  paymentCardExp: string;
  paymentTokenId: string;
}

export interface BillingInvoiceData {
  id: string;
  userId: string;
  receiptNumber: string;
  planId: PlanId;
  planName: string;
  billingCadence: BillingCadence;
  amountCents: number;
  status: 'paid' | 'pending' | 'refunded';
  cardBrand: Exclude<CardBrand, 'None'>;
  cardLast4: string;
  billingPeriod: string;
  createdAtIso: string;
}

export interface WorkoutLogEntry {
  id: string;
  userId: string;
  exercise: string;
  category: 'strength' | 'conditioning' | 'mobility' | 'boxing';
  weightLbs: number;
  reps: number;
  sets: number;
  durationMinutes: number;
  rpe: number;
  notes: string;
  loggedDate: string; // YYYY-MM-DD
}

export interface ClassBookingData {
  id: string;
  userId: string;
  classId: string;
  className: string;
  coachName: string;
  dayOfWeek: DayOfWeek;
  startTime: string;
  sessionDate: string;
  status: 'confirmed' | 'cancelled';
}

export const GYM_INFO = {
  name: 'DFC Gym',
  streetAddress: '418 Mercer Ave, Ground Floor',
  neighbourhood: 'Northside District',
  cityPostal: 'Chicago, IL 60614',
  phone: '(312) 555-0194',
  email: 'frontdesk@dfcgym.local',
  weekdayHours: '5:30 AM – 10:00 PM',
  weekendHours: '7:00 AM – 8:00 PM',
  quietHours: '10:00 AM – 3:30 PM weekdays',
  transitNote: '3-minute walk from Armitage Station (Brown Line). Covered bike racks inside the Mercer courtyard and free 2-hour member parking behind the annex.',
  heroImage: '/images/hero_gym_floor_1795789240935.jpg',
  facilityImage: '/images/facility_turf_sauna_1795789240936.jpg',
};

export const FACILITY_SPECS = [
  {
    label: 'Strength Floor',
    detail: 'Six competition-spec power racks, maple Olympic lifting platforms, calibrated kilo & pound plates, dumbbells from 5 to 120 lbs, and dedicated cable stacks.',
  },
  {
    label: 'Conditioning Lane',
    detail: '40-meter indoor sled turf, eight Concept2 RowErgs, four SkiErgs, Rogue Echo bikes, and competition cast-iron kettlebells up to 48 kg.',
  },
  {
    label: 'Boxing & Mobility Studio',
    detail: 'Eight hanging leather heavy bags, double-end bags, spring-floor mats, gymnastics rings, and stall bars in a sunlit corner bay.',
  },
  {
    label: 'Locker Rooms & Sauna',
    detail: 'Private rain showers, Finnish dry cedar sauna heated to 185°F, complimentary cotton towels, refillable filtered water stations, and keyless day lockers.',
  },
  {
    label: 'Complimentary Onboarding',
    detail: 'Every new member receives a 45-minute movement screen and 4-week starter training template with a staff coach during their first two weeks.',
  },
  {
    label: 'No Crowding Cap',
    detail: 'We cap total active memberships at 340 neighbours so you never wait 20 minutes for a squat rack at 6:00 PM on a Monday.',
  },
];

export const MEMBERSHIP_PLANS: MembershipPlan[] = [
  {
    id: 'open-floor',
    name: 'Open Floor',
    audience: 'For self-guided lifters',
    monthlyCents: 6800,
    annualMonthlyEquivalentCents: 5800,
    annualTotalCents: 69600,
    summary: 'Full access to the strength floor, conditioning turf, boxing bags during open hours, locker rooms, and cedar sauna.',
    inclusions: [
      'Unlimited open gym access, 7 days a week',
      'Cedar dry sauna, private showers, and towel service',
      'Member portal with workout & PR progress tracking',
      'One 45-minute coach onboarding & movement screen',
      'Drop-in group classes at $18 per session',
    ],
  },
  {
    id: 'all-access',
    name: 'All-Access Classes',
    audience: 'For structured group training',
    monthlyCents: 11800,
    annualMonthlyEquivalentCents: 10000,
    annualTotalCents: 120000,
    summary: 'Everything in Open Floor plus unlimited coached small-group Strength, Conditioning, Boxing, and Mobility classes.',
    featured: true,
    inclusions: [
      'Unlimited small-group classes (capped at 14 spots)',
      'Full open gym, turf lane, and cedar sauna access',
      '14-day advance class booking in the member portal',
      'Two free neighbourhood guest passes each month',
      'Quarterly barbell & conditioning benchmark check-in',
    ],
  },
  {
    id: 'coached-unlimited',
    name: 'Coached Unlimited',
    audience: 'For individualized progression',
    monthlyCents: 18500,
    annualMonthlyEquivalentCents: 15700,
    annualTotalCents: 188400,
    summary: 'Combines All-Access Classes with two monthly 1-on-1 personal training sessions and custom programming.',
    inclusions: [
      'Two 60-minute 1-on-1 sessions per month with your coach',
      'Custom 4-week training blocks logged in your portal',
      'Unlimited small-group classes & full open floor access',
      'Priority waitlist placement & four monthly guest passes',
      'Dedicated overnight gear locker included',
    ],
  },
];

export const PLAN_COMPARISON_ROWS = [
  { feature: 'Open gym floor & turf (5:30 AM – 10 PM)', openFloor: 'Unlimited', allAccess: 'Unlimited', coached: 'Unlimited' },
  { feature: 'Small-group coached classes (max 14)', openFloor: '$18 drop-in', allAccess: 'Unlimited', coached: 'Unlimited' },
  { feature: '1-on-1 personal training sessions', openFloor: '$85 / session', allAccess: '$75 / session', coached: '2 / month included' },
  { feature: 'Finnish dry cedar sauna & towel service', openFloor: 'Included', allAccess: 'Included', coached: 'Included' },
  { feature: 'Monthly guest passes for neighbours', openFloor: '1 / quarter', allAccess: '2 / month', coached: '4 / month' },
  { feature: 'Pause or cancel notice', openFloor: 'Anytime, 7 days', allAccess: 'Anytime, 7 days', coached: 'Anytime, 7 days' },
];

export const TRAINERS: Trainer[] = [
  {
    id: 'marcus-delgado',
    name: 'Marcus Delgado',
    role: 'Head Strength Coach',
    credentials: 'CSCS · USA Powerlifting Club Coach',
    experienceYears: 12,
    imageUrl: '/images/trainer_marcus_1795789240827.jpg',
    imageAlt: 'Portrait of Head Strength Coach Marcus Delgado standing near the power racks at DFC Gym',
    specialties: ['Barbell Fundamentals', 'Post-Rehab Strength', 'Hypertrophy Programming'],
    bio: 'Marcus spent eight years working alongside physical therapists before co-founding DFC Gym. He coaches practical, repeatable barbell mechanics for neighbours ranging from first-time lifters to competitive masters athletes.',
    coachingNote: 'Leads Barbell Foundations and Lower Body Strength on Mon, Wed, and Fri.',
    availability: 'Mon–Fri mornings & early evenings',
  },
  {
    id: 'priya-nair',
    name: 'Priya Nair',
    role: 'Conditioning & Engine Coach',
    credentials: 'NSCA-CPT · Former Collegiate Rower',
    experienceYears: 9,
    imageUrl: '/images/trainer_priya_1795789241364.jpg',
    imageAlt: 'Portrait of Conditioning Coach Priya Nair in front of Concept2 rowers at DFC Gym',
    specialties: ['Aerobic Base Building', 'Kettlebell Conditioning', 'Ergometer Pacing'],
    bio: 'A former varsity lightweight rower, Priya builds conditioning blocks that improve heart-rate recovery and real work capacity without turning every workout into reckless exhaustion.',
    coachingNote: 'Leads Turf Engine and Kettlebell Metcon sessions Tue, Thu, and Sat.',
    availability: 'Tue–Sat mornings & midday',
  },
  {
    id: 'hannah-kowalski',
    name: 'Hannah Kowalski',
    role: 'Olympic Lifting & Mobility Coach',
    credentials: 'USAW Level 2 · FRC Mobility Specialist',
    experienceYears: 8,
    imageUrl: '/images/trainer_hannah_1795789240686.jpg',
    imageAlt: 'Portrait of Weightlifting and Mobility Coach Hannah Kowalski on the maple lifting platforms at DFC Gym',
    specialties: ['Snatch & Clean Mechanics', 'Shoulder & Hip Mobility', 'Desk-Worker Posture'],
    bio: 'Hannah bridges technical weightlifting with joint health. Her mobility classes use loaded end-range stretching so members keep their hips, thoracic spine, and ankles moving freely year-round.',
    coachingNote: 'Leads Olympic Lifting Lab and Loaded Mobility on Tue, Thu, and Sun.',
    availability: 'Tue, Thu, Sat & Sun',
  },
  {
    id: 'devon-brooks',
    name: 'Devon Brooks',
    role: 'Boxing & Footwork Coach',
    credentials: 'USA Boxing Certified · 15 Years Ring Coaching',
    experienceYears: 15,
    imageUrl: '/images/trainer_devon_1795789241737.jpg',
    imageAlt: 'Portrait of Boxing Coach Devon Brooks with cotton hand wraps in the boxing studio at DFC Gym',
    specialties: ['Technical Heavy Bag', 'Footwork & Defense', 'Pad Work Conditioning'],
    bio: 'Devon grew up training in South Side boxing clubs and brings crisp fundamentals to DFC Gym—proper stance, guard discipline, and sharp combinations in a welcoming, zero-ego studio.',
    coachingNote: 'Leads Boxing Fundamentals and Technical Bag Rounds on Mon, Wed, Fri, and Sat.',
    availability: 'Mon, Wed, Fri evenings & Sat mornings',
  },
];

export const DAYS_OF_WEEK: DayOfWeek[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export const CLASS_SCHEDULE: GymClass[] = [
  {
    id: 'mon-0600-barbell',
    name: 'Barbell Foundations',
    category: 'Strength',
    day: 'Mon',
    startTime: '6:00 AM',
    durationMinutes: 60,
    coachId: 'marcus-delgado',
    coachName: 'Marcus Delgado',
    zone: 'Main Racks',
    capacity: 12,
    bookedCount: 9,
    level: 'All levels',
    description: 'Progressive squat and press cycle with individualized rack setup and tempo cues.',
  },
  {
    id: 'mon-1200-mobility',
    name: 'Midday Spine & Hip Reset',
    category: 'Mobility',
    day: 'Mon',
    startTime: '12:15 PM',
    durationMinutes: 45,
    coachId: 'hannah-kowalski',
    coachName: 'Hannah Kowalski',
    zone: 'Corner Studio',
    capacity: 14,
    bookedCount: 8,
    level: 'All levels',
    description: 'Guided articular rotations and loaded hip openers built for neighbours working at desks.',
  },
  {
    id: 'mon-1800-boxing',
    name: 'Boxing Fundamentals',
    category: 'Boxing',
    day: 'Mon',
    startTime: '6:00 PM',
    durationMinutes: 55,
    coachId: 'devon-brooks',
    coachName: 'Devon Brooks',
    zone: 'Boxing Bay',
    capacity: 14,
    bookedCount: 11,
    level: 'Beginner–Intermediate',
    description: 'Hand-wrapping, footwork drills, and eight timed heavy bag rounds focusing on clean mechanics.',
  },
  {
    id: 'tue-0630-engine',
    name: 'Turf & Erg Engine',
    category: 'Conditioning',
    day: 'Tue',
    startTime: '6:30 AM',
    durationMinutes: 50,
    coachId: 'priya-nair',
    coachName: 'Priya Nair',
    zone: 'Conditioning Turf',
    capacity: 14,
    bookedCount: 10,
    level: 'All levels',
    description: 'Structured RowErg intervals paired with heavy sled pushes and controlled Zone 3 recovery.',
  },
  {
    id: 'tue-1730-oly',
    name: 'Olympic Lifting Lab',
    category: 'Strength',
    day: 'Tue',
    startTime: '5:30 PM',
    durationMinutes: 60,
    coachId: 'hannah-kowalski',
    coachName: 'Hannah Kowalski',
    zone: 'Maple Platforms',
    capacity: 10,
    bookedCount: 7,
    level: 'Intermediate',
    description: 'Technical clean & jerk progressions, pulling positions, and overhead stability drills.',
  },
  {
    id: 'tue-1845-kb',
    name: 'Kettlebell Strength & Flow',
    category: 'Conditioning',
    day: 'Tue',
    startTime: '6:45 PM',
    durationMinutes: 50,
    coachId: 'priya-nair',
    coachName: 'Priya Nair',
    zone: 'Conditioning Turf',
    capacity: 14,
    bookedCount: 9,
    level: 'All levels',
    description: 'Hardstyle swings, Turkish get-ups, and clean-and-press ladders for total-body durability.',
  },
  {
    id: 'wed-0600-lower',
    name: 'Deadlift & Posterior Chain',
    category: 'Strength',
    day: 'Wed',
    startTime: '6:00 AM',
    durationMinutes: 60,
    coachId: 'marcus-delgado',
    coachName: 'Marcus Delgado',
    zone: 'Main Racks',
    capacity: 12,
    bookedCount: 10,
    level: 'All levels',
    description: 'Trap-bar or conventional deadlifts paired with unilateral hamstring and core work.',
  },
  {
    id: 'wed-1730-boxing',
    name: 'Technical Bag & Mitt Work',
    category: 'Boxing',
    day: 'Wed',
    startTime: '5:30 PM',
    durationMinutes: 60,
    coachId: 'devon-brooks',
    coachName: 'Devon Brooks',
    zone: 'Boxing Bay',
    capacity: 14,
    bookedCount: 12,
    level: 'All levels',
    description: 'Partner mitt combinations, defensive slips, and conditioning rounds with active coaching.',
  },
  {
    id: 'wed-1900-strength',
    name: 'Evening Upper Body Push/Pull',
    category: 'Strength',
    day: 'Wed',
    startTime: '7:00 PM',
    durationMinutes: 55,
    coachId: 'marcus-delgado',
    coachName: 'Marcus Delgado',
    zone: 'Main Racks',
    capacity: 12,
    bookedCount: 6,
    level: 'All levels',
    description: 'Bench press, weighted chin-ups, and scapular stability work in small groups.',
  },
  {
    id: 'thu-0630-kb',
    name: 'Aerobic Threshold Circuit',
    category: 'Conditioning',
    day: 'Thu',
    startTime: '6:30 AM',
    durationMinutes: 50,
    coachId: 'priya-nair',
    coachName: 'Priya Nair',
    zone: 'Conditioning Turf',
    capacity: 14,
    bookedCount: 8,
    level: 'All levels',
    description: 'Sustained 40-minute pacing blocks across SkiErg, BikeErg, and farmer carries.',
  },
  {
    id: 'thu-1800-mobility',
    name: 'Loaded Mobility & Joint Prep',
    category: 'Mobility',
    day: 'Thu',
    startTime: '6:00 PM',
    durationMinutes: 50,
    coachId: 'hannah-kowalski',
    coachName: 'Hannah Kowalski',
    zone: 'Corner Studio',
    capacity: 14,
    bookedCount: 11,
    level: 'All levels',
    description: 'End-range strength for ankles, knees, and shoulders using light kettlebells and stall bars.',
  },
  {
    id: 'fri-0600-fullbody',
    name: 'Full-Body Barbell',
    category: 'Strength',
    day: 'Fri',
    startTime: '6:00 AM',
    durationMinutes: 60,
    coachId: 'marcus-delgado',
    coachName: 'Marcus Delgado',
    zone: 'Main Racks',
    capacity: 12,
    bookedCount: 9,
    level: 'All levels',
    description: 'Compound front squats, bent-over rows, and loaded carries to close out the training week.',
  },
  {
    id: 'fri-1730-boxing',
    name: 'Friday Conditioning & Bags',
    category: 'Boxing',
    day: 'Fri',
    startTime: '5:30 PM',
    durationMinutes: 55,
    coachId: 'devon-brooks',
    coachName: 'Devon Brooks',
    zone: 'Boxing Bay',
    capacity: 14,
    bookedCount: 14,
    level: 'All levels',
    description: 'High-tempo combination rounds, jump rope intervals, and rotational core conditioning.',
  },
  {
    id: 'sat-0830-team',
    name: 'Saturday Turf Conditioning',
    category: 'Conditioning',
    day: 'Sat',
    startTime: '8:30 AM',
    durationMinutes: 60,
    coachId: 'priya-nair',
    coachName: 'Priya Nair',
    zone: 'Conditioning Turf',
    capacity: 16,
    bookedCount: 12,
    level: 'All levels',
    description: 'Partner erg relays, sled marches, and kettlebell complexes to kick off the weekend.',
  },
  {
    id: 'sat-1000-boxing',
    name: 'Weekend Boxing Clinic',
    category: 'Boxing',
    day: 'Sat',
    startTime: '10:00 AM',
    durationMinutes: 60,
    coachId: 'devon-brooks',
    coachName: 'Devon Brooks',
    zone: 'Boxing Bay',
    capacity: 14,
    bookedCount: 10,
    level: 'All levels',
    description: 'Deep dive into jab variations, ring positioning, and structured heavy-bag rounds.',
  },
  {
    id: 'sun-0930-mobility',
    name: 'Sunday Recovery & Stretch',
    category: 'Mobility',
    day: 'Sun',
    startTime: '9:30 AM',
    durationMinutes: 60,
    coachId: 'hannah-kowalski',
    coachName: 'Hannah Kowalski',
    zone: 'Corner Studio',
    capacity: 16,
    bookedCount: 9,
    level: 'All levels',
    description: 'Slow-paced diaphragmatic breathing, deep tissue work, and full-body joint restoration.',
  },
];

export const GYM_FAQS = [
  {
    question: 'Are there annual lock-in contracts or cancellation fees?',
    answer: 'No. Monthly memberships run month-to-month and can be paused or cancelled anytime from your Member Portal with 7 days notice before your next billing date. No phone calls or certified letters required.',
  },
  {
    question: 'Can I try the gym before signing up?',
    answer: 'Yes. Neighbourhood residents can book a complimentary 1-day guest pass and 15-minute floor tour right below, or drop into any open-floor session for $20.',
  },
  {
    question: 'I have never lifted with barbells before. Where should I start?',
    answer: 'Every membership includes a complimentary 45-minute onboarding session with a coach. We walk through rack setup, safe movement patterns, and build a straightforward 4-week plan before you join group classes.',
  },
  {
    question: 'How does monthly billing and receipt management work?',
    answer: 'Cards are tokenized securely at checkout—we never store raw card numbers. Your Member Portal lets you view and print monthly invoices, swap plans, pause billing during travel, or update your card in seconds.',
  },
];

export const DEMO_MEMBER_PROFILE: MemberProfileData = {
  userId: 'demo-member-alex',
  fullName: 'Alex Rivera',
  email: 'alex.rivera@northside.local',
  phone: '(312) 555-0148',
  emergencyContact: 'Sam Rivera — (312) 555-0182',
  planId: 'all-access',
  billingCadence: 'monthly',
  status: 'active',
  nextBillingDate: '2026-12-01',
  paymentCardBrand: 'Visa',
  paymentCardLast4: '4242',
  paymentCardExp: '09/29',
  paymentTokenId: 'tok_dfc_demo_4242',
};

export const DEMO_INVOICES: BillingInvoiceData[] = [
  {
    id: 'inv-2026-11',
    userId: 'demo-member-alex',
    receiptNumber: 'DFC-2026-1101',
    planId: 'all-access',
    planName: 'All-Access Classes',
    billingCadence: 'monthly',
    amountCents: 11800,
    status: 'paid',
    cardBrand: 'Visa',
    cardLast4: '4242',
    billingPeriod: 'Nov 1 – Nov 30, 2026',
    createdAtIso: '2026-11-01T09:00:00Z',
  },
  {
    id: 'inv-2026-10',
    userId: 'demo-member-alex',
    receiptNumber: 'DFC-2026-1001',
    planId: 'all-access',
    planName: 'All-Access Classes',
    billingCadence: 'monthly',
    amountCents: 11800,
    status: 'paid',
    cardBrand: 'Visa',
    cardLast4: '4242',
    billingPeriod: 'Oct 1 – Oct 31, 2026',
    createdAtIso: '2026-10-01T09:00:00Z',
  },
  {
    id: 'inv-2026-09',
    userId: 'demo-member-alex',
    receiptNumber: 'DFC-2026-0901',
    planId: 'all-access',
    planName: 'All-Access Classes',
    billingCadence: 'monthly',
    amountCents: 11800,
    status: 'paid',
    cardBrand: 'Visa',
    cardLast4: '4242',
    billingPeriod: 'Sep 1 – Sep 30, 2026',
    createdAtIso: '2026-09-01T09:00:00Z',
  },
  {
    id: 'inv-2026-08',
    userId: 'demo-member-alex',
    receiptNumber: 'DFC-2026-0801',
    planId: 'open-floor',
    planName: 'Open Floor',
    billingCadence: 'monthly',
    amountCents: 6800,
    status: 'paid',
    cardBrand: 'Visa',
    cardLast4: '4242',
    billingPeriod: 'Aug 1 – Aug 31, 2026',
    createdAtIso: '2026-08-01T09:00:00Z',
  },
];

export const DEMO_WORKOUT_LOGS: WorkoutLogEntry[] = [
  {
    id: 'w-01',
    userId: 'demo-member-alex',
    exercise: 'Back Squat',
    category: 'strength',
    weightLbs: 225,
    reps: 5,
    sets: 4,
    durationMinutes: 55,
    rpe: 8,
    notes: 'Controlled 2-second descent, solid bar speed on final set.',
    loggedDate: '2026-11-25',
  },
  {
    id: 'w-02',
    userId: 'demo-member-alex',
    exercise: 'Trap Bar Deadlift',
    category: 'strength',
    weightLbs: 285,
    reps: 5,
    sets: 3,
    durationMinutes: 50,
    rpe: 8.5,
    notes: 'Beltless top set; grip felt locked in.',
    loggedDate: '2026-11-22',
  },
  {
    id: 'w-03',
    userId: 'demo-member-alex',
    exercise: 'Barbell Bench Press',
    category: 'strength',
    weightLbs: 165,
    reps: 6,
    sets: 4,
    durationMinutes: 45,
    rpe: 7.5,
    notes: 'Paused first rep of each set on chest.',
    loggedDate: '2026-11-19',
  },
  {
    id: 'w-04',
    userId: 'demo-member-alex',
    exercise: '5000m RowErg',
    category: 'conditioning',
    weightLbs: 0,
    reps: 1,
    sets: 1,
    durationMinutes: 20,
    rpe: 8,
    notes: 'Average split 1:58.4 / 500m at 24 spm with Priya.',
    loggedDate: '2026-11-17',
  },
  {
    id: 'w-05',
    userId: 'demo-member-alex',
    exercise: 'Back Squat',
    category: 'strength',
    weightLbs: 215,
    reps: 5,
    sets: 4,
    durationMinutes: 55,
    rpe: 8,
    notes: 'Moved cleanly after hip opener warm-up.',
    loggedDate: '2026-11-14',
  },
  {
    id: 'w-06',
    userId: 'demo-member-alex',
    exercise: 'Trap Bar Deadlift',
    category: 'strength',
    weightLbs: 275,
    reps: 5,
    sets: 3,
    durationMinutes: 50,
    rpe: 8,
    notes: 'Steady hinge mechanics throughout.',
    loggedDate: '2026-11-10',
  },
  {
    id: 'w-07',
    userId: 'demo-member-alex',
    exercise: 'Back Squat',
    category: 'strength',
    weightLbs: 205,
    reps: 5,
    sets: 4,
    durationMinutes: 50,
    rpe: 7.5,
    notes: 'Cycle week 1 baseline.',
    loggedDate: '2026-11-04',
  },
  {
    id: 'w-08',
    userId: 'demo-member-alex',
    exercise: 'Overhead Press',
    category: 'strength',
    weightLbs: 110,
    reps: 6,
    sets: 3,
    durationMinutes: 45,
    rpe: 8,
    notes: 'Strict lockout, braced core.',
    loggedDate: '2026-11-01',
  },
];

export const DEMO_BOOKINGS: ClassBookingData[] = [
  {
    id: 'bk-01',
    userId: 'demo-member-alex',
    classId: 'mon-0600-barbell',
    className: 'Barbell Foundations',
    coachName: 'Marcus Delgado',
    dayOfWeek: 'Mon',
    startTime: '6:00 AM',
    sessionDate: '2026-11-30',
    status: 'confirmed',
  },
  {
    id: 'bk-02',
    userId: 'demo-member-alex',
    classId: 'wed-1730-boxing',
    className: 'Technical Bag & Mitt Work',
    coachName: 'Devon Brooks',
    dayOfWeek: 'Wed',
    startTime: '5:30 PM',
    sessionDate: '2026-12-02',
    status: 'confirmed',
  },
];

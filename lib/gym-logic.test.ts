import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculatePlanPricing,
  computeNextBillingDate,
  detectCardBrand,
  formatCardNumberInput,
  formatCurrencyCents,
  parseExpiryString,
  validateCardNumberLuhn,
  validateCvc,
  validateExpiry,
} from './billing';
import { canReserveClass, filterClasses, getSpotsRemaining } from './schedule';
import { computeExercisePrs, computeMonthlySummary, estimateOneRepMax, getExerciseHistory } from './progress';
import { CLASS_SCHEDULE, DEMO_WORKOUT_LOGS } from './gym-data';

test('billing: Luhn validation accepts valid test cards and rejects tampered numbers', () => {
  assert.equal(validateCardNumberLuhn('4242 4242 4242 4242'), true);
  assert.equal(validateCardNumberLuhn('4242 4242 4242 4243'), false);
  assert.equal(validateCardNumberLuhn('5555 5555 5555 4444'), true);
  assert.equal(validateCardNumberLuhn('1234'), false);
});

test('billing: card brand detection and input formatting', () => {
  assert.equal(detectCardBrand('4242424242424242'), 'Visa');
  assert.equal(detectCardBrand('5555555555554444'), 'Mastercard');
  assert.equal(detectCardBrand('378282246310005'), 'Amex');
  assert.equal(detectCardBrand('6011111111111117'), 'Discover');
  assert.equal(formatCardNumberInput('4242424242424242'), '4242 4242 4242 4242');
});

test('billing: expiry date and CVC validation reject past dates and short codes', () => {
  const refDate = new Date('2026-11-27T00:00:00Z');
  assert.deepEqual(parseExpiryString('09/29'), { month: 9, year: 2029 });
  assert.equal(parseExpiryString('13/29'), null);
  assert.equal(validateExpiry(11, 2026, refDate), true);
  assert.equal(validateExpiry(10, 2026, refDate), false);
  assert.equal(validateExpiry(1, 2025, refDate), false);
  assert.equal(validateCvc('424', 'Visa'), true);
  assert.equal(validateCvc('42', 'Visa'), false);
  assert.equal(validateCvc('1234', 'Amex'), true);
  assert.equal(validateCvc('123', 'Amex'), false);
});

test('billing: plan pricing and next billing date calculations', () => {
  const monthly = calculatePlanPricing('all-access', 'monthly');
  assert.equal(monthly.totalCents, 11800);
  assert.equal(monthly.annualSavingsCents, 0);
  assert.equal(formatCurrencyCents(monthly.totalCents), '$118');

  const annual = calculatePlanPricing('all-access', 'annual');
  assert.equal(annual.totalCents, 120000);
  assert.equal(annual.annualSavingsCents, 21600);
  assert.equal(annual.monthlyEquivalentCents, 10000);

  const start = new Date('2026-11-27T00:00:00Z');
  assert.equal(computeNextBillingDate(start, 'monthly'), '2026-12-27');
  assert.equal(computeNextBillingDate(start, 'annual'), '2027-11-27');
});

test('schedule: filters by day and category and enforces class capacity', () => {
  const tueStrength = filterClasses(CLASS_SCHEDULE, { day: 'Tue', category: 'Strength' });
  assert.equal(tueStrength.length, 1);
  assert.equal(tueStrength[0].id, 'tue-1730-oly');

  const fullClass = CLASS_SCHEDULE.find((c) => c.id === 'fri-1730-boxing')!;
  assert.equal(getSpotsRemaining(fullClass, new Set()), 0);
  assert.equal(canReserveClass(fullClass, new Set()).allowed, false);

  const openClass = CLASS_SCHEDULE.find((c) => c.id === 'mon-0600-barbell')!;
  assert.equal(getSpotsRemaining(openClass, new Set()), 3);
  assert.equal(getSpotsRemaining(openClass, new Set([openClass.id])), 2);
  assert.equal(canReserveClass(openClass, new Set([openClass.id])).allowed, false);
});

test('progress: Epley 1RM, personal records, history trends, and 30-day summary', () => {
  assert.equal(estimateOneRepMax(225, 1), 225);
  assert.equal(estimateOneRepMax(225, 5), 263);
  assert.equal(estimateOneRepMax(0, 5), 0);

  const prs = computeExercisePrs(DEMO_WORKOUT_LOGS);
  assert.equal(prs[0].exercise, 'Trap Bar Deadlift');
  assert.equal(prs[0].bestWeightLbs, 285);
  assert.equal(prs[0].estimatedOneRepMax, 333);

  const squatHistory = getExerciseHistory(DEMO_WORKOUT_LOGS, 'Back Squat');
  assert.equal(squatHistory.length, 3);
  assert.equal(squatHistory[0].weightLbs, 205);
  assert.equal(squatHistory[2].weightLbs, 225);

  const summary = computeMonthlySummary(DEMO_WORKOUT_LOGS, '2026-11-27');
  assert.equal(summary.totalSessionsLast30Days, 8);
  assert.ok(summary.totalVolumeLbsLast30Days > 10000);
});

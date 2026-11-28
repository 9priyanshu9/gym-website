import { BillingCadence, CardBrand, MEMBERSHIP_PLANS, PlanId } from './gym-data';

export interface PlanPricingBreakdown {
  planId: PlanId;
  planName: string;
  cadence: BillingCadence;
  subtotalCents: number;
  annualSavingsCents: number;
  monthlyEquivalentCents: number;
  totalCents: number;
}

export function stripCardDigits(raw: string): string {
  return raw.replace(/\D/g, '');
}

export function formatCardNumberInput(raw: string): string {
  const digits = stripCardDigits(raw).slice(0, 16);
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
}

export function detectCardBrand(raw: string): Exclude<CardBrand, 'None'> | 'Unknown' {
  const digits = stripCardDigits(raw);
  if (/^4\d{12,18}$/.test(digits) || digits.startsWith('4')) {
    return 'Visa';
  }
  if (/^(5[1-5]|222[1-9]|22[3-9]\d|2[3-6]\d{2}|27[01]\d|2720)/.test(digits)) {
    return 'Mastercard';
  }
  if (/^3[47]/.test(digits)) {
    return 'Amex';
  }
  if (/^(6011|65|64[4-9])/.test(digits)) {
    return 'Discover';
  }
  return 'Unknown';
}

export function validateCardNumberLuhn(raw: string): boolean {
  const digits = stripCardDigits(raw);
  if (digits.length < 13 || digits.length > 19) {
    return false;
  }
  let sum = 0;
  let doubleDigit = false;
  for (let i = digits.length - 1; i >= 0; i -= 1) {
    let digit = Number(digits[i]);
    if (Number.isNaN(digit)) {
      return false;
    }
    if (doubleDigit) {
      digit *= 2;
      if (digit > 9) {
        digit -= 9;
      }
    }
    sum += digit;
    doubleDigit = !doubleDigit;
  }
  return sum % 10 === 0;
}

export function parseExpiryString(expiry: string): { month: number; year: number } | null {
  const cleaned = expiry.trim();
  const match = cleaned.match(/^(0[1-9]|1[0-2])\s*\/\s*(\d{2}|\d{4})$/);
  if (!match) {
    return null;
  }
  const month = Number(match[1]);
  const rawYear = Number(match[2]);
  const year = rawYear < 100 ? 2000 + rawYear : rawYear;
  return { month, year };
}

export function validateExpiry(month: number, year: number, now: Date = new Date()): boolean {
  if (!Number.isInteger(month) || month < 1 || month > 12) {
    return false;
  }
  if (!Number.isInteger(year) || year < 2000 || year > 2099) {
    return false;
  }
  const currentYear = now.getUTCFullYear();
  const currentMonth = now.getUTCMonth() + 1;
  if (year < currentYear) {
    return false;
  }
  if (year === currentYear && month < currentMonth) {
    return false;
  }
  return true;
}

export function validateCvc(cvc: string, brand: Exclude<CardBrand, 'None'> | 'Unknown'): boolean {
  const digits = stripCardDigits(cvc);
  if (brand === 'Amex') {
    return digits.length === 4;
  }
  return digits.length === 3 || digits.length === 4;
}

export function calculatePlanPricing(planId: PlanId, cadence: BillingCadence): PlanPricingBreakdown {
  const plan = MEMBERSHIP_PLANS.find((p) => p.id === planId) ?? MEMBERSHIP_PLANS[1];
  if (cadence === 'annual') {
    const regularAnnual = plan.monthlyCents * 12;
    const annualSavingsCents = regularAnnual - plan.annualTotalCents;
    return {
      planId: plan.id,
      planName: plan.name,
      cadence,
      subtotalCents: plan.annualTotalCents,
      annualSavingsCents,
      monthlyEquivalentCents: plan.annualMonthlyEquivalentCents,
      totalCents: plan.annualTotalCents,
    };
  }
  return {
    planId: plan.id,
    planName: plan.name,
    cadence,
    subtotalCents: plan.monthlyCents,
    annualSavingsCents: 0,
    monthlyEquivalentCents: plan.monthlyCents,
    totalCents: plan.monthlyCents,
  };
}

export function formatCurrencyCents(cents: number): string {
  const dollars = cents / 100;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(dollars);
}

export function computeNextBillingDate(fromDate: Date, cadence: BillingCadence): string {
  const next = new Date(Date.UTC(fromDate.getUTCFullYear(), fromDate.getUTCMonth(), fromDate.getUTCDate()));
  if (cadence === 'annual') {
    next.setUTCFullYear(next.getUTCFullYear() + 1);
  } else {
    next.setUTCMonth(next.getUTCMonth() + 1);
  }
  return next.toISOString().slice(0, 10);
}

export function formatBillingPeriod(fromDate: Date, cadence: BillingCadence): string {
  const endDate = new Date(Date.UTC(fromDate.getUTCFullYear(), fromDate.getUTCMonth(), fromDate.getUTCDate()));
  if (cadence === 'annual') {
    endDate.setUTCFullYear(endDate.getUTCFullYear() + 1);
  } else {
    endDate.setUTCMonth(endDate.getUTCMonth() + 1);
  }
  endDate.setUTCDate(endDate.getUTCDate() - 1);

  const fmt = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
  return `${fmt.format(fromDate)} – ${fmt.format(endDate)}`;
}

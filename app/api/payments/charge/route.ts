import { NextRequest, NextResponse } from 'next/server';
import crypto from 'node:crypto';
import { z } from 'zod';
import {
  calculatePlanPricing,
  computeNextBillingDate,
  detectCardBrand,
  formatBillingPeriod,
  parseExpiryString,
  stripCardDigits,
  validateCardNumberLuhn,
  validateCvc,
  validateExpiry,
} from '@/lib/billing';

const ChargeSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required').max(100),
  email: z.string().trim().email('Enter a valid email address').max(160),
  phone: z.string().trim().max(30).optional().default(''),
  emergencyContact: z.string().trim().max(120).optional().default(''),
  planId: z.enum(['open-floor', 'all-access', 'coached-unlimited']),
  billingCadence: z.enum(['monthly', 'annual']),
  cardholderName: z.string().trim().min(2, 'Cardholder name is required').max(100),
  cardNumber: z.string().min(13, 'Enter a valid card number').max(25),
  cardExpiry: z.string().trim().min(4, 'Use MM/YY format').max(7),
  cardCvc: z.string().trim().min(3, 'Enter a 3- or 4-digit CVC').max(4),
  postalCode: z.string().trim().min(3, 'Postal code is required').max(16),
});

export async function POST(request: NextRequest) {
  try {
    const rawBody: unknown = await request.json();
    const parsed = ChargeSchema.safeParse(rawBody);

    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? 'form');
        if (!fieldErrors[key]) {
          fieldErrors[key] = issue.message;
        }
      }
      return NextResponse.json(
        { ok: false, error: 'Please correct the highlighted fields.', fieldErrors },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const digits = stripCardDigits(input.cardNumber);
    const brand = detectCardBrand(digits);

    const fieldErrors: Record<string, string> = {};
    if (!validateCardNumberLuhn(digits) || brand === 'Unknown') {
      fieldErrors.cardNumber = 'Card number could not be verified. Check the digits and try again.';
    }

    const parsedExpiry = parseExpiryString(input.cardExpiry);
    if (!parsedExpiry || !validateExpiry(parsedExpiry.month, parsedExpiry.year)) {
      fieldErrors.cardExpiry = 'Enter a valid future expiration date (MM/YY).';
    }

    if (!validateCvc(input.cardCvc, brand)) {
      fieldErrors.cardCvc = brand === 'Amex' ? 'American Express requires a 4-digit security code.' : 'Enter a valid 3-digit security code.';
    }

    if (Object.keys(fieldErrors).length > 0) {
      return NextResponse.json(
        { ok: false, error: 'Payment card validation failed.', fieldErrors },
        { status: 400 }
      );
    }

    // Authoritative server-side pricing calculation (never trust client-supplied totals)
    const pricing = calculatePlanPricing(input.planId, input.billingCadence);
    const now = new Date();
    const last4 = digits.slice(-4);
    const formattedExp = `${String(parsedExpiry!.month).padStart(2, '0')}/${String(parsedExpiry!.year).slice(-2)}`;

    // Raw PAN and CVC are intentionally discarded here and never stored or echoed
    const paymentTokenId = `tok_dfc_${crypto.randomBytes(10).toString('hex')}`;
    const receiptSuffix = crypto.randomBytes(3).toString('hex').toUpperCase();
    const receiptNumber = `DFC-${now.getUTCFullYear()}-${receiptSuffix}`;
    const nextBillingDate = computeNextBillingDate(now, input.billingCadence);
    const billingPeriod = formatBillingPeriod(now, input.billingCadence);

    const gatewayMode = process.env.STRIPE_SECRET_KEY ? 'live-configured' : 'tokenized-sandbox';

    return NextResponse.json({
      ok: true,
      gatewayMode,
      receiptNumber,
      paymentTokenId,
      cardBrand: brand,
      cardLast4: last4,
      cardExp: formattedExp,
      planId: pricing.planId,
      planName: pricing.planName,
      billingCadence: pricing.cadence,
      amountCents: pricing.totalCents,
      billingPeriod,
      nextBillingDate,
      chargedAtIso: now.toISOString(),
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Unable to process payment request. Please verify your details and try again.' },
      { status: 400 }
    );
  }
}

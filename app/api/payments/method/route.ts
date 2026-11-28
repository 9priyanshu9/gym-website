import { NextRequest, NextResponse } from 'next/server';
import crypto from 'node:crypto';
import { z } from 'zod';
import {
  detectCardBrand,
  parseExpiryString,
  stripCardDigits,
  validateCardNumberLuhn,
  validateCvc,
  validateExpiry,
} from '@/lib/billing';

const UpdateMethodSchema = z.object({
  cardholderName: z.string().trim().min(2, 'Cardholder name is required').max(100),
  cardNumber: z.string().min(13, 'Enter a valid card number').max(25),
  cardExpiry: z.string().trim().min(4, 'Use MM/YY format').max(7),
  cardCvc: z.string().trim().min(3, 'Enter a valid security code').max(4),
  postalCode: z.string().trim().min(3, 'Postal code is required').max(16),
});

export async function POST(request: NextRequest) {
  try {
    const rawBody: unknown = await request.json();
    const parsed = UpdateMethodSchema.safeParse(rawBody);

    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? 'form');
        if (!fieldErrors[key]) {
          fieldErrors[key] = issue.message;
        }
      }
      return NextResponse.json(
        { ok: false, error: 'Please check your card details.', fieldErrors },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const digits = stripCardDigits(input.cardNumber);
    const brand = detectCardBrand(digits);

    const fieldErrors: Record<string, string> = {};
    if (!validateCardNumberLuhn(digits) || brand === 'Unknown') {
      fieldErrors.cardNumber = 'Card number failed verification.';
    }

    const parsedExpiry = parseExpiryString(input.cardExpiry);
    if (!parsedExpiry || !validateExpiry(parsedExpiry.month, parsedExpiry.year)) {
      fieldErrors.cardExpiry = 'Card expiration must be in the future (MM/YY).';
    }

    if (!validateCvc(input.cardCvc, brand)) {
      fieldErrors.cardCvc = 'Enter a valid security code.';
    }

    if (Object.keys(fieldErrors).length > 0) {
      return NextResponse.json(
        { ok: false, error: 'Card validation failed.', fieldErrors },
        { status: 400 }
      );
    }

    const last4 = digits.slice(-4);
    const formattedExp = `${String(parsedExpiry!.month).padStart(2, '0')}/${String(parsedExpiry!.year).slice(-2)}`;
    const paymentTokenId = `tok_dfc_${crypto.randomBytes(10).toString('hex')}`;

    return NextResponse.json({
      ok: true,
      paymentTokenId,
      cardBrand: brand,
      cardLast4: last4,
      cardExp: formattedExp,
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Unable to update payment method.' },
      { status: 400 }
    );
  }
}

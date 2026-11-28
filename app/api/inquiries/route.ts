import { NextRequest, NextResponse } from 'next/server';
import crypto from 'node:crypto';
import { z } from 'zod';

const InquirySchema = z.object({
  inquiryType: z.enum(['guest-pass', 'pt-intro', 'general']),
  fullName: z.string().trim().min(2, 'Please enter your name').max(100),
  email: z.string().trim().email('Please enter a valid email address').max(160),
  phone: z.string().trim().max(30).optional().default(''),
  trainerName: z.string().trim().max(80).optional().default(''),
  preferredTime: z.string().trim().min(2, 'Select a preferred visit window').max(60),
  notes: z.string().trim().max(500).optional().default(''),
});

export async function POST(request: NextRequest) {
  try {
    const rawBody: unknown = await request.json();
    const parsed = InquirySchema.safeParse(rawBody);

    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? 'form');
        if (!fieldErrors[key]) {
          fieldErrors[key] = issue.message;
        }
      }
      return NextResponse.json(
        { ok: false, error: 'Please complete the required fields.', fieldErrors },
        { status: 400 }
      );
    }

    const prefix = parsed.data.inquiryType === 'pt-intro' ? 'DFC-PT' : 'DFC-PASS';
    const referenceCode = `${prefix}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

    return NextResponse.json({
      ok: true,
      referenceCode,
      inquiryType: parsed.data.inquiryType,
      fullName: parsed.data.fullName,
      preferredTime: parsed.data.preferredTime,
      trainerName: parsed.data.trainerName,
      submittedAtIso: new Date().toISOString(),
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Could not submit your request. Please try again.' },
      { status: 400 }
    );
  }
}

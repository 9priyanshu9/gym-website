import React, { Suspense } from 'react';
import { MembershipCheckout } from '@/components/MembershipCheckout';

export default function JoinPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8 py-16 text-sm text-[#52565E]">
          Loading membership checkout...
        </div>
      }
    >
      <MembershipCheckout />
    </Suspense>
  );
}

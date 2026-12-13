import { NextResponse } from 'next/server';

import { createClient } from '@/lib/supabase/server';
import { resolveEffectiveProfile } from '@/lib/server/effectiveProfile';
import { getDevBypassTier } from '@/lib/devAuthBypass';

export async function GET() {
  const devTier = getDevBypassTier();
  if (devTier) {
    return NextResponse.json({
      billingTier: devTier,
      effectiveTier: devTier,
      tierSource: 'billing',
      overrideExpiresAt: null,
      subscriptionStatus: devTier === 'free' ? null : 'active',
      billingInterval: devTier === 'pro' || devTier === 'analyst' ? 'month' : null,
      currentPeriodEnd: null,
      trialEndsAt: null,
      cancelAtPeriodEnd: false,
      angelStatus: devTier === 'angel' ? 'active' : null,
    }, { headers: { 'Cache-Control': 'private, no-store' } });
  }

  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const profile = await resolveEffectiveProfile(user.id);
    return NextResponse.json({
      billingTier: profile.billingTier,
      effectiveTier: profile.effectiveTier,
      tierSource: profile.tierSource,
      overrideExpiresAt: profile.overrideExpiresAt,
      subscriptionStatus: profile.subscriptionStatus,
      billingInterval: profile.billingInterval,
      currentPeriodEnd: profile.currentPeriodEnd,
      trialEndsAt: profile.trialEndsAt,
      cancelAtPeriodEnd: profile.cancelAtPeriodEnd,
      angelStatus: profile.angelStatus,
    }, {
      headers: { 'Cache-Control': 'private, no-store' },
    });
  } catch {
    return NextResponse.json({ error: 'Unable to load account profile' }, { status: 503 });
  }
}

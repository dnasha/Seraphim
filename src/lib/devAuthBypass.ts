/**
 * Local development auth bypass.
 *
 * Set NEXT_PUBLIC_DEV_AUTH_BYPASS=<free|pro|analyst|angel> in .env.local and
 * restart `bun run dev` to be signed in as a fake user with that tier, without
 * Supabase Auth. Only active when NODE_ENV === 'development' (`next dev`);
 * production builds compile this to `null` and ignore the variable.
 */

import type { UserTier } from '@/lib/entitlements';

export const DEV_BYPASS_USER_ID = '00000000-0000-4000-8000-00000000d0e5';
export const DEV_BYPASS_EMAIL = 'dev-user@localhost.test';

const BYPASS_TIERS: readonly UserTier[] = ['free', 'pro', 'analyst', 'angel'];

export function getDevBypassTier(): Exclude<UserTier, 'guest'> | null {
  if (process.env.NODE_ENV !== 'development') return null;
  const value = process.env.NEXT_PUBLIC_DEV_AUTH_BYPASS?.trim().toLowerCase();
  if (!value) return null;
  return (BYPASS_TIERS as readonly string[]).includes(value)
    ? (value as Exclude<UserTier, 'guest'>)
    : null;
}

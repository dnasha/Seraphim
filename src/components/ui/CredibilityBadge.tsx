/**
 * Credibility tier mark shared by story cards, the map popup and filters.
 * Each tier has a distinct glyph (filled badge, outline check, dashed circle)
 * so the state is not conveyed by colour alone, and the label is exposed to
 * assistive technology.
 */

import { CREDIBILITY_GLYPH_PATHS, getCredibilityStyle } from '@/lib/styles/colors';

interface CredibilityBadgeProps {
  tier?: number;
  className?: string;
  size?: number;
}

export default function CredibilityBadge({ tier, className, size = 16 }: CredibilityBadgeProps) {
  const style = getCredibilityStyle(tier);
  const label = `${style.label} source`;
  return (
    <span
      className={className}
      style={{ color: style.color, display: 'inline-flex' }}
      role="img"
      aria-label={label}
      title={label}
    >
      <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" aria-hidden="true">
        <path fillRule="evenodd" clipRule="evenodd" d={CREDIBILITY_GLYPH_PATHS[style.glyph]} />
      </svg>
    </span>
  );
}

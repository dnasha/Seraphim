/**
 * Shared SERAPHIM logo + wordmark lockup. One font (--font-logo), one
 * letter-spacing (0.12em) and three sizes so the sidebar, public header and
 * auth modal stay consistent. The mark uses currentColor, so it follows the
 * surrounding text colour in light and dark themes.
 */

import type { ElementType } from 'react';
import styles from './Brand.module.css';

export type BrandSize = 'sm' | 'md' | 'lg';

interface BrandProps {
  size?: BrandSize;
  /** Element used for the wordmark, e.g. 'h1' in the sidebar or 'h2' in a dialog. */
  as?: ElementType;
  className?: string;
  /** Hide the wordmark (e.g. icon-only collapsed sidebar). */
  markOnly?: boolean;
}

/**
 * `padded` keeps the artwork's original 200x200 frame (built-in breathing room,
 * as the sidebar header expects); the default crops tight for inline lockups.
 */
export function BrandMark({ className, padded = false }: { className?: string; padded?: boolean }) {
  return (
    <svg
      className={className}
      viewBox={padded ? '0 0 200 200' : '35 5 130 190'}
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <path fill="currentColor" d="M100 110.528L125 83.5281H75L100 110.528Z" />
      <path
        stroke="currentColor"
        strokeWidth="12"
        d="M99.2662 19.3206C99.662 18.8931 100.338 18.8931 100.734 19.3206L149.734 72.2406C149.905 72.4254 150 72.6681 150 72.92V126.136C150 126.388 149.905 126.631 149.734 126.816L100.734 179.736C100.338 180.163 99.662 180.163 99.2662 179.736L50.2662 126.816C50.0951 126.631 50 126.388 50 126.136V72.92C50 72.6681 50.0951 72.4254 50.2662 72.2406L99.2662 19.3206Z"
      />
      <path stroke="currentColor" strokeWidth="12" d="M100 110.528L125 83.5281H75L100 110.528Z" />
    </svg>
  );
}

export default function Brand({ size = 'md', as: Wordmark = 'span', className, markOnly = false }: BrandProps) {
  return (
    <span className={`${styles.brand} ${styles[size]}${className ? ` ${className}` : ''}`}>
      <BrandMark className={styles.mark} />
      {!markOnly && <Wordmark className={styles.wordmark}>SERAPHIM</Wordmark>}
    </span>
  );
}

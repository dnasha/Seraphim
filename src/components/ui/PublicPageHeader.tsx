import Link from 'next/link';

import Brand from '@/components/ui/Brand';
import ThemeToggle from '@/components/ui/ThemeToggle';
import styles from './PublicPageHeader.module.css';

interface PublicPageHeaderProps {
  backHref?: string;
  backTitle?: string;
}

export default function PublicPageHeader({
  backHref = '/',
  backTitle = 'Return to the live intelligence map',
}: PublicPageHeaderProps) {
  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <Link href={backHref} className={styles.backLink} aria-label="Go back" title={backTitle}>
          <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <line x1="19" y1="12" x2="5" y2="12" />
            <polyline points="12 19 5 12 12 5" />
          </svg>
        </Link>

        <Link href="/" className={styles.brandLink} aria-label="SERAPHIM home" title="Return to the Seraphim home page">
          <Brand size="md" />
        </Link>

        <div className={styles.actions}>
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}

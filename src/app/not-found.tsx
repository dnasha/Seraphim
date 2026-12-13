import type { Metadata } from 'next';
import Link from 'next/link';
import PublicPageHeader from '@/components/ui/PublicPageHeader';
import styles from './not-found.module.css';

export const metadata: Metadata = {
  title: 'Page not found',
};

export default function NotFound() {
  return (
    <div className={styles.pageWrapper}>
      <PublicPageHeader />
      <main className={styles.content}>
        <span className={styles.eyebrow}>Error 404</span>
        <h1>Page not found</h1>
        <p>This page doesn&rsquo;t exist or may have moved. The live map is a good place to start again.</p>
        <div className={styles.actions}>
          <Link href="/" className={styles.primary} title="Open the live intelligence map">
            Open the live map
          </Link>
          <Link href="/help" className={styles.secondary} title="Get help using Seraphim">
            Get help
          </Link>
        </div>
      </main>
    </div>
  );
}

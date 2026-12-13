'use client';

/**
 * CookieConsent component provides a minimalist popup for GDPR and CCPA compliance.
 * It manages consent state via localStorage and handles hydration to prevent SSR mismatches.
 *
 * Visibility is broadcast on `${PRIVACY_CONSENT_EVENT}:banner` (detail: boolean)
 * so other bottom-docked prompts (PWA install) can wait until it is resolved.
 *
 * Dismissing the banner (close button, tapping elsewhere, Escape) records the
 * privacy-preserving choice, "Necessary only".
 */

import React, { useState, useEffect, useRef, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { LuX } from 'react-icons/lu';
import { useAuthModalState } from '@/hooks/useAuthModalState';
import {
    getPrivacyConsent,
    PRIVACY_CONSENT_EVENT,
    setPrivacyConsent,
} from '@/lib/privacyConsent';
import styles from './CookieConsent.module.css';

export const PRIVACY_BANNER_EVENT = `${PRIVACY_CONSENT_EVENT}:banner`;

function readConsentSafely() {
    try {
        return getPrivacyConsent();
    } catch {
        return null;
    }
}

const CookieConsent: React.FC = () => {
    const [showAuthModal] = useAuthModalState();
    const [isVisible, setIsVisible] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);

    /**
     * useSyncExternalStore acts as a hydration guard.
     * It ensures the component only renders on the client to avoid SSR flickering
     * or mismatch between server-side HTML and client-side state.
     */
    const mounted = useSyncExternalStore(
        () => () => {},
        () => true,
        () => false
    );

    useEffect(() => {
        if (!mounted || showAuthModal) return;

        const consent = readConsentSafely();
        if (consent) return;

        // Delayed entry so the banner doesn't compete with first paint.
        const timer = setTimeout(() => setIsVisible(true), 2000);
        return () => clearTimeout(timer);
    }, [mounted, showAuthModal]);

    useEffect(() => {
        const open = () => setIsVisible(true);
        window.addEventListener(`${PRIVACY_CONSENT_EVENT}:open`, open);
        return () => window.removeEventListener(`${PRIVACY_CONSENT_EVENT}:open`, open);
    }, []);

    useEffect(() => {
        if (!mounted) return;
        window.dispatchEvent(new CustomEvent(PRIVACY_BANNER_EVENT, { detail: isVisible }));
    }, [mounted, isVisible]);

    const handleAccept = () => {
        setPrivacyConsent('accepted');
        setIsVisible(false);
    };

    const handleDecline = () => {
        setPrivacyConsent('essential');
        setIsVisible(false);
    };

    // Tapping anywhere outside the banner, or Escape, settles on necessary only.
    useEffect(() => {
        if (!isVisible) return;
        const dismiss = () => {
            setPrivacyConsent('essential');
            setIsVisible(false);
        };
        const onPointerDown = (event: PointerEvent) => {
            if (containerRef.current?.contains(event.target as Node)) return;
            dismiss();
        };
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') dismiss();
        };
        document.addEventListener('pointerdown', onPointerDown, true);
        document.addEventListener('keydown', onKeyDown);
        return () => {
            document.removeEventListener('pointerdown', onPointerDown, true);
            document.removeEventListener('keydown', onKeyDown);
        };
    }, [isVisible]);

    if (!mounted || !isVisible) return null;

    return (
        <div
            ref={containerRef}
            className={styles.container}
            role="region"
            aria-label="Privacy and cookies"
        >
            <p className={styles.description}>
                We use cookies to keep Seraphim working. With your OK, we&rsquo;d also like to collect
                usage analytics to help improve it.{' '}
                <Link
                    href="/privacy#cookies-and-local-storage"
                    className={styles.policyLink}
                    prefetch={false}
                    title="Read how Seraphim uses cookies"
                >
                    Privacy policy
                </Link>
            </p>
            <div className={styles.actions}>
                <button
                    type="button"
                    className={styles.declineBtn}
                    onClick={handleDecline}
                    title="Use only the cookies Seraphim needs to work"
                >
                    Necessary only
                </button>
                <button
                    type="button"
                    className={styles.acceptBtn}
                    onClick={handleAccept}
                    title="Allow usage analytics as well as necessary cookies"
                >
                    Accept all
                </button>
            </div>
            <button
                type="button"
                className={styles.closeBtn}
                onClick={handleDecline}
                aria-label="Close and use necessary cookies only"
                title="Close (necessary cookies only)"
            >
                <LuX aria-hidden="true" />
            </button>
        </div>
    );
};

export default CookieConsent;

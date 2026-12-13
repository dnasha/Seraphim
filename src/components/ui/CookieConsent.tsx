'use client';

/**
 * CookieConsent component provides a minimalist popup for GDPR and CCPA compliance.
 * It manages consent state via localStorage and handles hydration to prevent SSR mismatches.
 *
 * Visibility is broadcast on `${PRIVACY_CONSENT_EVENT}:banner` (detail: boolean)
 * so other bottom-docked prompts (PWA install) can wait until it is resolved.
 */

import React, { useState, useEffect, useSyncExternalStore } from 'react';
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

    if (!mounted || !isVisible) return null;

    return (
        <div className={styles.container} role="region" aria-labelledby="privacy-consent-title">
            <div className={styles.content}>
                <h2 id="privacy-consent-title" className={styles.title}>Privacy &amp; cookies</h2>
                <p className={styles.description}>
                    We use essential storage to run Seraphim. With your permission, we also collect optional performance and usage metrics.
                </p>
            </div>
            <div className={styles.actions}>
                <button
                    type="button"
                    className={styles.declineBtn}
                    onClick={handleDecline}
                    title="Use essential storage only and decline optional metrics"
                >
                    Essential only
                </button>
                <button
                    type="button"
                    className={styles.acceptBtn}
                    onClick={handleAccept}
                    aria-label="Allow optional performance and product-usage metrics"
                    title="Allow optional performance and product-usage metrics"
                >
                    Allow optional metrics
                </button>
            </div>
        </div>
    );
};

export default CookieConsent;

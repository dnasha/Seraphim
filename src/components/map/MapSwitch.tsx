/**
 * MapSwitch
 *
 * The one on/off switch used by map settings and overlay toggles. It is a
 * native button exposed as role="switch" with aria-checked, so Space/Enter
 * toggle it and assistive technology announces its state. When the feature is
 * gated, the shared GatedButton renders its locked tier badge instead.
 */

import React from 'react';
import { GatedButton } from '@/components/ui/FeatureGate';
import type { RequiredAccessTier } from '@/lib/entitlements';
import styles from './MapSwitch.module.css';

interface MapSwitchProps {
    checked: boolean;
    onChange: (next: boolean) => void;
    title: string;
    /** Accessible name; omit when a wrapping <label> already names it. */
    label?: string;
    id?: string;
    className?: string;
    disabled?: boolean;
    gate?: {
        allowed: boolean;
        requiredTier: RequiredAccessTier;
        featureName: string;
        featureDescription: string;
    };
}

export default function MapSwitch({ checked, onChange, title, label, id, className = '', disabled, gate }: MapSwitchProps) {
    const switchClass = `${styles.switch}${checked ? ` ${styles.on}` : ''}${className ? ` ${className}` : ''}`;
    const knob = <span className={styles.knob} aria-hidden="true" />;

    if (gate && !gate.allowed) {
        return (
            <GatedButton
                className={switchClass}
                allowed={false}
                requiredTier={gate.requiredTier}
                featureName={gate.featureName}
                featureDescription={gate.featureDescription}
                indicator="badge"
                title={title}
            >
                {knob}
            </GatedButton>
        );
    }

    return (
        <button
            type="button"
            id={id}
            role="switch"
            aria-checked={checked}
            aria-label={label}
            title={title}
            disabled={disabled}
            className={switchClass}
            onClick={() => onChange(!checked)}
        >
            {knob}
        </button>
    );
}

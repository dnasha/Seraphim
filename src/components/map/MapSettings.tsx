/**
 * MapSettings Component
 *
 * Provides a configuration interface for customizing the map experience.
 * Users can adjust visual styles, toggle performance-heavy features, and
 * configure presentation and display preferences.
 */

import React from 'react';
import Link from 'next/link';
import { MAP_STYLES } from './MapConstants';
import { AUTO_MAP_STYLE } from './mapStylePreference';
import { canUseMapStyle, hasFeature, type UserTier } from '@/lib/entitlements';
import { GatedButton } from '@/components/ui/FeatureGate';
import TierBadge from '@/components/ui/TierBadge';
import MapSwitch from './MapSwitch';
import styles from './MapSettings.module.css';

interface MapSettingsProps {
    /** The stored preference: 'auto' or an explicit style key. */
    mapStyle: string;
    onStyleChange: (style: string) => void;
    forceIndividualPins: boolean;
    onForceIndividualPinsToggle: () => void;
    isOpen: boolean;
    onToggleOpen: () => void;
    panelRef: React.RefObject<HTMLDivElement>;
    /** Trigger button, so Escape can return focus to it. */
    triggerRef?: React.RefObject<HTMLButtonElement | null>;
    animatedEffects: boolean;
    onAnimatedEffectsChange: (val: boolean) => void;
    mutedClusters: boolean;
    onMutedClustersChange: (val: boolean) => void;
    userTier?: UserTier;
}

const PREVIEW_IMAGES: Record<string, string> = {
    standard: '/map_previews/Default.webp',
    dark: '/map_previews/Dark.webp',
    black: '/map_previews/Black.webp',
    light: '/map_previews/White.webp',
    satellite: '/map_previews/Sattelite.webp',
    topographic: '/map_previews/Topo.webp',
};

const PANEL_ID = 'map-settings-panel';

const MapSettings: React.FC<MapSettingsProps> = ({
    mapStyle,
    onStyleChange,
    forceIndividualPins,
    onForceIndividualPinsToggle,
    isOpen,
    onToggleOpen,
    panelRef,
    triggerRef,
    animatedEffects,
    onAnimatedEffectsChange,
    mutedClusters,
    onMutedClustersChange,
    userTier = 'guest'
}) => {
    const [showBadge, setShowBadge] = React.useState(false);
    const canUseIndividualPins = hasFeature(userTier, 'individualPins');

    React.useEffect(() => {
        /**
         * Discovery badge logic:
         * Displays a notification dot if the user hasn't interacted with settings before.
         */
        const hasSeen = localStorage.getItem('seraphim_seen_settings');
        if (!hasSeen) {
            requestAnimationFrame(() => {
                setShowBadge(true);
            });
        }
    }, []);

    const handleButtonClick = () => {
        // Dismiss the discovery badge upon first interaction
        if (showBadge) {
            localStorage.setItem('seraphim_seen_settings', 'true');
            setShowBadge(false);
        }
        onToggleOpen();
    };

    return (
        <div className={styles.mapSettingsArea} ref={panelRef}>
            <Link
                href="/help"
                className={styles.mapSettingsBtn}
                title="Help & Info"
                aria-label="Help and Information"
            >
                <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <circle cx="12" cy="12" r="10"></circle>
                    <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"></path>
                    <line x1="12" y1="17" x2="12.01" y2="17"></line>
                </svg>
            </Link>

            <button
                ref={triggerRef}
                type="button"
                className={`${styles.mapSettingsBtn}${isOpen ? ` ${styles.mapSettingsBtnActive}` : ''}`}
                onClick={handleButtonClick}
                title="Map settings"
                aria-label="Map settings"
                aria-expanded={isOpen}
                aria-controls={isOpen ? PANEL_ID : undefined}
            >
                <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">
                    <path d="M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58a.49.49 0 00.12-.61l-1.92-3.32a.49.49 0 00-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54a.484.484 0 00-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96a.49.49 0 00-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.07.62-.07.94s.02.64.07.94l-2.03 1.58a.49.49 0 00-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6A3.6 3.6 0 1112 8.4a3.6 3.6 0 010 7.2z"/>
                </svg>
                {showBadge && <span className={styles.btnBadgeDot} aria-hidden="true" />}
            </button>

            {isOpen && (
                <div id={PANEL_ID} className={styles.mapSettingsPanel} role="group" aria-label="Map settings">
                    {/* Map style selection: Allows switching between raster providers. */}
                    <div className={styles.settingsSection} role="group" aria-labelledby="map-settings-style-label">
                        <div id="map-settings-style-label" className={styles.settingsLabel}>Map Style</div>
                        <div className={styles.settingsStyleGrid}>
                            <button
                                type="button"
                                className={`${styles.settingsStyleBtn}${mapStyle === AUTO_MAP_STYLE ? ` ${styles.settingsStyleBtnActive}` : ''}`}
                                onClick={() => onStyleChange(AUTO_MAP_STYLE)}
                                title="Follow the app theme: Standard in light mode, Dark in dark mode"
                                aria-pressed={mapStyle === AUTO_MAP_STYLE}
                            >
                                <span className={`${styles.previewImgWrapper} ${styles.previewSplit}`} aria-hidden="true">
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img src={PREVIEW_IMAGES.standard} alt="" className={styles.previewImg} />
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img src={PREVIEW_IMAGES.dark} alt="" className={styles.previewImg} />
                                </span>
                                <span className={styles.previewLabel}>
                                    Auto
                                    <span className={styles.previewHint}>Follows theme</span>
                                </span>
                            </button>
                            {Object.entries(MAP_STYLES).map(([key, style]) => {
                                const previewImg = PREVIEW_IMAGES[key] || '/map_previews/Default.webp';
                                const requiredTier = key === 'standard' || key === 'dark' ? 'free' : 'pro';
                                const allowed = canUseMapStyle(userTier, key);
                                return (
                                    <GatedButton
                                        key={key}
                                        className={`${styles.settingsStyleBtn}${mapStyle === key ? ` ${styles.settingsStyleBtnActive}` : ''}`}
                                        onClick={() => onStyleChange(key)}
                                        title={`Switch to ${style.label} style`}
                                        aria-pressed={allowed ? mapStyle === key : undefined}
                                        allowed={allowed}
                                        requiredTier={requiredTier}
                                        featureName={`${style.label} map style`}
                                        featureDescription={key === 'satellite'
                                            ? 'Explore satellite imagery alongside live events for a closer look at the places behind the news.'
                                            : key === 'topographic'
                                                ? 'Add terrain and elevation context to the places and events you are investigating.'
                                                : `Explore the map in ${style.label.toLowerCase()} style for a view that suits your workflow.`}
                                        indicator="none"
                                    >
                                        <span className={styles.previewImgWrapper} aria-hidden="true">
                                            {/* eslint-disable-next-line @next/next/no-img-element */}
                                            <img
                                                src={previewImg}
                                                alt=""
                                                className={styles.previewImg}
                                            />
                                        </span>
                                        <span className={styles.previewLabel}>
                                            {style.label}
                                            {!allowed && <> <TierBadge tier={requiredTier} locked /></>}
                                        </span>
                                    </GatedButton>
                                );
                            })}
                        </div>
                    </div>

                    <div className={styles.settingsDivider} />

                    {/**
                     * Display Mode:
                     * 'Force individual pins' disables client-side clustering.
                     * Useful for high-density inspection or debugging.
                     */}
                    <div className={styles.settingsSection} role="group" aria-labelledby="map-settings-display-label">
                        <div id="map-settings-display-label" className={styles.settingsLabel}>Display Mode</div>
                        <div className={styles.settingsToggle}>
                            <label className={styles.settingsToggleLabel} htmlFor="map-setting-individual-pins">Force individual pins</label>
                            <MapSwitch
                                id="map-setting-individual-pins"
                                checked={forceIndividualPins}
                                onChange={() => onForceIndividualPinsToggle()}
                                title={forceIndividualPins ? 'Group nearby events into clusters' : 'Show every event as an individual pin'}
                                gate={{
                                    allowed: canUseIndividualPins,
                                    requiredTier: 'analyst',
                                    featureName: 'Individual pin mode',
                                    featureDescription: 'Inspect each event as its own pin, even in busy regions where nearby stories would normally be grouped.',
                                }}
                            />
                        </div>
                    </div>

                    <div className={styles.settingsDivider} />

                    {/**
                     * Visuals - Animated effects:
                     * Toggles high-performance CSS/SVG animations (e.g., pulsing hot stories).
                     * Can be disabled for lower-end hardware.
                     */}
                    <div className={styles.settingsSection} role="group" aria-labelledby="map-settings-visuals-label">
                        <div id="map-settings-visuals-label" className={styles.settingsLabel}>Visuals</div>
                        <div className={styles.settingsToggle}>
                            <label className={styles.settingsToggleLabel} htmlFor="map-setting-animated-effects">Animated effects</label>
                            <MapSwitch
                                id="map-setting-animated-effects"
                                checked={animatedEffects}
                                onChange={onAnimatedEffectsChange}
                                title={`${animatedEffects ? 'Disable' : 'Enable'} animated map and story effects`}
                            />
                        </div>
                        <div className={styles.settingsToggle}>
                            <label className={styles.settingsToggleLabel} htmlFor="map-setting-muted-clusters">Muted clusters</label>
                            <MapSwitch
                                id="map-setting-muted-clusters"
                                checked={mutedClusters}
                                onChange={onMutedClustersChange}
                                title={`${mutedClusters ? 'Restore colorful' : 'Use smaller monochrome'} map clusters`}
                            />
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default MapSettings;

/**
 * MapActionTools Component
 *
 * Provides a specialized interface for managing map-specific environment overlays,
 * toggling 3D globe mode, and resetting map orientation.
 *
 * Features:
 * - Environment overlay toggles (Earthquakes, Weather, Disasters).
 * - Orientation reset (North-up alignment).
 * - 2D/3D projection switching.
 * - Discovery badge system for first-time user interaction.
 */

import React, { useState, useEffect, useRef } from 'react';
import type { IconType } from 'react-icons';
import styles from './MapActionTools.module.css';
import { canUseOverlay, hasFeature, type RequiredAccessTier, type UserTier } from '@/lib/entitlements';
import { GatedButton } from '@/components/ui/FeatureGate';
import MapSwitch from './MapSwitch';
import { useDismiss } from './mapPanels';
import {
    LuActivity,
    LuCloudRain,
    LuBiohazard,
    LuFlame,
    LuRadiation,
    LuWind,
    LuPlane,
    LuRocket
} from 'react-icons/lu';

type OverlayStatus = 'idle' | 'loading' | 'live' | 'degraded';

interface MapActionToolsProps {
    overlays: Record<string, boolean>;
    overlayStatuses?: Record<string, OverlayStatus>;
    onOverlayToggle: (overlay: string, active: boolean) => void;
    isGlobe: boolean;
    onToggleGlobe: () => void;
    onResetOrientation: () => void;
    drawToolsOpen: boolean;
    onToggleDrawTools: () => void;
    /** Controlled overlay panel state; uncontrolled when omitted. */
    overlayMenuOpen?: boolean;
    onOverlayMenuOpenChange?: (open: boolean) => void;
    bearing?: number;
    disabled?: boolean;
    userTier?: UserTier;
}

export const OVERLAY_PANEL_ID = 'map-overlay-panel';
export const DRAW_PANEL_ID = 'map-draw-tools-panel';

interface OverlayDefinition {
    key: string;
    name: string;
    source: string;
    Icon: IconType;
    iconClass: string;
    requiredTier: RequiredAccessTier;
    featureName: string;
    featureDescription: string;
    subject: string;
}

const OVERLAY_DEFINITIONS: OverlayDefinition[] = [
    { key: 'usgs', name: 'USGS Earthquakes', source: 'USGS · past 24 hours', Icon: LuActivity, iconClass: 'eqIcon', requiredTier: 'free',
      featureName: 'Earthquake overlay', featureDescription: 'See recent earthquake locations and magnitudes alongside the news, using USGS reporting.',
      subject: 'USGS earthquakes from the past 24 hours' },
    { key: 'noaa', name: 'NOAA Weather (Radar)', source: 'Iowa State NEXRAD', Icon: LuCloudRain, iconClass: 'weatherIcon', requiredTier: 'pro',
      featureName: 'Weather radar overlay', featureDescription: 'Follow weather radar alongside live events to understand conditions on the ground.',
      subject: 'NOAA weather radar' },
    { key: 'fires', name: 'Active Wildfires', source: 'NASA FIRMS', Icon: LuFlame, iconClass: 'fireIcon', requiredTier: 'pro',
      featureName: 'Wildfire overlay', featureDescription: 'Locate active fire detections from NASA FIRMS and compare them with nearby reporting.',
      subject: 'active wildfire detections' },
    { key: 'flights', name: 'Live Flights', source: 'ADSB.lol / ADSB.fi', Icon: LuPlane, iconClass: 'planeIcon', requiredTier: 'analyst',
      featureName: 'Live flight tracking', featureDescription: 'Follow live aircraft positions to add aviation context to your investigation.',
      subject: 'live aircraft positions' },
    { key: 'iss', name: 'Space Station (ISS)', source: 'Where the ISS at', Icon: LuRocket, iconClass: 'issIcon', requiredTier: 'analyst',
      featureName: 'ISS tracking', featureDescription: 'See the current position of the International Space Station on your map.',
      subject: 'the current ISS position' },
    { key: 'aqi', name: 'Air Quality (AQI)', source: 'World Air Quality Index', Icon: LuWind, iconClass: 'aqiIcon', requiredTier: 'analyst',
      featureName: 'Air quality overlay', featureDescription: 'Explore local air-quality readings alongside the events and places you follow.',
      subject: 'air-quality readings' },
    { key: 'radiation', name: 'Safecast Radiation', source: 'Safecast', Icon: LuRadiation, iconClass: 'radIcon', requiredTier: 'analyst',
      featureName: 'Radiation overlay', featureDescription: 'Explore Safecast radiation measurements for environmental context in your area of interest.',
      subject: 'Safecast radiation readings' },
    { key: 'eonet', name: 'NASA Events (EONET)', source: 'NASA EONET · 30 days', Icon: LuBiohazard, iconClass: 'disasterIcon', requiredTier: 'pro',
      featureName: 'NASA events overlay', featureDescription: 'Track natural events reported by NASA, including storms, volcanoes, and other hazards.',
      subject: 'NASA natural events from the past 30 days' },
];

const MapActionTools: React.FC<MapActionToolsProps> = ({
    overlays,
    overlayStatuses = {},
    onOverlayToggle,
    isGlobe,
    onToggleGlobe,
    onResetOrientation,
    drawToolsOpen,
    onToggleDrawTools,
    overlayMenuOpen: controlledOverlayMenuOpen,
    onOverlayMenuOpenChange,
    bearing = 0,
    disabled = false,
    userTier = 'guest'
}) => {
    const [uncontrolledOverlayMenuOpen, setUncontrolledOverlayMenuOpen] = useState(false);
    const overlayMenuOpen = controlledOverlayMenuOpen ?? uncontrolledOverlayMenuOpen;
    const setOverlayMenuOpen = (open: boolean) => {
        if (controlledOverlayMenuOpen === undefined) setUncontrolledOverlayMenuOpen(open);
        onOverlayMenuOpenChange?.(open);
    };
    const [showBadge, setShowBadge] = useState(false);
    const menuRef = useRef<HTMLDivElement>(null);
    const overlayTriggerRef = useRef<HTMLButtonElement>(null);

    useDismiss(overlayMenuOpen, [menuRef], () => setOverlayMenuOpen(false), { returnFocus: overlayTriggerRef });

    const statusOf = (key: string): OverlayStatus => {
        const status = overlayStatuses[key] ?? 'idle';
        return overlays[key] ? status : 'idle';
    };
    const statusLabel = (key: string, fallback: string) => {
        const status = statusOf(key);
        if (status === 'loading') return 'Connecting…';
        if (status === 'degraded') return 'Provider unavailable';
        if (status === 'live') return `Live · ${fallback}`;
        return fallback;
    };

    useEffect(() => {
        /**
         * Discovery badge logic:
         * Checks local storage to determine if the user has previously interacted with
         * the overlay menu. If not, a discovery badge is displayed.
         */
        const hasSeen = localStorage.getItem('seraphim_seen_overlays');
        if (!hasSeen) {
            requestAnimationFrame(() => {
                setShowBadge(true);
            });
        }
    }, []);

    const handleOverlayButtonClick = () => {
        // Dismiss the discovery badge upon the first interaction
        if (showBadge) {
            localStorage.setItem('seraphim_seen_overlays', 'true');
            setShowBadge(false);
        }
        setOverlayMenuOpen(!overlayMenuOpen);
    };

    return (
        <div className={styles.mapActionArea} ref={menuRef}>
            {overlayMenuOpen && (
                <div id={OVERLAY_PANEL_ID} className={styles.overlayMenu} role="group" aria-labelledby={`${OVERLAY_PANEL_ID}-title`}>
                    <div id={`${OVERLAY_PANEL_ID}-title`} className={styles.menuHeader}>Live Overlays</div>

                    {OVERLAY_DEFINITIONS.map(({ key, name, source, Icon, iconClass, requiredTier, featureName, featureDescription, subject }) => {
                        const status = statusOf(key);
                        const switchId = `map-overlay-switch-${key}`;
                        return (
                            <div key={key} className={styles.overlayToggle}>
                                <label className={styles.toggleLeft} htmlFor={switchId}>
                                    <span className={`${styles.iconWrapper} ${styles[iconClass]}`} aria-hidden="true">
                                        <Icon className={styles.toggleIcon} />
                                    </span>
                                    <span className={styles.overlayLabelInfo}>
                                        <span className={styles.overlayName}>{name}</span>
                                        <span className={`${styles.overlayTimeframe} ${styles[`status_${status}`]}`}>
                                            {status !== 'idle' && <span className={styles.statusDot} aria-hidden="true" />}
                                            {statusLabel(key, source)}
                                        </span>
                                    </span>
                                </label>
                                <MapSwitch
                                    id={switchId}
                                    checked={Boolean(overlays[key])}
                                    onChange={(next) => onOverlayToggle(key, next)}
                                    title={`${overlays[key] ? 'Hide' : 'Show'} ${subject}`}
                                    gate={{ allowed: canUseOverlay(userTier, key), requiredTier, featureName, featureDescription }}
                                />
                            </div>
                        );
                    })}
                </div>
            )}

            <button
                type="button"
                className={styles.actionBtn}
                onClick={onResetOrientation}
                title="Reset Orientation (North up)"
                aria-label="Reset map orientation to north up"
            >
                <svg
                    viewBox="0 0 512 512"
                    width="18"
                    height="18"
                    fill="currentColor"
                    aria-hidden="true"
                    style={{
                        transform: `rotate(${-bearing - 45}deg)`,
                        transition: 'transform 0.15s ease-out'
                    }}
                >
                    <path d="M256,0C114.6,0,0,114.6,0,256s114.6,256,256,256s256-114.6,256-256S397.4,0,256,0z M256,472.6
                        c-119.6,0-216.6-97-216.6-216.6S136.4,39.4,256,39.4s216.6,97,216.6,216.6S375.6,472.6,256,472.6z M118.2,393.8l187.1-88.6
                        l88.6-187.1l-187.1,88.6L118.2,393.8z M285.5,285.5l-118.2,59.1l59.1-118.2L285.5,285.5z"/>
                </svg>
            </button>

            <GatedButton
                className={`${styles.actionBtn}${isGlobe ? ` ${styles.actionBtnActive}` : ''}`}
                onClick={onToggleGlobe}
                title={isGlobe ? "Switch to 2D Map" : "Switch to 3D Globe"}
                aria-pressed={isGlobe}
                allowed={hasFeature(userTier, 'globe')}
                disabled={disabled && userTier !== 'guest'}
                requiredTier="pro"
                featureName="3D globe"
                featureDescription="Explore world events on an interactive globe for a different perspective on global coverage."
            >
                <span className={styles.btnText}>3D</span>
            </GatedButton>

            <div className={styles.bottomRow}>
                <GatedButton
                    className={`${styles.actionBtn}${drawToolsOpen ? ` ${styles.actionBtnActive}` : ''}`}
                    onClick={onToggleDrawTools}
                    title="Draw & Measure"
                    aria-label="Draw and measure tools"
                    aria-expanded={drawToolsOpen}
                    aria-controls={drawToolsOpen ? DRAW_PANEL_ID : undefined}
                    allowed={hasFeature(userTier, 'drawTools')}
                    disabled={disabled && userTier !== 'guest'}
                    requiredTier="free"
                    featureName="Draw and measure tools"
                    featureDescription="Annotate the map, measure distances and areas, and save your notes locally."
                >
                    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M12 19l7-7 3 3-7 7-3-3z"></path>
                        <path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"></path>
                        <path d="M2 2l7.58 7.58"></path>
                    </svg>
                </GatedButton>

                <button
                    ref={overlayTriggerRef}
                    type="button"
                    className={`${styles.actionBtn}${overlayMenuOpen || Object.values(overlays).some(Boolean) ? ` ${styles.actionBtnActive}` : ''}`}
                    disabled={disabled && userTier !== 'guest'}
                    onClick={handleOverlayButtonClick}
                    title={overlayMenuOpen ? "Close environmental overlay controls" : "Open environmental overlay controls"}
                    aria-label={overlayMenuOpen ? "Close environmental overlay controls" : "Open environmental overlay controls"}
                    aria-expanded={overlayMenuOpen}
                    aria-controls={overlayMenuOpen ? OVERLAY_PANEL_ID : undefined}
                >
                    <svg viewBox="0 0 1200 1200" width="20" height="20" fill="currentColor" aria-hidden="true">
                        <path d="M381.64,1200C135.779,1061.434,71.049,930.278,108.057,751.148 c27.321-132.271,116.782-239.886,125.36-371.903c38.215,69.544,54.183,119.691,58.453,192.364 C413.413,422.695,493.731,216.546,498.487,0c0,0,316.575,186.01,337.348,466.98c27.253-57.913,40.972-149.892,13.719-209.504 c81.757,59.615,560.293,588.838-64.818,942.524c117.527-228.838,30.32-537.611-173.739-680.218 c13.628,61.319-10.265,290.021-100.542,390.515c25.014-167.916-23.8-238.918-23.8-238.918s-16.754,94.054-81.758,189.065 C345.537,947.206,304.407,1039.291,381.64,1200L381.64,1200z"/>
                    </svg>
                    {showBadge && <span className={styles.btnBadgeDot} aria-hidden="true" />}
                </button>
            </div>
        </div>
    );
};

export default MapActionTools;

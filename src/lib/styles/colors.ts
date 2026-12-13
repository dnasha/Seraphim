/**
 * Design system constants and style utilities for the Seraphim UI.
 * 
 * Defines the central color palette, category-specific themes, and logic for 
 * resolving styles for map pins, source badges, and credibility tiers.
 */

/** Brand colors used for interactive elements and primary accents. */
export const BRAND_COLORS = {
    indigo: '#5f62ec',
    indigoHover: '#4f52e0',
    indigoActive: '#4338ca',
};

/** Mapping of news categories to their respective theme colors. */
export const CATEGORY_COLORS: Record<string, string> = {
    all: BRAND_COLORS.indigo,
    general: '#3b82f6',
    world: '#dc2626',
    crisis: '#b91c1c',
    nation: '#2563eb',
    business: '#d97706',
    technology: '#0891b2',
    science: '#059669',
    health: '#7c3aed',
};

/**
 * Category colours for surfaces that carry white text (filter chips, badges).
 * The pin palette above is tuned for map markers; these 700-weight shades keep
 * white 12-13px labels at >= 4.5:1.
 */
export const CATEGORY_TEXT_COLORS: Record<string, string> = {
    all: BRAND_COLORS.indigo,
    general: '#2563eb',
    world: '#b91c1c',
    crisis: '#991b1b',
    nation: '#1d4ed8',
    business: '#b45309',
    technology: '#0e7490',
    science: '#047857',
    health: '#6d28d9',
};

export const DEFAULT_PIN_COLOR = '#3b82f6';

/** Resolves the theme color for a specific news category. */
export function getCategoryColor(category?: string): string {
    if (!category) return DEFAULT_PIN_COLOR;
    return CATEGORY_COLORS[category] || DEFAULT_PIN_COLOR;
}

/** 
 * Determines background and text colors for source badges based on the source name.
 * 
 * This logic matches known social platforms, news agencies, and research units 
 * to provide visual cues for the origin of the information.
 */
export function getSourceStyle(sourceName: string): { bg: string; color: string } {
    const s = sourceName.toLowerCase();
    const color = '#ffffff';

    if (s.includes('(x)') || s.includes('twitter') || s === 'x')
        return { bg: '#000000', color };
    // Brand hues darkened just enough for white 12px text (>= 4.5:1).
    if (s.includes('reddit'))
        return { bg: '#c2410c', color };
    if (s.includes('telegram'))
        return { bg: '#0369a1', color };
    if (s.includes('gnews') || s === 'extra')
        return { bg: '#065f46', color };
    
    // All other news outlets and sources use the brand indigo
    return { bg: BRAND_COLORS.indigo, color };
}

/** Convenience helper for background color resolution. */
export function getSourceBadgeColor(sourceName: string): string {
    return getSourceStyle(sourceName).bg;
}

/**
 * Credibility tier metadata for visual badges.
 * Each tier has its own glyph so the state never relies on colour alone, and
 * every colour clears 3:1 as a graphic on light and dark surfaces.
 * Tier 1: Verified (filled check), Tier 2: Credible (outline check),
 * Tier 3: Unverified (dashed circle).
 */
export type CredibilityGlyph = 'filled' | 'outline' | 'dashed';

export interface CredibilityStyle {
    label: string;
    color: string;
    glyph: CredibilityGlyph;
}

export const CREDIBILITY_TIERS: Record<number, CredibilityStyle> = {
    1: { label: 'Verified', color: BRAND_COLORS.indigo, glyph: 'filled' },
    2: { label: 'Credible', color: '#2563eb', glyph: 'outline' }, // blue-600
    3: { label: 'Unverified', color: '#64748b', glyph: 'dashed' }, // slate-500
};

/** SVG paths (24x24 viewBox) for each credibility glyph. */
export const CREDIBILITY_GLYPH_PATHS: Record<CredibilityGlyph, string> = {
    filled: 'M21.007 8.27C22.194 9.125 23 10.45 23 12c0 1.55-.806 2.876-1.993 3.73.24 1.442-.134 2.958-1.227 4.05-1.095 1.095-2.61 1.459-4.046 1.225C14.883 22.196 13.546 23 12 23c-1.55 0-2.878-.807-3.731-1.996-1.438.235-2.954-.128-4.05-1.224-1.095-1.095-1.459-2.611-1.217-4.05C1.816 14.877 1 13.551 1 12s.816-2.878 2.002-3.73c-.242-1.439.122-2.955 1.218-4.05 1.093-1.094 2.61-1.467 4.057-1.227C9.125 1.804 10.453 1 12 1c1.545 0 2.88.803 3.732 1.993 1.442-.24 2.956.135 4.048 1.227 1.093 1.092 1.468 2.608 1.227 4.05Zm-4.426-.084a1 1 0 0 1 .233 1.395l-5 7a1 1 0 0 1-1.521.126l-3-3a1 1 0 0 1 1.414-1.414l2.165 2.165 4.314-6.04a1 1 0 0 1 1.395-.232Z',
    outline: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm0 2a8 8 0 1 1 0 16 8 8 0 0 1 0-16Zm-1.2 12.2 7-7-1.4-1.4-5.6 5.6-2.6-2.6-1.4 1.4 4 4Z',
    dashed: 'M11 2.05v2.02a8 8 0 0 0-3.9 1.62L5.66 4.25A10 10 0 0 1 11 2.05Zm2 0a10 10 0 0 1 5.34 2.2L16.9 5.69A8 8 0 0 0 13 4.07V2.05ZM4.25 5.66 5.69 7.1A8 8 0 0 0 4.07 11H2.05a10 10 0 0 1 2.2-5.34Zm15.5 0A10 10 0 0 1 21.95 11h-2.02a8 8 0 0 0-1.62-3.9l1.44-1.44ZM2.05 13h2.02a8 8 0 0 0 1.62 3.9l-1.44 1.44A10 10 0 0 1 2.05 13Zm17.88 0h2.02a10 10 0 0 1-2.2 5.34l-1.44-1.44a8 8 0 0 0 1.62-3.9ZM7.1 18.31a8 8 0 0 0 3.9 1.62v2.02a10 10 0 0 1-5.34-2.2l1.44-1.44Zm9.8 0 1.44 1.44A10 10 0 0 1 13 21.95v-2.02a8 8 0 0 0 3.9-1.62Z',
};

/** Resolves visual metadata for a credibility tier, defaulting to Tier 3. */
export function getCredibilityStyle(tier?: number): CredibilityStyle {
    return CREDIBILITY_TIERS[tier ?? 3] ?? CREDIBILITY_TIERS[3];
}

/** SVG path data for news category icons used in the UI. */
export const CATEGORY_ICONS: Record<string, string> = {
    all: 'M22,9.81a1,1,0,0,0-.83-.69l-5.7-.78L12.88,3.53a1,1,0,0,0-1.76,0L8.57,8.34l-5.7.78a1,1,0,0,0-.82.69,1,1,0,0,0,.28,1l4.09,3.73-1,5.24A1,1,0,0,0,6.88,20.9L12,18.38l5.12,2.52a1,1,0,0,0,.44.1,1,1,0,0,0,1-1.18l-1-5.24,4.09-3.73A1,1,0,0,0,22,9.81Z',
    general: 'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.95-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z',
    world: 'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.95-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z',
    crisis: 'M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z',
    nation: 'M14.4 6L14 4H5v17h2v-7h5.6l.4 2h7V6z',
    business: 'M5 9.2h3V19H5V9.2zM10.6 5h2.8v14h-2.8V5zm5.6 8H19v6h-2.8v-6z',
    technology: 'M15 9H9v6h6V9zm-2 4h-2v-2h2v2zm8-2V9h-2V7c0-1.1-.9-2-2-2h-2V3h-2v2h-2V3H9v2H7c-1.1 0-2 .9-2 2v2H3v2h2v2H3v2h2v2c0 1.1.9 2 2 2h2v2h2v-2h2v2h2v-2h2c1.1 0 2-.9 2-2v-2h2v-2h-2v-2h2zm-4 6H7V7h10v10z',
    science: 'M13 11.33L18 18H6l5-6.67V6h2v5.33zM15.96 4H8.04C7.62 4 7.39 4.48 7.65 4.81L9 6.5v4.17L3.2 18.4C2.71 19.06 3.18 20 4 20h16c.82 0 1.29-.94.8-1.6L15 10.67V6.5l1.35-1.69c.26-.33.03-.81-.39-.81z',
    health: 'M19 3H5c-1.1 0-1.99.9-1.99 2L3 19c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-1 11h-4v4h-4v-4H6v-4h4V6h4v4h4v4z',
};

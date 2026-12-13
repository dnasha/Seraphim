'use client';

/**
 * FilterBar component provides the user interface for filtering news events.
 * It supports filtering by source, category, and time range (including custom ranges).
 */

import { useState, useRef, useEffect, useId, type ReactNode } from 'react';
import { LuFiles } from 'react-icons/lu';
import styles from './FilterBar.module.css';

import {
    CATEGORY_COLORS,
    CATEGORY_TEXT_COLORS,
    CATEGORY_ICONS,
    CREDIBILITY_GLYPH_PATHS,
    getCredibilityStyle,
    getSourceStyle,
} from '@/lib/styles/colors';
import { canUseTimeRange, hasFeature, type UserTier } from '@/lib/entitlements';
import { GatedButton } from './FeatureGate';
import { dateTimeInputValue } from '@/lib/utils/dateTimeInput';

interface FilterBarProps {
    sources: string[];
    onSourcesChange: (sources: string[]) => void;
    categories: string[];
    onCategoriesChange: (categories: string[]) => void;
    timeRange: string;
    onTimeRangeChange: (time: string) => void;
    customStartDate?: string;
    onCustomStartDateChange?: (date: string) => void;
    customEndDate?: string;
    onCustomEndDateChange?: (date: string) => void;
    minVolume: number;
    onMinVolumeChange: (volume: number) => void;
    credibilityTiers: number[];
    onCredibilityTiersChange: (tiers: number[]) => void;
    /** When true, all filter controls are greyed out for guest users */
    disabled?: boolean;
    userTier?: UserTier;
}

const categoryOptions = [
    { value: 'all', label: 'All' },
    { value: 'world', label: 'World' },
    { value: 'crisis', label: 'Crisis' },
    { value: 'nation', label: 'Nation' },
    { value: 'business', label: 'Business' },
    { value: 'technology', label: 'Tech' },
    { value: 'science', label: 'Science' },
    { value: 'health', label: 'Health' },
];

const sourceOptions = [
    { value: 'news', label: 'News', ...getSourceStyle('news') },
    { value: 'reddit', label: 'Reddit', ...getSourceStyle('reddit') },
    { value: 'x', label: 'X', ...getSourceStyle('x') },
    { value: 'telegram', label: 'Telegram', ...getSourceStyle('telegram') },
    { value: 'extra', label: 'Gnews', ...getSourceStyle('extra') },
];

const timeOptions = [
    { value: '1d', label: '24 Hrs' },
    { value: '3d', label: '3 Days' },
    { value: '1w', label: '1 Week' },
    { value: '1m', label: '1 Month' },
    { value: 'custom', label: 'Custom' },
];

const credibilityOptions = [1, 2, 3].map((value) => ({ value, ...getCredibilityStyle(value) }));

const volumeOptions = [
    { value: 1, label: 'All' },
    { value: 2, label: '2+' },
    { value: 5, label: '5+' },
    { value: 10, label: '10+' }
];

/** Stacked documents: the same "reports" glyph used on story cards. */
const renderVolumeIcon = () => <LuFiles className={styles.chipIcon} aria-hidden="true" />;

/** A labelled chip row. Rows wrap on desktop and scroll sideways (with an edge fade) on compact layouts. */
function FilterRow({ label, children }: { label: string; children: ReactNode }) {
    const labelId = useId();
    return (
        <div className={styles.filterSection} role="group" aria-labelledby={labelId}>
            <span id={labelId} className={styles.filterLabel}>{label}</span>
            <div className={styles.scrollWrapper} data-chip-scroller="true">
                <div className={styles.chipRow}>{children}</div>
            </div>
        </div>
    );
}

const renderSourceIcon = (sourceValue: string) => {
  const name = sourceValue.toLowerCase();

  if (name === "news") {
    return (
      <svg className={styles.sourceIcon} viewBox="0 0 52 46" fill="currentColor" aria-hidden="true">
        <path d="M50.5,6h-41C8.7,6,8,6.7,8,7.5V38c0,1.2-1.1,2.2-2.3,2c-1-0.2-1.7-1.1-1.7-2.1V16c0-0.6-0.4-1-1-1H1.5
	C0.7,15,0,15.7,0,16.5V42c0,2.2,1.8,4,4,4h4h40c2.2,0,4-1.8,4-4V7.5C52,6.7,51.3,6,50.5,6z M28,35c0,0.6-0.4,1-1,1H15
	c-0.6,0-1-0.4-1-1v-2c0-0.6,0.4-1,1-1h12c0.6,0,1,0.4,1,1V35z M28,27c0,0.6-0.4,1-1,1H15c-0.6,0-1-0.4-1-1v-2c0-0.6,0.4-1,1-1h12
	c0.6,0,1,0.4,1,1V27z M46,35c0,0.6-0.4,1-1,1H33c-0.6,0-1-0.4-1-1v-2c0-0.6,0.4-1,1-1h12c0.6,0,1,0.4,1,1V35z M46,27
	c0,0.6-0.4,1-1,1H33c-0.6,0-1-0.4-1-1v-2c0-0.6,0.4-1,1-1h12c0.6,0,1,0.4,1,1V27z M46,19c0,0.6-0.4,1-1,1H15c-0.6,0-1-0.4-1-1v-6
	c0-0.6,0.4-1,1-1h30c0.6,0,1,0.4,1,1V19z"/>
      </svg>
    );
  }

  if (name === "reddit") {
    return (
      <svg className={styles.sourceIcon} viewBox="0 0 100 100" fill="currentColor" aria-hidden="true">
        <path d="M94.762,48.994c0-5.688-4.63-10.314-10.315-10.314c-2.463,0-4.767,0.901-6.626,2.477c-0.06,0.037-0.122,0.072-0.181,0.11
		c-6.707-4.291-15.601-7.031-25.439-7.403l5.872-16.698l14.656,3.504c0.012,4.633,3.781,8.4,8.42,8.4
		c4.642,0,8.422-3.777,8.422-8.421c0-4.646-3.78-8.423-8.422-8.423c-3.529,0-6.544,2.182-7.794,5.26l-17.364-4.15l-7.211,20.49
		c-10.259,0.193-19.556,2.969-26.513,7.404c-1.873-1.625-4.21-2.551-6.718-2.551c-5.687,0-10.31,4.627-10.31,10.314
		c0,3.518,1.815,6.768,4.756,8.66c-0.179,1.025-0.293,2.064-0.293,3.123c0,14.886,18.043,26.997,40.219,26.997
		c22.18,0,40.224-12.111,40.224-26.997c0-1.027-0.103-2.037-0.272-3.035C92.893,55.863,94.762,52.566,94.762,48.994z M63.598,62.347
		c-3.5,0-6.334-2.834-6.334-6.338c0-3.498,2.834-6.334,6.334-6.334c3.5,0,6.339,2.836,6.339,6.334
		C69.937,59.513,67.097,62.347,63.598,62.347z M64.859,73.153c-0.19,0.194-4.733,4.821-15.009,4.821
		c-10.333,0-14.463-4.689-14.636-4.891c-0.579-0.677-0.5-1.703,0.178-2.283c0.677-0.575,1.692-0.501,2.278,0.166
		c0.092,0.104,3.54,3.771,12.18,3.771c8.784,0,12.639-3.798,12.68-3.835c0.62-0.636,1.646-0.648,2.284-0.027
		C65.451,71.494,65.474,72.506,64.859,73.153z M30.809,56.009c0-3.498,2.833-6.334,6.339-6.334c3.494,0,6.334,2.836,6.334,6.334
		c0,3.504-2.84,6.338-6.334,6.338C33.643,62.347,30.809,59.513,30.809,56.009z"/>
      </svg>
    );
  }

  if (name === "telegram") {
    return (
      <svg className={styles.sourceIcon} viewBox="0 0 48 48" fill="currentColor" aria-hidden="true">
        <path d="M41.4193 7.30899C41.4193 7.30899 45.3046 5.79399 44.9808 9.47328C44.8729 10.9883 43.9016 16.2908 43.1461 22.0262L40.5559 39.0159C40.5559 39.0159 40.3401 41.5048 38.3974 41.9377C36.4547 42.3705 33.5408 40.4227 33.0011 39.9898C32.5694 39.6652 24.9068 34.7955 22.2086 32.4148C21.4531 31.7655 20.5897 30.4669 22.3165 28.9519L33.6487 18.1305C34.9438 16.8319 36.2389 13.8019 30.8426 17.4812L15.7331 27.7616C15.7331 27.7616 14.0063 28.8437 10.7686 27.8698L3.75342 25.7055C3.75342 25.7055 1.16321 24.0823 5.58815 22.459C16.3807 17.3729 29.6555 12.1786 41.4193 7.30899Z" />
      </svg>
    );
  }

  if (name === "x") {
    return <span className={styles.sourceIconX} aria-hidden="true">𝕏</span>;
  }

  // Default (Bonus star)
  return (
    <svg className={styles.sourceIcon} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M22,9.81a1,1,0,0,0-.83-.69l-5.7-.78L12.88,3.53a1,1,0,0,0-1.76,0L8.57,8.34l-5.7.78a1,1,0,0,0-.82.69,1,1,0,0,0,.28,1l4.09,3.73-1,5.24A1,1,0,0,0,6.88,20.9L12,18.38l5.12,2.52a1,1,0,0,0,.44.1,1,1,0,0,0,1-1.18l-1-5.24,4.09-3.73A1,1,0,0,0,22,9.81Z" />
    </svg>
  );
};

export default function FilterBar({
    sources,
    onSourcesChange,
    categories,
    onCategoriesChange,
    timeRange,
    onTimeRangeChange,
    customStartDate,
    onCustomStartDateChange,
    customEndDate,
    onCustomEndDateChange,
    minVolume,
    onMinVolumeChange,
    credibilityTiers,
    onCredibilityTiersChange,
    disabled = false,
    userTier = 'guest',
}: FilterBarProps) {
    const [isPickerOpen, setIsPickerOpen] = useState(false);
    const [customValue, setCustomValue] = useState<string>(() => {
        return ![1, 2, 5, 10].includes(minVolume) ? String(minVolume) : '';
    });

    const [prevMinVolume, setPrevMinVolume] = useState<number>(minVolume);
    if (minVolume !== prevMinVolume) {
        setPrevMinVolume(minVolume);
        const parsedCustom = customValue === '' ? 1 : parseInt(customValue) || 1;
        if (minVolume !== parsedCustom) {
            setCustomValue(![1, 2, 5, 10].includes(minVolume) ? String(minVolume) : '');
        }
    }

    const toLocalISO = (d: Date) => {
        const pad = (n: number) => String(n).padStart(2, '0');
        return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
    };

    /* Resets custom date range to the last 24 hours */
    const resetTo24h = () => {
        const now = new Date();
        const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
        onCustomStartDateChange?.(toLocalISO(yesterday));
        onCustomEndDateChange?.(toLocalISO(now));
    };

    const handleTimeToggleClick = (value: string) => {
        if (value === 'custom') {
            if (timeRange === 'custom') {
                setIsPickerOpen(!isPickerOpen);
            } else {
                onTimeRangeChange(value);
                setIsPickerOpen(true);
            }
        } else {
            onTimeRangeChange(value);
            setIsPickerOpen(false);
        }
    };

    const toggleSource = (source: string) => {
        /* Ensure at least one source remains selected */
        if (sources.includes(source)) {
            if (sources.length > 1) {
                onSourcesChange(sources.filter(s => s !== source));
            }
        } else {
            onSourcesChange([...sources, source]);
        }
    };

    const toggleCategory = (category: string) => {
        /*
          The 'all' category resets selection. 
          Specific categories toggle individually.
          If all categories are deselected, it defaults back to 'all'.
        */
        if (category === 'all') {
            onCategoriesChange(['all']);
            return;
        }

        const withoutAll = categories.filter(c => c !== 'all');

        if (withoutAll.includes(category)) {
            const updated = withoutAll.filter(c => c !== category);
            onCategoriesChange(updated.length > 0 ? updated : ['all']);
        } else {
            onCategoriesChange([...withoutAll, category]);
        }
    };

    const toggleCredibilityTier = (tier: number) => {
        if (credibilityTiers.includes(tier)) {
            if (credibilityTiers.length > 1) {
                onCredibilityTiersChange(credibilityTiers.filter(t => t !== tier));
            }
        } else {
            onCredibilityTiersChange([...credibilityTiers, tier]);
        }
    };

    const filterBarRef = useRef<HTMLDivElement>(null);
    const startInputId = useId();
    const endInputId = useId();
    const advancedAllowed = !disabled && hasFeature(userTier, 'advancedFilters');

    useEffect(() => {
        const filterBar = filterBarRef.current;
        if (!filterBar) return;

        // Compact rows scroll sideways; translate vertical wheel movement only
        // when the row actually overflows, so wrapped desktop rows never trap
        // the page's vertical scroll.
        const handleWheel = (e: WheelEvent) => {
            let target = e.target as HTMLElement | null;
            let scrollWrapper: HTMLElement | null = null;

            while (target && target !== filterBar) {
                if (target.dataset?.chipScroller === 'true') {
                    scrollWrapper = target;
                    break;
                }
                target = target.parentElement;
            }

            if (!scrollWrapper || scrollWrapper.scrollWidth <= scrollWrapper.clientWidth) return;
            if (e.deltaY !== 0 || e.deltaX !== 0) {
                const scrollDelta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
                e.preventDefault();
                scrollWrapper.scrollLeft += scrollDelta;
            }
        };

        filterBar.addEventListener('wheel', handleWheel, { passive: false });
        return () => {
            filterBar.removeEventListener('wheel', handleWheel);
        };
    }, []);

    return (
        <div ref={filterBarRef} className={styles.filterBar}>
            <div className={styles.scrollableFilters}>
                <FilterRow label="Category">
                    {categoryOptions.map((cat) => {
                        const isActive = !disabled && categories.includes(cat.value);
                        const iconPath = CATEGORY_ICONS[cat.value] || CATEGORY_ICONS.general;
                        return (
                            <GatedButton
                                key={cat.value}
                                className={`${styles.chip} ${isActive ? styles.chipActive : ''}`}
                                onClick={() => toggleCategory(cat.value)}
                                aria-pressed={isActive}
                                allowed={!disabled}
                                requiredTier="free"
                                featureName="Category filters"
                                featureDescription="Focus the map and story list on the categories you follow."
                                title={`${isActive ? 'Remove' : 'Apply'} the ${cat.label.toLowerCase()} category filter`}
                                style={{
                                    '--chip-fill': CATEGORY_TEXT_COLORS[cat.value] || CATEGORY_TEXT_COLORS.general,
                                    '--chip-icon-light': CATEGORY_TEXT_COLORS[cat.value] || CATEGORY_TEXT_COLORS.general,
                                    '--chip-icon-dark': CATEGORY_COLORS[cat.value] || CATEGORY_COLORS.general,
                                } as React.CSSProperties}
                            >
                                <svg
                                    className={`${styles.chipIcon} ${styles.chipIconTinted}`}
                                    viewBox="0 0 24 24"
                                    fill="currentColor"
                                    aria-hidden="true"
                                >
                                    <path d={iconPath} />
                                </svg>
                                {cat.label}
                            </GatedButton>
                        );
                    })}
                </FilterRow>

                <div className={styles.timeFilterContainer}>
                    <FilterRow label="Time">
                        {timeOptions.map((option) => {
                            const allowed = !disabled && canUseTimeRange(userTier, option.value);
                            const isActive = allowed && timeRange === option.value;
                            return (
                                <GatedButton
                                    key={option.value}
                                    className={`${styles.chip} ${styles.timeToggle} ${isActive ? `${styles.chipActive} ${styles.timeToggleActive}` : ''}`}
                                    onClick={() => handleTimeToggleClick(option.value)}
                                    aria-pressed={isActive}
                                    allowed={allowed}
                                    requiredTier={option.value === '1d' ? 'free' : option.value === 'custom' ? 'analyst' : 'pro'}
                                    featureName={option.value === 'custom' ? 'Custom date windows' : `${option.label} history`}
                                    featureDescription={option.value === 'custom'
                                        ? 'Choose an exact start and end date to investigate stories across all retained history.'
                                        : `Look back through ${option.label.toLowerCase()} of reporting to see how stories developed.`}
                                    title={option.value === 'custom'
                                        ? 'Choose an exact start and end date'
                                        : `Show stories from the past ${option.label.toLowerCase()}`}
                                >
                                    {option.value === 'custom' && (
                                        <svg
                                            className={styles.chipIcon}
                                            viewBox="0 0 1024 1024"
                                            fill="currentColor"
                                            aria-hidden="true"
                                        >
                                            <path d="M790.811 120.124h-56.047V64.133h-55.99v55.99H342.837v-55.99h-55.989v55.99h-56.047c-61.556 0-111.921 50.366-111.921 111.92v616.004c0 61.555 50.364 111.919 111.92 111.919h560.011c61.556 0 111.921-50.364 111.921-111.92V232.044c0-61.554-50.365-111.92-111.921-111.92z m-560.01 55.99h56.047v55.987h55.99v-55.987h335.936v55.987h55.99v-55.987h56.047c30.841 0 55.932 25.09 55.932 55.93V344.08H174.869V232.043c0-30.84 25.09-55.929 55.932-55.929z m560.01 727.862h-560.01c-30.842 0-55.932-25.09-55.932-55.93V400.07h671.873v447.978c0 30.839-25.09 55.928-55.931 55.928z" />
                                            <path d="M286.848 512.048h447.916v55.99H286.848v-55.99zM286.848 681.766h447.916v55.99H286.848v-55.99z" />
                                        </svg>
                                    )}
                                    {option.label}
                                </GatedButton>
                            );
                        })}
                    </FilterRow>
                    {isPickerOpen && timeRange === 'custom' && (
                        <div className={styles.customDateContainer}>
                            <button
                                className={styles.closePickerBtn}
                                onClick={() => setIsPickerOpen(false)}
                                aria-label="Close picker"
                                title="Close the custom date picker"
                            >
                                <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true">
                                    <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z" />
                                </svg>
                            </button>
                            <div className={styles.customDateRow}>
                                {(() => {
                                    const nowStr = toLocalISO(new Date());
                                    return (
                                        <>
                                            <div className={styles.dateInputGroup}>
                                                <label htmlFor={startInputId}>From</label>
                                                <input
                                                    id={startInputId}
                                                    type="datetime-local"
                                                    className={styles.dateInput}
                                                    value={dateTimeInputValue(customStartDate)}
                                                    min="2026-04-11T00:00"
                                                    max={dateTimeInputValue(customEndDate) || nowStr}
                                                    onChange={(e) => onCustomStartDateChange?.(e.target.value)}
                                                    title="Set the beginning of the custom date range"
                                                />
                                            </div>
                                            <div className={styles.dateInputGroup}>
                                                <label htmlFor={endInputId}>Until</label>
                                                <input
                                                    id={endInputId}
                                                    type="datetime-local"
                                                    className={styles.dateInput}
                                                    value={dateTimeInputValue(customEndDate)}
                                                    min={dateTimeInputValue(customStartDate) || "2026-04-11T00:00"}
                                                    max={nowStr}
                                                    onChange={(e) => onCustomEndDateChange?.(e.target.value)}
                                                    title="Set the end of the custom date range"
                                                />
                                            </div>
                                            <div className={styles.pickerFooter}>
                                                <button
                                                    className={styles.resetBtn}
                                                    onClick={(e) => {
                                                        e.preventDefault();
                                                        resetTo24h();
                                                    }}
                                                    title="Reset the custom range to the past 24 hours"
                                                >
                                                    Reset
                                                </button>
                                            </div>
                                        </>
                                    );
                                })()}
                            </div>
                        </div>
                    )}
                </div>

                <FilterRow label="Sources">
                    {sourceOptions.map((option) => {
                        const isActive = !disabled && sources.includes(option.value);
                        return (
                            <GatedButton
                                key={option.value}
                                className={`${styles.chip} ${isActive ? styles.chipActive : ''}`}
                                onClick={() => toggleSource(option.value)}
                                aria-pressed={isActive}
                                allowed={!disabled}
                                requiredTier="free"
                                featureName="Source filters"
                                featureDescription="Choose which kinds of sources feed the map and story list."
                                title={`${isActive ? 'Hide' : 'Show'} stories from ${option.label}`}
                                style={{
                                    // X's brand black disappears on dark surfaces; follow the text colour there.
                                    '--chip-fill': option.bg,
                                    '--chip-fill-fg': option.color,
                                    '--chip-icon-light': option.bg,
                                    '--chip-icon-dark': option.value === 'x' ? 'var(--text-primary)' : option.bg,
                                } as React.CSSProperties}
                            >
                                <span className={styles.chipIconTinted}>{renderSourceIcon(option.value)}</span>
                                {option.label}
                            </GatedButton>
                        );
                    })}
                </FilterRow>

                <FilterRow label="Min. reports">
                    {volumeOptions.map((opt) => {
                        const isActive = advancedAllowed && customValue === '' && minVolume === opt.value;
                        return (
                            <GatedButton
                                key={opt.value}
                                className={`${styles.chip} ${styles.timeToggle} ${isActive ? `${styles.chipActive} ${styles.timeToggleActive}` : ''}`}
                                onClick={() => {
                                    setCustomValue('');
                                    onMinVolumeChange(opt.value);
                                }}
                                aria-pressed={isActive}
                                allowed={advancedAllowed}
                                requiredTier="pro"
                                featureName="Story-volume filtering"
                                featureDescription="Focus on stories covered by multiple sources, with a minimum source count that you choose."
                                title={opt.value === 1
                                    ? 'Show stories regardless of source count'
                                    : `Show stories reported by at least ${opt.value} sources`}
                            >
                                {renderVolumeIcon()}
                                {opt.label}
                            </GatedButton>
                        );
                    })}
                    {!advancedAllowed ? <GatedButton
                        className={`${styles.chip} ${styles.timeToggle}`}
                        allowed={false}
                        requiredTier="pro"
                        featureName="Custom story-volume filtering"
                        featureDescription="Set an exact minimum source count to focus on the stories with the coverage you need."
                        title="Set a custom minimum number of reporting sources"
                    >Min</GatedButton> : <label className={`${styles.customVolumeContainer} ${customValue !== '' ? styles.customVolumeContainerActive : ''}`}>
                        {renderVolumeIcon()}
                        <span className="visually-hidden">Custom minimum reports</span>
                        <input
                            type="number"
                            min="1"
                            max="999"
                            value={customValue}
                            placeholder="Min"
                            className={styles.customVolumeInput}
                            onChange={(e) => {
                                const rawVal = e.target.value;
                                setCustomValue(rawVal);
                                const val = rawVal === '' ? 1 : Math.max(1, parseInt(rawVal) || 1);
                                onMinVolumeChange(val);
                            }}
                            title="Set a custom minimum number of reporting sources"
                        />
                    </label>}
                </FilterRow>

                <FilterRow label="Credibility">
                    {credibilityOptions.map((opt) => {
                        const isActive = advancedAllowed && credibilityTiers.includes(opt.value);
                        return (
                            <GatedButton
                                key={opt.value}
                                className={`${styles.chip} ${isActive ? styles.chipActive : ''}`}
                                onClick={() => toggleCredibilityTier(opt.value)}
                                aria-pressed={isActive}
                                allowed={advancedAllowed}
                                requiredTier="pro"
                                featureName="Credibility filtering"
                                featureDescription="Filter coverage by source credibility to focus your investigation on the reporting you want to see."
                                title={`${isActive ? 'Exclude' : 'Include'} ${opt.label.toLowerCase()} sources`}
                                style={{
                                    '--chip-fill': opt.color,
                                    '--chip-icon-light': opt.color,
                                    '--chip-icon-dark': opt.color,
                                } as React.CSSProperties}
                            >
                                <svg
                                    className={`${styles.chipIcon} ${styles.chipIconTinted}`}
                                    viewBox="0 0 24 24"
                                    fill="currentColor"
                                    aria-hidden="true"
                                >
                                    <path fillRule="evenodd" clipRule="evenodd" d={CREDIBILITY_GLYPH_PATHS[opt.glyph]} />
                                </svg>
                                {opt.label}
                            </GatedButton>
                        );
                    })}
                </FilterRow>
            </div>
        </div>
    );
}

/**
 * MapPopup Component
 *
 * Renders the interactive content for map markers. This component replaces legacy
 * string-based popups with a reactive React-based UI, providing better security
 * and support for complex data structures like multi-source timelines.
 *
 * Two variants:
 * - "full": the reader (desktop with the sidebar collapsed, and the compact
 *   bottom sheet) with image, summary and the source timeline.
 * - "peek": a compact summary used on desktop while the sidebar's expanded
 *   card is already the reader, so the story is not shown twice.
 */

'use client';

import { useLayoutEffect, useRef, useState } from 'react';
import Image from "next/image";
import { getNewsImagePresentation } from "@/lib/utils/newsImages";
import { NewsItem } from '@/lib/core/types';
import {
    getSourceBadgeColor,
    formatTimeAgo
} from './MapConstants';
import { CATEGORY_ICONS } from '@/lib/styles/colors';
import { canonicalEventCount, canonicalNewsId } from '@/lib/utils/ranking';
import { LuFiles, LuShare2 } from 'react-icons/lu';
import { hasFeature, type UserTier } from '@/lib/entitlements';
import CredibilityBadge from '@/components/ui/CredibilityBadge';
import StoryAttribution from '@/components/ui/StoryAttribution';
import TimelineGateCta from '@/components/ui/TimelineGateCta';
import { safeExternalHttpUrl } from '@/lib/security/externalUrl';

export type MapPopupVariant = 'full' | 'peek';

interface MapPopupProps {
    item: NewsItem;
    userTier?: UserTier;
    variant?: MapPopupVariant;
}

/** Timeline rows shown before "Show all". */
const TIMELINE_PREVIEW_COUNT = 5;

function reportLabel(count: number) {
    return `${count} ${count === 1 ? 'report' : 'reports'}`;
}

export default function MapPopup({ item, userTier = 'guest', variant = 'full' }: MapPopupProps) {
    const sourceCount = canonicalEventCount(item);
    const timelineLocked = sourceCount > 1 && !hasFeature(userTier, 'fullTimeline');
    const visibleSources = item.sources
        ? [...item.sources].sort((a, b) => new Date(b.discoveredAt).getTime() - new Date(a.discoveredAt).getTime())
        : [];
    const hiddenSourceCount = item.timelineRestricted
        ? Math.max(0, (item.totalSources ?? sourceCount) - visibleSources.length)
        : 0;
    const showTimelineGap = hiddenSourceCount > 0 && visibleSources.length > 1;
    const popupImage = getNewsImagePresentation(item, 960);
    const isPeek = variant === 'peek';

    const latestSource = visibleSources[0];

    /**
     * Date selection logic:
     * Prioritizes the latest source's discovery date, falling back to
     * general activity or publication dates if source-specific data is missing.
     */
    const displayDate = latestSource
        ? latestSource.discoveredAt
        : (item.latestActivityAt || item.publishedAt);

    const [copied, setCopied] = useState(false);
    const itemKey = canonicalNewsId(item);
    // Reset per-story view state when the popup is reused for another story.
    const [viewState, setViewState] = useState({ key: itemKey, imageFailed: false, expanded: false, showAllSources: false });
    const view = viewState.key === itemKey
        ? viewState
        : { key: itemKey, imageFailed: false, expanded: false, showAllSources: false };
    const updateView = (patch: Partial<Omit<typeof view, 'key'>>) => setViewState({ ...view, ...patch });

    const summaryRef = useRef<HTMLParagraphElement>(null);
    const [summaryOverflows, setSummaryOverflows] = useState(false);

    useLayoutEffect(() => {
        const summary = summaryRef.current;
        if (!summary || view.expanded) return;
        const measure = () => setSummaryOverflows(summary.scrollHeight > summary.clientHeight + 1);
        measure();
        if (typeof ResizeObserver === 'undefined') return;
        const observer = new ResizeObserver(measure);
        observer.observe(summary);
        return () => observer.disconnect();
    }, [item.description, view.expanded, isPeek]);

    const handleShare = async () => {
        try {
            const shareUrl = `${window.location.origin}/?eventId=${canonicalNewsId(item)}`;
            await navigator.clipboard.writeText(shareUrl);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch (err) {
            console.error('Failed to copy link:', err);
        }
    };

    const shownSources = view.showAllSources ? visibleSources : visibleSources.slice(0, TIMELINE_PREVIEW_COUNT);
    const categoryIcon = CATEGORY_ICONS[item.category || 'general'] || CATEGORY_ICONS.general;
    const summaryId = `news-popup-summary-${itemKey}`;

    return (
        <div className={`news-popup${isPeek ? ' news-popup--peek' : ''}`}>
            <div className="news-popup-header">
                <h3 className="news-popup-title">{item.title}</h3>
                <div className="news-popup-meta">
                    <span className="news-popup-source" style={{ background: getSourceBadgeColor(item.source), color: '#fff' }}>
                        {item.source}
                    </span>
                    <CredibilityBadge tier={item.credibilityTier} className="news-popup-credibility" size={18} />
                    <span className="news-popup-time">{formatTimeAgo(displayDate)}</span>
                    {item.locationName && (
                        <span className="news-popup-location">
                            <svg className="location-icon-svg" viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true">
                                <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/>
                            </svg>
                            {item.locationName}
                        </span>
                    )}
                    {isPeek && sourceCount > 1 && (
                        <span className="news-popup-source-count" title={`${reportLabel(sourceCount)} on this story`}>
                            <LuFiles aria-hidden="true" />
                            {reportLabel(sourceCount)}
                        </span>
                    )}
                </div>
            </div>
            {!isPeek && (
            <div className="news-popup-scroll-body">
                <div className="news-popup-content">
                    {popupImage && (
                        <div className="news-popup-img-container">
                            {view.imageFailed ? (
                                <div className="news-popup-img-placeholder" aria-hidden="true">
                                    <svg viewBox="0 0 24 24" width="32" height="32" fill="currentColor">
                                        <path d={categoryIcon} />
                                    </svg>
                                </div>
                            ) : (
                            <Image
                                className="news-popup-img"
                                src={popupImage.src}
                                alt=""
                                fill
                                unoptimized={popupImage.unoptimized}
                                priority
                                sizes="(width < 768px) 100vw, 500px"
                                style={{ objectFit: 'cover' }}
                                referrerPolicy="no-referrer"
                                onError={(event) => {
                                    const image = event.currentTarget;
                                    if (popupImage.proxied && item.imageUrl && image.dataset.originalFallback !== 'true') {
                                        image.dataset.originalFallback = 'true';
                                        image.removeAttribute('srcset');
                                        image.src = item.imageUrl;
                                        return;
                                    }
                                    updateView({ imageFailed: true });
                                }}
                            />
                            )}
                        </div>
                    )}
                    {item.description !== undefined ? (
                        item.description ? (
                            <>
                                <p
                                    id={summaryId}
                                    ref={summaryRef}
                                    className={`news-popup-summary${view.expanded ? '' : ' news-popup-summary--clamped'}`}
                                >
                                    {item.description}
                                </p>
                                {(summaryOverflows || view.expanded) && (
                                    <button
                                        type="button"
                                        className="news-popup-text-btn"
                                        aria-expanded={view.expanded}
                                        aria-controls={summaryId}
                                        title={view.expanded ? 'Collapse the summary' : 'Show the full summary'}
                                        onClick={() => updateView({ expanded: !view.expanded })}
                                    >
                                        {view.expanded ? 'Show less' : 'Read more'}
                                    </button>
                                )}
                            </>
                        ) : null
                    ) : (
                        <div className="news-popup-summary news-popup-summary--loading" aria-busy="true" aria-label="Loading summary">
                            <div className="popup-skeleton-line" />
                            <div className="popup-skeleton-line" style={{ width: '90%' }} />
                            <div className="popup-skeleton-line" style={{ width: '75%' }} />
                        </div>
                    )}
                    <StoryAttribution item={item} />
                    {sourceCount <= 1 && (
                        <div className="news-popup-actions">
                            <a className="news-popup-link" href={item.url} target="_blank" rel="noopener noreferrer" title="Open the original source in a new tab">
                                View source →
                            </a>
                        </div>
                    )}
                </div>
                {sourceCount > 1 && item.sources && (
                    <div className="news-popup-sources-section">
                        <div className="news-popup-sources-header">
                            <h4 className="news-popup-sources-title">Story Timeline</h4>
                            <div className="news-popup-sources-actions">
                                {timelineLocked && (
                                    <TimelineGateCta
                                        userTier={userTier}
                                        className="timeline-popup-upgrade-btn"
                                        guestClassName="timeline-popup-guest-btn"
                                    />
                                )}
                                <span className="news-popup-source-count" title={`${reportLabel(sourceCount)} on this story`}>
                                    <LuFiles aria-hidden="true" />
                                    {reportLabel(sourceCount)}
                                </span>
                            </div>
                        </div>
                        <ol className="news-popup-sources-list">
                            {shownSources.map((src, i) => {
                                    const srcTime = formatTimeAgo(src.discoveredAt);
                                    const sourceUrl = safeExternalHttpUrl(src.url);
                                    return (
                                        <li key={`${src.url}-${i}`}>
                                            <div className="news-popup-source-entry">
                                                {srcTime && <span className="news-popup-source-time">{srcTime}</span>}
                                                <span className="news-popup-source-name">{src.name}</span>
                                                {sourceUrl && (
                                                    <a className="news-popup-source-link" href={sourceUrl.href} target="_blank" rel="noopener noreferrer" title={`Open ${src.name} in a new tab`}>
                                                        {sourceUrl.hostname}
                                                    </a>
                                                )}
                                            </div>
                                            {showTimelineGap && i === 0 && (
                                                <div
                                                    className="news-popup-timeline-gap"
                                                    role="note"
                                                    aria-label={`Showing the latest and first sources, with ${hiddenSourceCount} ${hiddenSourceCount === 1 ? 'source' : 'sources'} hidden between them.`}
                                                >
                                                    <span className="news-popup-timeline-gap-line" />
                                                    <span className="news-popup-timeline-gap-copy">
                                                        <strong>{hiddenSourceCount} {hiddenSourceCount === 1 ? 'source' : 'sources'} hidden</strong>
                                                        <small>Latest above · first source below</small>
                                                    </span>
                                                    <span className="news-popup-timeline-gap-line" />
                                                </div>
                                            )}
                                        </li>
                                    );
                                })}
                        </ol>
                        {visibleSources.length > TIMELINE_PREVIEW_COUNT && (
                            <button
                                type="button"
                                className="news-popup-text-btn"
                                aria-expanded={view.showAllSources}
                                title={view.showAllSources ? 'Show only the latest sources' : 'Show every source in the timeline'}
                                onClick={() => updateView({ showAllSources: !view.showAllSources })}
                            >
                                {view.showAllSources ? 'Show fewer' : `Show all ${visibleSources.length}`}
                            </button>
                        )}
                        {timelineLocked && item.sources?.length === 0 && (
                            <p className="news-popup-timeline-preview">A source timeline preview is available with Pro.</p>
                        )}
                    </div>
                )}
            </div>
            )}
            <div className="news-popup-footer">
                <span className="visually-hidden" role="status">{copied ? 'Link copied to clipboard' : ''}</span>
                <button
                    type="button"
                    className="news-popup-share-btn"
                    onClick={handleShare}
                    title={copied ? 'Shareable link copied' : 'Copy a shareable link to this event'}
                >
                    <LuShare2 size={14} aria-hidden="true" />
                    {copied ? 'Link Copied!' : 'Share Event'}
                </button>
            </div>
        </div>
    );
}

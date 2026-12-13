"use client";

/**
 * EventCard component renders a summary or detailed view of a single news event.
 * Handles credibility badges, source counts, and chronological timelines.
 */

import { NewsItem } from "@/lib/core/types";
import { formatTimeAgo } from "@/lib/utils/time";
import { CATEGORY_COLORS, CATEGORY_ICONS, getSourceStyle } from "@/lib/styles/colors";
import { canonicalEventCount } from "@/lib/utils/ranking";
import styles from "./EventSidebar.module.css";
import React, { useId, useState } from "react";
import { LuFiles } from "react-icons/lu";
import Image from "next/image";
import { getNewsImagePresentation } from "@/lib/utils/newsImages";
import { hasFeature, type UserTier } from '@/lib/entitlements';
import StoryAttribution from "./StoryAttribution";
import TimelineGateCta from './TimelineGateCta';
import CredibilityBadge from './CredibilityBadge';
import { safeExternalHttpUrl } from '@/lib/security/externalUrl';

interface EventCardProps {
  item: NewsItem;
  index: number;
  isSelected: boolean;
  isExpanded: boolean;
  onCardClick: (item: NewsItem) => void;
  userTier: UserTier;
}

export default function EventCard({
  item,
  index,
  isSelected,
  isExpanded,
  onCardClick,
  userTier,
}: EventCardProps) {
  const category = item.category || "general";
  const catColor = CATEGORY_COLORS[category] || CATEGORY_COLORS.general;
  const categoryIcon = CATEGORY_ICONS[category] || CATEGORY_ICONS.general;
  const sourceCount = canonicalEventCount(item);
  const thumbnailImage = getNewsImagePresentation(item, 192);
  const detailImage = getNewsImagePresentation(item, 640);
  const [failedImages, setFailedImages] = useState<{ thumb?: boolean; detail?: boolean }>({});
  const [showAllSources, setShowAllSources] = useState(false);
  const timelineListId = useId();
  const reportLabel = `${sourceCount} ${sourceCount === 1 ? "report" : "reports"}`;

  const handleImageError = (
    event: React.SyntheticEvent<HTMLImageElement>,
    proxied: boolean,
    slot: "thumb" | "detail",
  ) => {
    const image = event.currentTarget;
    if (proxied && item.imageUrl && image.dataset.originalFallback !== "true") {
      image.dataset.originalFallback = "true";
      image.removeAttribute("srcset");
      image.src = item.imageUrl;
      return;
    }
    setFailedImages((prev) => (prev[slot] ? prev : { ...prev, [slot]: true }));
  };

  // Share one chronological ordering between the activity date and timeline.
  const visibleSources = (item.sources ?? [])
    .slice()
    .sort(
      (a, b) =>
        new Date(b.discoveredAt).getTime() -
        new Date(a.discoveredAt).getTime(),
    );

  let timeAgo = "";
  try {
    /**
     * Determines the most relevant timestamp for display.
     * Prefers the most recent source's discovery time to reflect activity.
     */
    const latestSource = visibleSources[0];
    const displayDate = latestSource
      ? latestSource.discoveredAt
      : item.latestActivityAt || item.publishedAt;

    timeAgo = formatTimeAgo(displayDate);
  } catch {
    timeAgo = "";
  }

  const timelineLocked = sourceCount > 1 && !hasFeature(userTier, 'fullTimeline');
  const hiddenSourceCount = item.timelineRestricted
    ? Math.max(0, (item.totalSources ?? sourceCount) - visibleSources.length)
    : 0;
  const showTimelineGap = hiddenSourceCount > 0 && visibleSources.length > 1;
  const collapsedTimelineCount = 5;
  const canCollapseTimeline = visibleSources.length > collapsedTimelineCount;
  const timelineSources = canCollapseTimeline && !showAllSources
    ? visibleSources.slice(0, collapsedTimelineCount)
    : visibleSources;

  return (
    /** Gutter padding for Virtuoso virtualization items */
    <div
      style={{
        paddingBottom: "6px",
        paddingLeft: "4px",
        paddingRight: "10px",
        paddingTop: index === 0 ? "5px" : "0",
      }}
    >
      <div
        key={item.id}
        /** Selection and layout state classes */
        className={[
          styles.eventCard,
          isSelected ? styles.eventCardActive : "",
          isExpanded ? styles.eventCardExpanded : "",
        ]
          .filter(Boolean)
          .join(" ")}
        onClick={() => onCardClick(item)}
        style={{ "--card-accent": catColor } as React.CSSProperties}
      >
        {/** Main layout: thumbnail and textual content */}
        <div className={styles.eventCardRow}>
          {thumbnailImage && failedImages.thumb && (
            <div className={`${styles.eventCardThumb} ${styles.eventCardThumbFallback}`} aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="currentColor">
                <path d={categoryIcon} />
              </svg>
            </div>
          )}
          {thumbnailImage && !failedImages.thumb && (
            <div className={styles.eventCardThumb}>
              <Image
                src={thumbnailImage.src}
                alt=""
                fill
                unoptimized={thumbnailImage.unoptimized}
                sizes="96px"
                style={{ objectFit: 'cover' }}
                /** Prevents 403 Forbidden errors from sources that block external hotlinking */
                referrerPolicy="no-referrer"
                onError={(event) => handleImageError(event, thumbnailImage.proxied, "thumb")}
              />
            </div>
          )}
          <div className={styles.eventCardBody}>
            <h3 className={styles.eventCardTitle}>
              <button
                type="button"
                className={styles.eventCardActivate}
                aria-expanded={isExpanded}
                aria-pressed={isSelected}
                aria-label={`${isExpanded ? "Collapse" : "Expand"} story: ${item.title}`}
                title={isExpanded ? 'Collapse story details' : 'Expand story details'}
                onClick={(event) => { event.stopPropagation(); onCardClick(item); }}
              >
                {item.title}
              </button>
            </h3>
            <div className={styles.eventCardMeta}>
              <span
                className={styles.eventCardSource}
                style={{
                  background: getSourceStyle(item.source).bg,
                  color: getSourceStyle(item.source).color,
                }}
              >
                {item.source}
              </span>

              {/** Credibility tier: a distinct glyph per tier, labelled for assistive tech */}
              <CredibilityBadge
                tier={item.credibilityTier}
                className={styles.credibilityBadge}
                size={18}
              />

              <span className={styles.eventCardTime}>{timeAgo}</span>
              {item.locationName && (
                <span className={styles.eventCardLocation}>
                  <svg
                    className={styles.locationIconSvg}
                    viewBox="0 0 24 24"
                    width="15"
                    height="15"
                    fill="currentColor"
                    aria-hidden="true"
                    style={{
                      display: "inline-block",
                      verticalAlign: "middle",
                      marginRight: "2px",
                      marginTop: "-2px",
                    }}
                  >
                    <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z" />
                  </svg>
                  {item.locationName}
                </span>
              )}
            </div>
            {sourceCount > 1 && (
              <span
                className={`${styles.sourceCountBadge} ${styles.sourceCountBadgeCorner}`}
                role="img"
                aria-label={reportLabel}
                title={reportLabel}
              >
                <LuFiles aria-hidden="true" />
                <span aria-hidden="true">{sourceCount}</span>
              </span>
            )}
          </div>
        </div>

        {/** Expanded detail panel with high-resolution image and description */}
        {isExpanded && (
          <div className={styles.eventCardDetail}>
            {detailImage && !failedImages.detail && (
              <div className={styles.eventCardDetailImg}>
                <Image
                  src={detailImage.src}
                  alt=""
                  fill
                  unoptimized={detailImage.unoptimized}
                  priority={isExpanded}
                  sizes="(max-width: 860px) 100vw, 400px"
                  style={{ objectFit: 'cover' }}
                  referrerPolicy="no-referrer"
                  onError={(event) => handleImageError(event, detailImage.proxied, "detail")}
                />
              </div>
            )}
            {/** Renders skeleton placeholders during lazy-fetch or the description text if available */}
            {item.description != null ? (
              item.description ? (
                <p className={styles.eventCardDetailDesc}>
                  {item.description}
                </p>
              ) : null
            ) : (
              <div className={styles.descriptionSkeleton}>
                <div className={styles.skeletonLine} />
                <div
                  className={styles.skeletonLine}
                  style={{ width: "90%" }}
                />
                <div
                  className={styles.skeletonLine}
                  style={{ width: "75%" }}
                />
              </div>
            )}

            <StoryAttribution item={item} />

            {/** Fallback link for single-source events */}
            {sourceCount <= 1 && (
              <a
                className={styles.eventCardDetailLink}
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                title="Open the original source in a new tab"
              >
                View source →
              </a>
            )}
          </div>
        )}

        {/** Timeline of contributing sources, visible only when expanded and multiple sources exist */}
        {isExpanded && sourceCount > 1 && (
          <div
            className={styles.storyTimeline}
            onClick={(e) => e.stopPropagation()}
          >
            <div className={styles.storyTimelineHeader}>
              <h4 className={styles.storyTimelineTitle}>
                Story timeline
              </h4>
              <div className={styles.storyTimelineActions}>
                {timelineLocked && (
                  <TimelineGateCta
                    userTier={userTier}
                    className={styles.timelineUpgradeBtn}
                    guestClassName={styles.timelineGuestCta}
                  />
                )}
                <span
                  className={styles.sourceCountBadge}
                  title="Every report on this story, including repeat coverage from the same outlet"
                >
                  <LuFiles aria-hidden="true" />
                  {reportLabel}
                </span>
              </div>
            </div>
            <div className={styles.timelineList} id={timelineListId}>
              {item.sources == null ? (
                <div className={styles.descriptionSkeleton}>
                  <div className={styles.skeletonLine} />
                  <div
                    className={styles.skeletonLine}
                    style={{ width: "86%" }}
                  />
                </div>
              ) : (
                timelineSources.map((src, i) => {
                  const sourceUrl = safeExternalHttpUrl(src.url);
                  let srcTimeAgo = "";
                  try {
                    srcTimeAgo = formatTimeAgo(src.discoveredAt);
                  } catch {
                    /* ignore */
                  }
                  return (
                    <React.Fragment key={`${src.url}-${i}`}>
                      <div className={styles.timelineEntry}>
                        {srcTimeAgo && (
                          <span className={styles.timelineEntryTime}>
                            {srcTimeAgo}
                          </span>
                        )}
                        <span className={styles.timelineEntrySource} title={src.name}>
                          {src.name}
                        </span>
                        {sourceUrl ? (
                          <a
                            className={styles.timelineEntryLink}
                            href={sourceUrl.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            title={`Open ${src.name} in a new tab`}
                          >
                            {sourceUrl.hostname}
                          </a>
                        ) : (
                          <span className={styles.timelineEntryLink} />
                        )}
                      </div>
                      {showTimelineGap && i === 0 && (
                        <div
                          className={styles.timelineGap}
                          role="note"
                          aria-label={`Showing the latest and first sources, with ${hiddenSourceCount} ${hiddenSourceCount === 1 ? 'source' : 'sources'} hidden between them.`}
                        >
                          <span className={styles.timelineGapLine} />
                          <span className={styles.timelineGapCopy}>
                            <strong>{hiddenSourceCount} {hiddenSourceCount === 1 ? 'source' : 'sources'} hidden</strong>
                            <small>Latest above · first source below</small>
                          </span>
                          <span className={styles.timelineGapLine} />
                        </div>
                      )}
                    </React.Fragment>
                  );
                })
              )}
              {canCollapseTimeline && (
                <button
                  type="button"
                  className={styles.timelineShowAll}
                  aria-expanded={showAllSources}
                  aria-controls={timelineListId}
                  onClick={() => setShowAllSources((prev) => !prev)}
                  title={showAllSources ? "Show only the latest sources" : "Show every source in this timeline"}
                >
                  {showAllSources ? "Show fewer sources" : `Show all ${visibleSources.length} sources`}
                </button>
              )}
              {timelineLocked && item.sources?.length === 0 && (
                <p className={styles.timelinePreview}>A source timeline preview is available with Pro.</p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

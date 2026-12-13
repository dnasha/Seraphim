"use client";

/**
 * EventSidebar component provides a scrollable, virtualized list of news events.
 * It manages selection states, expansion for detailed views, and responsive mobile layouts.
 */

import { NewsItem } from "@/lib/core/types";
import { SortMode } from "@/lib/utils/filters";
import type { UserTier } from "@/components/ui/TierBadge";

import {
  ReactNode,
  useEffect,
  useRef,
  useState,
  useMemo,
  useCallback,
  useId,
} from "react";
import { Virtuoso, VirtuosoHandle } from "react-virtuoso";
import { LuDices, LuPanelLeftClose, LuSearchX } from "react-icons/lu";
import Link from "next/link";
import ThemeToggle from "./ThemeToggle";
import TierBadge from "@/components/ui/TierBadge";
import { BrandMark } from "@/components/ui/Brand";
import UserButton from "@/components/auth/UserButton";
import {
  canonicalEventCount,
  canonicalNewsId,
  latestReportTimestamp,
  matchesNewsId,
} from "@/lib/utils/ranking";
import EventCard from "./EventCard";
import { GatedButton } from "./FeatureGate";
import { useResizable } from "@/hooks/useResizable";
import { setAuthModalOpen } from "@/hooks/useAuthModalState";
import { currentReturnPath } from "@/lib/upgradeNavigation";
import styles from "./EventSidebar.module.css";
import {
  hasFeature,
  type UserTier as EntitlementTier,
} from "@/lib/entitlements";

const RANDOM_SELECTION_COOLDOWN_MS = 750;

function randomIndex(length: number): number {
  if (length <= 1) return 0;

  // Browser crypto gives each loaded event an unbiased turn when available.
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    const values = new Uint32Array(1);
    const range = 0x1_0000_0000;
    const limit = range - (range % length);
    let value: number;

    do {
      crypto.getRandomValues(values);
      value = values[0];
    } while (value >= limit);

    return value % length;
  }

  return Math.floor(Math.random() * length);
}

function SidebarListHeader({ context }: { context?: { header: ReactNode } }) {
  return context?.header ?? null;
}

const SIDEBAR_COMPONENTS = { Header: SidebarListHeader };

interface EventSidebarProps {
  id?: string;
  mobileActive?: boolean;
  inert?: boolean;
  items: NewsItem[];
  selectedItemId: string | null;
  selectionVersion: number;
  onSelectItem: (id: string | null) => void;
  isLoading: boolean;
  /* Lazy-fetch description on expansion */
  onFetchDetails?: (id: string) => void;
  filterBar: ReactNode;
  filterCount?: number;
  isOpen: boolean;
  onToggleSidebar: () => void;
  mounted: boolean;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  sortMode: SortMode;
  onSortModeChange: (mode: SortMode) => void;
  filterVersion?: number;
  animatedEffects?: boolean;
  isCapped?: boolean;
  appliedLimit?: number;
  /** When true, disables interactive controls for guest users */
  disabled?: boolean;
  /** Current user subscription tier */
  userTier?: UserTier;
  /** True while the tier is still being resolved from DB */
  tierLoading?: boolean;
}

export default function EventSidebar({
  id,
  mobileActive = true,
  inert = false,
  items,
  selectedItemId,
  selectionVersion,
  onSelectItem,
  isLoading,
  onFetchDetails,
  filterBar,
  filterCount = 0,
  isOpen,
  onToggleSidebar,
  mounted,
  searchQuery,
  onSearchChange,
  sortMode,
  onSortModeChange,
  filterVersion = 0,
  isCapped = false,
  appliedLimit,
  disabled = false,
  userTier = "guest",
  tierLoading = false,
}: EventSidebarProps) {
  const virtuosoRef = useRef<VirtuosoHandle>(null);
  const sidebarRef = useRef<HTMLElement>(null);
  const hasInitialScrollRef = useRef(false);
  const randomSeenIdsRef = useRef(new Set<string>());
  const randomCooldownTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );
  const [isFiltersExpanded, setIsFiltersExpanded] = useState(false);
  const [isRandomCoolingDown, setIsRandomCoolingDown] = useState(false);

  const canSelectRandom =
    !disabled && hasFeature(userTier as EntitlementTier, "randomEvent");

  /* Resizable Sidebar Logic */
  const { sidebarWidth, renderedWidth, isResizing, startResizing, resizeWithKeyboard, minWidth, maxWidth } = useResizable({
    sidebarRef,
  });

  const filterPanelId = useId();

  const newestEventTime = useMemo(() => {
    if (items.length === 0) return null;
    const times = items
      .map((i) => latestReportTimestamp(i))
      .filter((t) => !isNaN(t));
    return times.length > 0 ? Math.max(...times) : null;
  }, [items]);

  const displayItems = useMemo(() => {
    if (!selectedItemId) return items;
    const selectedIndex = items.findIndex((item) =>
      matchesNewsId(item, selectedItemId),
    );
    if (selectedIndex <= 0) return items;

    const selectedItem = items[selectedIndex];
    return [
      selectedItem,
      ...items.slice(0, selectedIndex),
      ...items.slice(selectedIndex + 1),
    ];
  }, [items, selectedItemId]);

  /* Reset scroll when filters change explicitly */
  useEffect(() => {
    if (virtuosoRef.current) {
      if (disabled) {
        virtuosoRef.current.scrollTo({ top: 0 });
      } else {
        virtuosoRef.current.scrollToIndex({ index: 0 });
      }
    }
  }, [filterVersion, disabled]);

  /* Scroll to top once on initial load */
  useEffect(() => {
    if (!isLoading && items.length > 0 && !hasInitialScrollRef.current) {
      hasInitialScrollRef.current = true;
      if (virtuosoRef.current) {
        if (disabled) {
          virtuosoRef.current.scrollTo({ top: 0 });
        } else {
          virtuosoRef.current.scrollToIndex({ index: 0 });
        }
      }
    }
  }, [isLoading, items.length, disabled]);

  /* Scroll to selected item */
  useEffect(() => {
    if (!selectedItemId) return;
    const index = displayItems.findIndex((i) =>
      matchesNewsId(i, selectedItemId),
    );
    if (index >= 0 && virtuosoRef.current) {
      virtuosoRef.current.scrollToIndex({
        index,
        align: "start",
        behavior: "smooth",
      });
    }
  }, [selectedItemId, selectionVersion, displayItems]);

  const handleCardClick = useCallback(
    (item: NewsItem) => {
      const targetId = canonicalNewsId(item);
      const isSelected = matchesNewsId(item, selectedItemId);

      if (!isSelected) {
        const itemSourceCount = canonicalEventCount(item);
        const needsTimelineDetails = itemSourceCount > 1 && !item.sources;
        if (item.description === undefined || needsTimelineDetails) {
          onFetchDetails?.(targetId);
        }
      }

      onSelectItem(isSelected ? null : targetId);
    },
    [selectedItemId, onSelectItem, onFetchDetails],
  );

  const handleRandomSelect = useCallback(() => {
    if (
      !canSelectRandom ||
      isLoading ||
      isRandomCoolingDown ||
      items.length === 0
    )
      return;

    const loadedItems = new Map<string, NewsItem>();
    for (const item of items) {
      loadedItems.set(canonicalNewsId(item), item);
    }

    const loadedIds = Array.from(loadedItems.keys());
    const seenIds = randomSeenIdsRef.current;

    // Forget events that disappeared after a search, filter, or viewport change.
    for (const seenId of seenIds) {
      if (!loadedItems.has(seenId)) seenIds.delete(seenId);
    }

    let candidates = loadedIds.filter(
      (id) => id !== selectedItemId && !seenIds.has(id),
    );

    // Start a fresh bag only after every available alternative has had a turn.
    if (candidates.length === 0) {
      seenIds.clear();
      candidates = loadedIds.filter((id) => id !== selectedItemId);
    }

    // A one-event result set can still be selected/re-centered.
    if (candidates.length === 0) candidates = loadedIds;

    const targetId = candidates[randomIndex(candidates.length)];
    const targetItem = loadedItems.get(targetId);
    if (!targetItem) return;

    const needsTimelineDetails =
      canonicalEventCount(targetItem) > 1 && !targetItem.sources;
    if (targetItem.description === undefined || needsTimelineDetails) {
      onFetchDetails?.(targetId);
    }

    seenIds.add(targetId);
    onSelectItem(targetId);

    setIsRandomCoolingDown(true);
    if (randomCooldownTimerRef.current)
      clearTimeout(randomCooldownTimerRef.current);
    randomCooldownTimerRef.current = setTimeout(() => {
      setIsRandomCoolingDown(false);
      randomCooldownTimerRef.current = null;
    }, RANDOM_SELECTION_COOLDOWN_MS);
  }, [
    canSelectRandom,
    isLoading,
    isRandomCoolingDown,
    items,
    onFetchDetails,
    onSelectItem,
    selectedItemId,
  ]);

  useEffect(
    () => () => {
      if (randomCooldownTimerRef.current)
        clearTimeout(randomCooldownTimerRef.current);
    },
    [],
  );

  const renderItem = useCallback(
    (index: number, item: NewsItem) => {
      const isSelected = matchesNewsId(item, selectedItemId);
      return (
        <EventCard
          key={item.id}
          item={item}
          index={index}
          isSelected={isSelected}
          isExpanded={isSelected}
          onCardClick={handleCardClick}
          userTier={userTier as EntitlementTier}
        />
      );
    },
    [selectedItemId, handleCardClick, userTier],
  );

  return (
    <aside
      id={id}
      aria-label="Stories"
      data-mobile-active={mobileActive}
      inert={inert}
      ref={sidebarRef}
      className={[
        styles.eventSidebar,
        !isOpen ? styles.eventSidebarCollapsed : "",
        isResizing ? styles.isResizing : "",
      ].join(" ")}
      style={
        sidebarWidth !== undefined
          ? ({ "--sidebar-width": `${sidebarWidth}px` } as React.CSSProperties)
          : undefined
      }
    >
      {/* Resize Handle */}
      <div
        className={styles.resizeHandle}
        role="separator"
        tabIndex={isOpen ? 0 : -1}
        aria-label="Resize stories sidebar"
        aria-orientation="vertical"
        aria-valuemin={Math.min(minWidth, renderedWidth)}
        aria-valuemax={maxWidth}
        aria-valuenow={renderedWidth}
        onPointerDown={startResizing}
        onKeyDown={resizeWithKeyboard}
        title="Drag or use arrow keys to resize"
      />

      <div className={styles.eventSidebarHeader}>
        <div className={styles.eventSidebarLogo}>
          <Link
            href="/"
            className={styles.logoLink}
            title="Return to the live intelligence map"
          >
            <BrandMark className={styles.sidebarLogoImg} padded />
            <div className={styles.logoTextWrapper}>
              <h1>Seraphim</h1>
              {!tierLoading && <TierBadge tier={userTier} />}
            </div>
          </Link>
          <div className={styles.eventSidebarActions}>
            <UserButton variant="sidebar" />
            <ThemeToggle />
            <button
              className={`${styles.sidebarToggleBtn} ${styles.sidebarCollapseBtn}`}
              onClick={onToggleSidebar}
              aria-label="Collapse sidebar"
              title="Collapse the story sidebar"
            >
              <LuPanelLeftClose aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      <div className={styles.eventSidebarStats}>
        <div className={styles.statsSearch}>
          <svg
            className={styles.statsSearchIcon}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
          >
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.35-4.35" />
          </svg>
          <input
            id="sidebar-search-input"
            type="text"
            placeholder={
              disabled
                ? "Sign in to search"
                : items.length > 0
                  // Count the cards the list renders (not summed map-cluster sizes).
                  ? `Search ${items.length.toLocaleString()}${isCapped && appliedLimit ? "+" : ""} ${items.length === 1 && !isCapped ? "story" : "stories"}…`
                  : "Search stories…"
            }
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className={styles.statsSearchInput}
            disabled={disabled}
            aria-label={
              disabled ? "Sign in to search" : "Search stories by keyword"
            }
            title={
              disabled
                ? "Sign in to search stories"
                : "Search stories by keyword"
            }
          />
        </div>
      </div>

      {/* Hot / New sort toggle */}
      <div className={`${styles.sortToggleRow} ${disabled ? styles.sortToggleRowLocked : ""}`}>
        <div className={styles.sortToggleGroup} role="group" aria-label="Sort stories">
          <GatedButton
            className={`${styles.sortToggleBtn} ${!disabled && sortMode === "new" ? styles.sortToggleBtnActive : ""}`}
            onClick={() => onSortModeChange("new")}
            aria-pressed={sortMode === "new"}
            aria-label="Sort by new"
            allowed={!disabled}
            requiredTier="free"
            indicator="none"
            featureName="Story sorting"
            featureDescription="Switch between the newest reports and the stories with the most activity."
            title="Sort stories by newest first"
          >
            <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true">
              <path d="M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm.5-13H11v6l5.25 3.15.75-1.23-4.5-2.67z" />
            </svg>
            New
          </GatedButton>
          <GatedButton
            className={`${styles.sortToggleBtn} ${!disabled && sortMode === "hot" ? styles.sortToggleBtnActive : ""}`}
            onClick={() => onSortModeChange("hot")}
            aria-pressed={sortMode === "hot"}
            aria-label="Sort by hot"
            allowed={!disabled}
            requiredTier="free"
            featureName="Story sorting"
            featureDescription="Switch between the newest reports and the stories with the most activity."
            title="Sort stories by activity and impact"
          >
            <svg
              viewBox="0 0 46.11 46.11"
              width="14"
              height="14"
              fill="currentColor"
              aria-hidden="true"
            >
              <path d="M23.054,0C10.342,0,0,10.342,0,23.055C0,35.768,10.342,46.11,23.055,46.11S46.11,35.768,46.11,23.055 C46.11,10.342,35.768,0,23.054,0z M23.054,39.11C14.201,39.11,7,31.908,7,23.055C7,14.202,14.201,7,23.054,7 c8.853,0,16.056,7.202,16.056,16.055C39.11,31.908,31.907,39.11,23.054,39.11z" />
              <circle cx="23.054" cy="23.055" r="7.555" />
            </svg>
            Hot
          </GatedButton>
        </div>

        <div className={styles.toolbarActionGroup}>
          <GatedButton
            className={`${styles.filterToggleBtn} ${!disabled && isFiltersExpanded ? styles.filterToggleBtnActive : ""}`}
            onClick={() => setIsFiltersExpanded((prev) => !prev)}
            aria-expanded={!disabled && isFiltersExpanded}
            aria-controls={filterPanelId}
            aria-label="Toggle filters"
            allowed={!disabled}
            requiredTier="free"
            featureName="Story filters"
            featureDescription="Filter stories by category, time window, and source type."
            title={isFiltersExpanded ? "Hide story filters" : "Show story filters"}
          >
            <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true">
              <path d="M10 18h4v-2h-4v2zM3 6v2h18V6H3zm3 7h12v-2H6v2z" />
            </svg>
            Filters
            {!disabled && filterCount > 0 && (
              <span className={styles.filterBadgeCount}>
                {filterCount}
                <span className="visually-hidden"> active</span>
              </span>
            )}
          </GatedButton>

          <GatedButton
            className={`${styles.filterToggleBtn} ${styles.randomEventBtn} ${isRandomCoolingDown ? styles.randomEventBtnCoolingDown : ""}`}
            onClick={handleRandomSelect}
            allowed={canSelectRandom}
            requiredTier="free"
            featureName="Random story"
            featureDescription="Jump to a random story from the ones loaded in view."
            disabled={
              canSelectRandom &&
              (tierLoading ||
                isLoading ||
                items.length === 0 ||
                isRandomCoolingDown)
            }
            aria-label="Select a random loaded event"
            title={
              items.length === 0
                ? "No loaded events to select"
                : isRandomCoolingDown
                  ? "Ready again in a moment"
                  : "Select a random loaded event"
            }
          >
            <LuDices aria-hidden="true" />
            <span className={styles.randomEventLabel}>Random</span>
          </GatedButton>
        </div>

        {/* Prevents hydration mismatch for time strings */}
        {(newestEventTime || isLoading) && (
          <div className={styles.liveStatusWrapper}>
            {(() => {
              const timeLabel =
                newestEventTime && mounted
                  ? new Date(newestEventTime).toLocaleTimeString([], {
                      hour: "numeric",
                      minute: "2-digit",
                      hour12: true,
                    })
                  : "--:--";
              return (
                <span
                  className={styles.lastUpdated}
                  title={`Newest report in view: ${timeLabel}`}
                  suppressHydrationWarning
                >
                  <span className={styles.updatedLabel}>Latest</span>{" "}
                  <span suppressHydrationWarning>{timeLabel}</span>
                </span>
              );
            })()}
          </div>
        )}
      </div>

      <div
        id={filterPanelId}
        className={`${styles.filterBarContainer} ${
          !disabled && isFiltersExpanded ? styles.filterBarContainerExpanded : ""
        }`}
        inert={disabled || !isFiltersExpanded}
      >
        <div className={styles.filterBarWrapper}>{filterBar}</div>
      </div>

      <div
        className={styles.eventList}
        style={{ opacity: isLoading ? 0.7 : 1, transition: "opacity 0.2s" }}
      >
        {isLoading && (
          <div className={styles.topProgressBar}>
            <div className={styles.progressIndicator} />
          </div>
        )}
        {isLoading && items.length === 0 ? (
          <div className={styles.eventListLoading}>
            <div className={styles.loadingSpinner} />
            <p>Scanning sources...</p>
          </div>
        ) : items.length === 0 ? (
          <div className={styles.eventListEmpty} role="status">
            <LuSearchX className={styles.emptyIcon} aria-hidden="true" />
            <p className={styles.emptyTitle}>No stories in this view</p>
            <p className={styles.emptyHint}>Try adjusting your filters or moving the map elsewhere.</p>
          </div>
        ) : (
          <Virtuoso
            ref={virtuosoRef}
            data={displayItems}
            style={{ height: "100%", width: "100%" }}
            itemContent={(index, item) => renderItem(index, item)}
            overscan={200}
            components={SIDEBAR_COMPONENTS}
            context={{ header: disabled ? (
                  <div className={styles.guestCtaCard}>
                    <div className={styles.guestCtaContent}>
                      <h2>
                        <svg
                          viewBox="0 0 24 24"
                          width="16"
                          height="16"
                          fill="currentColor"
                          className={styles.guestCtaIcon}
                          aria-hidden="true"
                        >
                          <path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4z" />
                        </svg>
                        You&rsquo;re browsing as a guest
                      </h2>
                      <p>
                        You are currently limited to the top 10 stories in view.
                        Create a <strong>free</strong> account to access up to
                        50 real-time stories per view, live filters,
                        customization, and annotation tools.
                      </p>
                    </div>
                    <button
                      className={styles.guestCtaButton}
                      onClick={() => setAuthModalOpen(true, { initialTab: 'signup', returnTo: currentReturnPath(), subtitle: 'Create a free account for more stories and map tools' })}
                      title="Create a free account to unlock filters and more events"
                    >
                      Create free account
                    </button>
                    <div className={styles.guestCtaFooter}>
                      By using Seraphim you agree to our{" "}
                      <Link
                        href="/terms?from=guest"
                        className={styles.guestLink}
                        prefetch={false}
                        title="Read the Terms of Service"
                      >
                        Terms of Service
                      </Link>{" "}
                      and{" "}
                      <Link
                        href="/privacy?from=guest"
                        className={styles.guestLink}
                        prefetch={false}
                        title="Read the Privacy Policy"
                      >
                        Privacy Policy
                      </Link>
                      .
                    </div>
                  </div>
                ) : null }}
          />
        )}
      </div>
    </aside>
  );
}

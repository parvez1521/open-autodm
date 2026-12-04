'use client';

import { useCallback, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { pageVariants } from '@/lib/motion/presets';
import { PublishClient } from './PublishClient';
import { ComposeTab } from './ComposeTab';
import { PostsTab } from './PostsTab';
import { CalendarTab } from './CalendarTab';
import { MediaTab } from './MediaTab';
import { AccountsTab } from './AccountsTab';
import { ActivityTab } from './ActivityTab';
import { AnalyticsTab } from './AnalyticsTab';
import { cn } from '@/lib/utils';

const TABS = [
  { id: 'compose', label: 'Compose' },
  { id: 'posts', label: 'Posts' },
  { id: 'calendar', label: 'Calendar' },
  { id: 'media', label: 'Media' },
  { id: 'accounts', label: 'Accounts' },
  { id: 'activity', label: 'Activity' },
  { id: 'analytics', label: 'Analytics' },
] as const;

type TabId = (typeof TABS)[number]['id'];

function initialTab(): TabId {
  if (typeof window === 'undefined') return 'compose';
  const tab = new URLSearchParams(window.location.search).get('tab');
  return TABS.some((t) => t.id === tab) ? (tab as TabId) : 'compose';
}

/**
 * Cross-posting module shell. The Compose tab is the new multi-platform
 * composer; the original PublishClient video flow is kept intact below
 * it (collapsed by default) so the live P0–P3 flow keeps working
 * exactly as before. ?tab= deep-links to a tab (OAuth callbacks use
 * ?tab=accounts).
 */
export function PublishModule() {
  const [tab, setTab] = useState<TabId>(initialTab);
  const [showClassic, setShowClassic] = useState(false);

  const onTab = useCallback((next: TabId) => {
    setTab(next);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('tab', next);
      window.history.replaceState(null, '', url.toString());
    }
  }, []);

  return (
    <div className="w-full max-w-5xl mx-auto space-y-6 pb-16">
      <div>
        <h1 className="text-xl font-heading font-semibold tracking-tight text-foreground">Cross Posting</h1>
        <p className="text-[13px] text-muted-foreground mt-1">
          Compose once and post to your connected platforms — video, image or text, now or scheduled.
        </p>
      </div>

      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Cross Posting sections">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => onTab(t.id)}
            className={cn(
              'h-9 rounded-lg border px-4 text-sm font-medium',
              tab === t.id
                ? 'border-foreground bg-foreground text-background'
                : 'border-border bg-background text-foreground'
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Motion (2026-12-04 redesign): tab panels fade-slide in on
          switch (shared pageVariants — fail-visible, near-visible
          start). mode="wait" so the old panel leaves before the new
          one arrives; tab panels already remount on switch today, so
          no state is lost. Reduced motion is handled by the root
          MotionConfig reducedMotion="user". */}
      <AnimatePresence mode="wait">
        <motion.div
          key={tab}
          variants={pageVariants}
          initial="hidden"
          animate="show"
          exit={{ opacity: 0, transition: { duration: 0.15 } }}
        >
      {tab === 'compose' && (
        <div className="space-y-6">
          <ComposeTab />
          <div className="rounded-xl border border-border bg-card p-6">
            <button
              type="button"
              onClick={() => setShowClassic((v) => !v)}
              className="text-[14px] font-semibold text-foreground"
              aria-expanded={showClassic}
            >
              {showClassic ? 'Hide the classic video publisher' : 'Show the classic video publisher'}
            </button>
            <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">
              The original video-only publisher for Facebook, Instagram, YouTube and LinkedIn — kept as it was.
            </p>
            {showClassic && (
              <div className="mt-5 border-t border-border pt-5">
                <PublishClient />
              </div>
            )}
          </div>
        </div>
      )}
      {tab === 'posts' && <PostsTab />}
      {tab === 'calendar' && <CalendarTab />}
      {tab === 'media' && <MediaTab />}
      {tab === 'accounts' && <AccountsTab />}
      {tab === 'activity' && <ActivityTab />}
      {tab === 'analytics' && <AnalyticsTab />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

/**
 * Index.tsx
 *
 * The main application page — rendered at the "/" route for authenticated users.
 * This is the root composition layer that:
 *  1. Wires together all three data hooks (useProblemsStore, useCustomProblems, useSettings).
 *  2. Defines all user-action handlers (review, skip, retire, bonus, etc.) and attaches
 *     toast notifications to each.
 *  3. Derives all computed data (problems list, today's problems, stats) before the
 *     loading check, defaulting to safe empty values while data loads.
 *  4. Renders the Header + tab navigation + the active tab's view component.
 *
 * Tab routing is handled with simple local state (`activeTab`) rather than URL
 * parameters — the app is a single-page experience and deep-linking to tabs is
 * not a requirement.
 *
 * Loading behaviour:
 *  - All three hooks have their own `loading` flag; they are OR'd together.
 *  - While any hook is loading, a spinner is shown instead of the tab content.
 *  - Computed values default to empty so TypeScript doesn't see undefined mid-render.
 */

import { useState } from 'react';
import { Header } from '@/components/Header';
import { TodayView } from '@/components/views/TodayView';
import { AllProblemsView } from '@/components/views/AllProblemsView';
import { CalendarView } from '@/components/views/CalendarView';
import { SettingsView } from '@/components/views/SettingsView';
import { WeeklySummaryView } from '@/components/views/WeeklySummaryView';
import { CustomProblemsView } from '@/components/views/CustomProblemsView';
import { useProblemsStore } from '@/hooks/useProblemsStore';
import { useCustomProblems } from '@/hooks/useCustomProblems';
import { useSettings } from '@/hooks/useSettings';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

/** Union type for the six navigation tabs. */
type Tab = 'today' | 'all' | 'calendar' | 'weekly' | 'settings' | 'custom';

/**
 * Index — the root application page component.
 *
 * All three hooks are loaded unconditionally (hooks must not be conditional in React).
 * Data derivation is gated on the `loading` flag to avoid calling getters before
 * the Supabase fetch has returned.
 */
const Index = () => {
  /** Which tab is currently active. Defaults to 'today' — the daily dashboard. */
  const [activeTab, setActiveTab] = useState<Tab>('today');

  // ── Settings hook ────────────────────────────────────────────────────────
  // Manages dailyNewProblems + maxReviewsPerDay; persists to Supabase and localStorage.
  const { settings, updateSettings, resetSettings, loading: settingsLoading } = useSettings();

  // ── Problems store hook ──────────────────────────────────────────────────
  // Central state for all NeetCode 150 review data. See useProblemsStore.ts for details.
  const {
    reviewDataMap,          // Raw review data map (needed by CalendarView/WeeklySummaryView)
    loading: storeLoading,
    completedToday,         // Set<number> of IDs reviewed today (for AllProblemsView buttons)
    todayQueuedIds,         // Set<number> of IDs in today's queue (for "Add to Today" guards)
    updateReview,
    updateNotes,
    skipProblem,
    retireProblem,
    unretireProblem,
    addProblemToToday,
    removeProblemFromToday,
    getProblemsWithReview,
    getRemainingTodaysProblems,
    getTodayStats,
    getStats,
    getTimeStats,
    resetProgress,
    importData,
    requestBonusProblem,
    canRequestBonusProblem,
  } = useProblemsStore();

  // ── Custom problems hook ─────────────────────────────────────────────────
  // Manages user-defined problems (outside NeetCode 150). Same SM-2 algorithm.
  const {
    customProblems,         // Raw CustomProblemMeta[] (needed for delete UI)
    loading: customLoading,
    addCustomProblem,
    deleteCustomProblem,
    updateCustomReview,
    updateCustomNotes,
    getCustomProblemsWithReview,
  } = useCustomProblems();

  // Combined loading state — show spinner until ALL three hooks are ready
  const loading = storeLoading || settingsLoading || customLoading;

  // ── Action Handlers ──────────────────────────────────────────────────────
  // Each handler wraps the store action with a toast notification for user feedback.
  // The handler layer also keeps the view components clean of toast logic.

  /**
   * Handles a completed review for a NeetCode 150 problem.
   * Shows a success toast with the score and a reminder that the next review is scheduled.
   */
  const handleReview = (
    problemId: number,
    score: number,
    timeSpentSeconds: number,
    notes?: string,
    timeComplexity?: string,
    spaceComplexity?: string,
    codeSolution?: string,
    scratchNotes?: string,
  ) => {
    updateReview(problemId, score, timeSpentSeconds, notes, timeComplexity, spaceComplexity, codeSolution, scratchNotes);
    toast.success('Review saved!', { description: `Score: ${score}/5. Next review scheduled.` });
  };

  /**
   * Handles saving notes (without grading) for a NeetCode 150 problem.
   */
  const handleUpdateNotes = (
    problemId: number,
    notes: string,
    timeComplexity: string,
    spaceComplexity: string,
    codeSolution?: string,
  ) => {
    updateNotes(problemId, notes, timeComplexity, spaceComplexity, codeSolution);
    toast.success('Saved!');
  };

  /**
   * Skips a problem — pushes its nextReview date to tomorrow without grading.
   * Shows an informational toast (not success) since no progress was made.
   */
  const handleSkip = (problemId: number) => {
    skipProblem(problemId);
    toast.info('Problem skipped', { description: 'This problem will appear again tomorrow.' });
  };

  /**
   * Retires (archives) a problem — removes it from the review schedule permanently.
   * The problem remains visible in AllProblemsView under the "Retired" filter.
   */
  const handleRetire = (problemId: number) => {
    retireProblem(problemId);
    toast.success('Problem retired', { description: "This problem has been archived and won't appear in reviews." });
  };

  /**
   * Restores a retired problem — schedules it for review starting tomorrow.
   */
  const handleUnretire = (problemId: number) => {
    unretireProblem(problemId);
    toast.success('Problem restored', { description: "This problem will appear in tomorrow's reviews." });
  };

  /**
   * Resets all review progress for the user.
   * This is a destructive operation exposed via the Header's danger zone.
   */
  const handleReset = () => {
    resetProgress();
    toast.success('Progress reset', { description: 'All your data has been cleared.' });
  };

  // ── Derived data ─────────────────────────────────────────────────────────
  // All computed values default to empty/zero while loading to avoid null errors.
  // The hook getter functions are called here (not inside view components) so we can
  // pass plain arrays/objects as props rather than function references.

  /** All 150 problems enriched with review data and computed status. */
  const problems = loading ? [] : getProblemsWithReview();

  /** Problems remaining in today's queue (not yet completed, not dismissed). */
  const todaysProblems = loading ? [] : getRemainingTodaysProblems(settings);

  /** Global problem counts by status — used in TodayView's hero cards. */
  const stats = loading
    ? { total: 0, new: 0, due: 0, upcoming: 0, mastered: 0, retired: 0, completed: 0 }
    : getStats();

  /** Average solve time per difficulty tier — used in TodayView's timing panel. */
  const timeStats = loading ? { Easy: 0, Medium: 0, Hard: 0 } : getTimeStats();

  /** Today-scoped counts: total/completed/remaining in today's plan. */
  const dailyStats = loading
    ? { totalCount: 0, completedCount: 0, remainingCount: 0, reviewsCount: 0, newCount: 0 }
    : getTodayStats(settings);

  /**
   * Whether the "bonus problem" button should be enabled.
   * True only when all planned problems are done AND more are available.
   */
  const canRequestBonus = loading ? false : canRequestBonusProblem(settings);

  /**
   * Adds the next available bonus problem to today's queue.
   * Shows a success toast with the problem name, or an info toast if none are available.
   */
  const handleRequestBonusProblem = () => {
    const bonus = requestBonusProblem(settings);
    if (bonus) {
      toast.success('Bonus problem added!', { description: `${bonus.name} has been added to your queue.` });
    } else {
      toast.info('No more problems available', { description: "You've completed or scheduled all available problems!" });
    }
  };

  /**
   * Removes a problem from today's queue and adds it to the dismissed set.
   * Shows an informational toast with the problem name.
   */
  const handleRemoveFromToday = (problemId: number) => {
    removeProblemFromToday(problemId);
    const problem = problems.find(p => p.id === problemId);
    toast.info('Removed from today', { description: `${problem?.name} will appear again based on its schedule.` });
  };

  /**
   * Adds a problem from AllProblemsView to today's bonus queue.
   * Shows a success toast with the problem name.
   */
  const handleAddToToday = (problemId: number) => {
    addProblemToToday(problemId);
    const problem = problems.find(p => p.id === problemId);
    toast.success('Added to today!', { description: `${problem?.name} has been added to today's queue.` });
  };

  // ── Custom problem handlers ───────────────────────────────────────────────
  // Mirror of the NeetCode 150 handlers but delegating to the custom problems hook.

  /**
   * Handles a completed review for a custom problem.
   * Uses the same signature as handleReview for consistency.
   */
  const handleCustomReview = (
    problemId: number,
    score: number,
    timeSpentSeconds: number,
    notes?: string,
    timeComplexity?: string,
    spaceComplexity?: string,
    codeSolution?: string,
    scratchNotes?: string,
  ) => {
    updateCustomReview(problemId, score, timeSpentSeconds, notes, timeComplexity, spaceComplexity, codeSolution, scratchNotes);
    toast.success('Review saved!', { description: `Score: ${score}/5. Next review scheduled.` });
  };

  /**
   * Handles saving notes for a custom problem.
   */
  const handleCustomUpdateNotes = (
    problemId: number,
    notes: string,
    timeComplexity: string,
    spaceComplexity: string,
    codeSolution?: string,
  ) => {
    updateCustomNotes(problemId, notes, timeComplexity, spaceComplexity, codeSolution);
    toast.success('Saved!');
  };

  /** Custom problems enriched with review data — ready for CustomProblemsView. */
  const customProblemsWithReview = loading ? [] : getCustomProblemsWithReview();

  return (
    <div className="min-h-screen bg-background">
      {/* Header — contains the app logo, export/import buttons, user menu, and reset */}
      <Header onReset={handleReset} reviewDataMap={reviewDataMap} onImport={importData} />

      <main className="container mx-auto px-4 py-8">
        {loading ? (
          // ── Loading Spinner ──────────────────────────────────────────────
          // Shown while any of the three hooks is still fetching from Supabase.
          <div className="flex items-center justify-center py-20">
            <div className="text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4" />
              <p className="text-muted-foreground">Loading your progress...</p>
            </div>
          </div>
        ) : (
          <>
            {/* ── Tab Navigation ───────────────────────────────────────────
                Two separate tab groups rendered side by side:
                  Left group:  Today | All Problems | Calendar | Weekly | Settings
                  Right group: Add Problem (custom problems)

                The groups are split so "Add Problem" is visually distinct — it's
                a supplementary feature, not part of the main workflow.
                Active tab gets a card-style background; inactive tabs are muted.
             */}
            <div className="flex items-center justify-between mb-8 gap-4 flex-wrap">
              {/* Main tab group */}
              <div className="flex items-center gap-1 p-1 bg-secondary rounded-lg">
                {(['today', 'all', 'calendar', 'weekly', 'settings'] as Tab[]).map(tab => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={cn(
                      'px-4 py-2 rounded-md text-sm font-medium transition-all duration-200 capitalize',
                      activeTab === tab
                        ? 'bg-card text-foreground shadow-sm'
                        : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    {/* Override default capitalize for special labels */}
                    {tab === 'all' ? 'All Problems' : tab === 'weekly' ? 'Weekly' : tab.charAt(0).toUpperCase() + tab.slice(1)}
                  </button>
                ))}
              </div>
              {/* Custom problems tab — separate group on the right */}
              <div className="flex items-center gap-1 p-1 bg-secondary rounded-lg">
                <button
                  onClick={() => setActiveTab('custom')}
                  className={cn(
                    'px-4 py-2 rounded-md text-sm font-medium transition-all duration-200',
                    activeTab === 'custom'
                      ? 'bg-card text-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  Add Problem
                </button>
              </div>
            </div>

            {/* ── Tab Content ──────────────────────────────────────────────
                Each tab renders its view component. Only one is mounted at a time
                (no lazy loading / Suspense — all data is already available from hooks).
             */}
            {activeTab === 'today' ? (
              <TodayView
                todaysProblems={todaysProblems}
                allProblems={problems}
                stats={stats}
                timeStats={timeStats}
                dailyStats={dailyStats}
                onReview={handleReview}
                onUpdateNotes={handleUpdateNotes}
                onSkip={handleSkip}
                onRetire={handleRetire}
                onRemoveFromToday={handleRemoveFromToday}
                canRequestBonusProblem={canRequestBonus}
                onRequestBonusProblem={handleRequestBonusProblem}
              />
            ) : activeTab === 'all' ? (
              <AllProblemsView
                problems={problems}
                onReview={handleReview}
                onUpdateNotes={handleUpdateNotes}
                onRetire={handleRetire}
                onUnretire={handleUnretire}
                onAddToToday={handleAddToToday}
                todayQueuedIds={todayQueuedIds}
                completedToday={completedToday}
              />
            ) : activeTab === 'calendar' ? (
              // CalendarView only needs the raw reviewDataMap to compute its own aggregations
              <CalendarView reviewDataMap={reviewDataMap} />
            ) : activeTab === 'weekly' ? (
              // WeeklySummaryView also works directly from the reviewDataMap
              <WeeklySummaryView reviewDataMap={reviewDataMap} />
            ) : activeTab === 'settings' ? (
              <SettingsView
                settings={settings}
                onUpdate={updateSettings}
                onReset={resetSettings}
              />
            ) : (
              // 'custom' tab
              <CustomProblemsView
                problems={customProblemsWithReview}
                customMeta={customProblems}
                onReview={handleCustomReview}
                onUpdateNotes={handleCustomUpdateNotes}
                onAdd={addCustomProblem}
                onDelete={deleteCustomProblem}
              />
            )}
          </>
        )}
      </main>
    </div>
  );
};

export default Index;

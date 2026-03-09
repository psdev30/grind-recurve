/**
 * AllProblemsView.tsx
 *
 * The full problem browser — a filterable, searchable, topic-grouped list of all
 * 150 NeetCode problems. This is the "All Problems" tab in the main navigation.
 *
 * Layout:
 *  - Left sidebar (1/4 width on large screens): PatternMasteryStats — a topic
 *    mastery breakdown that also doubles as a quick-filter control.
 *  - Main area (3/4 width): filter bar + collapsible topic sections.
 *
 * Filtering:
 *  - All four filters (search, status, difficulty, topic) are applied in combination
 *    via a single `filteredProblems` memo.
 *  - Filter counts in the dropdowns are "smart": each filter's counts reflect
 *    the other active filters so the user can see how many results each option would
 *    yield before selecting it.
 *
 * Topic sections:
 *  - Problems are grouped by topic in curriculum order (defined by `allTopics`).
 *  - Each section is collapsible. "Array" starts expanded by default.
 *  - Clicking a topic in the sidebar sets `topicFilter` AND auto-expands that section.
 *
 * "Add to Today" integration:
 *  - Each card gets an "Add to Today" button if the problem is not already in
 *    today's queue (todayQueuedIds) and hasn't been completed today (completedToday).
 */

import { useState, useMemo, useEffect, useRef } from 'react';
import { ProblemCard } from '../ProblemCard';
import { PatternMasteryStats } from '../PatternMasteryStats';
import { ProblemWithReview } from '@/hooks/useProblemsStore';
import { allTopics, Topic } from '@/data/neetcode150';
import { ChevronDown, ChevronRight, Filter, X, Archive, Search, RotateCcw } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';

/**
 * Props for AllProblemsView.
 *
 * @prop problems        - All 150 problems enriched with review data and status.
 * @prop onReview        - Called when the user submits a score for a problem.
 * @prop onUpdateNotes   - Called when the user saves notes without grading.
 * @prop onRetire        - Called when the user retires a problem.
 * @prop onUnretire      - Called when the user restores a retired problem.
 * @prop onAddToToday    - Called when the user adds a problem to today's queue.
 * @prop todayQueuedIds  - Set of problem IDs already in today's queue (base + bonus).
 * @prop completedToday  - Set of problem IDs completed in the current session.
 */
interface AllProblemsViewProps {
  problems: ProblemWithReview[];
  onReview: (problemId: number, score: number, timeSpentSeconds: number, notes?: string, timeComplexity?: string, spaceComplexity?: string) => void;
  onUpdateNotes: (problemId: number, notes: string, timeComplexity: string, spaceComplexity: string) => void;
  onRetire?: (problemId: number) => void;
  onUnretire?: (problemId: number) => void;
  onAddToToday?: (problemId: number) => void;
  todayQueuedIds?: Set<number>;
  completedToday?: Set<number>;
}

/** Union type for the status filter dropdown. 'all' means no filter applied. */
type StatusFilter = 'all' | 'new' | 'due' | 'upcoming' | 'mastered' | 'retired';
/** Union type for the difficulty filter dropdown. 'all' means no filter applied. */
type DifficultyFilter = 'all' | 'Easy' | 'Medium' | 'Hard';

/**
 * AllProblemsView — the browsable problem library.
 *
 * Local state:
 *  - `expandedTopics`   — which topic sections are open (Set of topic names)
 *  - `statusFilter`     — current status filter selection
 *  - `difficultyFilter` — current difficulty filter selection
 *  - `topicFilter`      — current topic filter (null = all topics)
 *  - `searchQuery`      — current text search string
 */
export const AllProblemsView = ({ problems, onReview, onUpdateNotes, onRetire, onUnretire, onAddToToday, todayQueuedIds, completedToday }: AllProblemsViewProps) => {
  // "Array" is expanded by default because it's the first topic in the curriculum
  const [expandedTopics, setExpandedTopics] = useState<Set<string>>(new Set(['Array']));
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [difficultyFilter, setDifficultyFilter] = useState<DifficultyFilter>('all');
  // null means "no topic filter active"
  const [topicFilter, setTopicFilter] = useState<Topic | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const searchInputRef = useRef<HTMLInputElement>(null);

  /**
   * Keyboard shortcut: Cmd/Ctrl+K or "/" focuses the search input.
   * The "/" shortcut is suppressed when the cursor is already inside a text field
   * (INPUT or TEXTAREA) to avoid capturing normal typing.
   * The listener is cleaned up when the component unmounts.
   */
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.key === 'k' && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName))) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  /**
   * Toggles a topic section open or closed.
   * Uses a Set so we can efficiently check membership when rendering.
   */
  const toggleTopic = (topic: string) => {
    setExpandedTopics(prev => {
      const next = new Set(prev);
      if (next.has(topic)) {
        next.delete(topic);
      } else {
        next.add(topic);
      }
      return next;
    });
  };

  /**
   * Handles a click on a topic in the PatternMasteryStats sidebar.
   * Clicking the same topic twice clears the filter (toggle behaviour).
   * Clicking a new topic also auto-expands that topic's section in the main area.
   */
  const handleTopicQuickFilter = (topic: Topic) => {
    if (topicFilter === topic) {
      setTopicFilter(null);
    } else {
      setTopicFilter(topic);
      // Auto-expand so the user immediately sees the problems they filtered to
      setExpandedTopics(prev => new Set([...prev, topic]));
    }
  };

  /**
   * The filtered problem list — recomputed whenever any filter or the problem list changes.
   * All four filters are applied together: a problem must pass every active filter to appear.
   */
  const filteredProblems = useMemo(() => {
    return problems.filter(p => {
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (difficultyFilter !== 'all' && p.difficulty !== difficultyFilter) return false;
      if (topicFilter && p.topic !== topicFilter) return false;
      // Case-insensitive substring match on problem name
      if (searchQuery && !p.name.toLowerCase().includes(searchQuery.toLowerCase())) return false;
      return true;
    });
  }, [problems, statusFilter, difficultyFilter, topicFilter, searchQuery]);

  /**
   * Problems grouped by topic, using the canonical `allTopics` ordering.
   * Topics that have no matching problems after filtering are still present in the
   * map but with an empty array — they are excluded from rendering by `topicsWithProblems`.
   */
  const problemsByTopic = useMemo(() => {
    const byTopic: Record<string, ProblemWithReview[]> = {};
    for (const topic of allTopics) {
      byTopic[topic] = filteredProblems.filter(p => p.topic === topic);
    }
    return byTopic;
  }, [filteredProblems]);

  /**
   * Returns completion stats for a single topic's problems.
   * `completed` = problems not in 'new' status (attempted at least once).
   * `mastered`  = problems in 'mastered' status.
   */
  const getTopicStats = (topicProblems: ProblemWithReview[]) => {
    const completed = topicProblems.filter(p => p.status !== 'new').length;
    const mastered = topicProblems.filter(p => p.status === 'mastered').length;
    return { total: topicProblems.length, completed, mastered };
  };

  /**
   * Only the topics that have at least one problem after all filters are applied.
   * This prevents rendering empty topic sections when e.g. the user filters by difficulty.
   */
  const topicsWithProblems = useMemo(() => {
    return allTopics.filter(topic => problemsByTopic[topic]?.length > 0);
  }, [problemsByTopic]);

  /**
   * "Smart" filter counts — the count shown next to each filter option reflects how
   * many problems would match IF the user selected that option, given all OTHER
   * currently-active filters. This lets the user make informed filter choices.
   *
   * Implementation: for each dimension (status/difficulty/topic), compute counts
   * by applying the other two filters but NOT that dimension's own filter.
   * The search query is always applied to all counts.
   */
  const filterCounts = useMemo(() => {
    // Base filter: just the text search (applied to all count calculations)
    const baseFilter = (p: ProblemWithReview) => {
      if (searchQuery && !p.name.toLowerCase().includes(searchQuery.toLowerCase())) return false;
      return true;
    };

    // Status counts: apply difficulty + topic filters, but not status filter itself
    const statusCounts: Record<string, number> = {
      all: problems.filter(p => baseFilter(p) && (difficultyFilter === 'all' || p.difficulty === difficultyFilter) && (!topicFilter || p.topic === topicFilter)).length,
      new: problems.filter(p => baseFilter(p) && p.status === 'new' && (difficultyFilter === 'all' || p.difficulty === difficultyFilter) && (!topicFilter || p.topic === topicFilter)).length,
      due: problems.filter(p => baseFilter(p) && p.status === 'due' && (difficultyFilter === 'all' || p.difficulty === difficultyFilter) && (!topicFilter || p.topic === topicFilter)).length,
      upcoming: problems.filter(p => baseFilter(p) && p.status === 'upcoming' && (difficultyFilter === 'all' || p.difficulty === difficultyFilter) && (!topicFilter || p.topic === topicFilter)).length,
      mastered: problems.filter(p => baseFilter(p) && p.status === 'mastered' && (difficultyFilter === 'all' || p.difficulty === difficultyFilter) && (!topicFilter || p.topic === topicFilter)).length,
      retired: problems.filter(p => baseFilter(p) && p.status === 'retired' && (difficultyFilter === 'all' || p.difficulty === difficultyFilter) && (!topicFilter || p.topic === topicFilter)).length,
    };

    // Difficulty counts: apply status + topic filters, but not difficulty filter itself
    const difficultyCounts: Record<string, number> = {
      all: problems.filter(p => baseFilter(p) && (statusFilter === 'all' || p.status === statusFilter) && (!topicFilter || p.topic === topicFilter)).length,
      Easy: problems.filter(p => baseFilter(p) && p.difficulty === 'Easy' && (statusFilter === 'all' || p.status === statusFilter) && (!topicFilter || p.topic === topicFilter)).length,
      Medium: problems.filter(p => baseFilter(p) && p.difficulty === 'Medium' && (statusFilter === 'all' || p.status === statusFilter) && (!topicFilter || p.topic === topicFilter)).length,
      Hard: problems.filter(p => baseFilter(p) && p.difficulty === 'Hard' && (statusFilter === 'all' || p.status === statusFilter) && (!topicFilter || p.topic === topicFilter)).length,
    };

    // Topic counts: apply status + difficulty filters, but not topic filter itself
    const topicCounts: Record<string, number> = { all: problems.filter(p => baseFilter(p) && (statusFilter === 'all' || p.status === statusFilter) && (difficultyFilter === 'all' || p.difficulty === difficultyFilter)).length };
    for (const topic of allTopics) {
      topicCounts[topic] = problems.filter(p => baseFilter(p) && p.topic === topic && (statusFilter === 'all' || p.status === statusFilter) && (difficultyFilter === 'all' || p.difficulty === difficultyFilter)).length;
    }

    return { statusCounts, difficultyCounts, topicCounts };
  }, [problems, statusFilter, difficultyFilter, topicFilter, searchQuery]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
      {/* ── Left Sidebar: Pattern Mastery ────────────────────────────────────
          PatternMasteryStats renders a mastery breakdown per topic.
          `onTopicClick` allows sidebar clicks to filter the main area.
          `selectedTopic` lets the sidebar highlight the active filter.
       */}
      <div className="lg:col-span-1">
        <PatternMasteryStats
          problems={problems}
          onTopicClick={handleTopicQuickFilter}
          selectedTopic={topicFilter}
        />
      </div>

      {/* ── Main Content Area ────────────────────────────────────────────────*/}
      <div className="lg:col-span-3 space-y-6">
        {/* ── Filter Bar ───────────────────────────────────────────────────
            Contains: search input, status dropdown, difficulty dropdown,
            topic dropdown, "Retired" quick-toggle button, active topic badge,
            and a "Clear All" button when any filter is active.
         */}
        <div className="flex flex-wrap items-center gap-4 p-4 bg-card rounded-xl border border-border">
          {/* Search input with keyboard shortcut hint (⌘K) */}
          <div className="relative flex-1 min-w-[200px] max-w-[300px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              ref={searchInputRef}
              placeholder="Search problems..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 pr-16 bg-secondary border-0"
            />
            {/* Visual hint for the keyboard shortcut — hidden on small screens */}
            <kbd className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none hidden sm:inline-flex h-5 select-none items-center gap-1 rounded border border-border bg-muted px-1.5 font-mono text-[10px] font-medium text-muted-foreground">
              <span className="text-xs">⌘</span>K
            </kbd>
          </div>

          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-muted-foreground" />
            <span className="text-sm text-muted-foreground">Filter:</span>
          </div>

          {/* Status filter dropdown — shows smart counts per option */}
          <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as StatusFilter)}>
            <SelectTrigger className="w-[160px] bg-secondary border-0">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent className="bg-popover">
              <SelectItem value="all">
                <span className="flex items-center justify-between w-full gap-2">
                  All Status <span className="text-xs text-muted-foreground">({filterCounts.statusCounts.all})</span>
                </span>
              </SelectItem>
              <SelectItem value="new">
                <span className="flex items-center justify-between w-full gap-2">
                  New <span className="text-xs text-muted-foreground">({filterCounts.statusCounts.new})</span>
                </span>
              </SelectItem>
              <SelectItem value="due">
                <span className="flex items-center justify-between w-full gap-2">
                  Due <span className="text-xs text-muted-foreground">({filterCounts.statusCounts.due})</span>
                </span>
              </SelectItem>
              <SelectItem value="upcoming">
                <span className="flex items-center justify-between w-full gap-2">
                  Scheduled <span className="text-xs text-muted-foreground">({filterCounts.statusCounts.upcoming})</span>
                </span>
              </SelectItem>
              <SelectItem value="mastered">
                <span className="flex items-center justify-between w-full gap-2">
                  Mastered <span className="text-xs text-muted-foreground">({filterCounts.statusCounts.mastered})</span>
                </span>
              </SelectItem>
              <SelectItem value="retired">
                <span className="flex items-center justify-between w-full gap-2">
                  Retired <span className="text-xs text-muted-foreground">({filterCounts.statusCounts.retired})</span>
                </span>
              </SelectItem>
            </SelectContent>
          </Select>

          {/* Difficulty filter dropdown */}
          <Select value={difficultyFilter} onValueChange={(v) => setDifficultyFilter(v as DifficultyFilter)}>
            <SelectTrigger className="w-[160px] bg-secondary border-0">
              <SelectValue placeholder="Difficulty" />
            </SelectTrigger>
            <SelectContent className="bg-popover">
              <SelectItem value="all">
                <span className="flex items-center justify-between w-full gap-2">
                  All Difficulty <span className="text-xs text-muted-foreground">({filterCounts.difficultyCounts.all})</span>
                </span>
              </SelectItem>
              <SelectItem value="Easy">
                <span className="flex items-center justify-between w-full gap-2">
                  Easy <span className="text-xs text-muted-foreground">({filterCounts.difficultyCounts.Easy})</span>
                </span>
              </SelectItem>
              <SelectItem value="Medium">
                <span className="flex items-center justify-between w-full gap-2">
                  Medium <span className="text-xs text-muted-foreground">({filterCounts.difficultyCounts.Medium})</span>
                </span>
              </SelectItem>
              <SelectItem value="Hard">
                <span className="flex items-center justify-between w-full gap-2">
                  Hard <span className="text-xs text-muted-foreground">({filterCounts.difficultyCounts.Hard})</span>
                </span>
              </SelectItem>
            </SelectContent>
          </Select>

          {/* Topic filter dropdown — scrollable, max 300px height */}
          <Select
            value={topicFilter || 'all'}
            onValueChange={(v) => setTopicFilter(v === 'all' ? null : v as Topic)}
          >
            <SelectTrigger className="w-[200px] bg-secondary border-0">
              <SelectValue placeholder="Topic" />
            </SelectTrigger>
            <SelectContent className="bg-popover max-h-[300px]">
              <SelectItem value="all">
                <span className="flex items-center justify-between w-full gap-2">
                  All Topics <span className="text-xs text-muted-foreground">({filterCounts.topicCounts.all})</span>
                </span>
              </SelectItem>
              {allTopics.map(topic => (
                <SelectItem key={topic} value={topic}>
                  <span className="flex items-center justify-between w-full gap-2">
                    {topic} <span className="text-xs text-muted-foreground">({filterCounts.topicCounts[topic]})</span>
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* "Retired" quick-toggle button — toggles between showing all and retired-only */}
          <Button
            variant={statusFilter === 'retired' ? 'default' : 'outline'}
            size="sm"
            className="gap-1.5"
            onClick={() => setStatusFilter(statusFilter === 'retired' ? 'all' : 'retired')}
          >
            <Archive className="w-4 h-4" />
            Retired
          </Button>

          {/* Active topic badge — shown when a topic filter is active; clicking it clears the filter */}
          {topicFilter && (
            <Badge
              variant="secondary"
              className="gap-1 cursor-pointer hover:bg-destructive/20"
              onClick={() => setTopicFilter(null)}
            >
              {topicFilter}
              <X className="w-3 h-3" />
            </Badge>
          )}

          {/* "Clear All" button — only shown when at least one filter is active */}
          {(searchQuery || statusFilter !== 'all' || difficultyFilter !== 'all' || topicFilter) && (
            <Button
              variant="ghost"
              size="sm"
              className="gap-1.5 text-muted-foreground hover:text-foreground"
              onClick={() => {
                setSearchQuery('');
                setStatusFilter('all');
                setDifficultyFilter('all');
                setTopicFilter(null);
              }}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Clear All
            </Button>
          )}

          {/* Total filtered count — shown on the far right of the filter bar */}
          <span className="text-sm text-muted-foreground ml-auto">
            {filteredProblems.length} problems
          </span>
        </div>

        {/* ── Topic Sections ───────────────────────────────────────────────
            One collapsible section per topic that has matching problems.
            The section header shows: expand chevron, topic name, problem count,
            and a mini progress bar (attempted / total).
         */}
        <div className="space-y-4">
          {topicsWithProblems.map(topic => {
            const topicProblems = problemsByTopic[topic];
            const isExpanded = expandedTopics.has(topic);
            const stats = getTopicStats(topicProblems);

            return (
              <div key={topic} className="rounded-xl border border-border overflow-hidden">
                {/* Collapsible header — clicking anywhere on it toggles the section */}
                <button
                  onClick={() => toggleTopic(topic)}
                  className={cn(
                    'w-full flex items-center justify-between p-4 bg-card hover:bg-secondary/50 transition-colors',
                    isExpanded && 'border-b border-border'
                  )}
                >
                  <div className="flex items-center gap-3">
                    {/* Chevron changes direction based on expanded state */}
                    {isExpanded ? (
                      <ChevronDown className="w-5 h-5 text-muted-foreground" />
                    ) : (
                      <ChevronRight className="w-5 h-5 text-muted-foreground" />
                    )}
                    <h3 className="font-mono font-semibold">{topic}</h3>
                    <span className="text-sm text-muted-foreground">
                      {topicProblems.length} problems
                    </span>
                  </div>

                  <div className="flex items-center gap-4">
                    {/* Mini progress bar: attempted / total for this topic */}
                    <div className="flex items-center gap-2">
                      <div className="h-2 w-24 bg-secondary rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-primary to-easy"
                          style={{ width: `${stats.total > 0 ? (stats.completed / stats.total) * 100 : 0}%` }}
                        />
                      </div>
                      <span className="text-sm font-mono text-muted-foreground">
                        {stats.completed}/{stats.total}
                      </span>
                    </div>
                  </div>
                </button>

                {/* Problem cards — only rendered when expanded */}
                {isExpanded && (
                  <div className="p-4 space-y-3 bg-background/50">
                    {topicProblems.map((problem, index) => (
                      <div
                        key={problem.id}
                        className="animate-fade-in"
                        style={{ animationDelay: `${index * 30}ms` }}
                      >
                        <ProblemCard
                          problem={problem}
                          onReview={onReview}
                          onUpdateNotes={onUpdateNotes}
                          onRetire={onRetire}
                          onUnretire={onUnretire}
                          // Pass the current search query so ProblemCard can highlight matches
                          searchQuery={searchQuery}
                          // "Add to Today" button is only shown if:
                          //   1. The onAddToToday handler is provided
                          //   2. The problem isn't already in today's queue
                          //   3. The problem wasn't already completed today
                          onAddToToday={
                            onAddToToday &&
                            !todayQueuedIds?.has(problem.id) &&
                            !completedToday?.has(problem.id)
                              ? () => onAddToToday(problem.id)
                              : undefined
                          }
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

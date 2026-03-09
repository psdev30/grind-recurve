/**
 * ProblemCard.tsx
 *
 * The primary interactive unit of the application. Each problem in the NeetCode 150 list
 * is rendered as one ProblemCard. The card is a collapsible panel: when collapsed it shows
 * the problem title, difficulty, status, and scheduling metadata; when expanded it becomes
 * a full-featured workspace with three tabs:
 *
 *   1. "Practice"  — timer, scratch notes, SM-2 stats, complexity inputs, attempt notes,
 *                    score selector, and submit / retire / skip controls.
 *   2. "Solution"  — links to the NeetCode video and written solution, plus the full
 *                    chronological review history (notes per attempt shown in an accordion).
 *   3. "My Code"   — a persistent CodeMirror editor for the user's reference solution,
 *                    saved independently of any individual review submission.
 *
 * Draft autosave:
 *   All editable fields (notes, scratch notes, complexity, code, selected score) are
 *   continuously written to localStorage under the key `problem-draft-<id>` with a 500ms
 *   debounce. On the next render the draft is eagerly restored so the user never loses
 *   in-progress work across page refreshes. The draft is cleared when a review is submitted
 *   or when the "Save Code" button is used.
 *
 * Retire flow:
 *   Retiring always records a score-5 review first (via handleRetireWithReview) so the
 *   interval and ease-factor history remain consistent before the problem leaves the queue.
 */

import { useState, useCallback, useEffect } from 'react';
import { ExternalLink, ChevronDown, ChevronUp, Calendar, Timer, Play, BookOpen, History, Code, SkipForward, Archive, RotateCcw, Plus, Minus } from 'lucide-react';
import { ProblemWithReview } from '@/hooks/useProblemsStore';
import { DifficultyBadge } from './DifficultyBadge';
import { StatusBadge } from './StatusBadge';
import { ScoreSelector } from './ScoreSelector';
import { ProblemTimer } from './ProblemTimer';
import { CodeEditor } from './CodeEditor';
import { MultilineCodeText } from './InlineCodeText';
import { NotesEditor, NotesDisplay } from './NotesEditor';
import { getDaysUntilReview, formatTime, NoteEntry } from '@/lib/spacedRepetition';
import { getNeetCodeUrl, getNeetCodeVideoUrl } from '@/lib/neetcodeUrls';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';

/**
 * Props accepted by ProblemCard.
 *
 * @prop problem           - The full problem object including any existing review data.
 * @prop onReview          - Called when the user submits a scored review. Receives the
 *                           problem id, score (1-5), elapsed seconds, rich-text notes
 *                           (HTML), time/space complexity strings, code solution, and
 *                           scratch notes (HTML).
 * @prop onUpdateNotes     - Called when the user explicitly saves code/complexity without
 *                           performing a full review (the "Save Code" button).
 * @prop onSkip            - Optional; pushes the problem's next-review date to tomorrow
 *                           without recording a scored attempt.
 * @prop onRetire          - Optional; marks the problem as retired after a score-5 review
 *                           has already been submitted inside handleRetireWithReview.
 * @prop onUnretire        - Optional; restores a retired problem to the active queue.
 * @prop onAddToToday      - Optional; manually adds the problem to today's review queue.
 * @prop onRemoveFromToday - Optional; removes the problem from today's queue without skipping.
 * @prop showWeek          - Reserved for a future "show week view" feature flag (unused in render logic).
 * @prop isExpanded        - Controls whether the card starts in its expanded state.
 * @prop searchQuery       - The current search string; used to highlight matching characters
 *                           in the problem title via HighlightedText.
 */
interface ProblemCardProps {
  problem: ProblemWithReview;
  onReview: (problemId: number, score: number, timeSpentSeconds: number, notes?: string, timeComplexity?: string, spaceComplexity?: string, codeSolution?: string, scratchNotes?: string) => void;
  onUpdateNotes: (problemId: number, notes: string, timeComplexity: string, spaceComplexity: string, codeSolution?: string) => void;
  onSkip?: (problemId: number) => void;
  onRetire?: (problemId: number) => void;
  onUnretire?: (problemId: number) => void;
  onAddToToday?: () => void;
  onRemoveFromToday?: () => void;
  showWeek?: boolean;
  isExpanded?: boolean;
  searchQuery?: string;
}

/**
 * HighlightedText
 *
 * A lightweight helper that wraps the characters matching `query` inside a <mark>
 * element for visual search highlighting. When `query` is empty or undefined the
 * text is returned unchanged.
 *
 * The regex is built from the raw query string; special regex characters are escaped
 * so that a query like "two+" is treated literally rather than as a quantifier.
 * The `gi` flags make the match case-insensitive and global (all occurrences).
 *
 * Note: after calling `text.split(regex)` the resulting array contains alternating
 * non-matching and matching segments. The `regex.test(part)` call re-tests each
 * part to decide whether it should be wrapped — this works reliably because the
 * regex is stateless (no `g` flag side-effects at this point since we create a new
 * RegExp each render).
 */
const HighlightedText = ({ text, query }: { text: string; query?: string }) => {
  if (!query || !query.trim()) {
    // Nothing to highlight — render the text verbatim
    return <>{text}</>;
  }

  // Escape any regex meta-characters in the user's search query so they match literally
  const regex = new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
  // Split produces an array where every odd-indexed element is a match
  const parts = text.split(regex);

  return (
    <>
      {parts.map((part, index) =>
        regex.test(part) ? (
          // Matched segment: highlight with a translucent primary-color background
          <mark key={index} className="bg-primary/30 text-foreground rounded px-0.5">
            {part}
          </mark>
        ) : (
          <span key={index}>{part}</span>
        )
      )}
    </>
  );
};

// ---------------------------------------------------------------------------
// Draft persistence helpers
// ---------------------------------------------------------------------------

/**
 * Returns the localStorage key used to store in-progress draft data for a
 * specific problem. Keyed by problem id so that each card has its own slot.
 */
const DRAFT_KEY = (id: number) => `problem-draft-${id}`;

/**
 * Reads and parses draft data from localStorage for the given problem id.
 * Returns null if no draft exists or if JSON.parse throws (e.g. corrupt data).
 */
const loadDraft = (id: number) => {
  try {
    const raw = localStorage.getItem(DRAFT_KEY(id));
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
};

/**
 * Removes the draft for the given problem id from localStorage.
 * Called after a successful review submission or explicit code save so stale
 * drafts don't re-appear on the next visit.
 */
const clearDraft = (id: number) => {
  try { localStorage.removeItem(DRAFT_KEY(id)); } catch {}
};

/**
 * ProblemCard
 *
 * Renders one row in any problem list (Today, All Problems, etc.). The card
 * is collapsible; the collapsed header always stays visible and shows key
 * at-a-glance metadata. The expanded body is a three-tab workspace.
 */
export const ProblemCard = ({ problem, onReview, onUpdateNotes, onSkip, onRetire, onUnretire, onAddToToday, onRemoveFromToday, showWeek = false, isExpanded: defaultExpanded = false, searchQuery }: ProblemCardProps) => {
  // Controls whether the body section is visible. Initialised from the prop so
  // parent views can force cards to open (e.g. when a search matches).
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);

  // ---------------------------------------------------------------------------
  // State — each field is lazily initialised from localStorage draft data so
  // that TipTap and CodeMirror receive their restored content on the very first
  // render rather than through a subsequent effect + re-render cycle (which would
  // cause editors to flash with empty content before populating).
  // ---------------------------------------------------------------------------

  /** The score button the user has clicked (1-5), or undefined if none selected yet. */
  const [selectedScore, setSelectedScore] = useState<number | undefined>(() => loadDraft(problem.id)?.selectedScore);

  /** Rich-text HTML content for the "Notes for this attempt" field (TipTap editor). */
  const [notes, setNotes] = useState(() => loadDraft(problem.id)?.notes ?? '');

  /** Rich-text HTML for the ephemeral "Scratch Notes" field shown in the Practice tab. */
  const [scratchNotes, setScratchNotes] = useState(() => loadDraft(problem.id)?.scratchNotes ?? '');

  /**
   * Time complexity string (e.g. "O(n log n)"). Pre-populated from the last saved
   * review so the user can see their current answer and refine it without retyping.
   */
  const [timeComplexity, setTimeComplexity] = useState(() => loadDraft(problem.id)?.timeComplexity ?? problem.reviewData?.timeComplexity ?? '');

  /** Space complexity string (e.g. "O(n)"). Same pre-population logic as timeComplexity. */
  const [spaceComplexity, setSpaceComplexity] = useState(() => loadDraft(problem.id)?.spaceComplexity ?? problem.reviewData?.spaceComplexity ?? '');

  /**
   * The user's reference solution code. Persisted independently (via "Save Code")
   * and also submitted alongside each review so the history entry captures the code
   * that existed at the time of the attempt.
   */
  const [codeSolution, setCodeSolution] = useState(() => loadDraft(problem.id)?.codeSolution ?? problem.reviewData?.codeSolution ?? '');

  /** Elapsed seconds reported by ProblemTimer — updated on every tick via handleTimeUpdate. */
  const [timeSpent, setTimeSpent] = useState(0);

  // ---------------------------------------------------------------------------
  // Debounced draft autosave
  //
  // Runs whenever any editable field changes. The 500ms delay prevents a write
  // on every keystroke while still feeling nearly instant to the user. The effect
  // only writes if there is actually something worth saving (hasDraft guard)
  // to avoid creating empty draft entries for every card that renders.
  // ---------------------------------------------------------------------------
  useEffect(() => {
    const id = setTimeout(() => {
      // Determine whether any field differs from the last-saved state or has content
      const hasDraft =
        notes ||
        scratchNotes ||
        selectedScore !== undefined ||
        timeComplexity !== (problem.reviewData?.timeComplexity ?? '') ||
        spaceComplexity !== (problem.reviewData?.spaceComplexity ?? '') ||
        codeSolution !== (problem.reviewData?.codeSolution ?? '');
      if (hasDraft) {
        try {
          localStorage.setItem(
            DRAFT_KEY(problem.id),
            JSON.stringify({ notes, scratchNotes, timeComplexity, spaceComplexity, codeSolution, selectedScore }),
          );
        } catch {}
      }
    }, 500); // 500ms debounce — balances responsiveness vs write frequency
    // Clear the pending timeout whenever a dependency changes before it fires
    return () => clearTimeout(id);
  }, [notes, scratchNotes, timeComplexity, spaceComplexity, codeSolution, selectedScore, problem.id, problem.reviewData]);

  /**
   * Receives the current elapsed time from ProblemTimer on every second tick.
   * Wrapped in useCallback so the timer's internal useEffect dependency array
   * remains stable and doesn't trigger unnecessary re-registrations of setInterval.
   */
  const handleTimeUpdate = useCallback((seconds: number) => {
    setTimeSpent(seconds);
  }, []);

  // ---------------------------------------------------------------------------
  // "Key" state — incrementing these forces React to unmount and remount the
  // corresponding editor components, which is the simplest way to reset
  // TipTap's and ProblemTimer's internal state after a review is submitted.
  // A prop-based reset would require threading extra logic into each child.
  // ---------------------------------------------------------------------------
  const [timerKey, setTimerKey] = useState(0);
  const [notesKey, setNotesKey] = useState(0);
  const [scratchNotesKey, setScratchNotesKey] = useState(0);

  /**
   * Submits a completed review when the user has selected a score.
   *
   * Falls back to the previously saved code solution if the editor is currently
   * empty (so code from an earlier save is preserved in the history entry).
   * After submission: clears the draft, resets all local state, and remounts
   * editors/timer via their key counters.
   */
  const handleSubmitReview = () => {
    if (selectedScore) {
      // Prefer the current editor content; fall back to whatever was last saved to DB
      const finalCodeSolution = codeSolution || problem.reviewData?.codeSolution;
      onReview(problem.id, selectedScore, timeSpent, notes, timeComplexity, spaceComplexity, finalCodeSolution, scratchNotes || undefined);
      clearDraft(problem.id);
      setSelectedScore(undefined);
      setTimeSpent(0);
      setNotes('');
      setScratchNotes('');
      // Remount editors and timer to clear their internal state
      setTimerKey(prev => prev + 1);
      setNotesKey(prev => prev + 1);
      setScratchNotesKey(prev => prev + 1);
    }
  };

  /**
   * Handles the "Retire Problem" confirmation action.
   *
   * Retiring is intentionally coupled with submitting a score-5 review first:
   *   1. It records that the user genuinely solved the problem before archiving it.
   *   2. It keeps the interval progression consistent — the problem won't re-enter
   *      the queue at a stale interval if it is later unretired.
   *
   * The onRetire callback is called after the review so the parent can update the
   * problem's status in the store and remove it from the active queue.
   */
  const handleRetireWithReview = () => {
    // Retiring always implies a perfect score — submit the review at 5 first
    const finalCodeSolution = codeSolution || problem.reviewData?.codeSolution;
    onReview(problem.id, 5, timeSpent, notes, timeComplexity, spaceComplexity, finalCodeSolution, scratchNotes || undefined);
    clearDraft(problem.id);
    setSelectedScore(undefined);
    setTimeSpent(0);
    setNotes('');
    setScratchNotes('');
    setTimerKey(prev => prev + 1);
    setNotesKey(prev => prev + 1);
    setScratchNotesKey(prev => prev + 1);
    // Signal the parent store to mark the problem as retired
    onRetire!(problem.id);
  };

  /**
   * Saves the current code solution and complexity fields without recording a
   * full review. Useful when the user wants to update their reference code between
   * practice sessions.
   *
   * Passes the existing notes string from reviewData (not the in-progress draft)
   * since this action is about persisting code only, not overwriting attempt notes.
   */
  const handleSaveCodeSolution = () => {
    onUpdateNotes(problem.id, problem.reviewData?.notes || '', timeComplexity, spaceComplexity, codeSolution);
    clearDraft(problem.id);
  };

  /**
   * daysUntilReview — computed from the stored nextReview ISO timestamp.
   * Negative means overdue, 0 means today, positive means scheduled in the future.
   * null when the problem has never been reviewed (no reviewData).
   */
  const daysUntilReview = problem.reviewData ? getDaysUntilReview(problem.reviewData.nextReview) : null;

  /**
   * notesHistory — the chronological array of NoteEntry objects stored in
   * reviewData. Each entry holds the date, score, time spent, complexity strings,
   * scratch notes HTML, and attempt notes HTML for one past review session.
   * Falls back to an empty array if the problem has no history yet.
   */
  const notesHistory = problem.reviewData?.notesHistory || [];

  return (
    <div
      className={cn(
        // Base card styles; ring is added when expanded to visually anchor the open panel
        'group rounded-xl border bg-card transition-all duration-300 card-hover',
        isExpanded && 'ring-1 ring-primary/20'
      )}
    >
      {/* ------------------------------------------------------------------ */}
      {/* Collapsed header — always visible, toggles expansion on click      */}
      {/* ------------------------------------------------------------------ */}
      <div
        className="flex items-center justify-between p-4 cursor-pointer"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <div className="flex items-center gap-4 flex-1 min-w-0">
          {/* Problem number in monospace — provides a quick visual index */}
          <span className="text-sm font-mono text-muted-foreground w-8">
            #{problem.id}
          </span>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              {/* Problem name with search-term highlighting */}
              <h3 className="font-medium text-foreground truncate">
                <HighlightedText text={problem.name} query={searchQuery} />
              </h3>
              {/* Topic chip — monospace pill with muted background */}
              <span className="text-xs px-2 py-0.5 rounded bg-secondary text-muted-foreground font-mono">
                {problem.topic}
              </span>
            </div>
            <div className="flex items-center gap-3 mt-1">
              {/* Colour-coded Easy / Medium / Hard badge */}
              <DifficultyBadge difficulty={problem.difficulty} />
              {/* Status badge: New / Due / Scheduled / Mastered / Retired */}
              <StatusBadge status={problem.status} />
              {/* Last solve time — only shown once the problem has been reviewed */}
              {problem.reviewData?.timeSpentSeconds && (
                <span className="flex items-center gap-1 text-xs text-muted-foreground" title="Last solve time">
                  <Timer className="w-3 h-3" />
                  {formatTime(problem.reviewData.timeSpentSeconds)}
                </span>
              )}
              {/* Next-review countdown — human-friendly relative date */}
              {problem.reviewData && (
                <span className="flex items-center gap-1 text-xs text-muted-foreground">
                  <Calendar className="w-3 h-3" />
                  {daysUntilReview === 0 ? 'Today' :
                   daysUntilReview && daysUntilReview < 0 ? `${Math.abs(daysUntilReview)}d overdue` :
                   `In ${daysUntilReview}d`}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Right-side action buttons — stopPropagation prevents the card toggling */}
        <div className="flex items-center gap-3">
          {/* Remove from today's queue (shown when the problem is in today's list) */}
          {onRemoveFromToday && (
            <button
              onClick={(e) => { e.stopPropagation(); onRemoveFromToday(); }}
              title="Remove from today's queue"
              className="p-2 rounded-lg bg-secondary text-secondary-foreground hover:bg-destructive hover:text-destructive-foreground transition-colors"
            >
              <Minus className="w-4 h-4" />
            </button>
          )}
          {/* Add to today's queue (shown in All Problems / Browse views) */}
          {onAddToToday && (
            <button
              onClick={(e) => { e.stopPropagation(); onAddToToday(); }}
              title="Add to today's queue"
              className="p-2 rounded-lg bg-secondary text-secondary-foreground hover:bg-primary hover:text-primary-foreground transition-colors"
            >
              <Plus className="w-4 h-4" />
            </button>
          )}
          {/* External link to LeetCode (only when a real URL is available) */}
          {problem.url && problem.url !== '#' && (
          <a
            href={problem.url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="p-2 rounded-lg bg-secondary text-secondary-foreground hover:bg-primary hover:text-primary-foreground transition-colors"
          >
            <ExternalLink className="w-4 h-4" />
          </a>
          )}
          {/* Chevron indicating collapsed / expanded state */}
          {isExpanded ? (
            <ChevronUp className="w-5 h-5 text-muted-foreground" />
          ) : (
            <ChevronDown className="w-5 h-5 text-muted-foreground" />
          )}
        </div>
      </div>

      {/* ------------------------------------------------------------------ */}
      {/* Expanded body — conditionally rendered for performance; not hidden  */}
      {/* with CSS so that editors are unmounted when collapsed.              */}
      {/* ------------------------------------------------------------------ */}
      {isExpanded && (
        <div className="px-4 pb-4 space-y-4 animate-fade-in">
          <div className="border-t border-border pt-4" />

          {/* Three-tab workspace */}
          <Tabs defaultValue="practice" className="w-full">
            <TabsList className="grid w-full grid-cols-3 mb-4">
              <TabsTrigger value="practice">Practice</TabsTrigger>
              <TabsTrigger value="solution">Solution</TabsTrigger>
              <TabsTrigger value="code">My Code</TabsTrigger>
            </TabsList>

            {/* ============================================================ */}
            {/* Tab 1: Practice                                               */}
            {/* Contains everything needed for an active practice session:    */}
            {/* timer, scratch pad, review stats, complexity, notes, scoring  */}
            {/* ============================================================ */}
            <TabsContent value="practice" className="space-y-4">
              {/* Timer — key prop forces a full remount after review submission */}
              <div className="flex items-center justify-between bg-secondary/50 rounded-lg p-3">
                <div>
                  <span className="text-sm text-muted-foreground">Problem Timer</span>
                  <p className="text-xs text-muted-foreground mt-0.5">Start when you begin solving</p>
                </div>
                <ProblemTimer key={timerKey} onTimeUpdate={handleTimeUpdate} />
              </div>

              {/* Scratch Notes — ephemeral working memory for the current attempt.
                  Saved to the draft immediately and appended to the history entry
                  on submission. Distinct from "Notes for this attempt" which is
                  intended for polished post-solve reflections. */}
              <div>
                <label className="text-sm text-muted-foreground mb-1 block">Scratch Notes</label>
                <p className="text-xs text-muted-foreground mb-2">Jot down ideas, edge cases, or working thoughts while you solve — saved with each attempt.</p>
                <NotesEditor
                  key={scratchNotesKey}
                  value={scratchNotes}
                  onChange={setScratchNotes}
                  placeholder="Work through your approach here — pseudocode, edge cases, constraints..."
                />
              </div>

              {/* SM-2 Review Stats — only rendered when the problem has been reviewed at least once */}
              {problem.reviewData && (
                <div className="bg-secondary/50 rounded-lg p-3">
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                    <div>
                      <span className="text-muted-foreground">Last Score</span>
                      <p className="font-mono font-medium">{problem.reviewData.score}/5</p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Reviews</span>
                      <p className="font-mono font-medium">{problem.reviewData.reviewCount}</p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Last Review</span>
                      <p className="font-mono font-medium">
                        {new Date(problem.reviewData.lastReviewed).toLocaleDateString()}
                      </p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Next Review</span>
                      <p className="font-mono font-medium">
                        {new Date(problem.reviewData.nextReview).toLocaleDateString()}
                      </p>
                    </div>
                  </div>

                  {/* SM-2 algorithm internals — shown so the user can see how the
                      scheduler perceives their progress. EaseFactor (≥ 1.3, starts
                      at 2.5) rises with high scores and falls with low ones.
                      Interval is the current gap in days before the next review. */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm mt-3 pt-3 border-t border-border/50">
                    <div>
                      <span className="text-muted-foreground">Ease Factor</span>
                      <p className="font-mono font-medium text-primary">
                        {(problem.reviewData.easinessFactor || 2.5).toFixed(2)}
                      </p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Interval</span>
                      <p className="font-mono font-medium text-primary">
                        {problem.reviewData.interval || 1}d
                      </p>
                    </div>
                    {/* Total accumulated solve time across all attempts */}
                    {problem.reviewData.totalTimeSpent && (
                      <div>
                        <span className="text-muted-foreground">Total Time</span>
                        <p className="font-mono font-medium">
                          {formatTime(problem.reviewData.totalTimeSpent)}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Complexity inputs — two side-by-side text fields.
                  Pre-populated from the last saved review so the user sees their
                  current best answer and can refine it if their solution improved. */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-sm text-muted-foreground mb-1 block">Time Complexity</label>
                  <Input
                    value={timeComplexity}
                    onChange={(e) => setTimeComplexity(e.target.value)}
                    placeholder="O(n)"
                    className="font-mono bg-secondary border-0"
                  />
                </div>
                <div>
                  <label className="text-sm text-muted-foreground mb-1 block">Space Complexity</label>
                  <Input
                    value={spaceComplexity}
                    onChange={(e) => setSpaceComplexity(e.target.value)}
                    placeholder="O(1)"
                    className="font-mono bg-secondary border-0"
                  />
                </div>
              </div>

              {/* Attempt notes — intended for polished reflections written after solving:
                  approach explanation, key insights, patterns recognised, gotchas, etc.
                  Stored as TipTap HTML so formatting (bold, lists, code) is preserved. */}
              <div>
                <label className="text-sm text-muted-foreground mb-1 block">Notes for this attempt</label>
                <NotesEditor
                  key={notesKey}
                  value={notes}
                  onChange={setNotes}
                  placeholder="Write your notes about the approach, edge cases, patterns used..."
                />
              </div>

              {/* Score + action buttons */}
              <div className="border-t border-border pt-4">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                  <div>
                    <label className="text-sm text-muted-foreground mb-2 block">
                      Rate your performance
                    </label>
                    {/* ScoreSelector renders 5 coloured buttons (1 = forgot … 5 = perfect).
                        The selected value drives the SM-2 interval calculation in the store. */}
                    <ScoreSelector
                      value={selectedScore}
                      onChange={setSelectedScore}
                    />
                  </div>
                  <div className="flex gap-2 flex-wrap">
                    {/* Skip — defers the problem to tomorrow without a scored review */}
                    {onSkip && (
                      <Button
                        onClick={() => onSkip(problem.id)}
                        variant="outline"
                        className="text-muted-foreground"
                      >
                        <SkipForward className="w-4 h-4 mr-1" />
                        Skip to Tomorrow
                      </Button>
                    )}
                    {/* Unretire — only shown when the problem is already retired */}
                    {problem.status === 'retired' && onUnretire ? (
                      <Button
                        onClick={() => onUnretire(problem.id)}
                        variant="outline"
                        className="text-muted-foreground hover:text-primary hover:border-primary"
                      >
                        <RotateCcw className="w-4 h-4 mr-1" />
                        Unretire
                      </Button>
                    ) : onRetire && problem.status !== 'retired' && (
                      // Retire — guarded by a confirmation dialog to prevent accidental clicks.
                      // The dialog's confirm action calls handleRetireWithReview which submits
                      // a score-5 review before delegating to onRetire.
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button
                            variant="outline"
                            className="text-muted-foreground hover:text-destructive hover:border-destructive"
                          >
                            <Archive className="w-4 h-4 mr-1" />
                            Retire
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Retire this problem?</AlertDialogTitle>
                            <AlertDialogDescription>
                              "{problem.name}" will be removed from your review queue. You can unretire it later from the All Problems view.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction
                              onClick={handleRetireWithReview}
                              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                            >
                              Retire Problem
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    )}
                    {/* Complete Review — disabled until a score is selected */}
                    <Button
                      onClick={handleSubmitReview}
                      disabled={!selectedScore}
                      className="bg-primary text-primary-foreground hover:bg-primary/90"
                    >
                      Complete Review
                    </Button>
                  </div>
                </div>
              </div>
            </TabsContent>

            {/* ============================================================ */}
            {/* Tab 2: Solution                                               */}
            {/* Links to NeetCode resources + full chronological notes history */}
            {/* ============================================================ */}
            <TabsContent value="solution" className="space-y-4">
              <div className="bg-secondary/50 rounded-lg p-4">
                <h4 className="font-medium text-foreground mb-3 flex items-center gap-2">
                  <BookOpen className="w-4 h-4" />
                  NeetCode Solutions
                </h4>
                <p className="text-sm text-muted-foreground mb-4">
                  Watch video explanations and read detailed solutions from NeetCode.
                </p>

                {/* NeetCode links — only shown when a URL mapping exists for this problem.
                    getNeetCodeVideoUrl returns null for problems not covered by NeetCode. */}
                <div className="flex flex-wrap gap-3">
                  {getNeetCodeVideoUrl(problem.name) ? (
                    <>
                      <a
                        href={getNeetCodeVideoUrl(problem.name)!}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 transition-colors text-sm font-medium"
                      >
                        <Play className="w-4 h-4" />
                        Watch Video Solution
                      </a>
                      <a
                        href={getNeetCodeUrl(problem.name)!}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-secondary text-secondary-foreground hover:bg-secondary/80 transition-colors text-sm font-medium"
                      >
                        <BookOpen className="w-4 h-4" />
                        Read Written Solution
                      </a>
                    </>
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      Solution not available on NeetCode for this problem.
                    </p>
                  )}
                </div>
              </div>

              {/* Notes History — one AccordionItem per past review, newest first as stored.
                  Each item shows the date, score, and time in the trigger row; the
                  content panel shows complexity, scratch notes, and attempt notes.
                  NotesDisplay renders the stored HTML safely via dangerouslySetInnerHTML. */}
              <div className="bg-secondary/50 rounded-lg p-4">
                <h4 className="font-medium text-foreground mb-3 flex items-center gap-2">
                  <History className="w-4 h-4" />
                  Your Notes History
                </h4>
                {notesHistory.length > 0 ? (
                  <Accordion type="single" collapsible className="w-full">
                    {notesHistory.map((entry, index) => (
                      <AccordionItem key={index} value={`item-${index}`} className="border-border">
                        <AccordionTrigger className="text-sm py-2">
                          <div className="flex items-center gap-3">
                            <span className="text-muted-foreground">
                              {new Date(entry.date).toLocaleDateString()}
                            </span>
                            {/* Score badge — colour-coded via primary accent */}
                            <span className="font-mono text-xs bg-primary/20 text-primary px-2 py-0.5 rounded">
                              Score: {entry.score}/5
                            </span>
                            <span className="font-mono text-xs text-muted-foreground">
                              {formatTime(entry.timeSpent)}
                            </span>
                          </div>
                        </AccordionTrigger>
                        <AccordionContent>
                          <div className="space-y-2 text-sm">
                            {/* Complexity row — only rendered when at least one value was captured */}
                            {(entry.timeComplexity || entry.spaceComplexity) && (
                              <div className="flex gap-4 font-mono text-xs text-muted-foreground">
                                {entry.timeComplexity && <span>Time: {entry.timeComplexity}</span>}
                                {entry.spaceComplexity && <span>Space: {entry.spaceComplexity}</span>}
                              </div>
                            )}
                            {/* Scratch notes section — only shown when present */}
                            {entry.scratchNotes && (
                              <div>
                                <p className="text-xs text-muted-foreground mb-1 font-medium">Scratch Notes</p>
                                <div className="bg-secondary/60 border border-border/50 p-3 rounded">
                                  <NotesDisplay html={entry.scratchNotes} />
                                </div>
                              </div>
                            )}
                            {/* Attempt notes — the label "Attempt Notes" is only shown when
                                scratch notes are also present so the two sections are distinct */}
                            <div>
                              {entry.scratchNotes && <p className="text-xs text-muted-foreground mb-1 font-medium">Attempt Notes</p>}
                              <div className="bg-secondary p-3 rounded">
                                {entry.notes ? (
                                  <NotesDisplay html={entry.notes} />
                                ) : (
                                  <span className="text-sm text-muted-foreground italic">No notes for this attempt.</span>
                                )}
                              </div>
                            </div>
                          </div>
                        </AccordionContent>
                      </AccordionItem>
                    ))}
                  </Accordion>
                ) : (
                  <p className="text-sm text-muted-foreground italic">
                    No notes yet. Complete reviews to build your notes history.
                  </p>
                )}
              </div>

              {/* Current complexity summary — shows the most recently saved values
                  so the user gets a quick answer reference without opening Practice. */}
              {(problem.reviewData?.timeComplexity || problem.reviewData?.spaceComplexity) && (
                <div className="bg-secondary/50 rounded-lg p-4">
                  <h4 className="font-medium text-foreground mb-2">Current Complexity</h4>
                  <div className="flex gap-4 text-sm font-mono">
                    {problem.reviewData.timeComplexity && (
                      <span>Time: {problem.reviewData.timeComplexity}</span>
                    )}
                    {problem.reviewData.spaceComplexity && (
                      <span>Space: {problem.reviewData.spaceComplexity}</span>
                    )}
                  </div>
                </div>
              )}
            </TabsContent>

            {/* ============================================================ */}
            {/* Tab 3: My Code                                                */}
            {/* A persistent CodeMirror editor for the user's reference       */}
            {/* solution. "Save Code" writes it to the DB without a review.   */}
            {/* The code is also submitted with every scored review so each   */}
            {/* history entry captures the code as it existed at that time.   */}
            {/* ============================================================ */}
            <TabsContent value="code" className="space-y-4">
              <div className="bg-secondary/50 rounded-lg p-4">
                <h4 className="font-medium text-foreground mb-3 flex items-center gap-2">
                  <Code className="w-4 h-4" />
                  My Solution Code
                </h4>
                <p className="text-sm text-muted-foreground mb-4">
                  Paste your solution code here. It will be saved and persisted across reviews.
                </p>
                {/* CodeEditor wraps CodeMirror with Python syntax highlighting and
                    VS Code-style themes that auto-switch when the app's theme changes. */}
                <CodeEditor
                  value={codeSolution}
                  onChange={setCodeSolution}
                  placeholder="// Paste your solution code here..."
                  className="min-h-[300px]"
                />
                <div className="mt-3">
                  {/* "Save Code" persists without requiring a full review submission */}
                  <Button
                    onClick={handleSaveCodeSolution}
                    variant="outline"
                    size="sm"
                  >
                    Save Code
                  </Button>
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </div>
      )}
    </div>
  );
};

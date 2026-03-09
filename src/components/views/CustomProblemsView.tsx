/**
 * CustomProblemsView.tsx
 *
 * Allows users to track LeetCode problems (or any coding challenge) that are
 * outside the NeetCode 150 list. This is the "Add Problem" tab in the main navigation.
 *
 * Features:
 *  - A toggle button reveals an inline form for adding a new problem.
 *  - Each custom problem is tracked with the same SM-2 spaced-repetition system
 *    as the built-in NeetCode 150 problems.
 *  - Each problem card shows a "Remove" button (with a confirmation dialog) to
 *    permanently delete the problem and its review history.
 *
 * Architecture:
 *  - This view is purely presentational. All state management (adding, deleting,
 *    reviewing) is handled by the `useCustomProblems` hook and passed in as props.
 *  - `problems` — ProblemWithReview[] built from custom problem data
 *  - `customMeta` — raw CustomProblemMeta[] from useCustomProblems (needed for
 *    the delete call, which requires the DB-side `id` string)
 *
 * Form behavior:
 *  - Problem name is required; URL, topic, and difficulty are optional.
 *  - Enter key on the name field submits the form.
 *  - On successful add, all form fields are cleared and the form is hidden.
 */

import { useState } from 'react';
import { ProblemCard } from '../ProblemCard';
import { ProblemWithReview } from '@/hooks/useProblemsStore';
import { CustomProblemMeta } from '@/hooks/useCustomProblems';
import { Difficulty } from '@/data/neetcode150';
import { Plus, Trash2, PlusCircle, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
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
 * Props for CustomProblemsView.
 *
 * @prop problems     - Custom problems enriched with review data, ready for ProblemCard.
 * @prop customMeta   - Raw metadata for each custom problem (id, name, clientId).
 *                     Used to find the DB id when calling onDelete.
 * @prop onReview     - Called when the user submits a score for a custom problem.
 * @prop onUpdateNotes - Called when the user saves notes for a custom problem.
 * @prop onAdd        - Called with form data when the user adds a new custom problem.
 * @prop onDelete     - Called with (dbId, name, clientId) to permanently remove a problem.
 */
interface CustomProblemsViewProps {
  problems: ProblemWithReview[];
  customMeta: CustomProblemMeta[];
  onReview: (problemId: number, score: number, timeSpentSeconds: number, notes?: string, timeComplexity?: string, spaceComplexity?: string, codeSolution?: string, scratchNotes?: string) => void;
  onUpdateNotes: (problemId: number, notes: string, timeComplexity: string, spaceComplexity: string, codeSolution?: string) => void;
  onAdd: (name: string, url: string, difficulty: Difficulty, topic: string) => void;
  onDelete: (id: string, name: string, clientId: number) => void;
}

/**
 * CustomProblemsView — the user-defined problem tracker.
 *
 * Local state:
 *  - `showForm`   — whether the "Add Problem" form is visible
 *  - `name`       — problem name field (required)
 *  - `url`        — LeetCode URL field (optional)
 *  - `difficulty` — difficulty dropdown (defaults to "Medium")
 *  - `topic`      — freeform topic/category field (optional)
 */
export const CustomProblemsView = ({
  problems,
  customMeta,
  onReview,
  onUpdateNotes,
  onAdd,
  onDelete,
}: CustomProblemsViewProps) => {
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  // Default difficulty to Medium — the most common LeetCode difficulty tier
  const [difficulty, setDifficulty] = useState<Difficulty>('Medium');
  const [topic, setTopic] = useState('');

  /**
   * Validates and submits the new problem form.
   * Guards against empty names (the only required field).
   * After a successful add, resets all form fields and hides the form.
   */
  const handleAdd = () => {
    if (!name.trim()) return; // Name is required; URL, topic, difficulty are optional
    onAdd(name, url, difficulty, topic);
    // Reset the form so it's ready for the next addition
    setName('');
    setUrl('');
    setDifficulty('Medium');
    setTopic('');
    setShowForm(false);
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {/* ── Header Row ───────────────────────────────────────────────────────
          Shows the section title and a toggle button for the add form.
          The button label and variant switch based on whether the form is open.
       */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-mono font-semibold">Add Problem</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Track any LeetCode problem or company-specific question outside of NeetCode 150.
          </p>
        </div>
        {/* Toggle the form; shows "Cancel" (outline) when open, "Add Problem" (default) when closed */}
        <Button
          onClick={() => setShowForm(v => !v)}
          className="gap-2"
          variant={showForm ? 'outline' : 'default'}
        >
          <PlusCircle className="w-4 h-4" />
          {showForm ? 'Cancel' : 'Add Problem'}
        </Button>
      </div>

      {/* ── Add Problem Form ─────────────────────────────────────────────────
          Only rendered when `showForm` is true. Fades in via `animate-fade-in`.

          Fields:
            - Problem Name (required, full-width, Enter key submits)
            - LeetCode URL (optional, full-width, type="url" for mobile keyboards)
            - Difficulty (dropdown: Easy / Medium / Hard)
            - Topic / Category (optional freetext, e.g. "Dynamic Programming")

          The Add button is disabled until `name` is non-empty.
       */}
      {showForm && (
        <div className="bg-card border border-border rounded-xl p-5 space-y-4 animate-fade-in">
          <h3 className="font-medium text-sm text-muted-foreground uppercase tracking-wide">New Problem</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Problem name — required field; spans both columns */}
            <div className="sm:col-span-2">
              <label className="text-sm text-muted-foreground mb-1 block">Problem Name *</label>
              <Input
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="e.g. Maximum Subarray"
                className="bg-secondary border-0"
                // Allow pressing Enter to submit without needing to click the button
                onKeyDown={e => e.key === 'Enter' && handleAdd()}
              />
            </div>
            {/* LeetCode URL — optional; spans both columns */}
            <div className="sm:col-span-2">
              <label className="text-sm text-muted-foreground mb-1 block">LeetCode URL (optional)</label>
              <Input
                value={url}
                onChange={e => setUrl(e.target.value)}
                placeholder="https://leetcode.com/problems/..."
                className="bg-secondary border-0"
                // type="url" hints mobile browsers to show a URL-optimised keyboard
                type="url"
              />
            </div>
            {/* Difficulty dropdown — defaults to Medium */}
            <div>
              <label className="text-sm text-muted-foreground mb-1 block">Difficulty</label>
              <Select value={difficulty} onValueChange={v => setDifficulty(v as Difficulty)}>
                <SelectTrigger className="bg-secondary border-0">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Easy">Easy</SelectItem>
                  <SelectItem value="Medium">Medium</SelectItem>
                  <SelectItem value="Hard">Hard</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {/* Topic — optional freetext, useful for grouping company-specific problems */}
            <div>
              <label className="text-sm text-muted-foreground mb-1 block">Topic / Category (optional)</label>
              <Input
                value={topic}
                onChange={e => setTopic(e.target.value)}
                placeholder="e.g. Dynamic Programming"
                className="bg-secondary border-0"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
            {/* Disabled until the name field has non-whitespace content */}
            <Button onClick={handleAdd} disabled={!name.trim()} className="gap-2">
              <Plus className="w-4 h-4" />
              Add Problem
            </Button>
          </div>
        </div>
      )}

      {/* ── Problem List ─────────────────────────────────────────────────────
          Two states:
            1. Empty: a placeholder panel with a CTA to open the form.
            2. Non-empty: a staggered list of ProblemCards, each with a "Remove" action.

          The "Remove" action uses AlertDialog for a confirmation step — deletion
          is permanent (removes the DB row and all review history).

          `meta` lookup: we match each problem to its CustomProblemMeta by `clientId`
          to get the DB-side `id` (UUID string) required for the delete call.
       */}
      {problems.length === 0 ? (
        // Empty state — shown before the user has added any custom problems
        <div className="text-center py-16 bg-card rounded-xl border border-border">
          <PlusCircle className="w-12 h-12 mx-auto text-muted-foreground/40 mb-4" />
          <h3 className="text-lg font-medium mb-2">No problems added yet</h3>
          <p className="text-muted-foreground text-sm mb-6">
            Add any LeetCode problem or company-specific question to track it with spaced repetition.
          </p>
          <Button onClick={() => setShowForm(true)} className="gap-2">
            <Plus className="w-4 h-4" />
            Add Your First Problem
          </Button>
        </div>
      ) : (
        // Non-empty: render one card per custom problem with staggered animation
        <div className="space-y-3">
          {problems.map((problem, index) => {
            // Find the metadata entry for this problem to get the DB uuid for deletion
            const meta = customMeta.find(m => m.clientId === problem.id);
            return (
              <div
                key={problem.id}
                className="animate-fade-in"
                style={{ animationDelay: `${index * 40}ms` }}
              >
                {/* "Remove" button row — only rendered if meta exists (always true in practice) */}
                <div className="flex justify-end mb-1">
                  {meta && (
                    // AlertDialog wraps the remove button to require explicit confirmation
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <button className="flex items-center gap-1 text-xs text-muted-foreground hover:text-destructive transition-colors">
                          <Trash2 className="w-3 h-3" />
                          Remove
                        </button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Remove custom problem?</AlertDialogTitle>
                          <AlertDialogDescription>
                            "{problem.name}" and all its review history will be permanently deleted.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          {/* Pass all three identifiers to the handler:
                              - meta.id: the Supabase UUID for the custom_problems row
                              - meta.name: the problem name (for the progress row lookup)
                              - meta.clientId: the in-memory numeric ID */}
                          <AlertDialogAction
                            onClick={() => onDelete(meta.id, meta.name, meta.clientId)}
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                          >
                            Remove
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  )}
                </div>
                <ProblemCard
                  problem={problem}
                  onReview={onReview}
                  onUpdateNotes={onUpdateNotes}
                  // Auto-expand if there is exactly one problem (single-item list is always expanded)
                  isExpanded={index === 0 && problems.length === 1}
                />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

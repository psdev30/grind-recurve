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

const HighlightedText = ({ text, query }: { text: string; query?: string }) => {
  if (!query || !query.trim()) {
    return <>{text}</>;
  }
  
  const regex = new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
  const parts = text.split(regex);
  
  return (
    <>
      {parts.map((part, index) => 
        regex.test(part) ? (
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

const DRAFT_KEY = (id: number) => `problem-draft-${id}`;

const loadDraft = (id: number) => {
  try {
    const raw = localStorage.getItem(DRAFT_KEY(id));
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
};

const clearDraft = (id: number) => {
  try { localStorage.removeItem(DRAFT_KEY(id)); } catch {}
};

export const ProblemCard = ({ problem, onReview, onUpdateNotes, onSkip, onRetire, onUnretire, onAddToToday, onRemoveFromToday, showWeek = false, isExpanded: defaultExpanded = false, searchQuery }: ProblemCardProps) => {
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);

  // Lazy initializers read the draft from localStorage on first render so that
  // TipTap / CodeMirror are initialised with the restored content immediately.
  const [selectedScore, setSelectedScore] = useState<number | undefined>(() => loadDraft(problem.id)?.selectedScore);
  const [notes, setNotes] = useState(() => loadDraft(problem.id)?.notes ?? '');
  const [scratchNotes, setScratchNotes] = useState(() => loadDraft(problem.id)?.scratchNotes ?? '');
  const [timeComplexity, setTimeComplexity] = useState(() => loadDraft(problem.id)?.timeComplexity ?? problem.reviewData?.timeComplexity ?? '');
  const [spaceComplexity, setSpaceComplexity] = useState(() => loadDraft(problem.id)?.spaceComplexity ?? problem.reviewData?.spaceComplexity ?? '');
  const [codeSolution, setCodeSolution] = useState(() => loadDraft(problem.id)?.codeSolution ?? problem.reviewData?.codeSolution ?? '');
  const [timeSpent, setTimeSpent] = useState(0);

  // Debounced autosave — persists draft whenever any editable field changes.
  useEffect(() => {
    const id = setTimeout(() => {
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
    }, 500);
    return () => clearTimeout(id);
  }, [notes, scratchNotes, timeComplexity, spaceComplexity, codeSolution, selectedScore, problem.id, problem.reviewData]);

  const handleTimeUpdate = useCallback((seconds: number) => {
    setTimeSpent(seconds);
  }, []);

  const [timerKey, setTimerKey] = useState(0);
  const [notesKey, setNotesKey] = useState(0);
  const [scratchNotesKey, setScratchNotesKey] = useState(0);

  const handleSubmitReview = () => {
    if (selectedScore) {
      const finalCodeSolution = codeSolution || problem.reviewData?.codeSolution;
      onReview(problem.id, selectedScore, timeSpent, notes, timeComplexity, spaceComplexity, finalCodeSolution, scratchNotes || undefined);
      clearDraft(problem.id);
      setSelectedScore(undefined);
      setTimeSpent(0);
      setNotes('');
      setScratchNotes('');
      setTimerKey(prev => prev + 1);
      setNotesKey(prev => prev + 1);
      setScratchNotesKey(prev => prev + 1);
    }
  };

  const handleRetireWithReview = () => {
    if (selectedScore) {
      // Submit the review first so notes are saved to history, then retire
      const finalCodeSolution = codeSolution || problem.reviewData?.codeSolution;
      onReview(problem.id, selectedScore, timeSpent, notes, timeComplexity, spaceComplexity, finalCodeSolution, scratchNotes || undefined);
      clearDraft(problem.id);
      setSelectedScore(undefined);
      setTimeSpent(0);
      setNotes('');
      setScratchNotes('');
      setTimerKey(prev => prev + 1);
      setNotesKey(prev => prev + 1);
      setScratchNotesKey(prev => prev + 1);
    } else if (notes || timeComplexity || spaceComplexity) {
      // No score selected but there are notes — persist them before retiring
      onUpdateNotes(problem.id, notes, timeComplexity, spaceComplexity, codeSolution || problem.reviewData?.codeSolution);
      clearDraft(problem.id);
    }
    onRetire!(problem.id);
  };

  const handleSaveCodeSolution = () => {
    onUpdateNotes(problem.id, problem.reviewData?.notes || '', timeComplexity, spaceComplexity, codeSolution);
    clearDraft(problem.id);
  };

  const daysUntilReview = problem.reviewData ? getDaysUntilReview(problem.reviewData.nextReview) : null;
  const notesHistory = problem.reviewData?.notesHistory || [];

  return (
    <div
      className={cn(
        'group rounded-xl border bg-card transition-all duration-300 card-hover',
        isExpanded && 'ring-1 ring-primary/20'
      )}
    >
      <div
        className="flex items-center justify-between p-4 cursor-pointer"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <div className="flex items-center gap-4 flex-1 min-w-0">
          <span className="text-sm font-mono text-muted-foreground w-8">
            #{problem.id}
          </span>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-medium text-foreground truncate">
                <HighlightedText text={problem.name} query={searchQuery} />
              </h3>
              <span className="text-xs px-2 py-0.5 rounded bg-secondary text-muted-foreground font-mono">
                {problem.topic}
              </span>
            </div>
            <div className="flex items-center gap-3 mt-1">
              <DifficultyBadge difficulty={problem.difficulty} />
              <StatusBadge status={problem.status} />
              {problem.reviewData?.timeSpentSeconds && (
                <span className="flex items-center gap-1 text-xs text-muted-foreground" title="Last solve time">
                  <Timer className="w-3 h-3" />
                  {formatTime(problem.reviewData.timeSpentSeconds)}
                </span>
              )}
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
        
        <div className="flex items-center gap-3">
          {onRemoveFromToday && (
            <button
              onClick={(e) => { e.stopPropagation(); onRemoveFromToday(); }}
              title="Remove from today's queue"
              className="p-2 rounded-lg bg-secondary text-secondary-foreground hover:bg-destructive hover:text-destructive-foreground transition-colors"
            >
              <Minus className="w-4 h-4" />
            </button>
          )}
          {onAddToToday && (
            <button
              onClick={(e) => { e.stopPropagation(); onAddToToday(); }}
              title="Add to today's queue"
              className="p-2 rounded-lg bg-secondary text-secondary-foreground hover:bg-primary hover:text-primary-foreground transition-colors"
            >
              <Plus className="w-4 h-4" />
            </button>
          )}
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
          {isExpanded ? (
            <ChevronUp className="w-5 h-5 text-muted-foreground" />
          ) : (
            <ChevronDown className="w-5 h-5 text-muted-foreground" />
          )}
        </div>
      </div>

      {isExpanded && (
        <div className="px-4 pb-4 space-y-4 animate-fade-in">
          <div className="border-t border-border pt-4" />
          
          <Tabs defaultValue="practice" className="w-full">
            <TabsList className="grid w-full grid-cols-3 mb-4">
              <TabsTrigger value="practice">Practice</TabsTrigger>
              <TabsTrigger value="solution">Solution</TabsTrigger>
              <TabsTrigger value="code">My Code</TabsTrigger>
            </TabsList>
            
            <TabsContent value="practice" className="space-y-4">
              {/* Timer */}
              <div className="flex items-center justify-between bg-secondary/50 rounded-lg p-3">
                <div>
                  <span className="text-sm text-muted-foreground">Problem Timer</span>
                  <p className="text-xs text-muted-foreground mt-0.5">Start when you begin solving</p>
                </div>
                <ProblemTimer key={timerKey} onTimeUpdate={handleTimeUpdate} />
              </div>

              {/* Scratch Notes */}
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

              {/* Review History */}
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
                  
                  {/* SM-2 Stats */}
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

              {/* Complexity */}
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

              {/* Notes for this attempt */}
              <div>
                <label className="text-sm text-muted-foreground mb-1 block">Notes for this attempt</label>
                <NotesEditor
                  key={notesKey}
                  value={notes}
                  onChange={setNotes}
                  placeholder="Write your notes about the approach, edge cases, patterns used..."
                />
              </div>

              {/* Score and Submit */}
              <div className="border-t border-border pt-4">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                  <div>
                    <label className="text-sm text-muted-foreground mb-2 block">
                      Rate your performance
                    </label>
                    <ScoreSelector
                      value={selectedScore}
                      onChange={setSelectedScore}
                    />
                  </div>
                  <div className="flex gap-2 flex-wrap">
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
            
            <TabsContent value="solution" className="space-y-4">
              <div className="bg-secondary/50 rounded-lg p-4">
                <h4 className="font-medium text-foreground mb-3 flex items-center gap-2">
                  <BookOpen className="w-4 h-4" />
                  NeetCode Solutions
                </h4>
                <p className="text-sm text-muted-foreground mb-4">
                  Watch video explanations and read detailed solutions from NeetCode.
                </p>
                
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
              
              {/* Notes History */}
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
                            {(entry.timeComplexity || entry.spaceComplexity) && (
                              <div className="flex gap-4 font-mono text-xs text-muted-foreground">
                                {entry.timeComplexity && <span>Time: {entry.timeComplexity}</span>}
                                {entry.spaceComplexity && <span>Space: {entry.spaceComplexity}</span>}
                              </div>
                            )}
                            {entry.scratchNotes && (
                              <div>
                                <p className="text-xs text-muted-foreground mb-1 font-medium">Scratch Notes</p>
                                <div className="bg-secondary/60 border border-border/50 p-3 rounded">
                                  <NotesDisplay html={entry.scratchNotes} />
                                </div>
                              </div>
                            )}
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
              
              {/* Complexity Summary */}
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

            <TabsContent value="code" className="space-y-4">
              <div className="bg-secondary/50 rounded-lg p-4">
                <h4 className="font-medium text-foreground mb-3 flex items-center gap-2">
                  <Code className="w-4 h-4" />
                  My Solution Code
                </h4>
                <p className="text-sm text-muted-foreground mb-4">
                  Paste your solution code here. It will be saved and persisted across reviews.
                </p>
                <CodeEditor
                  value={codeSolution}
                  onChange={setCodeSolution}
                  placeholder="// Paste your solution code here..."
                  className="min-h-[300px]"
                />
                <div className="mt-3">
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

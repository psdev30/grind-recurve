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

interface CustomProblemsViewProps {
  problems: ProblemWithReview[];
  customMeta: CustomProblemMeta[];
  onReview: (problemId: number, score: number, timeSpentSeconds: number, notes?: string, timeComplexity?: string, spaceComplexity?: string, codeSolution?: string, scratchNotes?: string) => void;
  onUpdateNotes: (problemId: number, notes: string, timeComplexity: string, spaceComplexity: string, codeSolution?: string) => void;
  onAdd: (name: string, url: string, difficulty: Difficulty, topic: string) => void;
  onDelete: (id: string, name: string, clientId: number) => void;
}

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
  const [difficulty, setDifficulty] = useState<Difficulty>('Medium');
  const [topic, setTopic] = useState('');

  const handleAdd = () => {
    if (!name.trim()) return;
    onAdd(name, url, difficulty, topic);
    setName('');
    setUrl('');
    setDifficulty('Medium');
    setTopic('');
    setShowForm(false);
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-mono font-semibold">Ad Hoc Problems</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Track any LeetCode problem or company-specific question outside of NeetCode 150.
          </p>
        </div>
        <Button
          onClick={() => setShowForm(v => !v)}
          className="gap-2"
          variant={showForm ? 'outline' : 'default'}
        >
          <PlusCircle className="w-4 h-4" />
          {showForm ? 'Cancel' : 'Add Problem'}
        </Button>
      </div>

      {/* Add Problem Form */}
      {showForm && (
        <div className="bg-card border border-border rounded-xl p-5 space-y-4 animate-fade-in">
          <h3 className="font-medium text-sm text-muted-foreground uppercase tracking-wide">New Problem</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="text-sm text-muted-foreground mb-1 block">Problem Name *</label>
              <Input
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="e.g. Maximum Subarray"
                className="bg-secondary border-0"
                onKeyDown={e => e.key === 'Enter' && handleAdd()}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="text-sm text-muted-foreground mb-1 block">LeetCode URL (optional)</label>
              <Input
                value={url}
                onChange={e => setUrl(e.target.value)}
                placeholder="https://leetcode.com/problems/..."
                className="bg-secondary border-0"
                type="url"
              />
            </div>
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
            <Button onClick={handleAdd} disabled={!name.trim()} className="gap-2">
              <Plus className="w-4 h-4" />
              Add Problem
            </Button>
          </div>
        </div>
      )}

      {/* Problem List */}
      {problems.length === 0 ? (
        <div className="text-center py-16 bg-card rounded-xl border border-border">
          <PlusCircle className="w-12 h-12 mx-auto text-muted-foreground/40 mb-4" />
          <h3 className="text-lg font-medium mb-2">No ad hoc problems yet</h3>
          <p className="text-muted-foreground text-sm mb-6">
            Add any LeetCode problem or company-specific question to track it with spaced repetition.
          </p>
          <Button onClick={() => setShowForm(true)} className="gap-2">
            <Plus className="w-4 h-4" />
            Add Your First Problem
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          {problems.map((problem, index) => {
            const meta = customMeta.find(m => m.clientId === problem.id);
            return (
              <div
                key={problem.id}
                className="animate-fade-in"
                style={{ animationDelay: `${index * 40}ms` }}
              >
                <div className="flex justify-end mb-1">
                  {meta && (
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

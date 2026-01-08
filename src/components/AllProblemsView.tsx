import { useState, useMemo, useEffect, useRef } from 'react';
import { ProblemCard } from './ProblemCard';
import { PatternMasteryStats } from './PatternMasteryStats';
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

interface AllProblemsViewProps {
  problems: ProblemWithReview[];
  onReview: (problemId: number, score: number, timeSpentSeconds: number, notes?: string, timeComplexity?: string, spaceComplexity?: string) => void;
  onUpdateNotes: (problemId: number, notes: string, timeComplexity: string, spaceComplexity: string) => void;
  onRetire?: (problemId: number) => void;
  onUnretire?: (problemId: number) => void;
}

type StatusFilter = 'all' | 'new' | 'due' | 'upcoming' | 'mastered' | 'retired';
type DifficultyFilter = 'all' | 'Easy' | 'Medium' | 'Hard';

export const AllProblemsView = ({ problems, onReview, onUpdateNotes, onRetire, onUnretire }: AllProblemsViewProps) => {
  const [expandedTopics, setExpandedTopics] = useState<Set<string>>(new Set(['Array']));
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [difficultyFilter, setDifficultyFilter] = useState<DifficultyFilter>('all');
  const [topicFilter, setTopicFilter] = useState<Topic | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Keyboard shortcut: Ctrl+K or / to focus search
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

  const handleTopicQuickFilter = (topic: Topic) => {
    if (topicFilter === topic) {
      setTopicFilter(null);
    } else {
      setTopicFilter(topic);
      // Auto-expand the selected topic
      setExpandedTopics(prev => new Set([...prev, topic]));
    }
  };

  const filteredProblems = useMemo(() => {
    return problems.filter(p => {
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (difficultyFilter !== 'all' && p.difficulty !== difficultyFilter) return false;
      if (topicFilter && p.topic !== topicFilter) return false;
      if (searchQuery && !p.name.toLowerCase().includes(searchQuery.toLowerCase())) return false;
      return true;
    });
  }, [problems, statusFilter, difficultyFilter, topicFilter, searchQuery]);

  const problemsByTopic = useMemo(() => {
    const byTopic: Record<string, ProblemWithReview[]> = {};
    for (const topic of allTopics) {
      byTopic[topic] = filteredProblems.filter(p => p.topic === topic);
    }
    return byTopic;
  }, [filteredProblems]);

  const getTopicStats = (topicProblems: ProblemWithReview[]) => {
    const completed = topicProblems.filter(p => p.status !== 'new').length;
    const mastered = topicProblems.filter(p => p.status === 'mastered').length;
    return { total: topicProblems.length, completed, mastered };
  };

  // Get topics that have problems after filtering
  const topicsWithProblems = useMemo(() => {
    return allTopics.filter(topic => problemsByTopic[topic]?.length > 0);
  }, [problemsByTopic]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
      {/* Sidebar with Pattern Mastery */}
      <div className="lg:col-span-1">
        <PatternMasteryStats 
          problems={problems} 
          onTopicClick={handleTopicQuickFilter}
          selectedTopic={topicFilter}
        />
      </div>

      {/* Main Content */}
      <div className="lg:col-span-3 space-y-6">
        {/* Filters */}
        <div className="flex flex-wrap items-center gap-4 p-4 bg-card rounded-xl border border-border">
          <div className="relative flex-1 min-w-[200px] max-w-[300px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              ref={searchInputRef}
              placeholder="Search problems..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 pr-16 bg-secondary border-0"
            />
            <kbd className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none hidden sm:inline-flex h-5 select-none items-center gap-1 rounded border border-border bg-muted px-1.5 font-mono text-[10px] font-medium text-muted-foreground">
              <span className="text-xs">⌘</span>K
            </kbd>
          </div>
          
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-muted-foreground" />
            <span className="text-sm text-muted-foreground">Filter:</span>
          </div>
          
          <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as StatusFilter)}>
            <SelectTrigger className="w-[140px] bg-secondary border-0">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent className="bg-popover">
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="new">New</SelectItem>
              <SelectItem value="due">Due</SelectItem>
              <SelectItem value="upcoming">Scheduled</SelectItem>
              <SelectItem value="mastered">Mastered</SelectItem>
              <SelectItem value="retired">Retired</SelectItem>
            </SelectContent>
          </Select>

          <Select value={difficultyFilter} onValueChange={(v) => setDifficultyFilter(v as DifficultyFilter)}>
            <SelectTrigger className="w-[140px] bg-secondary border-0">
              <SelectValue placeholder="Difficulty" />
            </SelectTrigger>
            <SelectContent className="bg-popover">
              <SelectItem value="all">All Difficulty</SelectItem>
              <SelectItem value="Easy">Easy</SelectItem>
              <SelectItem value="Medium">Medium</SelectItem>
              <SelectItem value="Hard">Hard</SelectItem>
            </SelectContent>
          </Select>

          <Select 
            value={topicFilter || 'all'} 
            onValueChange={(v) => setTopicFilter(v === 'all' ? null : v as Topic)}
          >
            <SelectTrigger className="w-[180px] bg-secondary border-0">
              <SelectValue placeholder="Topic" />
            </SelectTrigger>
            <SelectContent className="bg-popover max-h-[300px]">
              <SelectItem value="all">All Topics</SelectItem>
              {allTopics.map(topic => (
                <SelectItem key={topic} value={topic}>{topic}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Button
            variant={statusFilter === 'retired' ? 'default' : 'outline'}
            size="sm"
            className="gap-1.5"
            onClick={() => setStatusFilter(statusFilter === 'retired' ? 'all' : 'retired')}
          >
            <Archive className="w-4 h-4" />
            Retired
          </Button>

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

          <span className="text-sm text-muted-foreground ml-auto">
            {filteredProblems.length} problems
          </span>
        </div>

        {/* Topics */}
        <div className="space-y-4">
          {topicsWithProblems.map(topic => {
            const topicProblems = problemsByTopic[topic];
            const isExpanded = expandedTopics.has(topic);
            const stats = getTopicStats(topicProblems);

            return (
              <div key={topic} className="rounded-xl border border-border overflow-hidden">
                <button
                  onClick={() => toggleTopic(topic)}
                  className={cn(
                    'w-full flex items-center justify-between p-4 bg-card hover:bg-secondary/50 transition-colors',
                    isExpanded && 'border-b border-border'
                  )}
                >
                  <div className="flex items-center gap-3">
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
                          searchQuery={searchQuery}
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

import { useState } from 'react';
import { Header } from '@/components/Header';
import { TodayView } from '@/components/TodayView';
import { AllProblemsView } from '@/components/AllProblemsView';
import { useProblemsStore } from '@/hooks/useProblemsStore';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

type Tab = 'today' | 'all';

const Index = () => {
  const [activeTab, setActiveTab] = useState<Tab>('today');
  const {
    updateReview,
    updateNotes,
    getProblemsWithReview,
    getTodaysProblems,
    getStats,
    resetProgress,
  } = useProblemsStore();

  const handleReview = (
    problemId: number,
    score: number,
    notes?: string,
    timeComplexity?: string,
    spaceComplexity?: string
  ) => {
    updateReview(problemId, score, notes, timeComplexity, spaceComplexity);
    toast.success('Review saved!', {
      description: `Score: ${score}/5. Next review scheduled.`,
    });
  };

  const handleUpdateNotes = (
    problemId: number,
    notes: string,
    timeComplexity: string,
    spaceComplexity: string
  ) => {
    updateNotes(problemId, notes, timeComplexity, spaceComplexity);
    toast.success('Notes saved!');
  };

  const handleReset = () => {
    resetProgress();
    toast.success('Progress reset', {
      description: 'All your data has been cleared.',
    });
  };

  const problems = getProblemsWithReview();
  const todaysProblems = getTodaysProblems(5);
  const stats = getStats();

  return (
    <div className="min-h-screen bg-background">
      <Header onReset={handleReset} />

      <main className="container mx-auto px-4 py-8">
        {/* Tab Navigation */}
        <div className="flex items-center gap-1 p-1 bg-secondary rounded-lg w-fit mb-8">
          <button
            onClick={() => setActiveTab('today')}
            className={cn(
              'px-4 py-2 rounded-md text-sm font-medium transition-all duration-200',
              activeTab === 'today'
                ? 'bg-card text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            )}
          >
            Today
          </button>
          <button
            onClick={() => setActiveTab('all')}
            className={cn(
              'px-4 py-2 rounded-md text-sm font-medium transition-all duration-200',
              activeTab === 'all'
                ? 'bg-card text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            )}
          >
            All Problems
          </button>
        </div>

        {/* Content */}
        {activeTab === 'today' ? (
          <TodayView
            todaysProblems={todaysProblems}
            stats={stats}
            onReview={handleReview}
            onUpdateNotes={handleUpdateNotes}
          />
        ) : (
          <AllProblemsView
            problems={problems}
            onReview={handleReview}
            onUpdateNotes={handleUpdateNotes}
          />
        )}
      </main>
    </div>
  );
};

export default Index;

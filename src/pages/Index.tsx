import { useState } from 'react';
import { Header } from '@/components/Header';
import { TodayView } from '@/components/TodayView';
import { AllProblemsView } from '@/components/AllProblemsView';
import { CalendarView } from '@/components/CalendarView';
import { SettingsView } from '@/components/SettingsView';
import { WeeklySummaryView } from '@/components/WeeklySummaryView';
import { useProblemsStore } from '@/hooks/useProblemsStore';
import { useSettings } from '@/hooks/useSettings';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

type Tab = 'today' | 'all' | 'calendar' | 'weekly' | 'settings';

const Index = () => {
  const [activeTab, setActiveTab] = useState<Tab>('today');
  const { settings, updateSettings, resetSettings } = useSettings();
  const {
    reviewDataMap,
    loading,
    updateReview,
    updateNotes,
    skipProblem,
    retireProblem,
    unretireProblem,
    getProblemsWithReview,
    getRemainingTodaysProblems,
    getTodaysEffortStats,
    getStats,
    getTimeStats,
    resetProgress,
    importData,
    requestBonusProblem,
    canRequestBonusProblem,
    applyIntervalMultiplierToExisting,
  } = useProblemsStore();

  const handleReview = (
    problemId: number,
    score: number,
    timeSpentSeconds: number,
    notes?: string,
    timeComplexity?: string,
    spaceComplexity?: string,
    codeSolution?: string
  ) => {
    updateReview(
      problemId, 
      score, 
      timeSpentSeconds, 
      notes, 
      timeComplexity, 
      spaceComplexity, 
      codeSolution,
      settings.intervalMultiplier
    );
    toast.success('Review saved!', {
      description: `Score: ${score}/5. Next review scheduled.`,
    });
  };

  const handleUpdateNotes = (
    problemId: number,
    notes: string,
    timeComplexity: string,
    spaceComplexity: string,
    codeSolution?: string
  ) => {
    updateNotes(problemId, notes, timeComplexity, spaceComplexity, codeSolution);
    toast.success('Saved!');
  };

  const handleSkip = (problemId: number) => {
    skipProblem(problemId);
    toast.info('Problem skipped', {
      description: 'This problem will appear again tomorrow.',
    });
  };

  const handleRetire = (problemId: number) => {
    retireProblem(problemId);
    toast.success('Problem retired', {
      description: 'This problem has been archived and won\'t appear in reviews.',
    });
  };

  const handleUnretire = (problemId: number) => {
    unretireProblem(problemId);
    toast.success('Problem restored', {
      description: 'This problem will appear in tomorrow\'s reviews.',
    });
  };

  const handleReset = () => {
    resetProgress();
    toast.success('Progress reset', {
      description: 'All your data has been cleared.',
    });
  };

  // Wait for data to load before generating the plan
  const problems = loading ? [] : getProblemsWithReview();
  const todaysProblems = loading ? [] : getRemainingTodaysProblems(settings);
  const stats = loading ? { total: 0, new: 0, due: 0, upcoming: 0, mastered: 0, retired: 0, completed: 0 } : getStats();
  const timeStats = loading ? { Easy: 0, Medium: 0, Hard: 0 } : getTimeStats();
  const effortStats = loading ? { used: 0, remaining: 0, total: 0, budget: settings.dailyEffortBudget, completedCount: 0, remainingCount: 0, bonusEffort: 0 } : getTodaysEffortStats(settings);
  const allProblems = problems;
  const canRequestBonus = loading ? false : canRequestBonusProblem(settings);

  const handleRequestBonusProblem = () => {
    const bonusProblem = requestBonusProblem(settings);
    if (bonusProblem) {
      toast.success('Bonus problem added!', {
        description: `${bonusProblem.name} has been added to your queue.`,
      });
    } else {
      toast.info('No more problems available', {
        description: 'You\'ve completed or scheduled all available problems!',
      });
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Header onReset={handleReset} reviewDataMap={reviewDataMap} onImport={importData} />

      <main className="container mx-auto px-4 py-8">
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
              <p className="text-muted-foreground">Loading your progress...</p>
            </div>
          </div>
        ) : (
          <>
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
          <button
            onClick={() => setActiveTab('calendar')}
            className={cn(
              'px-4 py-2 rounded-md text-sm font-medium transition-all duration-200',
              activeTab === 'calendar'
                ? 'bg-card text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            )}
          >
            Calendar
          </button>
          <button
            onClick={() => setActiveTab('weekly')}
            className={cn(
              'px-4 py-2 rounded-md text-sm font-medium transition-all duration-200',
              activeTab === 'weekly'
                ? 'bg-card text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            )}
          >
            Weekly
          </button>
          <button
            onClick={() => setActiveTab('settings')}
            className={cn(
              'px-4 py-2 rounded-md text-sm font-medium transition-all duration-200',
              activeTab === 'settings'
                ? 'bg-card text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            )}
          >
            Settings
          </button>
        </div>

        {/* Content */}
        {activeTab === 'today' ? (
          <TodayView
            todaysProblems={todaysProblems}
            allProblems={allProblems}
            stats={stats}
            timeStats={timeStats}
            effortStats={effortStats}
            onReview={handleReview}
            onUpdateNotes={handleUpdateNotes}
            onSkip={handleSkip}
            onRetire={handleRetire}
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
          />
        ) : activeTab === 'calendar' ? (
          <CalendarView reviewDataMap={reviewDataMap} />
        ) : activeTab === 'weekly' ? (
          <WeeklySummaryView reviewDataMap={reviewDataMap} />
        ) : (
          <SettingsView
            settings={settings}
            onUpdate={updateSettings}
            onReset={resetSettings}
            onApplyIntervalMultiplier={applyIntervalMultiplierToExisting}
          />
        )}
          </>
        )}
      </main>
    </div>
  );
};

export default Index;

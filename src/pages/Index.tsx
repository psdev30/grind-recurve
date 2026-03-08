import { useState } from 'react';
import { Header } from '@/components/Header';
import { TodayView } from '@/components/views/TodayView';
import { AllProblemsView } from '@/components/views/AllProblemsView';
import { CalendarView } from '@/components/views/CalendarView';
import { SettingsView } from '@/components/views/SettingsView';
import { WeeklySummaryView } from '@/components/views/WeeklySummaryView';
import { useProblemsStore } from '@/hooks/useProblemsStore';
import { useSettings } from '@/hooks/useSettings';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

type Tab = 'today' | 'all' | 'calendar' | 'weekly' | 'settings';

const Index = () => {
  const [activeTab, setActiveTab] = useState<Tab>('today');
  const { settings, updateSettings, resetSettings, loading: settingsLoading } = useSettings();
  const {
    reviewDataMap,
    loading: storeLoading,
    updateReview,
    updateNotes,
    skipProblem,
    retireProblem,
    unretireProblem,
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

  const loading = storeLoading || settingsLoading;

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

  const handleSkip = (problemId: number) => {
    skipProblem(problemId);
    toast.info('Problem skipped', { description: 'This problem will appear again tomorrow.' });
  };

  const handleRetire = (problemId: number) => {
    retireProblem(problemId);
    toast.success('Problem retired', { description: "This problem has been archived and won't appear in reviews." });
  };

  const handleUnretire = (problemId: number) => {
    unretireProblem(problemId);
    toast.success('Problem restored', { description: "This problem will appear in tomorrow's reviews." });
  };

  const handleReset = () => {
    resetProgress();
    toast.success('Progress reset', { description: 'All your data has been cleared.' });
  };

  const problems = loading ? [] : getProblemsWithReview();
  const todaysProblems = loading ? [] : getRemainingTodaysProblems(settings);
  const stats = loading
    ? { total: 0, new: 0, due: 0, upcoming: 0, mastered: 0, retired: 0, completed: 0 }
    : getStats();
  const timeStats = loading ? { Easy: 0, Medium: 0, Hard: 0 } : getTimeStats();
  const dailyStats = loading
    ? { totalCount: 0, completedCount: 0, remainingCount: 0, reviewsCount: 0, newCount: 0 }
    : getTodayStats(settings);
  const canRequestBonus = loading ? false : canRequestBonusProblem(settings);

  const handleRequestBonusProblem = () => {
    const bonus = requestBonusProblem(settings);
    if (bonus) {
      toast.success('Bonus problem added!', { description: `${bonus.name} has been added to your queue.` });
    } else {
      toast.info('No more problems available', { description: "You've completed or scheduled all available problems!" });
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Header onReset={handleReset} reviewDataMap={reviewDataMap} onImport={importData} />

      <main className="container mx-auto px-4 py-8">
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4" />
              <p className="text-muted-foreground">Loading your progress...</p>
            </div>
          </div>
        ) : (
          <>
            {/* Tab Navigation */}
            <div className="flex items-center gap-1 p-1 bg-secondary rounded-lg w-fit mb-8">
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
                  {tab === 'all' ? 'All Problems' : tab === 'weekly' ? 'Weekly' : tab.charAt(0).toUpperCase() + tab.slice(1)}
                </button>
              ))}
            </div>

            {/* Content */}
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
              />
            )}
          </>
        )}
      </main>
    </div>
  );
};

export default Index;

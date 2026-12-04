import React, { useState, useEffect } from 'react';
import { Sidebar, ActiveTab } from './components/Sidebar';
import { MobileNav } from './components/MobileNav';
import { OnboardingModal } from './components/OnboardingModal';
import { DashboardView } from './components/DashboardView';
import { CreateGoalModal } from './components/CreateGoalModal';
import { CurriculumEditor } from './components/CurriculumEditor';
import { RoadmapView } from './components/RoadmapView';
import { SubtopicLearningView } from './components/SubtopicLearningView';
import { FocusModeView } from './components/FocusModeView';
import { CalendarView } from './components/CalendarView';
import { SubjectsView } from './components/SubjectsView';
import { AchievementsView } from './components/AchievementsView';
import { AnalyticsView } from './components/AnalyticsView';
import { CoachView } from './components/CoachView';
import { SettingsView } from './components/SettingsView';
import { TrophyCelebration } from './components/TrophyCelebration';
import { StudyPdfModal } from './components/StudyPdfModal';
import { MissionsView } from './components/MissionsView';
import { VivaModeView } from './components/VivaModeView';
import { KnowledgeGraphView } from './components/KnowledgeGraphView';
import { MasteryBooksView } from './components/MasteryBooksView';
import { AskStudyOSFloatingCoach } from './components/AskStudyOSFloatingCoach';
import { XpNotificationHud } from './components/XpNotificationHud';
import { getStore, saveStore, subscribe, awardXP } from './lib/storage';
import { LearningGoal, Subtopic, StudySessionItem } from './types';
import { useLayoutMode } from './context/LayoutContext';

export default function App() {
  const { isMobile, isLaptop } = useLayoutMode();
  const [storeData, setStoreData] = useState(getStore());
  const [currentTab, setCurrentTab] = useState<ActiveTab>('dashboard');
  const [subtopicInitialTab, setSubtopicInitialTab] = useState<'learn' | 'practice' | 'assessment'>('learn');

  // Modal States
  const [onboardingOpen, setOnboardingOpen] = useState(!storeData.user.onboarded);
  const [createGoalOpen, setCreateGoalOpen] = useState(false);
  const [curriculumReview, setCurriculumReview] = useState<{
    curriculum: any;
    inputData: any;
  } | null>(null);

  // Active Subtopic Module View
  const [selectedSubtopic, setSelectedSubtopic] = useState<Subtopic | null>(null);

  // Focus Mode Target
  const [focusTargetSession, setFocusTargetSession] = useState<StudySessionItem | null>(null);
  const [focusTargetSubtopic, setFocusTargetSubtopic] = useState<Subtopic | null>(null);

  // Celebrations & PDF Modals
  const [trophyCelebrationGoal, setTrophyCelebrationGoal] = useState<LearningGoal | null>(null);
  const [studyPdfGoal, setStudyPdfGoal] = useState<LearningGoal | null>(null);

  // Subscribe to persistent storage updates
  useEffect(() => {
    const unsubscribe = subscribe(() => {
      setStoreData(getStore());
    });
    return () => unsubscribe();
  }, []);

  const activeGoal =
    storeData.goals.find((g) => g.id === storeData.activeGoalId) ||
    storeData.goals.find((g) => g.status === 'active') ||
    storeData.goals[0] ||
    null;

  // Handler when user finishes onboarding
  const handleOnboardingComplete = (name: string) => {
    setOnboardingOpen(false);
    setStoreData(getStore());
  };

  // Handler when AI finishes curriculum generation
  const handleCurriculumGenerated = (curriculum: any, inputData: any) => {
    setCreateGoalOpen(false);
    setCurriculumReview({ curriculum, inputData });
  };

  // Handler when user builds & finalizes their learning path
  const handleFinalizeGoal = (newGoal: LearningGoal) => {
    const store = getStore();
    store.goals = [newGoal, ...store.goals];
    store.activeGoalId = newGoal.id;
    saveStore(store);

    awardXP(50, `Created AI curriculum: ${newGoal.subject} (${newGoal.topic})`, 'session');

    setCurriculumReview(null);
    setCurrentTab('roadmap');
  };

  // Navigate to Focus Mode with a specific session
  const handleStartFocusSession = (session: StudySessionItem, subtopic: Subtopic) => {
    setFocusTargetSession(session);
    setFocusTargetSubtopic(subtopic);
    setSelectedSubtopic(null);
    setCurrentTab('focus');
  };

  // Reset all data
  const handleResetAllData = () => {
    localStorage.removeItem('studyos_data_v1');
    window.location.reload();
  };

  return (
    <div className="flex min-h-screen bg-[#fafaf9] text-[#18181b] antialiased">
      {/* Desktop Sidebar */}
      {isLaptop && (
        <Sidebar
          currentTab={currentTab}
          onSelectTab={(tab) => {
            if (tab === 'planner') {
              setCreateGoalOpen(true);
            } else {
              setSelectedSubtopic(null);
              setCurrentTab(tab);
            }
          }}
          onOpenCreateGoal={() => setCreateGoalOpen(true)}
          user={storeData.user}
          stats={storeData.stats}
          hasActiveGoal={!!activeGoal}
        />
      )}

      {/* Main Content Area */}
      <main className="flex-1 min-w-0 flex flex-col min-h-screen overflow-x-hidden">
        {/* Top bar for mobile branding */}
        {isMobile && (
          <div className="flex items-center justify-between px-4 py-3 bg-white border-b border-[#e4e4e7] sticky top-0 z-30">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-md bg-indigo-600 text-white flex items-center justify-center font-bold text-xs">
                S
              </div>
              <span className="font-bold text-[#18181b] text-sm">StudyOS</span>
            </div>

            <button
              onClick={() => setCreateGoalOpen(true)}
              className="px-2.5 py-1 rounded-lg bg-indigo-600 text-white text-xs font-semibold shadow-xs"
            >
              + New Goal
            </button>
          </div>
        )}

        {/* View Router */}
        <div className="flex-1 p-4 sm:p-8 md:p-10 max-w-6xl w-full mx-auto">
          {/* If user clicked to study a specific subtopic module */}
          {selectedSubtopic && activeGoal ? (
            <SubtopicLearningView
              subtopic={selectedSubtopic}
              goal={activeGoal}
              initialTab={subtopicInitialTab}
              onBack={() => {
                setSelectedSubtopic(null);
                setSubtopicInitialTab('learn');
              }}
              onStartFocusSession={handleStartFocusSession}
              onSubtopicUpdated={() => {
                const refreshed = getStore();
                setStoreData(refreshed);
                const g = refreshed.goals.find((item) => item.id === activeGoal.id);
                if (g) {
                  const updatedSub = g.subtopics.find((s) => s.id === selectedSubtopic.id);
                  if (updatedSub) setSelectedSubtopic(updatedSub);
                  // Check if goal was just completed
                  if (g.status === 'completed' && !trophyCelebrationGoal) {
                    setTrophyCelebrationGoal(g);
                  }
                }
              }}
            />
          ) : (
            <>
              {(currentTab === 'dashboard' || currentTab === 'today') && (
                <DashboardView
                  user={storeData.user}
                  stats={storeData.stats}
                  goals={storeData.goals}
                  activeGoal={activeGoal}
                  onOpenCreateGoal={() => setCreateGoalOpen(true)}
                  onOpenSubtopic={(sub) => {
                    setSelectedSubtopic(sub);
                    setSubtopicInitialTab('learn');
                  }}
                  onOpenSubtopicWithTab={(sub, tab) => {
                    setSelectedSubtopic(sub);
                    setSubtopicInitialTab(tab);
                  }}
                  onStartFocusSession={handleStartFocusSession}
                  onNavigateTab={(tab) => setCurrentTab(tab)}
                  onClearGoal={(goalId) => {
                    const store = getStore();
                    store.goals = store.goals.filter((g) => g.id !== goalId);
                    if (store.activeGoalId === goalId) {
                      store.activeGoalId = store.goals[0]?.id || null;
                    }
                    saveStore(store);
                    setStoreData(store);
                  }}
                  onStartPractice={(sub) => {
                    if (sub) {
                      setSelectedSubtopic(sub);
                      setSubtopicInitialTab('practice');
                    }
                  }}
                  onStartAssessment={(sub) => {
                    if (sub) {
                      setSelectedSubtopic(sub);
                      setSubtopicInitialTab('assessment');
                    }
                  }}
                />
              )}

              {currentTab === 'roadmap' && (
                <RoadmapView
                  goal={activeGoal}
                  user={storeData.user}
                  stats={storeData.stats}
                  onOpenSubtopic={(sub) => {
                    setSelectedSubtopic(sub);
                    setSubtopicInitialTab('learn');
                  }}
                  onOpenSubtopicWithTab={(sub, tab) => {
                    setSelectedSubtopic(sub);
                    setSubtopicInitialTab(tab);
                  }}
                  onStartFocusSession={handleStartFocusSession}
                  onOpenCreateGoal={() => setCreateGoalOpen(true)}
                  onNavigateTab={(tab) => setCurrentTab(tab as ActiveTab)}
                />
              )}

              {currentTab === 'focus' && (
                <FocusModeView
                  goal={activeGoal}
                  selectedSubtopic={focusTargetSubtopic || activeGoal?.subtopics[0] || null}
                  selectedSession={
                    focusTargetSession || activeGoal?.subtopics[0]?.sessions[0] || null
                  }
                  onSessionFinished={() => {
                    setStoreData(getStore());
                    setCurrentTab('dashboard');
                  }}
                />
              )}

              {currentTab === 'calendar' && (
                <CalendarView
                  goals={storeData.goals}
                  activeGoal={activeGoal}
                  onOpenSubtopic={(sub) => {
                    setSelectedSubtopic(sub);
                    setSubtopicInitialTab('learn');
                    setCurrentTab('roadmap');
                  }}
                />
              )}

              {currentTab === 'subjects' && (
                <SubjectsView
                  goals={storeData.goals}
                  user={storeData.user}
                  stats={storeData.stats}
                  onOpenCreateGoal={() => setCreateGoalOpen(true)}
                  onOpenGoalRoadmap={(g) => {
                    const store = getStore();
                    store.activeGoalId = g.id;
                    saveStore(store);
                    setStoreData(store);
                    setCurrentTab('roadmap');
                  }}
                  onOpenStudyBookPdf={(g) => setStudyPdfGoal(g)}
                />
              )}

              {currentTab === 'achievements' && (
                <AchievementsView
                  stats={storeData.stats}
                  achievements={storeData.achievements}
                  xpTransactions={storeData.xpTransactions}
                />
              )}

              {currentTab === 'analytics' && (
                <AnalyticsView
                  stats={storeData.stats}
                  goals={storeData.goals}
                  studyHistory={storeData.studyHistory}
                />
              )}

              {currentTab === 'coach' && (
                <CoachView
                  activeGoal={activeGoal}
                  activeSubtopic={focusTargetSubtopic || activeGoal?.subtopics[0] || null}
                  stats={storeData.stats}
                />
              )}

              {currentTab === 'missions' && (
                <MissionsView
                  activeGoal={activeGoal}
                  stats={storeData.stats}
                  onStartFocus={() => {
                    const firstSub = activeGoal?.subtopics[0];
                    if (firstSub && firstSub.sessions[0]) {
                      handleStartFocusSession(firstSub.sessions[0], firstSub);
                    }
                  }}
                  onStartPractice={(sub) => {
                    const targetSub = sub || activeGoal?.subtopics[0];
                    if (targetSub) {
                      setSelectedSubtopic(targetSub);
                      setSubtopicInitialTab('practice');
                    }
                  }}
                  onStartAssessment={(sub) => {
                    const targetSub = sub || activeGoal?.subtopics[0];
                    if (targetSub) {
                      setSelectedSubtopic(targetSub);
                      setSubtopicInitialTab('assessment');
                    }
                  }}
                  onStartViva={() => setCurrentTab('viva')}
                />
              )}

              {currentTab === 'viva' && (
                <VivaModeView
                  activeGoal={activeGoal}
                  onOpenTopic={(sub) => {
                    setSelectedSubtopic(sub);
                    setSubtopicInitialTab('learn');
                  }}
                />
              )}

              {currentTab === 'knowledge-graph' && (
                <KnowledgeGraphView
                  activeGoal={activeGoal}
                  onOpenSubtopic={(sub) => {
                    setSelectedSubtopic(sub);
                    setSubtopicInitialTab('learn');
                  }}
                />
              )}

              {currentTab === 'mastery-books' && (
                <MasteryBooksView
                  goals={storeData.goals}
                  user={storeData.user}
                  onOpenStudyPdf={(g) => setStudyPdfGoal(g)}
                  onOpenGoalRoadmap={(g) => {
                    const store = getStore();
                    store.activeGoalId = g.id;
                    saveStore(store);
                    setStoreData(store);
                    setCurrentTab('roadmap');
                  }}
                  onOpenCreateGoal={() => setCreateGoalOpen(true)}
                />
              )}

              {currentTab === 'settings' && (
                <SettingsView
                  user={storeData.user}
                  onProfileUpdated={() => setStoreData(getStore())}
                  onResetAllData={handleResetAllData}
                />
              )}
            </>
          )}
        </div>

        {/* Mobile Bottom Navigation */}
        {isMobile && (
          <MobileNav
            currentTab={currentTab}
            onSelectTab={(tab) => {
              setSelectedSubtopic(null);
              setCurrentTab(tab);
            }}
            onOpenCreateGoal={() => setCreateGoalOpen(true)}
          />
        )}
      </main>

      {/* 1. Onboarding Name Modal */}
      {onboardingOpen && <OnboardingModal onComplete={handleOnboardingComplete} />}

      {/* 5. Create Goal Modal */}
      {createGoalOpen && (
        <CreateGoalModal
          isOpen={createGoalOpen}
          onClose={() => setCreateGoalOpen(false)}
          onCurriculumGenerated={handleCurriculumGenerated}
        />
      )}

      {/* 7. Curriculum Editor Modal */}
      {curriculumReview && (
        <CurriculumEditor
          curriculum={curriculumReview.curriculum}
          inputData={curriculumReview.inputData}
          onFinalize={handleFinalizeGoal}
          onCancel={() => setCurriculumReview(null)}
        />
      )}

      {/* 24. Trophy Celebration Modal */}
      {trophyCelebrationGoal && (
        <TrophyCelebration
          goal={trophyCelebrationGoal}
          onClose={() => setTrophyCelebrationGoal(null)}
          onOpenStudyBookPdf={() => {
            setStudyPdfGoal(trophyCelebrationGoal);
            setTrophyCelebrationGoal(null);
          }}
        />
      )}

      {/* 26. Study PDF Modal */}
      {studyPdfGoal && (
        <StudyPdfModal
          goal={studyPdfGoal}
          user={storeData.user}
          isOpen={!!studyPdfGoal}
          onClose={() => setStudyPdfGoal(null)}
        />
      )}

      {/* Persistent Floating AI Coach */}
      <AskStudyOSFloatingCoach
        activeGoal={activeGoal}
        activeSubtopic={selectedSubtopic || focusTargetSubtopic || null}
        user={storeData.user}
        stats={storeData.stats}
      />

      {/* Global XP Micro-interaction HUD */}
      <XpNotificationHud />
    </div>
  );
}

import { useEffect, useMemo, useRef, useState } from 'react';
import curriculumJson from './data/curriculum.json';
import type {
  CurriculumData,
  MilestoneKey,
  MobileTab,
  PhaseId,
  ViewMode,
} from './types/curriculum';
import { buildSchedule, getNextBonusCandidate, type BonusCandidate } from './lib/scheduler';
import { computeExpeditionSummary } from './lib/gamification';
import { useGryndStore } from './hooks/useGryndStore';
import { useInstallPrompt } from './hooks/useInstallPrompt';
import { useTheme } from './hooks/useTheme';
import { useFocusTimer, type LinkableTaskOption } from './hooks/useFocusTimer';
import { TopBar } from './components/TopBar';
import { MobileBottomNav } from './components/MobileBottomNav';
import { MountainBlueprint } from './components/MountainBlueprint';
import { ActivityTelemetry } from './components/ActivityTelemetry';
import { SpecSidebar } from './components/SpecSidebar';
import { TodayView } from './components/TodayView';
import { RoadmapView, type RoadmapSubView } from './components/RoadmapView';
import { RevisionView } from './components/RevisionView';
import { AuthScreen } from './components/AuthScreen';
import { JsonBackupModal } from './components/JsonBackupModal';

const curriculum = curriculumJson as CurriculumData;

export function App() {
  const {
    progress,
    todayStr,
    hydrated,
    syncStatus,
    session,
    authLoading,
    isSupabaseEnabled,
    sfxEnabled,
    comebackIds,
    bonusVideoIds,
    pushedTodayIds,
    expeditionLog,
    lastStamp,
    toggleSfx,
    emitStamp,
    pullNextBonusTask,
    toggleComplete,
    markManyComplete,
    toggleRevision,
    setDailyLoad,
    toggleSkipToday,
    recordSkippedDates,
    logFocusSession,
    importProgress,
    signOut,
  } = useGryndStore();

  const { canInstall, promptInstall } = useInstallPrompt();
  const { theme, setTheme } = useTheme();
  const focusTimer = useFocusTimer(logFocusSession);

  const [activeView, setActiveView] = useState<ViewMode>('today');
  const [mobileTab, setMobileTab] = useState<MobileTab>('today');
  const [roadmapSubView, setRoadmapSubView] = useState<RoadmapSubView>('schedule');
  const [phaseFilter, setPhaseFilter] = useState<PhaseId | 'all'>('all');
  const [backupOpen, setBackupOpen] = useState(false);

  const handleSelectView = (view: ViewMode) => {
    setActiveView(view);
    setMobileTab(view);
  };

  const handleSelectMobileTab = (tab: MobileTab) => {
    setMobileTab(tab);
    if (tab !== 'ascent') {
      setActiveView(tab);
    }
  };

  const schedule = useMemo(
    () => buildSchedule(curriculum, progress, todayStr),
    [progress, todayStr]
  );

  // Resolve pushed bonus tasks for Today sequentially so users can keep pulling next tasks
  const { pushedBonusItems, nextBonusCandidate } = useMemo(() => {
    const items: BonusCandidate[] = [];
    const seen: string[] = [];
    for (const id of pushedTodayIds) {
      // Find matching candidate item across curriculum & schedule
      const cand = getNextBonusCandidate(curriculum, schedule, { ...progress, completed_ids: progress.completed_ids.filter((x) => x !== id) }, seen);
      // Direct lookup across schedule/curriculum if user completed it already
      let resolved: BonusCandidate | null = null;
      for (const day of schedule.days) {
        if (day.dayType === 'learn') {
          const v = day.videos.find((vid) => vid.id === id);
          if (v) {
            resolved = { id: v.id, kind: 'video', sourceDayIndex: day.planIndex, sourceDayTitle: day.title, video: v };
            break;
          }
        } else if (day.dayType === 'warmup' && day.customDay) {
          if (day.customDay.video.id === id) {
            const firstDrill = day.customDay.drills[0];
            resolved = {
              id,
              kind: 'supp_video',
              sourceDayIndex: day.planIndex,
              sourceDayTitle: day.title,
              suppVideo: day.customDay.video,
              topic: day.topic,
              leetcodeUrl: firstDrill?.leetcodeUrl ?? 'https://leetcode.com/problemset/',
              questionTitle: firstDrill?.questionTitle ?? 'LeetCode Practice',
            };
            break;
          }
          const d = day.customDay.drills.find((dr) => dr.id === id);
          if (d) {
            resolved = { id: d.id, kind: 'drill', sourceDayIndex: day.planIndex, sourceDayTitle: day.title, drill: d, topic: day.topic };
            break;
          }
        } else if (day.dayType === 'oop' && day.oopPitStop) {
          if (day.oopPitStop.video.id === id) {
            const firstCheck = day.oopPitStop.checklist[0];
            resolved = {
              id,
              kind: 'supp_video',
              sourceDayIndex: day.planIndex,
              sourceDayTitle: day.title,
              suppVideo: day.oopPitStop.video,
              topic: day.topic,
              leetcodeUrl: firstCheck?.leetcodeUrl ?? 'https://leetcode.com/problems/design-linked-list/',
              questionTitle: firstCheck?.questionTitle ?? 'LC #707: Design Linked List',
            };
            break;
          }
          const c = day.oopPitStop.checklist.find((ch) => ch.id === id);
          if (c) {
            resolved = { id: c.id, kind: 'drill', sourceDayIndex: day.planIndex, sourceDayTitle: day.title, drill: c, topic: day.topic };
            break;
          }
        }
      }
      if (!resolved && cand && cand.id === id) {
        resolved = cand;
      }
      if (!resolved) {
        const directVideo = curriculum.videos.find((vid) => vid.id === id);
        if (directVideo) {
          resolved = {
            id: directVideo.id,
            kind: 'video',
            sourceDayIndex: 0,
            sourceDayTitle: directVideo.topic,
            video: directVideo,
          };
        } else {
          for (const w of curriculum.warmupDays) {
            if (w.video?.id === id) {
              const firstDrill = w.drills[0];
              resolved = {
                id,
                kind: 'supp_video',
                sourceDayIndex: w.dayNumber,
                sourceDayTitle: w.title,
                suppVideo: w.video,
                topic: w.topic,
                leetcodeUrl: firstDrill?.leetcodeUrl ?? 'https://leetcode.com/problemset/',
                questionTitle: firstDrill?.questionTitle ?? 'LeetCode Practice',
              };
              break;
            }
            const dr = w.drills.find((d) => d.id === id);
            if (dr) {
              resolved = {
                id: dr.id,
                kind: 'drill',
                sourceDayIndex: w.dayNumber,
                sourceDayTitle: w.title,
                drill: dr,
                topic: w.topic,
              };
              break;
            }
          }
          if (!resolved && curriculum.oopPitStop.video.id === id) {
            const firstCheck = curriculum.oopPitStop.checklist[0];
            resolved = {
              id,
              kind: 'supp_video',
              sourceDayIndex: 0,
              sourceDayTitle: curriculum.oopPitStop.title,
              suppVideo: curriculum.oopPitStop.video,
              topic: curriculum.oopPitStop.topic,
              leetcodeUrl: firstCheck?.leetcodeUrl ?? 'https://leetcode.com/problems/design-linked-list/',
              questionTitle: firstCheck?.questionTitle ?? 'LC #707: Design Linked List',
            };
          } else if (!resolved) {
            const ch = curriculum.oopPitStop.checklist.find((c) => c.id === id);
            if (ch) {
              resolved = {
                id: ch.id,
                kind: 'drill',
                sourceDayIndex: 0,
                sourceDayTitle: curriculum.oopPitStop.title,
                drill: ch,
                topic: curriculum.oopPitStop.topic,
              };
            }
          }
        }
      }
      if (resolved) {
        items.push(resolved);
        seen.push(id);
      }
    }
    const nextCand = getNextBonusCandidate(curriculum, schedule, progress, pushedTodayIds);
    return { pushedBonusItems: items, nextBonusCandidate: nextCand };
  }, [schedule, progress, pushedTodayIds]);

  const expedition = useMemo(
    () =>
      computeExpeditionSummary(
        curriculum,
        progress,
        schedule.elevationPercent,
        comebackIds,
        bonusVideoIds
      ),
    [progress, schedule.elevationPercent, comebackIds, bonusVideoIds]
  );

  const isTodayGoalLocked = Boolean(
    schedule.todayDay &&
      !schedule.todaySkipped &&
      schedule.todayDay.trackableIds.length > 0 &&
      schedule.todayDay.isComplete
  );

  const prevGoalLockedRef = useRef<boolean>(isTodayGoalLocked);
  const prevClearedCountRef = useRef<number>(
    expedition.checkpoints.filter((c) => c.cleared).length
  );

  useEffect(() => {
    const clearedNow = expedition.checkpoints.filter((c) => c.cleared).length;
    if (hydrated && clearedNow > prevClearedCountRef.current) {
      const latest = expedition.latestClearedCheckpoint;
      if (latest) {
        emitStamp('CHECKPOINT CLEARED', `${latest.key} RIDGE SEALED`, 'espresso', true);
      }
    }
    prevClearedCountRef.current = clearedNow;
  }, [hydrated, expedition, emitStamp]);

  useEffect(() => {
    if (hydrated && isTodayGoalLocked && !prevGoalLockedRef.current) {
      emitStamp('DAILY GOAL LOCKED', 'QUOTA SECURED · STREAK +1', 'espresso', true);
    }
    prevGoalLockedRef.current = isTodayGoalLocked;
  }, [hydrated, isTodayGoalLocked, emitStamp]);

  useEffect(() => {
    if (hydrated && schedule.autoSkippedDates.length > 0) {
      recordSkippedDates(schedule.autoSkippedDates);
    }
  }, [hydrated, schedule.autoSkippedDates, recordSkippedDates]);

  const activeMilestone: MilestoneKey | undefined = useMemo(() => {
    if (!schedule.todayDay) return 'WARMUP';
    if (schedule.todayDay.videos.length > 0) {
      return schedule.todayDay.videos[0].milestone;
    }
    if (schedule.todayDay.oopPitStop) return 'LINKED LISTS';
    return 'WARMUP';
  }, [schedule.todayDay]);

  const linkableTasks: LinkableTaskOption[] = useMemo(() => {
    const opts: LinkableTaskOption[] = [];
    const day = schedule.todayDay;
    if (day) {
      if (day.dayType === 'warmup' && day.customDay) {
        if (day.customDay.video && day.trackableIds.includes(day.customDay.video.id)) {
          opts.push({ id: day.customDay.video.id, label: day.customDay.video.title });
        }
        day.customDay.drills.forEach((d, idx) => {
          opts.push({ id: d.id, label: `Drill 0${idx + 1} — ${d.title}` });
        });
      } else if (day.dayType === 'oop' && day.oopPitStop) {
        if (day.trackableIds.includes(day.oopPitStop.video.id)) {
          opts.push({ id: day.oopPitStop.video.id, label: day.oopPitStop.video.title });
        }
        day.oopPitStop.checklist.forEach((c, idx) => {
          opts.push({ id: c.id, label: `OOP 0${idx + 1} — ${c.title}` });
        });
      } else if (day.dayType === 'learn') {
        for (const v of day.videos) {
          opts.push({ id: v.id, label: `#${String(v.index).padStart(3, '0')} — ${v.title}` });
        }
      } else if (day.revisionPoolVideos) {
        for (const v of day.revisionPoolVideos) {
          opts.push({ id: v.id, label: `Rev: ${v.title}` });
        }
      }
    }
    for (const b of pushedBonusItems) {
      const label =
        b.kind === 'video'
          ? `Bonus: #${String(b.video.index).padStart(3, '0')} — ${b.video.title}`
          : b.kind === 'supp_video'
          ? `Bonus: ${b.suppVideo.title}`
          : `Bonus: ${b.drill.title}`;
      opts.push({ id: b.id, label });
    }
    return opts;
  }, [schedule.todayDay, pushedBonusItems]);

  const todayFocusLog = progress.focus_logs?.[todayStr];
  const todayFocusMinutes = todayFocusLog?.minutes ?? 0;
  const todayFocusSessions = todayFocusLog?.sessions ?? 0;

  const handleSelectPhaseFromTopBar = (phase: PhaseId) => {
    setPhaseFilter((prev) => (prev === phase ? 'all' : phase));
    handleSelectView('roadmap');
  };

  const handleOpenEarlierChecklist = () => {
    setRoadmapSubView('all_videos');
    handleSelectView('roadmap');
  };

  const handlePullNextBonusTask = (candidate: BonusCandidate) => {
    const title =
      candidate.kind === 'video'
        ? candidate.video.title
        : candidate.kind === 'supp_video'
        ? candidate.suppVideo.title
        : candidate.drill.title;
    pullNextBonusTask(candidate.id, title);
  };

  if (isSupabaseEnabled && authLoading) {
    return (
      <div className="min-h-screen blueprint-grid flex items-center justify-center font-mono-tech text-[12px] text-[var(--ink-primary)]">
        INITIALIZING DRAFTING SHEET...
      </div>
    );
  }

  if (isSupabaseEnabled && !session) {
    return <AuthScreen />;
  }

  return (
    <div className="min-h-screen blueprint-grid flex flex-col">
      <TopBar
        activePhase={phaseFilter}
        onSelectPhase={handleSelectPhaseFromTopBar}
        activeView={activeView}
        onSelectView={handleSelectView}
        todayHeaderLabel={schedule.todayHeaderLabel}
        totalXp={expedition.totalXp}
        sfxEnabled={sfxEnabled}
        onToggleSfx={toggleSfx}
        theme={theme}
        onChangeTheme={setTheme}
        canInstall={canInstall}
        onInstall={promptInstall}
        onOpenBackup={() => setBackupOpen(true)}
        syncStatus={syncStatus}
        isSignedIn={Boolean(session)}
        isSupabaseEnabled={isSupabaseEnabled}
        onSignOut={signOut}
      />

      <main className="flex-1 w-full max-w-[1480px] mx-auto px-4 md:px-6 pt-4 md:py-5 pb-24 md:pb-5">
        <div className="grid grid-cols-1 lg:grid-cols-[72fr_28fr] gap-4 md:gap-5 items-start">
          {/* Main Left Canvas (~72% desktop, full width mobile) */}
          <div className="flex flex-col gap-4 min-w-0">
            <div className={mobileTab === 'ascent' ? 'flex flex-col gap-4' : 'hidden md:block'}>
              <MountainBlueprint
                elevationPercent={schedule.elevationPercent}
                completedVideos={schedule.completedVideoCount}
                totalVideos={schedule.totalVideoCount}
                completedUnits={schedule.completedTotalUnits}
                totalUnits={schedule.totalAscentUnits}
                activeMilestone={activeMilestone}
                expedition={expedition}
                expeditionLog={expeditionLog}
                theme={theme}
              />
              {mobileTab === 'ascent' && (
                <div className="md:hidden">
                  <ActivityTelemetry progress={progress} todayStr={todayStr} />
                </div>
              )}
            </div>

            {activeView === 'today' && (
              <div className={mobileTab === 'ascent' ? 'hidden md:flex md:flex-col md:gap-4' : 'flex flex-col gap-4'}>
                <TodayView
                  schedule={schedule}
                  progress={progress}
                  isTodayGoalLocked={isTodayGoalLocked}
                  lastStamp={lastStamp}
                  pushedBonusItems={pushedBonusItems}
                  nextBonusCandidate={nextBonusCandidate}
                  focusTimer={focusTimer}
                  linkableTasks={linkableTasks}
                  todayFocusMinutes={todayFocusMinutes}
                  todayFocusSessions={todayFocusSessions}
                  onPullNextBonusTask={handlePullNextBonusTask}
                  onToggleComplete={toggleComplete}
                  onToggleRevision={toggleRevision}
                  onToggleSkipToday={toggleSkipToday}
                  onOpenEarlierChecklist={handleOpenEarlierChecklist}
                />
                <div className="hidden md:block">
                  <ActivityTelemetry progress={progress} todayStr={todayStr} />
                </div>
              </div>
            )}

            {activeView === 'roadmap' && (
              <div className={mobileTab === 'ascent' ? 'hidden md:flex md:flex-col md:gap-4' : 'flex flex-col gap-4'}>
                <RoadmapView
                  curriculum={curriculum}
                  schedule={schedule}
                  progress={progress}
                  phaseFilter={phaseFilter}
                  onChangePhaseFilter={setPhaseFilter}
                  subView={roadmapSubView}
                  onChangeSubView={setRoadmapSubView}
                  onToggleComplete={toggleComplete}
                  onMarkManyComplete={markManyComplete}
                  onToggleRevision={toggleRevision}
                />
                <ActivityTelemetry progress={progress} todayStr={todayStr} />
              </div>
            )}

            {activeView === 'revision' && (
              <div className={mobileTab === 'ascent' ? 'hidden md:block' : 'block'}>
                <RevisionView
                  curriculum={curriculum}
                  schedule={schedule}
                  progress={progress}
                  comebackCount={expedition.comebackCount}
                  onToggleComplete={toggleComplete}
                  onToggleRevision={toggleRevision}
                />
              </div>
            )}
          </div>

          {/* Right Technical Spec Sidebar (~28% desktop, Ascent tab on mobile) */}
          <div
            className={`${
              mobileTab === 'ascent' ? 'block' : 'hidden md:block'
            } lg:sticky lg:top-4`}
          >
            <SpecSidebar
              schedule={schedule}
              expedition={expedition}
              isTodayGoalLocked={isTodayGoalLocked}
              activeView={activeView}
              onSelectView={handleSelectView}
              dailyLoad={progress.daily_load}
              onChangeDailyLoad={setDailyLoad}
              onToggleSkipToday={toggleSkipToday}
              sfxEnabled={sfxEnabled}
              onToggleSfx={toggleSfx}
              theme={theme}
              onChangeTheme={setTheme}
              onOpenBackup={() => setBackupOpen(true)}
              isSignedIn={Boolean(session)}
              isSupabaseEnabled={isSupabaseEnabled}
              onSignOut={signOut}
              focusTimer={focusTimer}
              linkableTasks={linkableTasks}
              todayFocusMinutes={todayFocusMinutes}
              todayFocusSessions={todayFocusSessions}
            />
          </div>
        </div>
      </main>

      <MobileBottomNav
        activeTab={mobileTab}
        onSelectTab={handleSelectMobileTab}
        elevationPercent={schedule.elevationPercent}
        revisionCount={progress.revision_ids.length}
      />

      {backupOpen && (
        <JsonBackupModal
          progress={progress}
          onImport={importProgress}
          onClose={() => setBackupOpen(false)}
        />
      )}
    </div>
  );
}

export default App;

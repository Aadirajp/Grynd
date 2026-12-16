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
import { TopBar } from './components/TopBar';
import { MobileBottomNav } from './components/MobileBottomNav';
import { MountainBlueprint } from './components/MountainBlueprint';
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
    importProgress,
    signOut,
  } = useGryndStore();

  const { canInstall, promptInstall } = useInstallPrompt();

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
      <div className="min-h-screen blueprint-grid flex items-center justify-center font-mono-tech text-[12px] text-[#332722]">
        INITIALIZING DRAFTING SHEET...
      </div>

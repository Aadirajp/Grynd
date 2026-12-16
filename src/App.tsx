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

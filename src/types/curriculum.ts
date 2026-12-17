export type PhaseId = 'basics' | 'foundations' | 'advanced';

export type MilestoneKey =
  | 'WARMUP'
  | 'ARRAYS'
  | 'STRINGS'
  | 'HASHING'
  | 'RECURSION'
  | 'LINKED LISTS'
  | 'TREES'
  | 'GRAPHS';

export type Difficulty = 'Easy' | 'Medium' | 'Hard';

export type PracticePlatform = 'leetcode' | 'gfg';

export interface PracticeLink {
  platform: PracticePlatform;
  number?: string;
  title: string;
  slug: string;
  url: string;
  difficulty: Difficulty;
}

export interface CurriculumVideo {
  id: string;
  index: number;
  title: string;
  youtubeUrl: string;
  leetcodeUrl: string;
  questionTitle: string;
  durationSeconds: number;
  durationFormatted: string;
  topic: string;
  milestone: MilestoneKey;
  phase: PhaseId;
  kind: 'problem' | 'concept';
  practiceLink: PracticeLink | null;
}

export interface DrillItem {
  id: string;
  title: string;
  description: string;
  youtubeUrl: string;
  leetcodeUrl: string;
  questionTitle: string;
}

export interface SupplementaryVideo {
  id: string;
  title: string;
  youtubeUrl: string;
  durationSeconds: number;
  durationFormatted: string;
}

export interface CustomDaySpec {
  id: string;
  dayNumber: number;
  title: string;
  subtitle: string;
  topic: string;
  milestone: MilestoneKey;
  phase: PhaseId;
  video: SupplementaryVideo;
  drills: DrillItem[];
}

export interface OopPitStopSpec {
  id: string;
  title: string;
  subtitle: string;
  topic: string;
  milestone: MilestoneKey;
  phase: PhaseId;
  insertBeforeVideoIndex: number;
  video: SupplementaryVideo;
  checklist: DrillItem[];
}

export interface CurriculumData {
  playlistTitle: string;
  playlistUrl: string;
  sheryiansPlaylistUrl: string;
  generatedAt: string;
  totalVideos: number;
  totalDurationSeconds: number;
  warmupDays: CustomDaySpec[];
  oopPitStop: OopPitStopSpec;
  videos: CurriculumVideo[];
}

export type DailyLoad = 2 | 3 | 4;
export type ViewMode = 'today' | 'roadmap' | 'revision';
export type MobileTab = 'today' | 'ascent' | 'roadmap' | 'revision';
export type SyncStatus = 'SYNCED' | 'SAVING...' | 'OFFLINE' | 'LOCAL';

export interface FocusDayLog {
  minutes: number;
  sessions: number;
}

export interface UserProgressState {
  completed_ids: string[];
  completed_dates: Record<string, string>; // { [itemId]: 'YYYY-MM-DD' } in IST
  focus_logs: Record<string, FocusDayLog>; // { ['YYYY-MM-DD']: { minutes, sessions } } in IST
  revision_ids: string[];
  skipped_dates: string[];
  daily_load: DailyLoad;
  start_date: string; // YYYY-MM-DD
}

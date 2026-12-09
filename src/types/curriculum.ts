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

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


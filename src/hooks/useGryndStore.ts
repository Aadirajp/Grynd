import { useCallback, useEffect, useRef, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import type { DailyLoad, SyncStatus, UserProgressState } from '../types/curriculum';
import {
  DEFAULT_START_DATE,
  getISTDateString,
  getMsUntilNextISTMidnight,
} from '../lib/scheduler';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { playCheckpointSeal, playSoloLock, playTickStamp } from '../lib/sfx';

const LOCAL_STORAGE_PREFIX = 'grynd:progress:v1';
const PENDING_SYNC_PREFIX = 'grynd:pending_sync:v1';
const SFX_STORAGE_KEY = 'grynd:sfx:v1';
const META_STORAGE_PREFIX = 'grynd:meta:v1';

interface LocalGamificationMeta {
  comebackIds: string[];
  bonusVideoIds: string[];
  pushedTodayDate: string;
  pushedTodayIds: string[];
  log: string[];
}

export interface StampToast {
  seq: number;
  label: string;
  detail: string;
  tone: 'ink' | 'ochre' | 'espresso';
}

function getStorageKey(userId?: string | null): string {
  return userId ? `${LOCAL_STORAGE_PREFIX}:${userId}` : `${LOCAL_STORAGE_PREFIX}:local`;
}

function getPendingKey(userId?: string | null): string {
  return userId ? `${PENDING_SYNC_PREFIX}:${userId}` : `${PENDING_SYNC_PREFIX}:local`;
}

function getMetaKey(userId?: string | null): string {
  return userId ? `${META_STORAGE_PREFIX}:${userId}` : `${META_STORAGE_PREFIX}:local`;
}

function setPendingFlag(pending: boolean, userId?: string | null): void {
  try {
    if (pending) {
      localStorage.setItem(getPendingKey(userId), '1');
    } else {
      localStorage.removeItem(getPendingKey(userId));
    }
  } catch {
    // Ignore
  }
}

function hasPendingFlag(userId?: string | null): boolean {
  try {
    return localStorage.getItem(getPendingKey(userId)) === '1';
  } catch {
    return false;
  }
}

export function getDefaultProgress(): UserProgressState {
  return {
    completed_ids: [],
    revision_ids: [],
    skipped_dates: [],
    daily_load: 3,
    start_date: DEFAULT_START_DATE,
  };
}

function sanitizeProgress(raw: Partial<UserProgressState> | null | undefined): UserProgressState {
  const def = getDefaultProgress();
  if (!raw || typeof raw !== 'object') return def;
  const load = raw.daily_load === 2 || raw.daily_load === 3 || raw.daily_load === 4 ? raw.daily_load : 3;
  return {
    completed_ids: Array.isArray(raw.completed_ids) ? Array.from(new Set(raw.completed_ids.map(String))) : [],
    revision_ids: Array.isArray(raw.revision_ids) ? Array.from(new Set(raw.revision_ids.map(String))) : [],
    skipped_dates: Array.isArray(raw.skipped_dates) ? Array.from(new Set(raw.skipped_dates.map(String))) : [],
    daily_load: load,
    start_date:
      typeof raw.start_date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.start_date)
        ? raw.start_date
        : DEFAULT_START_DATE,
  };
}

function loadLocalProgress(userId?: string | null): UserProgressState {
  try {
    const raw = localStorage.getItem(getStorageKey(userId));
    if (!raw) return getDefaultProgress();
    return sanitizeProgress(JSON.parse(raw) as Partial<UserProgressState>);
  } catch {
    return getDefaultProgress();
  }
}

function saveLocalProgress(state: UserProgressState, userId?: string | null): void {
  try {
    localStorage.setItem(getStorageKey(userId), JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

function loadLocalMeta(userId?: string | null): LocalGamificationMeta {
  const today = getISTDateString();
  try {
    const raw = localStorage.getItem(getMetaKey(userId));
    if (!raw) {
      return {
        comebackIds: [],
        bonusVideoIds: [],
        pushedTodayDate: today,
        pushedTodayIds: [],
        log: [],
      };
    }
    const parsed = JSON.parse(raw) as Partial<LocalGamificationMeta>;
    const sameDay = parsed.pushedTodayDate === today;
    return {
      comebackIds: Array.isArray(parsed.comebackIds) ? Array.from(new Set(parsed.comebackIds.map(String))) : [],
      bonusVideoIds: Array.isArray(parsed.bonusVideoIds) ? Array.from(new Set(parsed.bonusVideoIds.map(String))) : [],
      pushedTodayDate: today,
      pushedTodayIds: sameDay && Array.isArray(parsed.pushedTodayIds) ? Array.from(new Set(parsed.pushedTodayIds.map(String))) : [],
      log: Array.isArray(parsed.log) ? parsed.log.slice(0, 12).map(String) : [],
    };
  } catch {
    return {
      comebackIds: [],
      bonusVideoIds: [],
      pushedTodayDate: today,
      pushedTodayIds: [],

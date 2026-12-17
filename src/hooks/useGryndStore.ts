import { useCallback, useEffect, useRef, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import type { DailyLoad, FocusDayLog, SyncStatus, UserProgressState } from '../types/curriculum';
import {
  DEFAULT_START_DATE,
  getISTDateString,
  getMsUntilNextISTMidnight,
} from '../lib/scheduler';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  playCheckpointSeal,
  playFocusCompleteChime,
  playSoloLock,
  playTickStamp,
} from '../lib/sfx';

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
    completed_dates: {},
    focus_logs: {},
    revision_ids: [],
    skipped_dates: [],
    daily_load: 3,
    start_date: DEFAULT_START_DATE,
  };
}

function sanitizeCompletedDates(
  rawDates: unknown,
  completedSet: Set<string>
): Record<string, string> {
  if (!rawDates || typeof rawDates !== 'object' || Array.isArray(rawDates)) {
    return {};
  }
  const clean: Record<string, string> = {};
  for (const [k, v] of Object.entries(rawDates as Record<string, unknown>)) {
    if (completedSet.has(k) && typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)) {
      clean[k] = v;
    }
  }
  return clean;
}

function sanitizeFocusLogs(rawLogs: unknown): Record<string, FocusDayLog> {
  if (!rawLogs || typeof rawLogs !== 'object' || Array.isArray(rawLogs)) {
    return {};
  }
  const clean: Record<string, FocusDayLog> = {};
  for (const [dateStr, val] of Object.entries(rawLogs as Record<string, unknown>)) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr) || !val || typeof val !== 'object') {
      continue;
    }
    const obj = val as Partial<FocusDayLog>;
    const minutes = Math.max(0, Math.round(Number(obj.minutes) || 0));
    const sessions = Math.max(0, Math.round(Number(obj.sessions) || 0));
    if (minutes > 0 || sessions > 0) {
      clean[dateStr] = { minutes, sessions };
    }
  }
  return clean;
}

function sanitizeProgress(raw: Partial<UserProgressState> | null | undefined): UserProgressState {
  const def = getDefaultProgress();
  if (!raw || typeof raw !== 'object') return def;
  const load = raw.daily_load === 2 || raw.daily_load === 3 || raw.daily_load === 4 ? raw.daily_load : 3;
  const completedIds = Array.isArray(raw.completed_ids)
    ? Array.from(new Set(raw.completed_ids.map(String)))
    : [];
  const completedSet = new Set(completedIds);
  return {
    completed_ids: completedIds,
    completed_dates: sanitizeCompletedDates(raw.completed_dates, completedSet),
    focus_logs: sanitizeFocusLogs(raw.focus_logs),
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
      log: [],
    };
  }
}

function saveLocalMeta(meta: LocalGamificationMeta, userId?: string | null): void {
  try {
    localStorage.setItem(getMetaKey(userId), JSON.stringify(meta));
  } catch {
    // Ignore storage quota errors
  }
}

function loadSfxEnabled(): boolean {
  try {
    const raw = localStorage.getItem(SFX_STORAGE_KEY);
    return raw === null ? true : raw === 'true';
  } catch {
    return true;
  }
}

export interface GryndStore {
  progress: UserProgressState;
  todayStr: string;
  hydrated: boolean;
  syncStatus: SyncStatus;
  session: Session | null;
  authLoading: boolean;
  isSupabaseEnabled: boolean;
  sfxEnabled: boolean;
  comebackIds: string[];
  bonusVideoIds: string[];
  pushedTodayIds: string[];
  expeditionLog: string[];
  lastStamp: StampToast | null;
  toggleSfx: () => void;
  emitStamp: (label: string, detail: string, tone?: 'ink' | 'ochre' | 'espresso', playCheckpoint?: boolean) => void;
  pullNextBonusTask: (id: string, title: string) => void;
  toggleComplete: (id: string, isBonus?: boolean) => void;
  markManyComplete: (ids: string[]) => void;
  toggleRevision: (id: string) => void;
  setDailyLoad: (load: DailyLoad) => void;
  toggleSkipToday: () => void;
  recordSkippedDates: (dates: string[]) => void;
  logFocusSession: (minutes: number, linkedTaskTitle?: string | null) => void;
  importProgress: (raw: unknown) => boolean;
  signOut: () => Promise<void>;
}

export function useGryndStore(): GryndStore {
  const [session, setSession] = useState<Session | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(isSupabaseConfigured);
  const [hydrated, setHydrated] = useState<boolean>(!isSupabaseConfigured);
  const [progress, setProgress] = useState<UserProgressState>(() => loadLocalProgress(null));
  const [meta, setMeta] = useState<LocalGamificationMeta>(() => loadLocalMeta(null));
  const [sfxEnabled, setSfxEnabled] = useState<boolean>(() => loadSfxEnabled());
  const [lastStamp, setLastStamp] = useState<StampToast | null>(null);
  const [todayStr, setTodayStr] = useState<string>(() => getISTDateString());
  const [syncStatus, setSyncStatus] = useState<SyncStatus>(
    isSupabaseConfigured ? 'SYNCED' : 'LOCAL'
  );

  const userId = session?.user?.id ?? null;
  const syncTimerRef = useRef<number | null>(null);
  const lastLocalWriteAtRef = useRef<number>(0);
  const stampSeqRef = useRef<number>(0);
  const stampClearTimerRef = useRef<number | null>(null);

  const emitStamp = useCallback(
    (
      label: string,
      detail: string,
      tone: 'ink' | 'ochre' | 'espresso' = 'ink',
      playCheckpoint = false
    ) => {
      stampSeqRef.current += 1;
      const seq = stampSeqRef.current;
      setLastStamp({ seq, label, detail, tone });
      if (stampClearTimerRef.current) {
        window.clearTimeout(stampClearTimerRef.current);
      }
      stampClearTimerRef.current = window.setTimeout(() => {
        setLastStamp((curr) => (curr?.seq === seq ? null : curr));
      }, 4000);
      if (playCheckpoint) {
        playCheckpointSeal(sfxEnabled);
      }
      setMeta((prev) => {
        const entry = `${label} — ${detail}`;
        const next: LocalGamificationMeta = {
          ...prev,
          log: [entry, ...prev.log.filter((x) => x !== entry)].slice(0, 8),
        };
        saveLocalMeta(next, userId);
        return next;
      });
    },
    [sfxEnabled, userId]
  );

  const toggleSfx = useCallback(() => {
    setSfxEnabled((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(SFX_STORAGE_KEY, String(next));
      } catch {
        // Ignore
      }
      if (next) playTickStamp(true);
      return next;
    });
  }, []);

  // Live IST date listener
  useEffect(() => {
    const refreshISTDate = () => {
      const next = getISTDateString();
      setTodayStr((prev) => (prev === next ? prev : next));
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        refreshISTDate();
      }
    };

    window.addEventListener('focus', refreshISTDate);
    document.addEventListener('visibilitychange', handleVisibility);

    let midnightTimer: number;
    const scheduleMidnightRollover = () => {
      const delay = getMsUntilNextISTMidnight();
      midnightTimer = window.setTimeout(() => {
        refreshISTDate();
        scheduleMidnightRollover();
      }, delay);
    };
    scheduleMidnightRollover();

    return () => {
      window.removeEventListener('focus', refreshISTDate);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.clearTimeout(midnightTimer);
    };
  }, []);

  // Listen to Supabase auth state if configured
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setAuthLoading(false);
      setHydrated(true);
      return;
    }

    let mounted = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setSession(data.session ?? null);
      setAuthLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!mounted) return;
      setSession(nextSession);
      setAuthLoading(false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const pushToCloud = useCallback(
    async (state: UserProgressState, targetUserId: string): Promise<boolean> => {
      if (!supabase || (typeof navigator !== 'undefined' && !navigator.onLine)) {
        setPendingFlag(true, targetUserId);
        setSyncStatus('OFFLINE');
        return false;
      }

      try {
        lastLocalWriteAtRef.current = Date.now();
        let { error } = await supabase.from('user_progress').upsert({
          user_id: targetUserId,
          completed_ids: state.completed_ids,
          completed_dates: state.completed_dates,
          focus_logs: state.focus_logs,
          revision_ids: state.revision_ids,
          skipped_dates: state.skipped_dates,
          daily_load: state.daily_load,
          start_date: state.start_date,
        });

        // Graceful fallback if optional JSONB columns haven't been added via schema migration yet
        if (
          error &&
          (error.message?.includes('completed_dates') || error.message?.includes('focus_logs'))
        ) {
          const payload: Record<string, unknown> = {
            user_id: targetUserId,
            completed_ids: state.completed_ids,
            revision_ids: state.revision_ids,
            skipped_dates: state.skipped_dates,
            daily_load: state.daily_load,
            start_date: state.start_date,
          };
          if (!error.message.includes('completed_dates')) {
            payload.completed_dates = state.completed_dates;
          }
          if (!error.message.includes('focus_logs')) {
            payload.focus_logs = state.focus_logs;
          }
          const fallback = await supabase.from('user_progress').upsert(payload);
          error = fallback.error;

          if (
            error &&
            (error.message?.includes('completed_dates') || error.message?.includes('focus_logs'))
          ) {
            const baseFallback = await supabase.from('user_progress').upsert({
              user_id: targetUserId,
              completed_ids: state.completed_ids,
              revision_ids: state.revision_ids,
              skipped_dates: state.skipped_dates,
              daily_load: state.daily_load,
              start_date: state.start_date,
            });
            error = baseFallback.error;
          }
        }

        if (error) {
          setPendingFlag(true, targetUserId);
          setSyncStatus('OFFLINE');
          return false;
        }
        setPendingFlag(false, targetUserId);
        setSyncStatus('SYNCED');
        return true;
      } catch {
        setPendingFlag(true, targetUserId);
        setSyncStatus('OFFLINE');
        return false;
      }
    },
    []
  );

  // Hydrate progress from Supabase + flush offline queue + subscribe to Supabase Realtime
  useEffect(() => {
    setMeta(loadLocalMeta(userId));
    if (!isSupabaseConfigured || !supabase || !userId) {
      setProgress(loadLocalProgress(null));
      setSyncStatus(isSupabaseConfigured ? 'OFFLINE' : 'LOCAL');
      setHydrated(!isSupabaseConfigured);
      return;
    }

    let cancelled = false;
    setHydrated(false);
    const localSnapshot = loadLocalProgress(userId);
    const hadQueuedOfflineEdits = hasPendingFlag(userId);
    setProgress(localSnapshot);
    setSyncStatus('SAVING...');

    (async () => {
      try {
        if (hadQueuedOfflineEdits) {
          const flushed = await pushToCloud(localSnapshot, userId);
          if (!cancelled) {
            setSyncStatus(flushed ? 'SYNCED' : 'OFFLINE');
            setHydrated(true);
          }
          return;
        }

        let { data, error } = await supabase
          .from('user_progress')
          .select('completed_ids, completed_dates, focus_logs, revision_ids, skipped_dates, daily_load, start_date')
          .eq('user_id', userId)
          .maybeSingle();

        if (
          error &&
          (error.message?.includes('completed_dates') || error.message?.includes('focus_logs'))
        ) {
          const fallback = await supabase
            .from('user_progress')
            .select('completed_ids, revision_ids, skipped_dates, daily_load, start_date')
            .eq('user_id', userId)
            .maybeSingle();
          data = fallback.data
            ? {
                ...fallback.data,
                completed_dates: localSnapshot.completed_dates,
                focus_logs: localSnapshot.focus_logs,
              }
            : null;
          error = fallback.error;
        }

        if (cancelled) return;
        if (error) {
          setSyncStatus('OFFLINE');
          setHydrated(true);
          return;
        }

        if (data) {
          const rawCloud = data as Partial<UserProgressState>;
          const mergedRaw: Partial<UserProgressState> = {
            ...rawCloud,
            completed_dates:
              rawCloud.completed_dates && typeof rawCloud.completed_dates === 'object'
                ? rawCloud.completed_dates
                : localSnapshot.completed_dates,
            focus_logs:
              rawCloud.focus_logs && typeof rawCloud.focus_logs === 'object'
                ? rawCloud.focus_logs
                : localSnapshot.focus_logs,
          };
          const cloud = sanitizeProgress(mergedRaw);
          setProgress(cloud);
          saveLocalProgress(cloud, userId);
          setSyncStatus('SYNCED');
          setHydrated(true);
        } else {
          const baseLocal = loadLocalProgress(null);
          const initial =
            localSnapshot.completed_ids.length > 0
              ? localSnapshot
              : baseLocal.completed_ids.length > 0
              ? baseLocal
              : getDefaultProgress();
          await pushToCloud(initial, userId);
          if (!cancelled) {
            setProgress(initial);
            saveLocalProgress(initial, userId);
            setHydrated(true);
          }
        }
      } catch {
        if (!cancelled) {
          setSyncStatus('OFFLINE');
          setHydrated(true);
        }
      }
    })();

    // Supabase Realtime subscription for instant Phone <-> Laptop cross-device sync
    const channel = supabase
      .channel(`user_progress:${userId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'user_progress',
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          if (cancelled) return;
          // Ignore immediate echoes from this tab's own write or pending offline queue
          if (
            Date.now() - lastLocalWriteAtRef.current < 1200 ||
            syncTimerRef.current !== null ||
            hasPendingFlag(userId)
          ) {
            return;
          }
          const incoming = payload.new as Partial<UserProgressState> | undefined;
          if (!incoming || !Array.isArray(incoming.completed_ids)) return;
          const fallbackLocal = loadLocalProgress(userId);
          const next = sanitizeProgress({
            ...incoming,
            completed_dates:
              incoming.completed_dates && typeof incoming.completed_dates === 'object'
                ? incoming.completed_dates
                : fallbackLocal.completed_dates,
            focus_logs:
              incoming.focus_logs && typeof incoming.focus_logs === 'object'
                ? incoming.focus_logs
                : fallbackLocal.focus_logs,
          });
          setProgress(next);
          saveLocalProgress(next, userId);
          setSyncStatus('SYNCED');
        }
      )
      .subscribe();

    return () => {
      cancelled = true;
      void supabase?.removeChannel(channel);
    };
  }, [userId, pushToCloud]);

  const persistProgress = useCallback(
    (updater: (prev: UserProgressState) => UserProgressState) => {
      setProgress((prev) => {
        const next = sanitizeProgress(updater(prev));
        saveLocalProgress(next, userId);

        if (isSupabaseConfigured && supabase && userId) {
          setPendingFlag(true, userId);
          setSyncStatus(
            typeof navigator !== 'undefined' && !navigator.onLine
              ? 'OFFLINE'
              : 'SAVING...'
          );
          if (syncTimerRef.current) {
            window.clearTimeout(syncTimerRef.current);
          }
          syncTimerRef.current = window.setTimeout(() => {
            syncTimerRef.current = null;
            void pushToCloud(next, userId);
          }, 250);
        } else {
          setSyncStatus('LOCAL');
        }
        return next;
      });
    },
    [userId, pushToCloud]
  );

  // Flush queued local edits immediately when connectivity returns
  useEffect(() => {
    const handleOffline = () => setSyncStatus((s) => (s === 'LOCAL' ? 'LOCAL' : 'OFFLINE'));
    const handleOnline = () => {
      if (isSupabaseConfigured && supabase && userId) {
        const snapshot = loadLocalProgress(userId);
        void pushToCloud(snapshot, userId);
      }
    };
    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);
    return () => {
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
    };
  }, [userId, pushToCloud]);

  const pullNextBonusTask = useCallback(
    (id: string, title: string) => {
      playTickStamp(sfxEnabled);
      setMeta((prev) => {
        const sameDay = prev.pushedTodayDate === todayStr;
        const baseIds = sameDay ? prev.pushedTodayIds : [];
        const next: LocalGamificationMeta = {
          ...prev,
          pushedTodayDate: todayStr,
          pushedTodayIds: Array.from(new Set([...baseIds, id])),
        };
        saveLocalMeta(next, userId);
        return next;
      });
      emitStamp('BONUS PUSH PULLED', `${title} (+75 BONUS XP READY)`, 'ochre');
    },
    [sfxEnabled, todayStr, userId, emitStamp]
  );

  const toggleComplete = useCallback(
    (id: string, isBonus = false) => {
      const wasCompleted = progress.completed_ids.includes(id);
      const isPushedBonus =
        isBonus ||
        (meta.pushedTodayDate === todayStr && meta.pushedTodayIds.includes(id));

      if (!wasCompleted) {
        playTickStamp(sfxEnabled);
        if (isPushedBonus) {
          setMeta((prev) => {
            const next: LocalGamificationMeta = {
              ...prev,
              bonusVideoIds: Array.from(new Set([...prev.bonusVideoIds, id])),
            };
            saveLocalMeta(next, userId);
            return next;
          });
          emitStamp('BONUS ASCENT', '+75 BONUS XP // EST. FINISH PULLED CLOSER', 'ochre', true);
        } else {
          emitStamp('UNIT STAMPED', '+25 XP // ELEVATION UP', 'ink');
        }
      }

      persistProgress((prev) => {
        const exists = prev.completed_ids.includes(id);
        const nextDates = { ...prev.completed_dates };
        if (exists) {
          delete nextDates[id];
        } else {
          nextDates[id] = todayStr;
        }
        return {
          ...prev,
          completed_ids: exists
            ? prev.completed_ids.filter((x) => x !== id)
            : [...prev.completed_ids, id],
          completed_dates: nextDates,
        };
      });
    },
    [
      progress.completed_ids,
      meta.pushedTodayDate,
      meta.pushedTodayIds,
      todayStr,
      sfxEnabled,
      emitStamp,
      persistProgress,
      userId,
    ]
  );

  const markManyComplete = useCallback(
    (ids: string[]) => {
      if (ids.length === 0) return;
      playCheckpointSeal(sfxEnabled);
      emitStamp('CATCH-UP LOCKED', `${ids.length} UNITS RECORDED`, 'espresso');
      persistProgress((prev) => {
        const nextDates = { ...prev.completed_dates };
        for (const id of ids) {
          if (!nextDates[id]) {
            nextDates[id] = todayStr;
          }
        }
        return {
          ...prev,
          completed_ids: Array.from(new Set([...prev.completed_ids, ...ids])),
          completed_dates: nextDates,
        };
      });
    },
    [sfxEnabled, todayStr, emitStamp, persistProgress]
  );

  const toggleRevision = useCallback(
    (id: string) => {
      const currentlyNeedsRevision = progress.revision_ids.includes(id);
      if (currentlyNeedsRevision) {
        playSoloLock(sfxEnabled);
        setMeta((prev) => {
          const next: LocalGamificationMeta = {
            ...prev,
            comebackIds: Array.from(new Set([...prev.comebackIds, id])),
          };
          saveLocalMeta(next, userId);
          return next;
        });
        emitStamp('REVISED & LOCKED', '+35 XP // COMEBACK +1', 'ochre');
      } else {
        playTickStamp(sfxEnabled);
        emitStamp('STAGED FOR REVISION', '+15 XP NOW // DAY 6 QUEUE', 'ink');
      }

      persistProgress((prev) => {
        const exists = prev.revision_ids.includes(id);
        return {
          ...prev,
          revision_ids: exists
            ? prev.revision_ids.filter((x) => x !== id)
            : [...prev.revision_ids, id],
        };
      });
    },
    [progress.revision_ids, sfxEnabled, emitStamp, persistProgress, userId]
  );

  const setDailyLoad = useCallback(
    (load: DailyLoad) => {
      playTickStamp(sfxEnabled);
      persistProgress((prev) => ({
        ...prev,
        daily_load: load,
      }));
    },
    [sfxEnabled, persistProgress]
  );

  const toggleSkipToday = useCallback(() => {
    const today = getISTDateString();
    playTickStamp(sfxEnabled);
    persistProgress((prev) => {
      const exists = prev.skipped_dates.includes(today);
      return {
        ...prev,
        skipped_dates: exists
          ? prev.skipped_dates.filter((d) => d !== today)
          : [...prev.skipped_dates, today],
      };
    });
  }, [sfxEnabled, persistProgress]);

  const recordSkippedDates = useCallback(
    (dates: string[]) => {
      if (dates.length === 0) return;
      persistProgress((prev) => {
        const existing = new Set(prev.skipped_dates);
        const missing = dates.filter((d) => !existing.has(d));
        if (missing.length === 0) return prev;
        return {
          ...prev,
          skipped_dates: [...prev.skipped_dates, ...missing].sort(),
        };
      });
    },
    [persistProgress]
  );

  const logFocusSession = useCallback(
    (minutes: number, linkedTaskTitle?: string | null) => {
      const mins = Math.max(1, Math.round(minutes));
      const logDate = getISTDateString();
      playFocusCompleteChime(sfxEnabled);
      const taskNote = linkedTaskTitle ? ` · ${linkedTaskTitle}` : '';
      emitStamp('SESSION LOGGED', `+${mins}m FOCUS · +25 XP${taskNote}`, 'ochre');

      persistProgress((prev) => {
        const current = prev.focus_logs?.[logDate] ?? { minutes: 0, sessions: 0 };
        return {
          ...prev,
          focus_logs: {
            ...(prev.focus_logs ?? {}),
            [logDate]: {
              minutes: current.minutes + mins,
              sessions: current.sessions + 1,
            },
          },
        };
      });
    },
    [sfxEnabled, emitStamp, persistProgress]
  );

  const importProgress = useCallback(
    (raw: unknown): boolean => {
      if (!raw || typeof raw !== 'object') return false;
      const candidate = raw as Partial<UserProgressState>;
      if (!Array.isArray(candidate.completed_ids)) return false;
      playCheckpointSeal(sfxEnabled);
      emitStamp('JSON IMPORTED', 'PROGRESS RESTORED', 'espresso');
      persistProgress(() => sanitizeProgress(candidate));
      return true;
    },
    [sfxEnabled, emitStamp, persistProgress]
  );

  const signOut = useCallback(async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
  }, []);

  return {
    progress,
    todayStr,
    hydrated,
    syncStatus,
    session,
    authLoading,
    isSupabaseEnabled: isSupabaseConfigured,
    sfxEnabled,
    comebackIds: meta.comebackIds,
    bonusVideoIds: meta.bonusVideoIds,
    pushedTodayIds: meta.pushedTodayDate === todayStr ? meta.pushedTodayIds : [],
    expeditionLog: meta.log,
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
  };
}

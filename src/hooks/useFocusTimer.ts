import { useCallback, useEffect, useRef, useState } from 'react';

export type TimerPreset = 'pomodoro' | 'deep' | 'custom' | 'stopwatch';
export type TimerPhase = 'focus' | 'break';
export type TimerStatus = 'idle' | 'running' | 'paused';

export interface LinkableTaskOption {
  id: string;
  label: string;
}

interface PersistedTimerState {
  preset: TimerPreset;
  phase: TimerPhase;
  customMinutes: number;
  status: TimerStatus;
  startedAt: number | null;
  targetEndAt: number | null;
  accumulatedMs: number;
  remainingMsAtPause: number;
  linkedTaskId: string | null;
  linkedTaskTitle: string | null;
}

const TIMER_STORAGE_KEY = 'grynd:focus_timer:v1';

function getDurationMs(preset: TimerPreset, phase: TimerPhase, customMinutes: number): number {
  if (preset === 'stopwatch') return 0;
  if (phase === 'break') {
    return (preset === 'deep' ? 10 : 5) * 60_000;
  }
  if (preset === 'deep') return 50 * 60_000;
  if (preset === 'custom') return Math.max(1, Math.min(180, customMinutes)) * 60_000;
  return 25 * 60_000;
}

function getDefaultTimerState(): PersistedTimerState {
  const dur = getDurationMs('pomodoro', 'focus', 45);
  return {
    preset: 'pomodoro',
    phase: 'focus',
    customMinutes: 45,
    status: 'idle',
    startedAt: null,
    targetEndAt: null,
    accumulatedMs: 0,
    remainingMsAtPause: dur,
    linkedTaskId: null,
    linkedTaskTitle: null,
  };
}

function loadTimerState(): PersistedTimerState {
  const def = getDefaultTimerState();
  try {
    const raw = localStorage.getItem(TIMER_STORAGE_KEY);
    if (!raw) return def;
    const p = JSON.parse(raw) as Partial<PersistedTimerState>;
    const preset: TimerPreset =
      p.preset === 'pomodoro' || p.preset === 'deep' || p.preset === 'custom' || p.preset === 'stopwatch'
        ? p.preset
        : 'pomodoro';
    const phase: TimerPhase = p.phase === 'break' ? 'break' : 'focus';
    const customMinutes =
      typeof p.customMinutes === 'number' && p.customMinutes >= 1 && p.customMinutes <= 180
        ? Math.round(p.customMinutes)
        : 45;
    const status: TimerStatus =
      p.status === 'running' || p.status === 'paused' ? p.status : 'idle';
    const dur = getDurationMs(preset, phase, customMinutes);

    return {
      preset,
      phase,
      customMinutes,
      status,
      startedAt: typeof p.startedAt === 'number' ? p.startedAt : null,
      targetEndAt: typeof p.targetEndAt === 'number' ? p.targetEndAt : null,
      accumulatedMs: typeof p.accumulatedMs === 'number' ? Math.max(0, p.accumulatedMs) : 0,
      remainingMsAtPause:
        typeof p.remainingMsAtPause === 'number' ? Math.max(0, p.remainingMsAtPause) : dur,
      linkedTaskId: typeof p.linkedTaskId === 'string' ? p.linkedTaskId : null,
      linkedTaskTitle: typeof p.linkedTaskTitle === 'string' ? p.linkedTaskTitle : null,
    };
  } catch {
    return def;
  }
}

function saveTimerState(state: PersistedTimerState): void {
  try {
    localStorage.setItem(TIMER_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage errors
  }
}

export function formatTimerClock(ms: number): string {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export interface FocusTimerController {
  preset: TimerPreset;
  phase: TimerPhase;
  status: TimerStatus;
  customMinutes: number;
  displayClock: string;
  compactClock: string;
  elapsedMs: number;
  remainingMs: number;
  canLogEarly: boolean;
  linkedTaskId: string | null;
  linkedTaskTitle: string | null;
  setPreset: (preset: TimerPreset) => void;
  setCustomMinutes: (minutes: number) => void;
  setLinkedTask: (task: LinkableTaskOption | null) => void;
  startPause: () => void;
  reset: () => void;
  finishAndLogEarly: () => void;
  switchPhase: (phase: TimerPhase) => void;
}

export function useFocusTimer(
  onCompleteSession: (minutes: number, linkedTaskTitle?: string | null) => void
): FocusTimerController {
  const [state, setState] = useState<PersistedTimerState>(() => loadTimerState());
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const onCompleteRef = useRef(onCompleteSession);
  onCompleteRef.current = onCompleteSession;

  const completingTargetRef = useRef<number | null>(null);

  const updateAndPersist = useCallback(
    (updater: (prev: PersistedTimerState) => PersistedTimerState) => {
      setState((prev) => {
        const next = updater(prev);
        saveTimerState(next);
        return next;
      });
    },
    []
  );

  // Sync clock tick and visibility wake-ups using Date.now()
  useEffect(() => {
    const syncNow = () => setNowMs(Date.now());
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') syncNow();
    };

    window.addEventListener('focus', syncNow);
    document.addEventListener('visibilitychange', handleVisibility);

    let intervalId: number | null = null;
    if (state.status === 'running') {
      syncNow();
      intervalId = window.setInterval(syncNow, 250);
    }

    return () => {
      window.removeEventListener('focus', syncNow);
      document.removeEventListener('visibilitychange', handleVisibility);
      if (intervalId !== null) window.clearInterval(intervalId);
    };
  }, [state.status]);

  // Detect natural countdown completion (works cleanly across background tabs & reloads)
  useEffect(() => {
    if (
      state.status !== 'running' ||
      state.preset === 'stopwatch' ||
      state.targetEndAt === null
    ) {
      return;
    }

    if (nowMs >= state.targetEndAt && completingTargetRef.current !== state.targetEndAt) {
      completingTargetRef.current = state.targetEndAt;
      const durMs = getDurationMs(state.preset, state.phase, state.customMinutes);

      if (state.phase === 'focus') {
        const loggedMins = Math.max(1, Math.round(durMs / 60_000));
        const taskTitle = state.linkedTaskTitle;
        const breakDur = getDurationMs(state.preset, 'break', state.customMinutes);
        updateAndPersist((prev) => ({
          ...prev,
          phase: 'break',
          status: 'idle',
          startedAt: null,
          targetEndAt: null,
          accumulatedMs: 0,
          remainingMsAtPause: breakDur,
        }));
        onCompleteRef.current(loggedMins, taskTitle);
      } else {
        const focusDur = getDurationMs(state.preset, 'focus', state.customMinutes);
        updateAndPersist((prev) => ({
          ...prev,
          phase: 'focus',
          status: 'idle',
          startedAt: null,
          targetEndAt: null,
          accumulatedMs: 0,
          remainingMsAtPause: focusDur,
        }));
      }
    }
  }, [nowMs, state, updateAndPersist]);

  const durationMs = getDurationMs(state.preset, state.phase, state.customMinutes);

  let remainingMs = durationMs;
  let elapsedMs = state.accumulatedMs;

  if (state.preset === 'stopwatch') {
    if (state.status === 'running' && state.startedAt !== null) {
      elapsedMs = state.accumulatedMs + Math.max(0, nowMs - state.startedAt);
    } else if (state.status === 'paused') {
      elapsedMs = state.accumulatedMs;
    } else {
      elapsedMs = 0;
    }
    remainingMs = 0;
  } else {
    if (state.status === 'running' && state.targetEndAt !== null) {
      remainingMs = Math.max(0, state.targetEndAt - nowMs);
      elapsedMs = Math.max(0, durationMs - remainingMs);
    } else if (state.status === 'paused') {
      remainingMs = state.remainingMsAtPause;
      elapsedMs = Math.max(0, durationMs - remainingMs);
    } else {
      remainingMs = durationMs;
      elapsedMs = 0;
    }
  }

  const displayClock =
    state.preset === 'stopwatch'
      ? formatTimerClock(elapsedMs)
      : formatTimerClock(remainingMs);

  const startPause = useCallback(() => {
    const now = Date.now();
    setNowMs(now);
    updateAndPersist((prev) => {
      const dur = getDurationMs(prev.preset, prev.phase, prev.customMinutes);
      if (prev.status === 'running') {
        if (prev.preset === 'stopwatch') {
          const added = prev.startedAt !== null ? Math.max(0, now - prev.startedAt) : 0;
          return {
            ...prev,
            status: 'paused',
            startedAt: null,
            targetEndAt: null,
            accumulatedMs: prev.accumulatedMs + added,
          };
        }
        const rem =
          prev.targetEndAt !== null ? Math.max(0, prev.targetEndAt - now) : prev.remainingMsAtPause;
        return {
          ...prev,
          status: 'paused',
          startedAt: null,
          targetEndAt: null,
          remainingMsAtPause: rem,
        };
      }

      if (prev.preset === 'stopwatch') {
        return {
          ...prev,
          phase: 'focus',
          status: 'running',
          startedAt: now,
          targetEndAt: null,
        };
      }

      const rem = prev.status === 'paused' ? prev.remainingMsAtPause : dur;
      return {
        ...prev,
        status: 'running',
        startedAt: now,
        targetEndAt: now + rem,
      };
    });
  }, [updateAndPersist]);

  const reset = useCallback(() => {
    completingTargetRef.current = null;
    updateAndPersist((prev) => {
      const dur = getDurationMs(prev.preset, prev.phase, prev.customMinutes);
      return {
        ...prev,
        status: 'idle',
        startedAt: null,
        targetEndAt: null,
        accumulatedMs: 0,
        remainingMsAtPause: dur,
      };
    });
  }, [updateAndPersist]);

  const setPreset = useCallback(
    (nextPreset: TimerPreset) => {
      completingTargetRef.current = null;
      updateAndPersist((prev) => {
        const nextPhase: TimerPhase = nextPreset === 'stopwatch' ? 'focus' : prev.phase;
        const dur = getDurationMs(nextPreset, nextPhase, prev.customMinutes);
        return {
          ...prev,
          preset: nextPreset,
          phase: nextPhase,
          status: 'idle',
          startedAt: null,
          targetEndAt: null,
          accumulatedMs: 0,
          remainingMsAtPause: dur,
        };
      });
    },
    [updateAndPersist]
  );

  const setCustomMinutes = useCallback(
    (minutes: number) => {
      const clamped = Math.max(1, Math.min(180, Math.round(minutes) || 25));
      completingTargetRef.current = null;
      updateAndPersist((prev) => {
        const dur = getDurationMs('custom', prev.phase, clamped);
        return {
          ...prev,
          preset: 'custom',
          customMinutes: clamped,
          status: 'idle',
          startedAt: null,
          targetEndAt: null,
          accumulatedMs: 0,
          remainingMsAtPause: dur,
        };
      });
    },
    [updateAndPersist]
  );

  const switchPhase = useCallback(
    (nextPhase: TimerPhase) => {
      completingTargetRef.current = null;
      updateAndPersist((prev) => {
        const effectivePhase = prev.preset === 'stopwatch' ? 'focus' : nextPhase;
        const dur = getDurationMs(prev.preset, effectivePhase, prev.customMinutes);
        return {
          ...prev,
          phase: effectivePhase,
          status: 'idle',
          startedAt: null,
          targetEndAt: null,
          accumulatedMs: 0,
          remainingMsAtPause: dur,
        };
      });
    },
    [updateAndPersist]
  );

  const setLinkedTask = useCallback(
    (task: LinkableTaskOption | null) => {
      updateAndPersist((prev) => ({
        ...prev,
        linkedTaskId: task?.id ?? null,
        linkedTaskTitle: task?.label ?? null,
      }));
    },
    [updateAndPersist]
  );

  const finishAndLogEarly = useCallback(() => {
    const now = Date.now();
    const dur = getDurationMs(state.preset, state.phase, state.customMinutes);
    let currentElapsedMs = state.accumulatedMs;

    if (state.preset === 'stopwatch') {
      if (state.status === 'running' && state.startedAt !== null) {
        currentElapsedMs = state.accumulatedMs + Math.max(0, now - state.startedAt);
      }
    } else if (state.status === 'running' && state.targetEndAt !== null) {
      currentElapsedMs = Math.max(0, dur - Math.max(0, state.targetEndAt - now));
    } else if (state.status === 'paused') {
      currentElapsedMs = Math.max(0, dur - state.remainingMsAtPause);
    }

    if (currentElapsedMs <= 0 || state.phase === 'break') return;
    const mins = Math.max(1, Math.round(currentElapsedMs / 60_000));
    const taskTitle = state.linkedTaskTitle;

    completingTargetRef.current = null;
    updateAndPersist((prev) => ({
      ...prev,
      phase: 'focus',
      status: 'idle',
      startedAt: null,
      targetEndAt: null,
      accumulatedMs: 0,
      remainingMsAtPause: getDurationMs(prev.preset, 'focus', prev.customMinutes),
    }));

    onCompleteRef.current(mins, taskTitle);
  }, [state, updateAndPersist]);

  return {
    preset: state.preset,
    phase: state.phase,
    status: state.status,
    customMinutes: state.customMinutes,
    displayClock,
    compactClock: displayClock,
    elapsedMs,
    remainingMs,
    canLogEarly: state.status !== 'idle' && elapsedMs >= 1000 && state.phase === 'focus',
    linkedTaskId: state.linkedTaskId,
    linkedTaskTitle: state.linkedTaskTitle,
    setPreset,
    setCustomMinutes,
    setLinkedTask,
    startPause,
    reset,
    finishAndLogEarly,
    switchPhase,
  };
}

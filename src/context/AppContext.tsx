import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActiveWorkoutState,
  AppTab,
  RestTimerState,
  Routine,
  UserProfile,
  Workout,
  WorkoutExercise,
} from '../types';
import { createSeedWorkouts, DEFAULT_PROFILE, DEFAULT_ROUTINES } from '../data/seedData';
import { idbGet, idbSet } from '../lib/storage';
import { uid } from '../lib/units';
import { sortWorkoutsDesc } from '../lib/analytics';
import { workoutFingerprint } from '../lib/hevyCsv';

interface ToastMessage {
  id: string;
  text: string;
  type: 'success' | 'info' | 'error';
}

interface AppContextValue {
  loaded: boolean;
  tab: AppTab;
  setTab: (tab: AppTab) => void;
  selectedExercise: string | null;
  openExerciseAnalytics: (exerciseName: string) => void;
  clearSelectedExercise: () => void;

  workouts: Workout[];
  routines: Routine[];
  profile: UserProfile;
  activeWorkout: ActiveWorkoutState | null;
  restTimer: RestTimerState;
  toasts: ToastMessage[];

  notify: (text: string, type?: ToastMessage['type']) => void;
  updateProfile: (patch: Partial<UserProfile>) => void;

  // Workouts
  startEmptyWorkout: () => void;
  startRoutineWorkout: (routine: Routine) => void;
  updateActiveWorkout: (updater: (prev: ActiveWorkoutState) => ActiveWorkoutState) => void;
  finishActiveWorkout: () => Workout | null;
  discardActiveWorkout: () => void;
  deleteWorkout: (id: string) => void;
  importWorkouts: (incoming: Workout[], mode: 'merge' | 'replace') => { added: number; skipped: number };
  clearAllWorkouts: () => void;
  resetToSeedData: () => void;

  // Routines
  saveRoutine: (routine: Routine) => void;
  deleteRoutine: (id: string) => void;

  // Rest timer
  startRestTimer: (seconds: number, label?: string) => void;
  stopRestTimer: () => void;
  adjustRestTimer: (deltaSeconds: number) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function playBeep() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.36);
  } catch {
    // ignore audio block
  }
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [loaded, setLoaded] = useState(false);
  const [tab, setTab] = useState<AppTab>('dashboard');
  const [selectedExercise, setSelectedExercise] = useState<string | null>(null);

  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [routines, setRoutines] = useState<Routine[]>(DEFAULT_ROUTINES);
  const [profile, setProfile] = useState<UserProfile>(DEFAULT_PROFILE);
  const [activeWorkout, setActiveWorkout] = useState<ActiveWorkoutState | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const [restTimer, setRestTimer] = useState<RestTimerState>({
    running: false,
    remainingSeconds: 0,
    totalSeconds: 90,
    label: 'Rest',
  });
  const timerRef = useRef<number | null>(null);

  const notify = useCallback((text: string, type: ToastMessage['type'] = 'success') => {
    const id = uid('toast');
    setToasts((prev) => [...prev, { id, text, type }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  // Load persisted data once
  useEffect(() => {
    let active = true;
    async function hydrate() {
      const [storedWorkouts, storedRoutines, storedProfile, storedActive, initialized] = await Promise.all([
        idbGet<Workout[]>('workouts'),
        idbGet<Routine[]>('routines'),
        idbGet<UserProfile>('profile'),
        idbGet<ActiveWorkoutState | null>('activeWorkout'),
        idbGet<boolean>('initialized'),
      ]);
      if (!active) return;

      if (!initialized) {
        const seed = createSeedWorkouts();
        setWorkouts(seed);
        setRoutines(DEFAULT_ROUTINES);
        setProfile(DEFAULT_PROFILE);
        await Promise.all([
          idbSet('workouts', seed),
          idbSet('routines', DEFAULT_ROUTINES),
          idbSet('profile', DEFAULT_PROFILE),
          idbSet('initialized', true),
        ]);
      } else {
        setWorkouts(sortWorkoutsDesc(storedWorkouts ?? []));
        setRoutines(storedRoutines ?? DEFAULT_ROUTINES);
        setProfile(storedProfile ? { ...DEFAULT_PROFILE, ...storedProfile } : DEFAULT_PROFILE);
        setActiveWorkout(storedActive ?? null);
      }
      setLoaded(true);
    }
    hydrate();
    return () => {
      active = false;
    };
  }, []);

  // Persist changes
  useEffect(() => {
    if (!loaded) return;
    idbSet('workouts', workouts);
  }, [workouts, loaded]);

  useEffect(() => {
    if (!loaded) return;
    idbSet('routines', routines);
  }, [routines, loaded]);

  useEffect(() => {
    if (!loaded) return;
    idbSet('profile', profile);
  }, [profile, loaded]);

  useEffect(() => {
    if (!loaded) return;
    idbSet('activeWorkout', activeWorkout);
  }, [activeWorkout, loaded]);

  // Rest timer ticker
  useEffect(() => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (!restTimer.running) return;

    timerRef.current = window.setInterval(() => {
      setRestTimer((prev) => {
        if (!prev.running) return prev;
        if (prev.remainingSeconds <= 1) {
          playBeep();
          notify('Rest timer finished — ready for your next set!', 'info');
          return { ...prev, running: false, remainingSeconds: 0 };
        }
        return { ...prev, remainingSeconds: prev.remainingSeconds - 1 };
      });
    }, 1000);

    return () => {
      if (timerRef.current) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [restTimer.running, notify]);

  const startRestTimer = useCallback((seconds: number, label = 'Rest') => {
    const clean = Math.max(5, Math.round(seconds));
    setRestTimer({ running: true, remainingSeconds: clean, totalSeconds: clean, label });
  }, []);

  const stopRestTimer = useCallback(() => {
    setRestTimer((prev) => ({ ...prev, running: false, remainingSeconds: 0 }));
  }, []);

  const adjustRestTimer = useCallback((deltaSeconds: number) => {
    setRestTimer((prev) => {
      const next = Math.max(0, prev.remainingSeconds + deltaSeconds);
      return {
        ...prev,
        remainingSeconds: next,
        totalSeconds: Math.max(prev.totalSeconds, next),
        running: next > 0 ? prev.running : false,
      };
    });
  }, []);

  const updateProfile = useCallback((patch: Partial<UserProfile>) => {
    setProfile((prev) => ({ ...prev, ...patch }));
  }, []);

  const openExerciseAnalytics = useCallback((exerciseName: string) => {
    setSelectedExercise(exerciseName);
    setTab('exercises');
  }, []);

  const clearSelectedExercise = useCallback(() => {
    setSelectedExercise(null);
  }, []);

  const startEmptyWorkout = useCallback(() => {
    if (activeWorkout) {
      setTab('workout');
      return;
    }
    const hour = new Date().getHours();
    const label = hour < 12 ? 'Morning Workout' : hour < 17 ? 'Afternoon Workout' : 'Evening Workout';
    setActiveWorkout({
      id: uid('live'),
      title: label,
      startTime: new Date().toISOString(),
      description: '',
      exercises: [],
    });
    setTab('workout');
  }, [activeWorkout]);

  const startRoutineWorkout = useCallback(
    (routine: Routine) => {
      if (activeWorkout) {
        setTab('workout');
        notify('Finish or discard your active workout before starting a new routine.', 'info');
        return;
      }
      const exercises: WorkoutExercise[] = routine.exercises.map((re) => ({
        id: uid('ex'),
        name: re.name,
        supersetId: re.supersetId,
        notes: re.notes,
        restSeconds: re.restSeconds,
        sets: re.sets.map((s, idx) => ({
          id: uid('s'),
          setIndex: idx,
          setType: s.setType,
          weightLbs: s.targetWeightLbs,
          reps: s.targetReps,
          distanceMiles: null,
          durationSeconds: null,
          rpe: null,
          completed: false,
        })),
      }));

      setActiveWorkout({
        id: uid('live'),
        title: routine.name,
        startTime: new Date().toISOString(),
        description: routine.description,
        routineId: routine.id,
        exercises,
      });
      setTab('workout');
      notify(`Started "${routine.name}"`, 'success');
    },
    [activeWorkout, notify]
  );

  const updateActiveWorkout = useCallback((updater: (prev: ActiveWorkoutState) => ActiveWorkoutState) => {
    setActiveWorkout((prev) => (prev ? updater(prev) : prev));
  }, []);

  const finishActiveWorkout = useCallback((): Workout | null => {
    if (!activeWorkout) return null;
    const completedExercises: WorkoutExercise[] = activeWorkout.exercises
      .map((ex) => ({
        ...ex,
        sets: ex.sets
          .filter((s) => s.completed || (s.weightLbs !== null && s.reps !== null))
          .map((s, idx) => ({ ...s, completed: true, setIndex: idx })),
      }))
      .filter((ex) => ex.sets.length > 0);

    if (completedExercises.length === 0) {
      notify('Add and check off at least one set before finishing.', 'error');
      return null;
    }

    const finished: Workout = {
      id: uid('w'),
      title: activeWorkout.title.trim() || 'Workout',
      startTime: activeWorkout.startTime,
      endTime: new Date().toISOString(),
      description: activeWorkout.description.trim(),
      exercises: completedExercises,
      source: 'manual',
    };

    setWorkouts((prev) => sortWorkoutsDesc([finished, ...prev]));
    setActiveWorkout(null);
    stopRestTimer();
    setTab('history');
    notify(`Saved "${finished.title}"!`, 'success');
    return finished;
  }, [activeWorkout, notify, stopRestTimer]);

  const discardActiveWorkout = useCallback(() => {
    setActiveWorkout(null);
    stopRestTimer();
    setTab('dashboard');
    notify('Workout discarded.', 'info');
  }, [notify, stopRestTimer]);

  const deleteWorkout = useCallback(
    (id: string) => {
      setWorkouts((prev) => prev.filter((w) => w.id !== id));
      notify('Workout removed.', 'info');
    },
    [notify]
  );

  const importWorkouts = useCallback(
    (incoming: Workout[], mode: 'merge' | 'replace') => {
      if (mode === 'replace') {
        const sorted = sortWorkoutsDesc(incoming);
        setWorkouts(sorted);
        notify(`Imported ${sorted.length} workouts (replaced existing history).`, 'success');
        return { added: sorted.length, skipped: 0 };
      }

      const existingKeys = new Set(workouts.map(workoutFingerprint));
      const toAdd: Workout[] = [];
      let skipped = 0;

      for (const w of incoming) {
        const key = workoutFingerprint(w);
        if (existingKeys.has(key)) {
          skipped += 1;
        } else {
          existingKeys.add(key);
          toAdd.push(w);
        }
      }

      const merged = sortWorkoutsDesc([...toAdd, ...workouts]);
      setWorkouts(merged);
      notify(
        `Imported ${toAdd.length} new workout${toAdd.length === 1 ? '' : 's'}${skipped > 0 ? ` (${skipped} duplicates skipped)` : ''}.`,
        'success'
      );
      return { added: toAdd.length, skipped };
    },
    [workouts, notify]
  );

  const clearAllWorkouts = useCallback(() => {
    setWorkouts([]);
    notify('All workout history cleared.', 'info');
  }, [notify]);

  const resetToSeedData = useCallback(() => {
    const seed = createSeedWorkouts();
    setWorkouts(seed);
    setRoutines(DEFAULT_ROUTINES);
    notify('Loaded 10 weeks of sample workout history.', 'success');
  }, [notify]);

  const saveRoutine = useCallback(
    (routine: Routine) => {
      setRoutines((prev) => {
        const exists = prev.some((r) => r.id === routine.id);
        const updated = { ...routine, updatedAt: new Date().toISOString() };
        if (exists) return prev.map((r) => (r.id === routine.id ? updated : r));
        return [updated, ...prev];
      });
      notify(`Saved routine "${routine.name}".`, 'success');
    },
    [notify]
  );

  const deleteRoutine = useCallback(
    (id: string) => {
      setRoutines((prev) => prev.filter((r) => r.id !== id));
      notify('Routine deleted.', 'info');
    },
    [notify]
  );

  const value = useMemo<AppContextValue>(
    () => ({
      loaded,
      tab,
      setTab,
      selectedExercise,
      openExerciseAnalytics,
      clearSelectedExercise,
      workouts,
      routines,
      profile,
      activeWorkout,
      restTimer,
      toasts,
      notify,
      updateProfile,
      startEmptyWorkout,
      startRoutineWorkout,
      updateActiveWorkout,
      finishActiveWorkout,
      discardActiveWorkout,
      deleteWorkout,
      importWorkouts,
      clearAllWorkouts,
      resetToSeedData,
      saveRoutine,
      deleteRoutine,
      startRestTimer,
      stopRestTimer,
      adjustRestTimer,
    }),
    [
      loaded,
      tab,
      selectedExercise,
      openExerciseAnalytics,
      clearSelectedExercise,
      workouts,
      routines,
      profile,
      activeWorkout,
      restTimer,
      toasts,
      notify,
      updateProfile,
      startEmptyWorkout,
      startRoutineWorkout,
      updateActiveWorkout,
      finishActiveWorkout,
      discardActiveWorkout,
      deleteWorkout,
      importWorkouts,
      clearAllWorkouts,
      resetToSeedData,
      saveRoutine,
      deleteRoutine,
      startRestTimer,
      stopRestTimer,
      adjustRestTimer,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}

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
import {
  createSyncGist,
  DEFAULT_SYNC_CONFIG,
  detectDeviceLabel,
  findExistingSyncGist,
  GithubSyncConfig,
  mergeRoutines,
  mergeWorkouts,
  pullSyncPayload,
  pushSyncPayload,
  SyncPayload,
  verifyGithubToken,
} from '../lib/githubSync';

export type SyncStatus = 'disconnected' | 'idle' | 'syncing' | 'synced' | 'error';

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

  // Cloud Sync (GitHub Gist) & Full Backup
  syncConfig: GithubSyncConfig;
  syncStatus: SyncStatus;
  syncError: string | null;
  connectGithubSync: (token: string) => Promise<void>;
  disconnectGithubSync: () => void;
  setAutoSync: (enabled: boolean) => void;
  syncNow: () => Promise<void>;
  forcePushToGithub: () => Promise<void>;
  forcePullFromGithub: () => Promise<void>;
  exportBackupData: () => SyncPayload;
  importBackupData: (payload: SyncPayload) => void;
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

  const [syncConfig, setSyncConfig] = useState<GithubSyncConfig>(DEFAULT_SYNC_CONFIG);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('disconnected');
  const [syncError, setSyncError] = useState<string | null>(null);
  const [localDirtyAt, setLocalDirtyAt] = useState<number>(0);

  const syncBusyRef = useRef(false);
  const pushTimeoutRef = useRef<number | null>(null);
  const workoutsRef = useRef<Workout[]>(workouts);
  const routinesRef = useRef<Routine[]>(routines);
  const profileRef = useRef<UserProfile>(profile);
  const syncConfigRef = useRef<GithubSyncConfig>(syncConfig);

  useEffect(() => {
    workoutsRef.current = workouts;
  }, [workouts]);
  useEffect(() => {
    routinesRef.current = routines;
  }, [routines]);
  useEffect(() => {
    profileRef.current = profile;
  }, [profile]);
  useEffect(() => {
    syncConfigRef.current = syncConfig;
  }, [syncConfig]);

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
      const [storedWorkouts, storedRoutines, storedProfile, storedActive, storedSync, initialized] = await Promise.all([
        idbGet<Workout[]>('workouts'),
        idbGet<Routine[]>('routines'),
        idbGet<UserProfile>('profile'),
        idbGet<ActiveWorkoutState | null>('activeWorkout'),
        idbGet<GithubSyncConfig>('syncConfig'),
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

      if (storedSync && storedSync.token && storedSync.gistId) {
        const mergedSync = { ...DEFAULT_SYNC_CONFIG, ...storedSync };
        setSyncConfig(mergedSync);
        setSyncStatus('idle');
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

  useEffect(() => {
    if (!loaded) return;
    idbSet('syncConfig', syncConfig);
  }, [syncConfig, loaded]);

  const markDirty = useCallback(() => {
    setLocalDirtyAt(Date.now());
  }, []);

  const buildPayload = useCallback((): SyncPayload => {
    return {
      schemaVersion: 1,
      updatedAt: new Date().toISOString(),
      deviceLabel: detectDeviceLabel(),
      profile: profileRef.current,
      routines: routinesRef.current,
      workouts: workoutsRef.current,
    };
  }, []);

  const applyRemotePayload = useCallback((remote: SyncPayload) => {
    if (remote.profile) {
      setProfile({ ...DEFAULT_PROFILE, ...remote.profile });
    }
    if (Array.isArray(remote.routines)) {
      setRoutines(remote.routines);
    }
    setWorkouts(sortWorkoutsDesc(remote.workouts));
  }, []);

  const forcePushToGithub = useCallback(async () => {
    const cfg = syncConfigRef.current;
    if (!cfg.token || !cfg.gistId || syncBusyRef.current) return;
    syncBusyRef.current = true;
    setSyncStatus('syncing');
    setSyncError(null);
    try {
      const payload = buildPayload();
      await pushSyncPayload(cfg.token, cfg.gistId, payload);
      setSyncConfig((prev) => ({ ...prev, lastSyncedAt: payload.updatedAt }));
      setSyncStatus('synced');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sync push failed.';
      setSyncError(msg);
      setSyncStatus('error');
      notify(msg, 'error');
    } finally {
      syncBusyRef.current = false;
    }
  }, [buildPayload, notify]);

  const forcePullFromGithub = useCallback(async () => {
    const cfg = syncConfigRef.current;
    if (!cfg.token || !cfg.gistId || syncBusyRef.current) return;
    syncBusyRef.current = true;
    setSyncStatus('syncing');
    setSyncError(null);
    try {
      const remote = await pullSyncPayload(cfg.token, cfg.gistId);
      if (remote) {
        applyRemotePayload(remote);
        setSyncConfig((prev) => ({ ...prev, lastSyncedAt: remote.updatedAt }));
        notify(`Pulled ${remote.workouts.length} workouts from GitHub.`, 'success');
      } else {
        notify('Remote sync file was empty.', 'info');
      }
      setSyncStatus('synced');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sync pull failed.';
      setSyncError(msg);
      setSyncStatus('error');
      notify(msg, 'error');
    } finally {
      syncBusyRef.current = false;
    }
  }, [applyRemotePayload, notify]);

  const syncNow = useCallback(async () => {
    const cfg = syncConfigRef.current;
    if (!cfg.token || !cfg.gistId || syncBusyRef.current) return;
    syncBusyRef.current = true;
    setSyncStatus('syncing');
    setSyncError(null);
    try {
      const remote = await pullSyncPayload(cfg.token, cfg.gistId);
      const localWorkouts = workoutsRef.current;
      const localOnlySeed = localWorkouts.length === 0 || localWorkouts.every((w) => w.source === 'seed');
      const lastSyncMs = cfg.lastSyncedAt ? new Date(cfg.lastSyncedAt).getTime() : 0;
      const remoteMs = remote ? new Date(remote.updatedAt).getTime() : 0;

      if (!remote) {
        const payload = buildPayload();
        await pushSyncPayload(cfg.token, cfg.gistId, payload);
        setSyncConfig((prev) => ({ ...prev, lastSyncedAt: payload.updatedAt }));
      } else if (localOnlySeed && remote.workouts.length > 0) {
        applyRemotePayload(remote);
        setSyncConfig((prev) => ({ ...prev, lastSyncedAt: remote.updatedAt }));
      } else if (remoteMs > lastSyncMs && localDirtyAt <= lastSyncMs) {
        // Remote is newer and local has no unsynced edits — take remote (handles deletions cleanly!)
        applyRemotePayload(remote);
        setSyncConfig((prev) => ({ ...prev, lastSyncedAt: remote.updatedAt }));
      } else if (remoteMs > lastSyncMs && localDirtyAt > lastSyncMs) {
        // Both sides changed — merge cleanly so neither device loses data
        const mergedW = mergeWorkouts(localWorkouts, remote.workouts);
        const mergedR = mergeRoutines(routinesRef.current, remote.routines);
        const payload: SyncPayload = {
          schemaVersion: 1,
          updatedAt: new Date().toISOString(),
          deviceLabel: detectDeviceLabel(),
          profile: profileRef.current,
          routines: mergedR,
          workouts: mergedW,
        };
        setWorkouts(mergedW);
        setRoutines(mergedR);
        await pushSyncPayload(cfg.token, cfg.gistId, payload);
        setSyncConfig((prev) => ({ ...prev, lastSyncedAt: payload.updatedAt }));
      } else if (localDirtyAt > lastSyncMs) {
        const payload = buildPayload();
        await pushSyncPayload(cfg.token, cfg.gistId, payload);
        setSyncConfig((prev) => ({ ...prev, lastSyncedAt: payload.updatedAt }));
      }
      setSyncStatus('synced');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'GitHub sync failed.';
      setSyncError(msg);
      setSyncStatus('error');
    } finally {
      syncBusyRef.current = false;
    }
  }, [applyRemotePayload, buildPayload, localDirtyAt]);

  const connectGithubSync = useCallback(
    async (rawToken: string) => {
      const token = rawToken.trim();
      if (!token) {
        throw new Error('Please paste a GitHub Personal Access Token.');
      }
      setSyncStatus('syncing');
      setSyncError(null);
      try {
        const user = await verifyGithubToken(token);
        const existingGistId = await findExistingSyncGist(token);

        if (existingGistId) {
          const remote = await pullSyncPayload(token, existingGistId);
          const localWorkouts = workoutsRef.current;
          const localOnlySeed = localWorkouts.length === 0 || localWorkouts.every((w) => w.source === 'seed');

          if (remote && (localOnlySeed || remote.workouts.length > 0)) {
            if (localOnlySeed) {
              applyRemotePayload(remote);
              setSyncConfig({
                token,
                gistId: existingGistId,
                username: user.login,
                avatarUrl: user.avatar_url,
                autoSync: true,
                lastSyncedAt: remote.updatedAt,
              });
              setSyncStatus('synced');
              notify(`Connected @${user.login} and pulled ${remote.workouts.length} workouts!`, 'success');
            } else {
              const mergedW = mergeWorkouts(localWorkouts, remote.workouts);
              const mergedR = mergeRoutines(routinesRef.current, remote.routines);
              const payload: SyncPayload = {
                schemaVersion: 1,
                updatedAt: new Date().toISOString(),
                deviceLabel: detectDeviceLabel(),
                profile: profileRef.current,
                routines: mergedR,
                workouts: mergedW,
              };
              setWorkouts(mergedW);
              setRoutines(mergedR);
              await pushSyncPayload(token, existingGistId, payload);
              setSyncConfig({
                token,
                gistId: existingGistId,
                username: user.login,
                avatarUrl: user.avatar_url,
                autoSync: true,
                lastSyncedAt: payload.updatedAt,
              });
              setSyncStatus('synced');
              notify(`Connected @${user.login} and synced ${mergedW.length} workouts!`, 'success');
            }
          } else {
            const payload = buildPayload();
            await pushSyncPayload(token, existingGistId, payload);
            setSyncConfig({
              token,
              gistId: existingGistId,
              username: user.login,
              avatarUrl: user.avatar_url,
              autoSync: true,
              lastSyncedAt: payload.updatedAt,
            });
            setSyncStatus('synced');
            notify(`Connected @${user.login} to GitHub Cloud Sync!`, 'success');
          }
        } else {
          const payload = buildPayload();
          const newGistId = await createSyncGist(token, payload);
          setSyncConfig({
            token,
            gistId: newGistId,
            username: user.login,
            avatarUrl: user.avatar_url,
            autoSync: true,
            lastSyncedAt: payload.updatedAt,
          });
          setSyncStatus('synced');
          notify(`Created private GitHub sync for @${user.login}!`, 'success');
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Failed to connect GitHub Sync.';
        setSyncError(msg);
        setSyncStatus('error');
        throw err;
      }
    },
    [applyRemotePayload, buildPayload, notify]
  );

  const disconnectGithubSync = useCallback(() => {
    setSyncConfig(DEFAULT_SYNC_CONFIG);
    setSyncStatus('disconnected');
    setSyncError(null);
    notify('Disconnected GitHub Cloud Sync (your local data was kept).', 'info');
  }, [notify]);

  const setAutoSync = useCallback((enabled: boolean) => {
    setSyncConfig((prev) => ({ ...prev, autoSync: enabled }));
  }, []);

  // Auto-pull on initial load & whenever tab regains focus
  useEffect(() => {
    if (!loaded || !syncConfig.token || !syncConfig.gistId || !syncConfig.autoSync) return;
    syncNow();
    const onFocus = () => {
      if (document.visibilityState === 'visible') {
        syncNow();
      }
    };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onFocus);
    return () => {
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onFocus);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded, syncConfig.token, syncConfig.gistId, syncConfig.autoSync]);

  // Debounced auto-push whenever local data mutates
  useEffect(() => {
    if (!loaded || localDirtyAt === 0) return;
    if (!syncConfig.token || !syncConfig.gistId || !syncConfig.autoSync) return;
    if (pushTimeoutRef.current) window.clearTimeout(pushTimeoutRef.current);
    pushTimeoutRef.current = window.setTimeout(() => {
      forcePushToGithub();
    }, 1500);
    return () => {
      if (pushTimeoutRef.current) window.clearTimeout(pushTimeoutRef.current);
    };
  }, [localDirtyAt, loaded, syncConfig.token, syncConfig.gistId, syncConfig.autoSync, forcePushToGithub]);

  const exportBackupData = useCallback((): SyncPayload => buildPayload(), [buildPayload]);

  const importBackupData = useCallback(
    (payload: SyncPayload) => {
      applyRemotePayload(payload);
      markDirty();
      notify(`Restored ${payload.workouts.length} workouts from backup file!`, 'success');
    },
    [applyRemotePayload, markDirty, notify]
  );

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
    markDirty();
  }, [markDirty]);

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
    markDirty();
    setTab('history');
    notify(`Saved "${finished.title}"!`, 'success');
    return finished;
  }, [activeWorkout, notify, stopRestTimer, markDirty]);

  const discardActiveWorkout = useCallback(() => {
    setActiveWorkout(null);
    stopRestTimer();
    setTab('dashboard');
    notify('Workout discarded.', 'info');
  }, [notify, stopRestTimer]);

  const deleteWorkout = useCallback(
    (id: string) => {
      setWorkouts((prev) => prev.filter((w) => w.id !== id));
      markDirty();
      notify('Workout removed.', 'info');
    },
    [notify, markDirty]
  );

  const importWorkouts = useCallback(
    (incoming: Workout[], mode: 'merge' | 'replace') => {
      if (mode === 'replace') {
        const sorted = sortWorkoutsDesc(incoming);
        setWorkouts(sorted);
        markDirty();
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
      if (toAdd.length > 0) markDirty();
      notify(
        `Imported ${toAdd.length} new workout${toAdd.length === 1 ? '' : 's'}${skipped > 0 ? ` (${skipped} duplicates skipped)` : ''}.`,
        'success'
      );
      return { added: toAdd.length, skipped };
    },
    [workouts, notify, markDirty]
  );

  const clearAllWorkouts = useCallback(() => {
    setWorkouts([]);
    markDirty();
    notify('All workout history cleared.', 'info');
  }, [notify, markDirty]);

  const resetToSeedData = useCallback(() => {
    const seed = createSeedWorkouts();
    setWorkouts(seed);
    setRoutines(DEFAULT_ROUTINES);
    markDirty();
    notify('Loaded 10 weeks of sample workout history.', 'success');
  }, [notify, markDirty]);

  const saveRoutine = useCallback(
    (routine: Routine) => {
      setRoutines((prev) => {
        const exists = prev.some((r) => r.id === routine.id);
        const updated = { ...routine, updatedAt: new Date().toISOString() };
        if (exists) return prev.map((r) => (r.id === routine.id ? updated : r));
        return [updated, ...prev];
      });
      markDirty();
      notify(`Saved routine "${routine.name}".`, 'success');
    },
    [notify, markDirty]
  );

  const deleteRoutine = useCallback(
    (id: string) => {
      setRoutines((prev) => prev.filter((r) => r.id !== id));
      markDirty();
      notify('Routine deleted.', 'info');
    },
    [notify, markDirty]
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
      syncConfig,
      syncStatus,
      syncError,
      connectGithubSync,
      disconnectGithubSync,
      setAutoSync,
      syncNow,
      forcePushToGithub,
      forcePullFromGithub,
      exportBackupData,
      importBackupData,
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
      syncConfig,
      syncStatus,
      syncError,
      connectGithubSync,
      disconnectGithubSync,
      setAutoSync,
      syncNow,
      forcePushToGithub,
      forcePullFromGithub,
      exportBackupData,
      importBackupData,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}

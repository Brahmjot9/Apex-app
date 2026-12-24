import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Clock,
  Link2,
  Play,
  Plus,
  Timer,
  Trash2,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { MUSCLE_GROUP_MAP, resolveExerciseMeta } from '../data/exercises';
import { getAllUniqueExercises, getPreviousSetsForExercise, isWorkingSet, setVolumeLbs } from '../lib/analytics';
import { displayWeight, formatClock, formatVolume, formatWeight, toCanonicalLbs, uid } from '../lib/units';
import { SetType, WorkoutSet } from '../types';
import { ExercisePickerModal } from './ExercisePickerModal';

const SET_TYPE_ORDER: SetType[] = ['normal', 'warmup', 'dropset', 'failure'];

function setBadgeStyle(setType: SetType, idx: number, allSets: WorkoutSet[]): { label: string; cls: string } {
  if (setType === 'warmup') return { label: 'W', cls: 'bg-amber-500/20 text-amber-300 border-amber-500/30' };
  if (setType === 'dropset') return { label: 'D', cls: 'bg-violet-500/20 text-violet-300 border-violet-500/30' };
  if (setType === 'failure') return { label: 'F', cls: 'bg-rose-500/20 text-rose-300 border-rose-500/30' };
  const workingNum = allSets.slice(0, idx + 1).filter((s) => s.setType !== 'warmup').length;
  return { label: String(workingNum), cls: 'bg-slate-800 text-slate-200 border-slate-700' };
}

export function WorkoutLoggerView() {
  const {
    activeWorkout,
    workouts,
    routines,
    profile,
    restTimer,
    startEmptyWorkout,
    startRoutineWorkout,
    updateActiveWorkout,
    finishActiveWorkout,
    discardActiveWorkout,
    startRestTimer,
    stopRestTimer,
    adjustRestTimer,
    setTab,
  } = useApp();

  const [pickerOpen, setPickerOpen] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  const existingNames = useMemo(() => getAllUniqueExercises(workouts).map((e) => e.name), [workouts]);

  useEffect(() => {
    if (!activeWorkout) {
      setElapsedSec(0);
      return;
    }
    const update = () => {
      const diff = Math.max(0, Math.floor((Date.now() - new Date(activeWorkout.startTime).getTime()) / 1000));
      setElapsedSec(diff);
    };
    update();
    const id = window.setInterval(update, 1000);
    return () => window.clearInterval(id);
  }, [activeWorkout]);

  // Empty state when no live workout is active
  if (!activeWorkout) {
    return (
      <div className="animate-fade-in space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Start a Workout</h1>
          <p className="mt-1 text-sm text-slate-400">
            Hevy-style live logger with inline previous sets, supersets, PR tracking, and rest timer.
          </p>
        </div>

        <button
          onClick={startEmptyWorkout}
          className="card-surface card-surface-hover flex w-full items-center justify-between rounded-2xl border-blue-500/30 bg-gradient-to-r from-blue-600/20 to-indigo-600/10 p-6 text-left"
        >
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-600 text-white shadow-lg shadow-blue-600/30">
              <Plus className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">Start Empty Workout</h2>
              <p className="text-sm text-slate-400">Build your session on the fly as you train</p>
            </div>
          </div>
          <span className="hidden rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white sm:inline-flex">
            Begin →
          </span>
        </button>

        <div>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-400">Quick Start Routine</h2>
            <button
              onClick={() => setTab('routines')}
              className="text-xs font-medium text-blue-400 hover:text-blue-300"
            >
              Manage routines →
            </button>
          </div>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {routines.map((r) => (
              <div key={r.id} className="card-surface card-surface-hover flex flex-col justify-between rounded-2xl p-5">
                <div>
                  {r.folder && (
                    <span className="inline-block rounded-full bg-slate-800 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      {r.folder}
                    </span>
                  )}
                  <h3 className="mt-2 text-base font-bold text-white">{r.name}</h3>
                  <p className="mt-1 line-clamp-2 text-xs text-slate-400">{r.description}</p>
                  <ul className="mt-3 space-y-1 text-xs text-slate-300">
                    {r.exercises.slice(0, 4).map((ex) => (
                      <li key={ex.id} className="flex items-center justify-between gap-2">
                        <span className="truncate">{ex.name}</span>
                        <span className="shrink-0 font-mono text-[11px] text-slate-500">{ex.sets.length} sets</span>
                      </li>
                    ))}
                    {r.exercises.length > 4 && (
                      <li className="text-[11px] text-slate-500">+{r.exercises.length - 4} more exercises</li>
                    )}
                  </ul>
                </div>
                <button
                  onClick={() => startRoutineWorkout(r)}
                  className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600/90 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-500"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  Start Routine
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const totalVolumeLbs = activeWorkout.exercises.reduce(
    (sum, ex) => sum + ex.sets.reduce((sSum, s) => sSum + setVolumeLbs(s), 0),
    0
  );
  const completedSets = activeWorkout.exercises.reduce(
    (sum, ex) => sum + ex.sets.filter(isWorkingSet).length,
    0
  );

  const addExercise = (name: string) => {
    const prevSets = getPreviousSetsForExercise(workouts, name);
    const defaultSets: WorkoutSet[] =
      prevSets.length > 0
        ? prevSets.slice(0, 4).map((ps, idx) => ({
            id: uid('s'),
            setIndex: idx,
            setType: ps.setType,
            weightLbs: ps.weightLbs,
            reps: ps.reps,
            distanceMiles: null,
            durationSeconds: null,
            rpe: null,
            completed: false,
          }))
        : [
            {
              id: uid('s'),
              setIndex: 0,
              setType: 'normal',
              weightLbs: null,
              reps: 10,
              distanceMiles: null,
              durationSeconds: null,
              rpe: null,
              completed: false,
            },
            {
              id: uid('s'),
              setIndex: 1,
              setType: 'normal',
              weightLbs: null,
              reps: 10,
              distanceMiles: null,
              durationSeconds: null,
              rpe: null,
              completed: false,
            },
          ];

    updateActiveWorkout((prev) => ({
      ...prev,
      exercises: [
        ...prev.exercises,
        {
          id: uid('ex'),
          name,
          supersetId: null,
          notes: '',
          restSeconds: profile.defaultRestSeconds,
          sets: defaultSets,
        },
      ],
    }));
  };

  const updateSetField = (exId: string, setId: string, patch: Partial<WorkoutSet>, triggerRest?: number) => {
    updateActiveWorkout((prev) => ({
      ...prev,
      exercises: prev.exercises.map((ex) => {
        if (ex.id !== exId) return ex;
        return {
          ...ex,
          sets: ex.sets.map((s) => (s.id === setId ? { ...s, ...patch } : s)),
        };
      }),
    }));
    if (triggerRest && triggerRest > 0) {
      startRestTimer(triggerRest, 'Rest timer');
    }
  };

  const addSetToExercise = (exId: string) => {
    updateActiveWorkout((prev) => ({
      ...prev,
      exercises: prev.exercises.map((ex) => {
        if (ex.id !== exId) return ex;
        const last = ex.sets[ex.sets.length - 1];
        return {
          ...ex,
          sets: [
            ...ex.sets,
            {
              id: uid('s'),
              setIndex: ex.sets.length,
              setType: 'normal',
              weightLbs: last?.weightLbs ?? null,
              reps: last?.reps ?? 10,
              distanceMiles: null,
              durationSeconds: null,
              rpe: null,
              completed: false,
            },
          ],
        };
      }),
    }));
  };

  const removeSet = (exId: string, setId: string) => {
    updateActiveWorkout((prev) => ({
      ...prev,
      exercises: prev.exercises.map((ex) =>
        ex.id === exId ? { ...ex, sets: ex.sets.filter((s) => s.id !== setId) } : ex
      ),
    }));
  };

  const removeExercise = (exId: string) => {
    updateActiveWorkout((prev) => ({
      ...prev,
      exercises: prev.exercises.filter((ex) => ex.id !== exId),
    }));
  };

  const toggleSuperset = (exId: string) => {
    updateActiveWorkout((prev) => {
      const idx = prev.exercises.findIndex((e) => e.id === exId);
      if (idx === -1) return prev;
      const cur = prev.exercises[idx];
      if (cur.supersetId !== null) {
        return {
          ...prev,
          exercises: prev.exercises.map((e, i) => (i === idx ? { ...e, supersetId: null } : e)),
        };
      }
      // Link with previous exercise if available, otherwise next
      const neighbor = prev.exercises[idx - 1] ?? prev.exercises[idx + 1];
      const nextId =
        neighbor?.supersetId ??
        Math.max(0, ...prev.exercises.map((e) => e.supersetId ?? 0)) + 1;
      const neighborId = neighbor?.id;
      return {
        ...prev,
        exercises: prev.exercises.map((e) => {
          if (e.id === exId) return { ...e, supersetId: nextId };
          if (neighborId && e.id === neighborId && e.supersetId === null) {
            return { ...e, supersetId: nextId };
          }
          return e;
        }),
      };
    });
  };

  const timerPct =
    restTimer.totalSeconds > 0
      ? Math.max(0, Math.min(100, (restTimer.remainingSeconds / restTimer.totalSeconds) * 100))
      : 0;

  return (
    <div className="animate-fade-in pb-28">
      {/* Sticky live workout header */}
      <div className="card-surface sticky top-0 z-20 mb-5 rounded-2xl p-4 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <input
              type="text"
              value={activeWorkout.title}
              onChange={(e) => updateActiveWorkout((prev) => ({ ...prev, title: e.target.value }))}
              className="w-full bg-transparent text-lg font-bold text-white outline-none focus:text-blue-300"
              placeholder="Workout title"
            />
            <div className="mt-1 flex flex-wrap items-center gap-4 text-xs text-slate-400">
              <span className="inline-flex items-center gap-1.5 font-mono text-emerald-400">
                <Clock className="h-3.5 w-3.5" />
                {formatClock(elapsedSec)}
              </span>
              <span>
                Volume: <strong className="font-mono text-slate-200">{formatVolume(totalVolumeLbs, profile.weightUnit)}</strong>
              </span>
              <span>
                Working Sets: <strong className="font-mono text-slate-200">{completedSets}</strong>
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {confirmDiscard ? (
              <div className="flex items-center gap-1.5 rounded-xl bg-rose-500/15 px-2.5 py-1.5">
                <span className="text-xs font-medium text-rose-300">Discard?</span>
                <button
                  onClick={discardActiveWorkout}
                  className="rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-rose-500"
                >
                  Yes
                </button>
                <button
                  onClick={() => setConfirmDiscard(false)}
                  className="rounded-lg bg-slate-700 px-2.5 py-1 text-xs font-medium text-slate-200"
                >
                  No
                </button>
              </div>
            ) : (
              <button
                onClick={() => setConfirmDiscard(true)}
                className="rounded-xl border border-slate-700/70 px-3 py-2 text-xs font-medium text-slate-300 transition hover:border-rose-500/50 hover:text-rose-300"
              >
                Discard
              </button>
            )}
            <button
              onClick={finishActiveWorkout}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-emerald-600/20 transition hover:bg-emerald-500"
            >
              <Check className="h-4 w-4" />
              Finish
            </button>
          </div>
        </div>
        <input
          type="text"
          value={activeWorkout.description}
          onChange={(e) => updateActiveWorkout((prev) => ({ ...prev, description: e.target.value }))}
          placeholder="Add session notes (energy, sleep, pump, pain)..."
          className="mt-2.5 w-full rounded-lg bg-slate-900/60 px-3 py-1.5 text-xs text-slate-300 placeholder-slate-500 outline-none focus:ring-1 focus:ring-blue-500/50"
        />
      </div>

      {/* Exercise Cards */}
      <div className="space-y-4">
        {activeWorkout.exercises.length === 0 ? (
          <div className="card-surface flex flex-col items-center justify-center rounded-2xl border-dashed p-12 text-center">
            <p className="text-sm font-medium text-slate-300">No exercises added yet.</p>
            <p className="mt-1 text-xs text-slate-500">
              Add your first exercise below to start tracking sets, weight, reps, and PRs.
            </p>
            <button
              onClick={() => setPickerOpen(true)}
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-500"
            >
              <Plus className="h-4 w-4" />
              Add Exercise
            </button>
          </div>
        ) : (
          activeWorkout.exercises.map((ex) => {
            const meta = resolveExerciseMeta(ex.name);
            const mg = MUSCLE_GROUP_MAP[meta.muscleGroup];
            const prevSets = getPreviousSetsForExercise(workouts, ex.name);
            const restSec = ex.restSeconds ?? profile.defaultRestSeconds;

            return (
              <div
                key={ex.id}
                className={`card-surface rounded-2xl p-4 sm:p-5 ${
                  ex.supersetId !== null ? 'border-l-4 border-l-violet-500' : ''
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-bold text-blue-300">{ex.name}</h3>
                      <span
                        className="rounded-full px-2 py-0.5 text-[10px] font-semibold"
                        style={{ backgroundColor: `${mg.color}25`, color: mg.color }}
                      >
                        {mg.label}
                      </span>
                      {ex.supersetId !== null && (
                        <span className="rounded-full bg-violet-500/20 px-2 py-0.5 text-[10px] font-semibold text-violet-300">
                          Superset {String.fromCharCode(64 + ex.supersetId)}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => startRestTimer(restSec, ex.name)}
                      className="inline-flex items-center gap-1 rounded-lg bg-slate-800/80 px-2.5 py-1 text-xs font-medium text-slate-300 hover:bg-slate-700 hover:text-white"
                      title="Start rest timer"
                    >
                      <Timer className="h-3.5 w-3.5 text-blue-400" />
                      {restSec}s
                    </button>
                    <button
                      onClick={() => toggleSuperset(ex.id)}
                      className={`rounded-lg p-1.5 transition ${
                        ex.supersetId !== null
                          ? 'bg-violet-500/20 text-violet-300'
                          : 'bg-slate-800/80 text-slate-400 hover:text-white'
                      }`}
                      title="Toggle superset with adjacent exercise"
                    >
                      <Link2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => removeExercise(ex.id)}
                      className="rounded-lg bg-slate-800/80 p-1.5 text-slate-400 transition hover:bg-rose-500/20 hover:text-rose-300"
                      title="Remove exercise"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <input
                  type="text"
                  value={ex.notes}
                  onChange={(e) =>
                    updateActiveWorkout((prev) => ({
                      ...prev,
                      exercises: prev.exercises.map((item) =>
                        item.id === ex.id ? { ...item, notes: e.target.value } : item
                      ),
                    }))
                  }
                  placeholder="Exercise cues or notes..."
                  className="mt-2 w-full bg-transparent text-xs text-slate-400 placeholder-slate-600 outline-none focus:text-slate-200"
                />

                {/* Set headers */}
                <div className="mt-3 grid grid-cols-12 items-center gap-2 px-1 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  <div className="col-span-1 text-center">Set</div>
                  <div className="col-span-3">Prev</div>
                  <div className="col-span-2 text-center">{profile.weightUnit}</div>
                  <div className="col-span-2 text-center">Reps</div>
                  <div className="col-span-2 text-center">RPE</div>
                  <div className="col-span-2 text-center">Done</div>
                </div>

                <div className="space-y-1.5">
                  {ex.sets.map((s, idx) => {
                    const badge = setBadgeStyle(s.setType, idx, ex.sets);
                    const prev = prevSets[idx];
                    const dispW = displayWeight(s.weightLbs, profile.weightUnit);

                    return (
                      <div
                        key={s.id}
                        className={`grid grid-cols-12 items-center gap-2 rounded-xl px-1 py-1.5 transition ${
                          s.completed ? 'bg-emerald-500/10' : 'bg-slate-900/40'
                        }`}
                      >
                        <div className="col-span-1 flex justify-center">
                          <button
                            onClick={() => {
                              const nextType =
                                SET_TYPE_ORDER[(SET_TYPE_ORDER.indexOf(s.setType) + 1) % SET_TYPE_ORDER.length];
                              updateSetField(ex.id, s.id, { setType: nextType });
                            }}
                            title="Click to cycle set type (Normal / Warmup / Dropset / Failure)"
                            className={`flex h-7 w-7 items-center justify-center rounded-lg border text-xs font-bold transition ${badge.cls}`}
                          >
                            {badge.label}
                          </button>
                        </div>

                        <div className="col-span-3 min-w-0">
                          {prev ? (
                            <button
                              onClick={() =>
                                updateSetField(ex.id, s.id, {
                                  weightLbs: prev.weightLbs,
                                  reps: prev.reps,
                                })
                              }
                              className="truncate font-mono text-[11px] text-slate-400 hover:text-blue-300"
                              title="Click to copy previous set"
                            >
                              {formatWeight(prev.weightLbs, profile.weightUnit, false)} × {prev.reps ?? '-'}
                            </button>
                          ) : (
                            <span className="text-[11px] text-slate-600">—</span>
                          )}
                        </div>

                        <div className="col-span-2">
                          <input
                            type="number"
                            step="any"
                            value={dispW ?? ''}
                            onChange={(e) => {
                              const v = e.target.value === '' ? null : Number(e.target.value);
                              updateSetField(ex.id, s.id, { weightLbs: toCanonicalLbs(v, profile.weightUnit) });
                            }}
                            placeholder="0"
                            className="tabular-nums w-full rounded-lg border border-slate-700/60 bg-slate-950/70 py-1.5 text-center text-sm font-semibold text-white outline-none focus:border-blue-500"
                          />
                        </div>

                        <div className="col-span-2">
                          <input
                            type="number"
                            value={s.reps ?? ''}
                            onChange={(e) => {
                              const v = e.target.value === '' ? null : Math.max(0, Math.round(Number(e.target.value)));
                              updateSetField(ex.id, s.id, { reps: v });
                            }}
                            placeholder="0"
                            className="tabular-nums w-full rounded-lg border border-slate-700/60 bg-slate-950/70 py-1.5 text-center text-sm font-semibold text-white outline-none focus:border-blue-500"
                          />
                        </div>

                        <div className="col-span-2">
                          <input
                            type="number"
                            step="0.5"
                            min="1"
                            max="10"
                            value={s.rpe ?? ''}
                            onChange={(e) => {
                              const v = e.target.value === '' ? null : Math.min(10, Math.max(1, Number(e.target.value)));
                              updateSetField(ex.id, s.id, { rpe: v });
                            }}
                            placeholder="—"
                            className="tabular-nums w-full rounded-lg border border-slate-700/40 bg-slate-950/50 py-1.5 text-center text-xs text-slate-300 outline-none focus:border-blue-500"
                          />
                        </div>

                        <div className="col-span-2 flex items-center justify-center gap-1">
                          <button
                            onClick={() => {
                              const nextDone = !s.completed;
                              updateSetField(
                                ex.id,
                                s.id,
                                { completed: nextDone },
                                nextDone && s.setType !== 'warmup' ? restSec : undefined
                              );
                            }}
                            className={`flex h-7 w-7 items-center justify-center rounded-lg transition ${
                              s.completed
                                ? 'bg-emerald-500 text-white shadow-sm shadow-emerald-500/40'
                                : 'bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-white'
                            }`}
                            title="Mark set complete"
                          >
                            <Check className="h-4 w-4" />
                          </button>
                          {ex.sets.length > 1 && (
                            <button
                              onClick={() => removeSet(ex.id, s.id)}
                              className="rounded p-1 text-slate-600 transition hover:text-rose-400"
                              title="Delete set"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <button
                  onClick={() => addSetToExercise(ex.id)}
                  className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl bg-slate-800/70 py-2 text-xs font-semibold text-slate-200 transition hover:bg-slate-700"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Set
                </button>
              </div>
            );
          })
        )}

        <button
          onClick={() => setPickerOpen(true)}
          className="flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-blue-500/40 bg-blue-500/10 py-3.5 text-sm font-semibold text-blue-300 transition hover:bg-blue-500/20"
        >
          <Plus className="h-4 w-4" />
          Add Exercise
        </button>
      </div>

      {/* Floating Rest Timer Bar */}
      {(restTimer.running || restTimer.remainingSeconds > 0) && (
        <div className="fixed bottom-20 left-1/2 z-40 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 overflow-hidden rounded-2xl border border-blue-500/40 bg-slate-900/95 shadow-2xl backdrop-blur-lg lg:bottom-6">
          <div className="h-1 w-full bg-slate-800">
            <div
              className="h-full bg-blue-500 transition-all duration-1000 linear"
              style={{ width: `${timerPct}%` }}
            />
          </div>
          <div className="flex items-center justify-between gap-3 px-4 py-3">
            <div className="flex items-center gap-2.5">
              <Timer className="h-4 w-4 text-blue-400" />
              <div>
                <div className="font-mono text-lg font-bold leading-none text-white">
                  {formatClock(restTimer.remainingSeconds)}
                </div>
                <div className="mt-0.5 max-w-[140px] truncate text-[10px] text-slate-400">{restTimer.label}</div>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => adjustRestTimer(-15)}
                className="rounded-lg bg-slate-800 px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-700"
              >
                -15s
              </button>
              <button
                onClick={() => adjustRestTimer(15)}
                className="rounded-lg bg-slate-800 px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-700"
              >
                +15s
              </button>
              <button
                onClick={stopRestTimer}
                className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-500"
              >
                Skip
              </button>
            </div>
          </div>
        </div>
      )}

      <ExercisePickerModal
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        onSelect={addExercise}
        existingNames={existingNames}
      />
    </div>
  );
}

import { useMemo, useState } from 'react';
import { Copy, Edit3, Play, Plus, Trash2, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { MUSCLE_GROUP_MAP, resolveExerciseMeta } from '../data/exercises';
import { getAllUniqueExercises } from '../lib/analytics';
import { displayWeight, formatWeight, toCanonicalLbs, uid } from '../lib/units';
import { Routine, RoutineExercise } from '../types';
import { ExercisePickerModal } from './ExercisePickerModal';

export function RoutinesView() {
  const { routines, workouts, profile, startRoutineWorkout, saveRoutine, deleteRoutine } = useApp();
  const [editing, setEditing] = useState<Routine | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);

  const existingNames = useMemo(() => getAllUniqueExercises(workouts).map((e) => e.name), [workouts]);

  const startNewRoutine = () => {
    setEditing({
      id: uid('routine'),
      name: 'New Routine',
      description: '',
      folder: 'Custom',
      updatedAt: new Date().toISOString(),
      exercises: [],
    });
  };

  const duplicateRoutine = (r: Routine) => {
    saveRoutine({
      ...r,
      id: uid('routine'),
      name: `${r.name} (Copy)`,
      exercises: r.exercises.map((e) => ({ ...e, id: uid('re') })),
      updatedAt: new Date().toISOString(),
    });
  };

  const addExerciseToDraft = (name: string) => {
    if (!editing) return;
    const next: RoutineExercise = {
      id: uid('re'),
      name,
      supersetId: null,
      notes: '',
      restSeconds: profile.defaultRestSeconds,
      sets: [
        { setType: 'normal', targetWeightLbs: null, targetReps: 10 },
        { setType: 'normal', targetWeightLbs: null, targetReps: 10 },
        { setType: 'normal', targetWeightLbs: null, targetReps: 10 },
      ],
    };
    setEditing({ ...editing, exercises: [...editing.exercises, next] });
  };

  return (
    <div className="animate-fade-in space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Routines & Splits</h1>
          <p className="mt-1 text-sm text-slate-400">
            Build reusable Hevy-style workout templates and launch them with one tap.
          </p>
        </div>
        <button
          onClick={startNewRoutine}
          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-500"
        >
          <Plus className="h-4 w-4" />
          New Routine
        </button>
      </div>

      {/* Routine Editor Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="card-surface flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-700/50 px-5 py-4">
              <h2 className="text-base font-bold text-white">Edit Routine</h2>
              <button
                onClick={() => setEditing(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-5">
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="text-xs font-medium text-slate-400">Routine Name</label>
                  <input
                    type="text"
                    value={editing.name}
                    onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-700/70 bg-slate-900 px-3 py-2 text-sm text-white outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-400">Folder / Split</label>
                  <input
                    type="text"
                    value={editing.folder ?? ''}
                    onChange={(e) => setEditing({ ...editing, folder: e.target.value })}
                    placeholder="e.g. PPL, Upper/Lower"
                    className="mt-1 w-full rounded-xl border border-slate-700/70 bg-slate-900 px-3 py-2 text-sm text-white outline-none focus:border-blue-500"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-medium text-slate-400">Description</label>
                <input
                  type="text"
                  value={editing.description}
                  onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                  placeholder="Optional focus or progression notes..."
                  className="mt-1 w-full rounded-xl border border-slate-700/70 bg-slate-900 px-3 py-2 text-sm text-white outline-none focus:border-blue-500"
                />
              </div>

              <div className="space-y-3">
                {editing.exercises.map((ex, eIdx) => (
                  <div key={ex.id} className="rounded-xl border border-slate-800 bg-slate-900/60 p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-blue-300">{ex.name}</span>
                      <div className="flex items-center gap-2">
                        <label className="text-[11px] text-slate-400">Rest</label>
                        <input
                          type="number"
                          value={ex.restSeconds}
                          onChange={(e) => {
                            const sec = Math.max(15, Number(e.target.value) || 60);
                            setEditing({
                              ...editing,
                              exercises: editing.exercises.map((it, i) => (i === eIdx ? { ...it, restSeconds: sec } : it)),
                            });
                          }}
                          className="w-14 rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-center text-xs text-white"
                        />
                        <span className="text-[11px] text-slate-500">s</span>
                        <button
                          onClick={() =>
                            setEditing({
                              ...editing,
                              exercises: editing.exercises.filter((_, i) => i !== eIdx),
                            })
                          }
                          className="rounded p-1 text-slate-500 hover:text-rose-400"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    <div className="mt-2.5 space-y-1.5">
                      {ex.sets.map((s, sIdx) => (
                        <div key={sIdx} className="flex items-center gap-2">
                          <span className="w-6 text-center font-mono text-xs text-slate-400">{sIdx + 1}</span>
                          <select
                            value={s.setType}
                            onChange={(e) => {
                              const nextType = e.target.value as RoutineExercise['sets'][number]['setType'];
                              setEditing({
                                ...editing,
                                exercises: editing.exercises.map((it, i) =>
                                  i === eIdx
                                    ? {
                                        ...it,
                                        sets: it.sets.map((st, si) => (si === sIdx ? { ...st, setType: nextType } : st)),
                                      }
                                    : it
                                ),
                              });
                            }}
                            className="rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-200"
                          >
                            <option value="normal">Normal</option>
                            <option value="warmup">Warmup</option>
                            <option value="dropset">Dropset</option>
                            <option value="failure">Failure</option>
                          </select>
                          <input
                            type="number"
                            placeholder={profile.weightUnit}
                            value={displayWeight(s.targetWeightLbs, profile.weightUnit) ?? ''}
                            onChange={(e) => {
                              const v = e.target.value === '' ? null : Number(e.target.value);
                              setEditing({
                                ...editing,
                                exercises: editing.exercises.map((it, i) =>
                                  i === eIdx
                                    ? {
                                        ...it,
                                        sets: it.sets.map((st, si) =>
                                          si === sIdx ? { ...st, targetWeightLbs: toCanonicalLbs(v, profile.weightUnit) } : st
                                        ),
                                      }
                                    : it
                                ),
                              });
                            }}
                            className="w-20 rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-center text-xs text-white"
                          />
                          <span className="text-xs text-slate-500">×</span>
                          <input
                            type="number"
                            placeholder="reps"
                            value={s.targetReps ?? ''}
                            onChange={(e) => {
                              const v = e.target.value === '' ? null : Math.round(Number(e.target.value));
                              setEditing({
                                ...editing,
                                exercises: editing.exercises.map((it, i) =>
                                  i === eIdx
                                    ? {
                                        ...it,
                                        sets: it.sets.map((st, si) => (si === sIdx ? { ...st, targetReps: v } : st)),
                                      }
                                    : it
                                ),
                              });
                            }}
                            className="w-16 rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-center text-xs text-white"
                          />
                          {ex.sets.length > 1 && (
                            <button
                              onClick={() =>
                                setEditing({
                                  ...editing,
                                  exercises: editing.exercises.map((it, i) =>
                                    i === eIdx ? { ...it, sets: it.sets.filter((_, si) => si !== sIdx) } : it
                                  ),
                                })
                              }
                              className="text-slate-600 hover:text-rose-400"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      ))}
                      <button
                        onClick={() =>
                          setEditing({
                            ...editing,
                            exercises: editing.exercises.map((it, i) => {
                              if (i !== eIdx) return it;
                              const last = it.sets[it.sets.length - 1];
                              return {
                                ...it,
                                sets: [
                                  ...it.sets,
                                  {
                                    setType: 'normal',
                                    targetWeightLbs: last?.targetWeightLbs ?? null,
                                    targetReps: last?.targetReps ?? 10,
                                  },
                                ],
                              };
                            }),
                          })
                        }
                        className="mt-1 text-xs font-medium text-blue-400 hover:text-blue-300"
                      >
                        + Add target set
                      </button>
                    </div>
                  </div>
                ))}

                <button
                  onClick={() => setPickerOpen(true)}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-blue-500/40 bg-blue-500/10 py-3 text-sm font-semibold text-blue-300 hover:bg-blue-500/20"
                >
                  <Plus className="h-4 w-4" />
                  Add Exercise to Routine
                </button>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 border-t border-slate-700/50 px-5 py-4">
              <button
                onClick={() => setEditing(null)}
                className="rounded-xl px-4 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  if (!editing.name.trim()) return;
                  saveRoutine({ ...editing, name: editing.name.trim() });
                  setEditing(null);
                }}
                className="rounded-xl bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-500"
              >
                Save Routine
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Routine Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {routines.map((r) => {
          const totalSets = r.exercises.reduce((s, e) => s + e.sets.length, 0);
          return (
            <div key={r.id} className="card-surface card-surface-hover flex flex-col justify-between rounded-2xl p-5">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    {r.folder && (
                      <span className="rounded-full bg-slate-800 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                        {r.folder}
                      </span>
                    )}
                    <h3 className="mt-2 text-base font-bold text-white">{r.name}</h3>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => setEditing(r)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
                      title="Edit routine"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => duplicateRoutine(r)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
                      title="Duplicate routine"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => deleteRoutine(r.id)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/20 hover:text-rose-300"
                      title="Delete routine"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                {r.description && <p className="mt-1.5 text-xs text-slate-400">{r.description}</p>}

                <div className="mt-4 space-y-2 border-t border-slate-800/80 pt-3">
                  {r.exercises.map((ex) => {
                    const mg = MUSCLE_GROUP_MAP[resolveExerciseMeta(ex.name).muscleGroup];
                    const first = ex.sets[0];
                    return (
                      <div key={ex.id} className="flex items-center justify-between gap-2 text-xs">
                        <div className="flex min-w-0 items-center gap-2">
                          <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: mg.color }} />
                          <span className="truncate text-slate-200">{ex.name}</span>
                        </div>
                        <span className="shrink-0 font-mono text-[11px] text-slate-500">
                          {ex.sets.length}×{first?.targetReps ?? '?'}
                          {first?.targetWeightLbs ? ` · ${formatWeight(first.targetWeightLbs, profile.weightUnit, false)}` : ''}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between gap-3 border-t border-slate-800/70 pt-3.5">
                <span className="text-[11px] text-slate-500">
                  {r.exercises.length} exercises · {totalSets} sets
                </span>
                <button
                  onClick={() => startRoutineWorkout(r)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-blue-500"
                >
                  <Play className="h-3 w-3 fill-current" />
                  Start
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <ExercisePickerModal
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        onSelect={addExerciseToDraft}
        existingNames={existingNames}
      />
    </div>
  );
}

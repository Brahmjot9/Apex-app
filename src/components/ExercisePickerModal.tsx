import { useMemo, useState } from 'react';
import { Dumbbell, Plus, Search, X } from 'lucide-react';
import { EXERCISE_LIBRARY, MUSCLE_GROUPS, MUSCLE_GROUP_MAP, resolveExerciseMeta } from '../data/exercises';
import { MuscleGroup } from '../types';

interface ExercisePickerModalProps {
  open: boolean;
  onClose: () => void;
  onSelect: (exerciseName: string) => void;
  existingNames?: string[];
}

export function ExercisePickerModal({ open, onClose, onSelect, existingNames = [] }: ExercisePickerModalProps) {
  const [query, setQuery] = useState('');
  const [muscleFilter, setMuscleFilter] = useState<MuscleGroup | 'all'>('all');

  const allExercises = useMemo(() => {
    const knownLower = new Set(EXERCISE_LIBRARY.map((e) => e.name.toLowerCase()));
    const customs = existingNames
      .filter((name) => !knownLower.has(name.toLowerCase()))
      .map((name) => resolveExerciseMeta(name));
    return [...EXERCISE_LIBRARY, ...customs].sort((a, b) => a.name.localeCompare(b.name));
  }, [existingNames]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allExercises.filter((ex) => {
      if (muscleFilter !== 'all' && ex.muscleGroup !== muscleFilter) return false;
      if (!q) return true;
      return (
        ex.name.toLowerCase().includes(q) ||
        ex.equipment.toLowerCase().includes(q) ||
        ex.primaryMuscles.some((m) => m.toLowerCase().includes(q))
      );
    });
  }, [allExercises, query, muscleFilter]);

  if (!open) return null;

  const canCreateCustom =
    query.trim().length >= 2 &&
    !allExercises.some((e) => e.name.toLowerCase() === query.trim().toLowerCase());

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="card-surface flex max-h-[85vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-700/50 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-500/15 text-blue-400">
              <Dumbbell className="h-4 w-4" />
            </div>
            <h2 className="text-base font-semibold text-white">Add Exercise</h2>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-white"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-3 border-b border-slate-800/80 px-5 py-3.5">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search exercises (e.g. Bench Press, Cable, Quads)..."
              className="w-full rounded-xl border border-slate-700/70 bg-slate-900/90 py-2.5 pl-9 pr-3 text-sm text-white placeholder-slate-500 outline-none focus:border-blue-500"
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            <button
              onClick={() => setMuscleFilter('all')}
              className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                muscleFilter === 'all'
                  ? 'bg-blue-500 text-white'
                  : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700/80'
              }`}
            >
              All
            </button>
            {MUSCLE_GROUPS.map((mg) => (
              <button
                key={mg.id}
                onClick={() => setMuscleFilter(mg.id)}
                className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                  muscleFilter === mg.id
                    ? 'text-white'
                    : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700/80'
                }`}
                style={muscleFilter === mg.id ? { backgroundColor: mg.color } : undefined}
              >
                {mg.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-3 py-2">
          {canCreateCustom && (
            <button
              onClick={() => {
                onSelect(query.trim());
                setQuery('');
                onClose();
              }}
              className="mb-1 flex w-full items-center justify-between rounded-xl border border-dashed border-blue-500/40 bg-blue-500/10 px-3.5 py-3 text-left transition hover:bg-blue-500/20"
            >
              <div className="flex items-center gap-3">
                <Plus className="h-4 w-4 text-blue-400" />
                <div>
                  <div className="text-sm font-medium text-blue-200">Create "{query.trim()}"</div>
                  <div className="text-xs text-blue-300/70">Add as custom exercise</div>
                </div>
              </div>
              <span className="rounded-md bg-blue-500/20 px-2 py-0.5 text-[11px] font-medium text-blue-300">
                Custom
              </span>
            </button>
          )}

          {filtered.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-400">
              No matching exercises found. Type a name above to create a custom one.
            </div>
          ) : (
            <div className="space-y-0.5">
              {filtered.map((ex) => {
                const mg = MUSCLE_GROUP_MAP[ex.muscleGroup];
                return (
                  <button
                    key={ex.id + ex.name}
                    onClick={() => {
                      onSelect(ex.name);
                      setQuery('');
                      onClose();
                    }}
                    className="flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-left transition hover:bg-slate-800/80"
                  >
                    <div>
                      <div className="text-sm font-medium text-slate-100">{ex.name}</div>
                      <div className="text-xs text-slate-400">
                        {ex.primaryMuscles.join(', ')} · {ex.equipment}
                      </div>
                    </div>
                    <span
                      className="rounded-full px-2.5 py-0.5 text-[11px] font-medium text-white/95"
                      style={{ backgroundColor: `${mg.color}28`, color: mg.color }}
                    >
                      {mg.label}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

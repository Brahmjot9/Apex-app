import { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  BookmarkPlus,
  Calendar,
  ChevronDown,
  ChevronUp,
  Clock,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { MUSCLE_GROUP_MAP, resolveExerciseMeta } from '../data/exercises';
import {
  sortWorkoutsDesc,
  workoutDurationSeconds,
  workoutVolumeLbs,
  workoutWorkingSets,
} from '../lib/analytics';
import {
  estimate1RM,
  formatDuration,
  formatFullDate,
  formatVolume,
  formatWeight,
  uid,
} from '../lib/units';
import { Workout } from '../types';

export function HistoryView() {
  const { workouts, profile, deleteWorkout, saveRoutine, openExerciseAnalytics, setTab } = useApp();
  const [search, setSearch] = useState('');
  const [sourceFilter, setSourceFilter] = useState<'all' | 'hevy_csv' | 'manual' | 'seed'>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [visibleCount, setVisibleCount] = useState(25);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sortWorkoutsDesc(workouts).filter((w) => {
      if (sourceFilter !== 'all' && w.source !== sourceFilter) return false;
      if (!q) return true;
      return (
        w.title.toLowerCase().includes(q) ||
        w.description.toLowerCase().includes(q) ||
        w.exercises.some((e) => e.name.toLowerCase().includes(q))
      );
    });
  }, [workouts, search, sourceFilter]);

  const displayed = filtered.slice(0, visibleCount);

  const saveWorkoutAsRoutine = (w: Workout) => {
    saveRoutine({
      id: uid('routine'),
      name: w.title,
      description: w.description || `Saved from ${formatFullDate(w.startTime)}`,
      folder: 'From History',
      updatedAt: new Date().toISOString(),
      exercises: w.exercises.map((ex) => ({
        id: uid('re'),
        name: ex.name,
        supersetId: ex.supersetId,
        notes: ex.notes,
        restSeconds: profile.defaultRestSeconds,
        sets: ex.sets.map((s) => ({
          setType: s.setType,
          targetWeightLbs: s.weightLbs,
          targetReps: s.reps,
        })),
      })),
    });
  };

  return (
    <div className="animate-fade-in space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Workout History</h1>
          <p className="mt-1 text-sm text-slate-400">
            {filtered.length} session{filtered.length === 1 ? '' : 's'} · Click any workout to inspect sets, RPE, and e1RM
          </p>
        </div>
        <button
          onClick={() => setTab('import')}
          className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2 text-sm font-semibold text-emerald-300 transition hover:bg-emerald-500/20"
        >
          <Upload className="h-4 w-4" />
          Import Hevy CSV
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search workouts, exercises, or notes..."
            className="w-full rounded-xl border border-slate-700/70 bg-slate-900/90 py-2.5 pl-9 pr-3 text-sm text-white placeholder-slate-500 outline-none focus:border-blue-500"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'all', label: 'All' },
            { id: 'hevy_csv', label: 'Hevy CSV' },
            { id: 'manual', label: 'Logged' },
            { id: 'seed', label: 'Sample' },
          ].map((opt) => (
            <button
              key={opt.id}
              onClick={() => setSourceFilter(opt.id as typeof sourceFilter)}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                sourceFilter === opt.id
                  ? 'bg-blue-600 text-white'
                  : 'border border-slate-700/70 bg-slate-900/70 text-slate-300 hover:bg-slate-800'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Workout List */}
      {displayed.length === 0 ? (
        <div className="card-surface flex flex-col items-center justify-center rounded-2xl border-dashed p-12 text-center">
          <p className="text-sm font-medium text-slate-300">No workouts match your filter.</p>
          <p className="mt-1 text-xs text-slate-500">Try clearing the search or importing a Hevy CSV export.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {displayed.map((w) => {
            const expanded = expandedId === w.id;
            const vol = workoutVolumeLbs(w);
            const dur = workoutDurationSeconds(w);
            const sets = workoutWorkingSets(w);

            return (
              <div key={w.id} className="card-surface overflow-hidden rounded-2xl transition">
                <button
                  onClick={() => setExpandedId(expanded ? null : w.id)}
                  className="flex w-full flex-col gap-3 p-5 text-left sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-bold text-white">{w.title}</h3>
                      {w.source === 'hevy_csv' && (
                        <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                          Hevy CSV
                        </span>
                      )}
                      {w.source === 'seed' && (
                        <span className="rounded-full bg-slate-700/70 px-2 py-0.5 text-[10px] font-semibold text-slate-300">
                          Sample
                        </span>
                      )}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" />
                        {formatFullDate(w.startTime)}
                      </span>
                      {dur > 0 && (
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" />
                          {formatDuration(dur)}
                        </span>
                      )}
                      <span>{w.exercises.length} exercises · {sets} working sets</span>
                    </div>
                    {!expanded && (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {w.exercises.slice(0, 5).map((ex) => {
                          const mg = MUSCLE_GROUP_MAP[resolveExerciseMeta(ex.name).muscleGroup];
                          return (
                            <span
                              key={ex.id}
                              className="rounded-md px-2 py-0.5 text-[11px] font-medium"
                              style={{ backgroundColor: `${mg.color}1e`, color: mg.color }}
                            >
                              {ex.name}
                            </span>
                          );
                        })}
                        {w.exercises.length > 5 && (
                          <span className="rounded-md bg-slate-800 px-2 py-0.5 text-[11px] text-slate-400">
                            +{w.exercises.length - 5}
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <div className="font-mono text-sm font-bold text-blue-300">
                        {formatVolume(vol, profile.weightUnit)}
                      </div>
                      <div className="text-[10px] uppercase tracking-wider text-slate-500">Volume</div>
                    </div>
                    {expanded ? (
                      <ChevronUp className="h-5 w-5 text-slate-400" />
                    ) : (
                      <ChevronDown className="h-5 w-5 text-slate-400" />
                    )}
                  </div>
                </button>

                {expanded && (
                  <div className="border-t border-slate-800/80 bg-slate-950/40 p-5">
                    {w.description && (
                      <p className="mb-4 rounded-xl border border-slate-800 bg-slate-900/60 px-3.5 py-2.5 text-xs italic text-slate-300">
                        "{w.description}"
                      </p>
                    )}

                    <div className="space-y-4">
                      {w.exercises.map((ex) => {
                        const mg = MUSCLE_GROUP_MAP[resolveExerciseMeta(ex.name).muscleGroup];
                        return (
                          <div
                            key={ex.id}
                            className={`rounded-xl border border-slate-800/80 bg-slate-900/50 p-3.5 ${
                              ex.supersetId !== null ? 'border-l-4 border-l-violet-500' : ''
                            }`}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <button
                                  onClick={() => openExerciseAnalytics(ex.name)}
                                  className="inline-flex items-center gap-1 text-sm font-semibold text-blue-300 hover:text-blue-200"
                                >
                                  {ex.name}
                                  <ArrowUpRight className="h-3.5 w-3.5" />
                                </button>
                                <span
                                  className="rounded-full px-2 py-0.5 text-[10px] font-semibold"
                                  style={{ backgroundColor: `${mg.color}25`, color: mg.color }}
                                >
                                  {mg.label}
                                </span>
                                {ex.supersetId !== null && (
                                  <span className="rounded-full bg-violet-500/20 px-2 py-0.5 text-[10px] font-semibold text-violet-300">
                                    SS {ex.supersetId}
                                  </span>
                                )}
                              </div>
                            </div>
                            {ex.notes && <p className="mt-1 text-xs text-slate-400">{ex.notes}</p>}

                            <div className="mt-2.5 overflow-x-auto">
                              <table className="w-full text-left text-xs">
                                <thead>
                                  <tr className="border-b border-slate-800 text-[10px] uppercase tracking-wider text-slate-500">
                                    <th className="py-1 pr-3">Set</th>
                                    <th className="py-1 pr-3">Weight</th>
                                    <th className="py-1 pr-3">Reps</th>
                                    <th className="py-1 pr-3">RPE</th>
                                    <th className="py-1 text-right">Est. 1RM</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {ex.sets.map((s, idx) => {
                                    const e1 = estimate1RM(s.weightLbs, s.reps);
                                    const typeLabel =
                                      s.setType === 'warmup'
                                        ? 'W'
                                        : s.setType === 'dropset'
                                        ? 'D'
                                        : s.setType === 'failure'
                                        ? 'F'
                                        : String(idx + 1);
                                    return (
                                      <tr key={s.id} className="border-b border-slate-800/40 last:border-0">
                                        <td className="py-1.5 pr-3">
                                          <span
                                            className={`inline-flex h-5 w-5 items-center justify-center rounded text-[10px] font-bold ${
                                              s.setType === 'warmup'
                                                ? 'bg-amber-500/20 text-amber-300'
                                                : s.setType === 'dropset'
                                                ? 'bg-violet-500/20 text-violet-300'
                                                : s.setType === 'failure'
                                                ? 'bg-rose-500/20 text-rose-300'
                                                : 'bg-slate-800 text-slate-300'
                                            }`}
                                          >
                                            {typeLabel}
                                          </span>
                                        </td>
                                        <td className="py-1.5 pr-3 font-mono text-slate-200">
                                          {formatWeight(s.weightLbs, profile.weightUnit)}
                                        </td>
                                        <td className="py-1.5 pr-3 font-mono text-slate-200">
                                          {s.durationSeconds && !s.reps
                                            ? formatDuration(s.durationSeconds)
                                            : s.reps ?? '—'}
                                        </td>
                                        <td className="py-1.5 pr-3 font-mono text-slate-400">
                                          {s.rpe ?? '—'}
                                        </td>
                                        <td className="py-1.5 text-right font-mono text-slate-300">
                                          {e1 > 0 ? formatWeight(e1, profile.weightUnit) : '—'}
                                        </td>
                                      </tr>
                                    );
                                  })}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
                      <button
                        onClick={() => saveWorkoutAsRoutine(w)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
                      >
                        <BookmarkPlus className="h-3.5 w-3.5 text-blue-400" />
                        Save as Routine
                      </button>
                      <button
                        onClick={() => deleteWorkout(w.id)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-300 hover:bg-rose-500/20"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          {filtered.length > visibleCount && (
            <button
              onClick={() => setVisibleCount((c) => c + 25)}
              className="w-full rounded-xl border border-slate-700/70 bg-slate-900 py-3 text-xs font-semibold text-slate-300 hover:bg-slate-800"
            >
              Load more ({filtered.length - visibleCount} remaining)
            </button>
          )}
        </div>
      )}
    </div>
  );
}

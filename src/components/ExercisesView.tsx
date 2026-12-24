import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Search, TrendingUp, Trophy } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useApp } from '../context/AppContext';
import { MUSCLE_GROUPS, MUSCLE_GROUP_MAP, resolveExerciseMeta } from '../data/exercises';
import { getAllUniqueExercises, getExerciseHistory } from '../lib/analytics';
import { displayWeight, formatFullDate, formatRelativeDate, formatVolume, formatWeight } from '../lib/units';
import { MuscleGroup } from '../types';

export function ExercisesView() {
  const { workouts, profile, selectedExercise, openExerciseAnalytics, clearSelectedExercise } = useApp();
  const [search, setSearch] = useState('');
  const [muscleFilter, setMuscleFilter] = useState<MuscleGroup | 'all'>('all');
  const [metric, setMetric] = useState<'e1rm' | 'weight' | 'volume'>('e1rm');

  const uniqueExercises = useMemo(() => getAllUniqueExercises(workouts), [workouts]);

  useEffect(() => {
    if (!selectedExercise && uniqueExercises.length > 0 && window.innerWidth >= 1024) {
      // Auto-select top exercise on desktop for instant chart richness
    }
  }, [selectedExercise, uniqueExercises]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return uniqueExercises.filter((ex) => {
      const meta = resolveExerciseMeta(ex.name);
      if (muscleFilter !== 'all' && meta.muscleGroup !== muscleFilter) return false;
      if (!q) return true;
      return ex.name.toLowerCase().includes(q) || meta.primaryMuscles.some((m) => m.toLowerCase().includes(q));
    });
  }, [uniqueExercises, search, muscleFilter]);

  const activeName = selectedExercise ?? filtered[0]?.name ?? null;
  const activeMeta = activeName ? resolveExerciseMeta(activeName) : null;
  const history = useMemo(() => (activeName ? getExerciseHistory(workouts, activeName) : []), [workouts, activeName]);

  const chartData = useMemo(
    () =>
      history.map((pt) => ({
        ...pt,
        e1rm: displayWeight(pt.bestE1rmLbs, profile.weightUnit) ?? 0,
        weight: displayWeight(pt.bestWeightLbs, profile.weightUnit) ?? 0,
        volume: Math.round(displayWeight(pt.volumeLbs, profile.weightUnit) ?? 0),
      })),
    [history, profile.weightUnit]
  );

  const bestE1rm = history.reduce((m, p) => Math.max(m, p.bestE1rmLbs), 0);
  const maxWeight = history.reduce((m, p) => Math.max(m, p.bestWeightLbs), 0);
  const totalVol = history.reduce((m, p) => m + p.volumeLbs, 0);

  return (
    <div className="animate-fade-in space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white">Exercises & Progress</h1>
        <p className="mt-1 text-sm text-slate-400">
          Inspect estimated 1RM progression, max loads, and set-by-set history for every logged exercise.
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        {/* Left List */}
        <div className={`space-y-3 lg:col-span-4 ${selectedExercise ? 'hidden lg:block' : 'block'}`}>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search logged exercises..."
              className="w-full rounded-xl border border-slate-700/70 bg-slate-900/90 py-2.5 pl-9 pr-3 text-sm text-white placeholder-slate-500 outline-none focus:border-blue-500"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            <button
              onClick={() => setMuscleFilter('all')}
              className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                muscleFilter === 'all' ? 'bg-blue-600 text-white' : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700'
              }`}
            >
              All
            </button>
            {MUSCLE_GROUPS.map((mg) => (
              <button
                key={mg.id}
                onClick={() => setMuscleFilter(mg.id)}
                className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                  muscleFilter === mg.id ? 'text-white' : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700'
                }`}
                style={muscleFilter === mg.id ? { backgroundColor: mg.color } : undefined}
              >
                {mg.label}
              </button>
            ))}
          </div>

          <div className="card-surface max-h-[600px] space-y-1 overflow-y-auto rounded-2xl p-2">
            {filtered.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-500">No exercises logged yet.</div>
            ) : (
              filtered.map((ex) => {
                const mg = MUSCLE_GROUP_MAP[resolveExerciseMeta(ex.name).muscleGroup];
                const isActive = activeName === ex.name;
                return (
                  <button
                    key={ex.name}
                    onClick={() => openExerciseAnalytics(ex.name)}
                    className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left transition ${
                      isActive ? 'bg-blue-600/20 ring-1 ring-blue-500/40' : 'hover:bg-slate-800/70'
                    }`}
                  >
                    <div className="min-w-0 pr-2">
                      <div className="truncate text-sm font-medium text-white">{ex.name}</div>
                      <div className="text-[11px] text-slate-400">
                        {ex.count} session{ex.count === 1 ? '' : 's'} · {formatRelativeDate(ex.lastDate)}
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <span
                        className="inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold"
                        style={{ backgroundColor: `${mg.color}25`, color: mg.color }}
                      >
                        {mg.label}
                      </span>
                      {ex.bestE1rmLbs > 0 && (
                        <div className="mt-0.5 font-mono text-[10px] text-slate-400">
                          {formatWeight(ex.bestE1rmLbs, profile.weightUnit)}
                        </div>
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right Detail Panel */}
        <div className={`lg:col-span-8 ${selectedExercise ? 'block' : 'hidden lg:block'}`}>
          {!activeName || !activeMeta ? (
            <div className="card-surface flex h-80 items-center justify-center rounded-2xl text-sm text-slate-400">
              Select an exercise to inspect its progression chart and history.
            </div>
          ) : (
            <div className="space-y-4">
              <div className="card-surface rounded-2xl p-6">
                <button
                  onClick={clearSelectedExercise}
                  className="mb-3 inline-flex items-center gap-1.5 text-xs font-medium text-blue-400 lg:hidden"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Back to exercises
                </button>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-xl font-bold text-white">{activeName}</h2>
                      <span
                        className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                        style={{
                          backgroundColor: `${MUSCLE_GROUP_MAP[activeMeta.muscleGroup].color}28`,
                          color: MUSCLE_GROUP_MAP[activeMeta.muscleGroup].color,
                        }}
                      >
                        {MUSCLE_GROUP_MAP[activeMeta.muscleGroup].label}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-400">
                      Primary: {activeMeta.primaryMuscles.join(', ')}
                      {activeMeta.secondaryMuscles.length > 0 && ` · Secondary: ${activeMeta.secondaryMuscles.join(', ')}`} ·{' '}
                      {activeMeta.equipment}
                    </p>
                  </div>

                  <div className="flex rounded-xl bg-slate-900 p-1">
                    {[
                      { id: 'e1rm', label: 'Est. 1RM' },
                      { id: 'weight', label: 'Max Weight' },
                      { id: 'volume', label: 'Volume' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        onClick={() => setMetric(opt.id as typeof metric)}
                        className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
                          metric === opt.id ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* PR Summary Pills */}
                <div className="mt-4 grid grid-cols-3 gap-3">
                  <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-3">
                    <div className="flex items-center gap-1.5 text-[11px] font-medium text-amber-300">
                      <Trophy className="h-3.5 w-3.5" /> Best e1RM
                    </div>
                    <div className="mt-1 font-mono text-lg font-bold text-white">
                      {formatWeight(bestE1rm, profile.weightUnit)}
                    </div>
                  </div>
                  <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3">
                    <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
                      <TrendingUp className="h-3.5 w-3.5 text-blue-400" /> Heaviest Load
                    </div>
                    <div className="mt-1 font-mono text-lg font-bold text-white">
                      {formatWeight(maxWeight, profile.weightUnit)}
                    </div>
                  </div>
                  <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3">
                    <div className="text-[11px] font-medium text-slate-400">All-Time Volume</div>
                    <div className="mt-1 font-mono text-lg font-bold text-white">
                      {formatVolume(totalVol, profile.weightUnit)}
                    </div>
                  </div>
                </div>

                {/* Chart */}
                <div className="mt-5 h-64 w-full">
                  {chartData.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      {metric === 'volume' ? (
                        <BarChart data={chartData} margin={{ top: 8, right: 16, left: -12, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.1)" vertical={false} />
                          <XAxis dataKey="label" minTickGap={30} tick={{ fill: '#64748b', fontSize: 10 }} axisLine={false} tickLine={false} />
                          <YAxis tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
                          <Tooltip
                            labelFormatter={(label, payload) => (payload?.[0]?.payload as { fullLabel?: string } | undefined)?.fullLabel ?? String(label)}
                            formatter={(val: number) => [`${val.toLocaleString()} ${profile.weightUnit}`, 'Volume']}
                            contentStyle={{
                              backgroundColor: '#0f172a',
                              border: '1px solid rgba(148,163,184,0.2)',
                              borderRadius: '10px',
                              fontSize: '12px',
                            }}
                          />
                          <Bar dataKey="volume" fill="#8b5cf6" radius={[6, 6, 0, 0]} maxBarSize={36} />
                        </BarChart>
                      ) : (
                        <AreaChart data={chartData} margin={{ top: 8, right: 16, left: -12, bottom: 0 }}>
                          <defs>
                            <linearGradient id="exGrad" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.35} />
                              <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.1)" vertical={false} />
                          <XAxis dataKey="label" minTickGap={30} tick={{ fill: '#64748b', fontSize: 10 }} axisLine={false} tickLine={false} />
                          <YAxis
                            domain={['dataMin - 10', 'dataMax + 10']}
                            tick={{ fill: '#64748b', fontSize: 11 }}
                            axisLine={false}
                            tickLine={false}
                          />
                          <Tooltip
                            labelFormatter={(label, payload) => (payload?.[0]?.payload as { fullLabel?: string } | undefined)?.fullLabel ?? String(label)}
                            formatter={(val: number) => [
                              `${val} ${profile.weightUnit}`,
                              metric === 'e1rm' ? 'Est. 1RM' : 'Best Weight',
                            ]}
                            contentStyle={{
                              backgroundColor: '#0f172a',
                              border: '1px solid rgba(148,163,184,0.2)',
                              borderRadius: '10px',
                              fontSize: '12px',
                            }}
                          />
                          <Area
                            type="monotone"
                            dataKey={metric}
                            stroke="#3b82f6"
                            strokeWidth={2.5}
                            fill="url(#exGrad)"
                            dot={{ r: 3.5, fill: '#3b82f6', strokeWidth: 0 }}
                            activeDot={{ r: 5 }}
                          />
                        </AreaChart>
                      )}
                    </ResponsiveContainer>
                  ) : (
                    <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-slate-800 text-sm text-slate-500">
                      No sets logged for this exercise.
                    </div>
                  )}
                </div>
              </div>

              {/* Session History Table */}
              <div className="card-surface rounded-2xl p-5">
                <h3 className="mb-3 text-sm font-bold text-white">Session Log ({history.length})</h3>
                <div className="max-h-96 space-y-2.5 overflow-y-auto pr-1">
                  {[...history].reverse().map((pt) => (
                    <div key={pt.workoutId + pt.date} className="rounded-xl border border-slate-800/80 bg-slate-900/50 p-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="text-sm font-semibold text-white">{pt.workoutTitle}</div>
                          <div className="text-xs text-slate-400">{formatFullDate(pt.date)}</div>
                        </div>
                        <div className="text-right">
                          <div className="font-mono text-xs font-semibold text-blue-300">
                            e1RM {formatWeight(pt.bestE1rmLbs, profile.weightUnit)}
                          </div>
                          <div className="font-mono text-[11px] text-slate-500">
                            Vol {formatVolume(pt.volumeLbs, profile.weightUnit)}
                          </div>
                        </div>
                      </div>
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {pt.sets.map((s) => (
                          <span
                            key={s.id}
                            className={`rounded-lg px-2 py-1 font-mono text-[11px] ${
                              s.setType === 'warmup'
                                ? 'bg-amber-500/10 text-amber-300'
                                : s.setType === 'failure'
                                ? 'bg-rose-500/15 text-rose-300'
                                : s.setType === 'dropset'
                                ? 'bg-violet-500/15 text-violet-300'
                                : 'bg-slate-800 text-slate-200'
                            }`}
                          >
                            {s.setType === 'warmup' ? 'W: ' : s.setType === 'dropset' ? 'D: ' : s.setType === 'failure' ? 'F: ' : ''}
                            {formatWeight(s.weightLbs, profile.weightUnit, false)} × {s.reps ?? '-'}
                            {s.rpe ? ` @${s.rpe}` : ''}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

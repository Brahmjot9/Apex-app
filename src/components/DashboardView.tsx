import { useMemo } from 'react';
import {
  Activity,
  ArrowUpRight,
  Award,
  Flame,
  Lightbulb,
  Play,
  Scale,
  Target,
  TrendingDown,
  TrendingUp,
  Trophy,
  Upload,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useApp } from '../context/AppContext';
import {
  calculateStrengthOverview,
  detectPersonalRecords,
  getScoreHistorySeries,
  getWeeklyVolumeSeries,
  sortWorkoutsDesc,
  workoutDurationSeconds,
  workoutVolumeLbs,
  workoutWorkingSets,
} from '../lib/analytics';
import { MUSCLE_GROUP_MAP } from '../data/exercises';
import { displayWeight, formatDuration, formatRelativeDate, formatVolume, formatWeight } from '../lib/units';

function StrengthGauge({ score, color, tierLabel }: { score: number; color: string; tierLabel: string }) {
  const radius = 64;
  const circumference = 2 * Math.PI * radius;
  const pct = Math.max(0, Math.min(1, score / 1000));
  const strokeDashoffset = circumference * (1 - pct * 0.78); // 280° sweep

  return (
    <div className="relative flex h-44 w-44 shrink-0 items-center justify-center">
      <svg className="h-full w-full -rotate-[230deg]" viewBox="0 0 160 160">
        <circle
          cx="80"
          cy="80"
          r={radius}
          fill="none"
          stroke="rgba(148, 163, 184, 0.14)"
          strokeWidth="12"
          strokeDasharray={`${circumference * 0.78} ${circumference}`}
          strokeLinecap="round"
        />
        <circle
          cx="80"
          cy="80"
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth="12"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          style={{
            transition: 'stroke-dashoffset 0.8s cubic-bezier(0.22, 1, 0.36, 1)',
            filter: `drop-shadow(0 0 8px ${color}66)`,
          }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center pt-1 text-center">
        <span className="text-[11px] font-semibold uppercase tracking-widest text-slate-400">Score</span>
        <span className="tabular-nums text-4xl font-extrabold tracking-tight text-white">{score}</span>
        <span className="mt-0.5 text-xs font-semibold" style={{ color }}>
          {tierLabel}
        </span>
      </div>
    </div>
  );
}

export function DashboardView() {
  const { workouts, profile, activeWorkout, startEmptyWorkout, setTab, openExerciseAnalytics } = useApp();

  const overview = useMemo(() => calculateStrengthOverview(workouts, profile), [workouts, profile]);
  const weeklySeries = useMemo(() => {
    const raw = getWeeklyVolumeSeries(workouts, 10);
    return raw.map((item) => ({
      ...item,
      displayVol: Math.round(displayWeight(item.volumeLbs, profile.weightUnit) ?? 0),
    }));
  }, [workouts, profile.weightUnit]);
  const scoreSeries = useMemo(() => getScoreHistorySeries(workouts, profile, 8), [workouts, profile]);
  const recentPrs = useMemo(() => detectPersonalRecords(workouts).slice(0, 4), [workouts]);
  const recentWorkouts = useMemo(() => sortWorkoutsDesc(workouts).slice(0, 4), [workouts]);

  const radarData = useMemo(
    () =>
      overview.muscles.map((m) => ({
        subject: m.label,
        score: m.score,
        fullMark: 1000,
      })),
    [overview.muscles]
  );

  const hasData = workouts.length > 0;

  return (
    <div className="animate-fade-in space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-blue-400">
            Caliber Strength Analytics · Hevy Logger
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Welcome back{profile.name ? `, ${profile.name}` : ''}
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            {hasData
              ? `Tracking ${workouts.length} logged workouts · Bodyweight ${formatWeight(profile.bodyweightLbs, profile.weightUnit)}`
              : 'Import your Hevy CSV export or start a live session to calculate your Strength Score.'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button
            onClick={() => setTab('import')}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-700/70 bg-slate-800/70 px-4 py-2.5 text-sm font-medium text-slate-100 transition hover:border-slate-500 hover:bg-slate-800"
          >
            <Upload className="h-4 w-4 text-emerald-400" />
            Import Hevy CSV
          </button>
          <button
            onClick={() => (activeWorkout ? setTab('workout') : startEmptyWorkout())}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/25 transition hover:bg-blue-500"
          >
            <Play className="h-4 w-4 fill-current" />
            {activeWorkout ? 'Resume Workout' : 'Start Workout'}
          </button>
        </div>
      </div>

      {/* Top Row: Caliber Strength Score Hero + KPI Stats */}
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="card-surface flex flex-col gap-6 rounded-2xl p-6 sm:flex-row sm:items-center lg:col-span-7">
          <StrengthGauge
            score={overview.overallScore}
            color={overview.overallTier.color}
            tierLabel={overview.overallTier.label}
          />
          <div className="min-w-0 flex-1 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 className="text-lg font-bold text-white">Overall Strength Score</h2>
                <p className="text-xs text-slate-400">
                  Normalized against bodyweight ({formatWeight(profile.bodyweightLbs, profile.weightUnit)}) across 6 muscle groups
                </p>
              </div>
              {overview.scoreDelta !== 0 && (
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${
                    overview.scoreDelta > 0
                      ? 'bg-emerald-500/15 text-emerald-300'
                      : 'bg-rose-500/15 text-rose-300'
                  }`}
                >
                  {overview.scoreDelta > 0 ? <TrendingUp className="h-3.5 w-3.5" /> : <TrendingDown className="h-3.5 w-3.5" />}
                  {overview.scoreDelta > 0 ? '+' : ''}
                  {overview.scoreDelta} pts
                </span>
              )}
            </div>

            {scoreSeries.length > 1 ? (
              <div className="h-24 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={scoreSeries} margin={{ top: 4, right: 36, left: -24, bottom: 0 }}>
                    <defs>
                      <linearGradient id="scoreGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={overview.overallTier.color} stopOpacity={0.35} />
                        <stop offset="95%" stopColor={overview.overallTier.color} stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <XAxis dataKey="label" minTickGap={34} tick={{ fill: '#64748b', fontSize: 10 }} axisLine={false} tickLine={false} />
                    <YAxis domain={['dataMin - 20', 'dataMax + 20']} tick={{ fill: '#64748b', fontSize: 10 }} axisLine={false} tickLine={false} />
                    <Tooltip
                      labelFormatter={(label, payload) => (payload?.[0]?.payload as { fullLabel?: string } | undefined)?.fullLabel ?? String(label)}
                      contentStyle={{
                        backgroundColor: '#0f172a',
                        border: '1px solid rgba(148,163,184,0.2)',
                        borderRadius: '10px',
                        fontSize: '12px',
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="score"
                      stroke={overview.overallTier.color}
                      strokeWidth={2.5}
                      fill="url(#scoreGrad)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-3 text-xs text-slate-400">
                Complete more workouts across different weeks to plot your Strength Score trajectory.
              </div>
            )}
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 gap-4 lg:col-span-5">
          <div className="card-surface flex flex-col justify-between rounded-2xl p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-400">Strength Balance</span>
              <Scale className="h-4 w-4 text-violet-400" />
            </div>
            <div className="mt-3">
              <div className="tabular-nums text-3xl font-bold text-white">{overview.balanceScore}%</div>
              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-violet-500 to-blue-400 transition-all duration-700"
                  style={{ width: `${overview.balanceScore}%` }}
                />
              </div>
              <p className="mt-1.5 text-[11px] text-slate-400">
                Push/Pull ratio: <span className="font-semibold text-slate-200">{overview.pushPullRatio}:1</span>
              </p>
            </div>
          </div>

          <div className="card-surface flex flex-col justify-between rounded-2xl p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-400">Weekly Goal</span>
              <Target className="h-4 w-4 text-emerald-400" />
            </div>
            <div className="mt-3">
              <div className="tabular-nums text-3xl font-bold text-white">
                {overview.weeklyWorkouts}
                <span className="text-lg font-medium text-slate-500">/{profile.weeklyWorkoutGoal}</span>
              </div>
              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all duration-700"
                  style={{
                    width: `${Math.min(100, (overview.weeklyWorkouts / Math.max(1, profile.weeklyWorkoutGoal)) * 100)}%`,
                  }}
                />
              </div>
              <p className="mt-1.5 text-[11px] text-slate-400">Workouts last 7 days</p>
            </div>
          </div>

          <div className="card-surface flex flex-col justify-between rounded-2xl p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-400">30-Day Volume</span>
              <Activity className="h-4 w-4 text-blue-400" />
            </div>
            <div className="mt-3">
              <div className="tabular-nums text-2xl font-bold text-white">
                {formatVolume(overview.totalVolume30d, profile.weightUnit)}
              </div>
              <p className="mt-1 text-[11px] text-slate-400">Working sets lifted</p>
            </div>
          </div>

          <div className="card-surface flex flex-col justify-between rounded-2xl p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-400">Consistency Streak</span>
              <Flame className="h-4 w-4 text-amber-400" />
            </div>
            <div className="mt-3">
              <div className="tabular-nums text-3xl font-bold text-white">
                {overview.streakWeeks}
                <span className="ml-1 text-base font-medium text-slate-400">wk{overview.streakWeeks === 1 ? '' : 's'}</span>
              </div>
              <p className="mt-1 text-[11px] text-slate-400">Active consecutive weeks</p>
            </div>
          </div>
        </div>
      </div>

      {/* Coaching Insights Strip (Caliber signature) */}
      <div className="grid gap-4 md:grid-cols-3">
        {overview.insights.map((ins, i) => (
          <div
            key={i}
            className={`card-surface rounded-2xl border-l-2 p-4 ${
              ins.type === 'positive'
                ? 'border-l-emerald-500'
                : ins.type === 'focus'
                ? 'border-l-amber-500'
                : 'border-l-blue-500'
            }`}
          >
            <div className="flex items-center gap-2">
              <Lightbulb
                className={`h-4 w-4 shrink-0 ${
                  ins.type === 'positive'
                    ? 'text-emerald-400'
                    : ins.type === 'focus'
                    ? 'text-amber-400'
                    : 'text-blue-400'
                }`}
              />
              <h3 className="text-sm font-semibold text-white">{ins.title}</h3>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-400">{ins.detail}</p>
          </div>
        ))}
      </div>

      {/* Muscle Balance Radar + Muscle Score Breakdown */}
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="card-surface rounded-2xl p-6 lg:col-span-5">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-white">Muscle Balance Radar</h2>
              <p className="text-xs text-slate-400">Caliber symmetry across primary muscle groups</p>
            </div>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart cx="50%" cy="50%" outerRadius="74%" data={radarData}>
                <PolarGrid stroke="rgba(148,163,184,0.18)" />
                <PolarAngleAxis dataKey="subject" tick={{ fill: '#cbd5e1', fontSize: 12, fontWeight: 500 }} />
                <PolarRadiusAxis angle={30} domain={[0, 1000]} tick={false} axisLine={false} />
                <Radar
                  name="Strength Score"
                  dataKey="score"
                  stroke="#3b82f6"
                  strokeWidth={2.5}
                  fill="#3b82f6"
                  fillOpacity={0.28}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    border: '1px solid rgba(148,163,184,0.2)',
                    borderRadius: '10px',
                    fontSize: '12px',
                  }}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card-surface rounded-2xl p-6 lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-white">Strength by Muscle Group</h2>
              <p className="text-xs text-slate-400">Score (0–1000), tier, best e1RM lift, and weekly working sets</p>
            </div>
          </div>
          <div className="space-y-3.5">
            {overview.muscles.map((m) => {
              const meta = MUSCLE_GROUP_MAP[m.muscleGroup];
              const setPct = Math.min(100, Math.round((m.weeklySets / Math.max(1, m.targetSets)) * 100));
              return (
                <div
                  key={m.muscleGroup}
                  className="rounded-xl border border-slate-800/80 bg-slate-900/50 p-3.5 transition hover:border-slate-700"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: meta.color }} />
                      <span className="text-sm font-semibold text-white">{m.label}</span>
                      <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${m.tier.badgeClass}`}>
                        {m.tier.label}
                      </span>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="text-xs text-slate-400">
                        Sets: <span className="tabular-nums font-semibold text-slate-200">{m.weeklySets}</span>/{m.targetSets}
                      </span>
                      <div className="text-right">
                        <span className="tabular-nums text-base font-bold text-white">{m.score}</span>
                        {m.trendDelta !== 0 && (
                          <span
                            className={`ml-1.5 text-[11px] font-semibold ${
                              m.trendDelta > 0 ? 'text-emerald-400' : 'text-rose-400'
                            }`}
                          >
                            {m.trendDelta > 0 ? '+' : ''}
                            {m.trendDelta}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                        <div
                          className="h-full rounded-full transition-all duration-700"
                          style={{ width: `${Math.min(100, m.score / 10)}%`, backgroundColor: meta.color }}
                        />
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
                      {m.bestExercise ? (
                        <button
                          onClick={() => openExerciseAnalytics(m.bestExercise!)}
                          className="inline-flex min-w-0 items-center gap-1 truncate text-slate-300 hover:text-blue-400"
                        >
                          <span className="truncate">{m.bestExercise}</span>
                          <ArrowUpRight className="h-3 w-3 shrink-0" />
                        </button>
                      ) : (
                        <span>No lifts logged</span>
                      )}
                      {m.bestE1rmLbs > 0 && (
                        <span className="shrink-0 font-mono text-[11px] text-slate-300">
                          e1RM {formatWeight(m.bestE1rmLbs, profile.weightUnit)}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="mt-1.5 flex items-center gap-2 text-[10px] text-slate-500">
                    <span>Weekly target progress</span>
                    <div className="h-1 flex-1 overflow-hidden rounded-full bg-slate-800/80">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${setPct}%`,
                          backgroundColor: setPct >= 100 ? '#10b981' : '#64748b',
                        }}
                      />
                    </div>
                    <span className="tabular-nums">{setPct}%</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Volume Trend + Recent PRs & Workouts */}
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="card-surface rounded-2xl p-6 lg:col-span-6">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-white">Weekly Training Volume</h2>
              <p className="text-xs text-slate-400">Total weight moved per week ({profile.weightUnit})</p>
            </div>
          </div>
          {weeklySeries.length > 0 ? (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={weeklySeries} margin={{ top: 8, right: 30, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.1)" vertical={false} />
                  <XAxis dataKey="week" minTickGap={34} tick={{ fill: '#64748b', fontSize: 10 }} axisLine={false} tickLine={false} />
                  <YAxis
                    tick={{ fill: '#64748b', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => (v >= 1000 ? `${Math.round(v / 1000)}k` : String(v))}
                  />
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
                  <Bar dataKey="displayVol" fill="#3b82f6" radius={[6, 6, 0, 0]} maxBarSize={38} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="flex h-56 items-center justify-center rounded-xl border border-dashed border-slate-800 text-sm text-slate-500">
              No weekly volume data yet.
            </div>
          )}
        </div>

        <div className="grid gap-5 lg:col-span-6">
          {/* PRs */}
          <div className="card-surface rounded-2xl p-5">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Trophy className="h-4 w-4 text-amber-400" />
                <h2 className="text-sm font-bold text-white">Recent Personal Records</h2>
              </div>
              <button
                onClick={() => setTab('exercises')}
                className="text-xs font-medium text-blue-400 hover:text-blue-300"
              >
                All lifts →
              </button>
            </div>
            {recentPrs.length === 0 ? (
              <p className="text-xs text-slate-400">Keep logging progressive sets to unlock PR badges.</p>
            ) : (
              <div className="grid gap-2 sm:grid-cols-2">
                {recentPrs.map((pr) => (
                  <button
                    key={pr.id}
                    onClick={() => openExerciseAnalytics(pr.exerciseName)}
                    className="flex flex-col rounded-xl border border-amber-500/20 bg-amber-500/5 p-3 text-left transition hover:border-amber-500/40"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-xs font-semibold text-white">{pr.exerciseName}</span>
                      <Award className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                    </div>
                    <div className="mt-1 font-mono text-sm font-bold text-amber-300">
                      e1RM {formatWeight(pr.value, profile.weightUnit)}
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-400">
                      {formatWeight(pr.weightLbs ?? null, profile.weightUnit)} × {pr.reps} · {formatRelativeDate(pr.date)}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Recent Workouts */}
          <div className="card-surface rounded-2xl p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-bold text-white">Recent Workouts</h2>
              <button
                onClick={() => setTab('history')}
                className="text-xs font-medium text-blue-400 hover:text-blue-300"
              >
                View history →
              </button>
            </div>
            {recentWorkouts.length === 0 ? (
              <p className="text-xs text-slate-400">No workouts logged yet.</p>
            ) : (
              <div className="space-y-2">
                {recentWorkouts.map((w) => (
                  <button
                    key={w.id}
                    onClick={() => setTab('history')}
                    className="flex w-full items-center justify-between rounded-xl border border-slate-800/70 bg-slate-900/50 px-3.5 py-2.5 text-left transition hover:border-slate-700"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium text-white">{w.title}</div>
                      <div className="text-xs text-slate-400">
                        {formatRelativeDate(w.startTime)} · {formatDuration(workoutDurationSeconds(w))} · {workoutWorkingSets(w)} sets
                      </div>
                    </div>
                    <div className="shrink-0 pl-3 text-right">
                      <div className="font-mono text-xs font-semibold text-blue-300">
                        {formatVolume(workoutVolumeLbs(w), profile.weightUnit)}
                      </div>
                      {w.source === 'hevy_csv' && (
                        <span className="text-[10px] font-medium text-emerald-400">Hevy CSV</span>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

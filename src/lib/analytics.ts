import { MUSCLE_GROUPS, resolveExerciseMeta } from '../data/exercises';
import {
  MuscleGroup,
  MuscleStrengthBreakdown,
  PersonalRecord,
  StrengthTierInfo,
  UserProfile,
  Workout,
  WorkoutSet,
} from '../types';
import { estimate1RM } from './units';

export const STRENGTH_TIERS: StrengthTierInfo[] = [
  { label: 'Beginner', minScore: 0, color: '#94a3b8', badgeClass: 'bg-slate-500/15 text-slate-300 border-slate-500/30' },
  { label: 'Novice', minScore: 200, color: '#38bdf8', badgeClass: 'bg-sky-500/15 text-sky-300 border-sky-500/30' },
  { label: 'Intermediate', minScore: 380, color: '#3b82f6', badgeClass: 'bg-blue-500/15 text-blue-300 border-blue-500/30' },
  { label: 'Proficient', minScore: 540, color: '#10b981', badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30' },
  { label: 'Advanced', minScore: 720, color: '#8b5cf6', badgeClass: 'bg-violet-500/15 text-violet-300 border-violet-500/30' },
  { label: 'Elite', minScore: 860, color: '#f59e0b', badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/30' },
];

export function getTierForScore(score: number): StrengthTierInfo {
  let result = STRENGTH_TIERS[0];
  for (const tier of STRENGTH_TIERS) {
    if (score >= tier.minScore) result = tier;
  }
  return result;
}

/**
 * Converts a lift's e1RM / Bodyweight ratio against 6-level standards into a 0..1000 Caliber-style score.
 */
function ratioToScore(ratio: number, standards: [number, number, number, number, number, number]): number {
  const anchors = [120, 260, 440, 620, 790, 940];
  if (ratio <= 0) return 0;
  if (ratio <= standards[0]) {
    return Math.round((ratio / standards[0]) * anchors[0]);
  }
  for (let i = 0; i < standards.length - 1; i++) {
    if (ratio <= standards[i + 1]) {
      const t = (ratio - standards[i]) / (standards[i + 1] - standards[i]);
      return Math.round(anchors[i] + t * (anchors[i + 1] - anchors[i]));
    }
  }
  const extra = (ratio - standards[5]) / standards[5];
  return Math.min(1000, Math.round(anchors[5] + extra * 160));
}

export function isWorkingSet(set: WorkoutSet): boolean {
  return set.completed && set.setType !== 'warmup';
}

export function setVolumeLbs(set: WorkoutSet): number {
  if (!isWorkingSet(set)) return 0;
  const w = set.weightLbs ?? 0;
  const r = set.reps ?? 0;
  return w > 0 && r > 0 ? w * r : 0;
}

export function workoutVolumeLbs(workout: Workout): number {
  let total = 0;
  for (const ex of workout.exercises) {
    for (const s of ex.sets) {
      total += setVolumeLbs(s);
    }
  }
  return total;
}

export function workoutWorkingSets(workout: Workout): number {
  let count = 0;
  for (const ex of workout.exercises) {
    for (const s of ex.sets) {
      if (isWorkingSet(s)) count += 1;
    }
  }
  return count;
}

export function workoutDurationSeconds(workout: Workout): number {
  const start = new Date(workout.startTime).getTime();
  const end = new Date(workout.endTime).getTime();
  if (Number.isNaN(start) || Number.isNaN(end) || end <= start) return 0;
  return Math.round((end - start) / 1000);
}

/**
 * Returns workouts sorted newest first.
 */
export function sortWorkoutsDesc(workouts: Workout[]): Workout[] {
  return [...workouts].sort((a, b) => new Date(b.startTime).getTime() - new Date(a.startTime).getTime());
}

/**
 * Calculates weekly working sets per muscle group for a given day window ending at `endDateMs`.
 * Primary muscle group receives 1.0 set credit; distinct secondary muscle groups receive 0.5 credit.
 */
export function calculateMuscleSetsInWindow(
  workouts: Workout[],
  startMs: number,
  endMs: number
): Record<MuscleGroup, number> {
  const totals: Record<MuscleGroup, number> = {
    chest: 0,
    back: 0,
    legs: 0,
    shoulders: 0,
    arms: 0,
    core: 0,
  };

  for (const w of workouts) {
    const t = new Date(w.startTime).getTime();
    if (t < startMs || t > endMs) continue;

    for (const ex of w.exercises) {
      const meta = resolveExerciseMeta(ex.name);
      if (meta.isCardio) continue;
      const workingCount = ex.sets.filter(isWorkingSet).length;
      if (workingCount === 0) continue;

      totals[meta.muscleGroup] += workingCount;

      const secondaryGroups = new Set<MuscleGroup>();
      for (const sm of meta.secondaryMuscles) {
        const lower = sm.toLowerCase();
        if (lower.includes('chest')) secondaryGroups.add('chest');
        else if (lower.includes('lat') || lower.includes('back')) secondaryGroups.add('back');
        else if (lower.includes('quad') || lower.includes('ham') || lower.includes('glute') || lower.includes('calf')) secondaryGroups.add('legs');
        else if (lower.includes('delt')) secondaryGroups.add('shoulders');
        else if (lower.includes('bicep') || lower.includes('tricep') || lower.includes('forearm')) secondaryGroups.add('arms');
        else if (lower.includes('abs')) secondaryGroups.add('core');
      }
      secondaryGroups.delete(meta.muscleGroup);
      for (const sg of secondaryGroups) {
        totals[sg] += workingCount * 0.5;
      }
    }
  }

  for (const key of Object.keys(totals) as MuscleGroup[]) {
    totals[key] = Math.round(totals[key] * 10) / 10;
  }

  return totals;
}

function bestScoreForWindow(
  workouts: Workout[],
  profile: UserProfile,
  windowStartMs: number,
  windowEndMs: number
): Record<MuscleGroup, { score: number; bestExercise: string | null; bestE1rmLbs: number; volumeLbs: number }> {
  const bw = Math.max(profile.bodyweightLbs, 80);
  const perGroupScores: Record<MuscleGroup, { score: number; bestExercise: string | null; bestE1rmLbs: number; volumeLbs: number; exerciseScores: Map<string, number> }> = {
    chest: { score: 0, bestExercise: null, bestE1rmLbs: 0, volumeLbs: 0, exerciseScores: new Map() },
    back: { score: 0, bestExercise: null, bestE1rmLbs: 0, volumeLbs: 0, exerciseScores: new Map() },
    legs: { score: 0, bestExercise: null, bestE1rmLbs: 0, volumeLbs: 0, exerciseScores: new Map() },
    shoulders: { score: 0, bestExercise: null, bestE1rmLbs: 0, volumeLbs: 0, exerciseScores: new Map() },
    arms: { score: 0, bestExercise: null, bestE1rmLbs: 0, volumeLbs: 0, exerciseScores: new Map() },
    core: { score: 0, bestExercise: null, bestE1rmLbs: 0, volumeLbs: 0, exerciseScores: new Map() },
  };

  for (const w of workouts) {
    const t = new Date(w.startTime).getTime();
    if (t < windowStartMs || t > windowEndMs) continue;

    for (const ex of w.exercises) {
      const meta = resolveExerciseMeta(ex.name);
      if (meta.isCardio) continue;
      const g = perGroupScores[meta.muscleGroup];

      let exBestE1rm = 0;
      for (const s of ex.sets) {
        if (!isWorkingSet(s)) continue;
        g.volumeLbs += setVolumeLbs(s);

        let effectiveWeight = s.weightLbs ?? 0;
        if (meta.isBodyweight && s.reps) {
          effectiveWeight = bw * (meta.muscleGroup === 'core' ? 0.35 : 0.72) + (s.weightLbs ?? 0);
        }
        const e1rm = estimate1RM(effectiveWeight, s.reps);
        if (e1rm > exBestE1rm) exBestE1rm = e1rm;
      }

      if (exBestE1rm <= 0) continue;

      if (exBestE1rm > g.bestE1rmLbs) {
        g.bestE1rmLbs = exBestE1rm;
        g.bestExercise = ex.name;
      }

      let score = 0;
      if (meta.standards) {
        const std = profile.sex === 'female' ? meta.standards.female : meta.standards.male;
        score = ratioToScore(exBestE1rm / bw, std);
      } else {
        // Reasonable general fallback for exercises without explicit standard table
        const fallbackRatio = meta.movementPattern === 'isolation' ? 0.35 : meta.movementPattern === 'core' ? 0.55 : 0.95;
        const std: [number, number, number, number, number, number] = [
          fallbackRatio * 0.45,
          fallbackRatio * 0.68,
          fallbackRatio * 0.92,
          fallbackRatio * 1.15,
          fallbackRatio * 1.4,
          fallbackRatio * 1.7,
        ];
        score = ratioToScore(exBestE1rm / bw, std);
      }

      const prev = g.exerciseScores.get(ex.name) ?? 0;
      if (score > prev) g.exerciseScores.set(ex.name, score);
    }
  }

  const out: Record<MuscleGroup, { score: number; bestExercise: string | null; bestE1rmLbs: number; volumeLbs: number }> = {
    chest: { score: 0, bestExercise: null, bestE1rmLbs: 0, volumeLbs: 0 },
    back: { score: 0, bestExercise: null, bestE1rmLbs: 0, volumeLbs: 0 },
    legs: { score: 0, bestExercise: null, bestE1rmLbs: 0, volumeLbs: 0 },
    shoulders: { score: 0, bestExercise: null, bestE1rmLbs: 0, volumeLbs: 0 },
    arms: { score: 0, bestExercise: null, bestE1rmLbs: 0, volumeLbs: 0 },
    core: { score: 0, bestExercise: null, bestE1rmLbs: 0, volumeLbs: 0 },
  };

  for (const key of Object.keys(perGroupScores) as MuscleGroup[]) {
    const g = perGroupScores[key];
    const topScores = [...g.exerciseScores.values()].sort((a, b) => b - a).slice(0, 3);
    const avg = topScores.length > 0 ? Math.round(topScores.reduce((a, b) => a + b, 0) / topScores.length) : 0;
    out[key] = {
      score: Math.min(1000, Math.max(0, avg)),
      bestExercise: g.bestExercise,
      bestE1rmLbs: Math.round(g.bestE1rmLbs),
      volumeLbs: Math.round(g.volumeLbs),
    };
  }

  return out;
}

export interface StrengthOverview {
  overallScore: number;
  overallTier: StrengthTierInfo;
  previousScore: number;
  scoreDelta: number;
  balanceScore: number; // 0-100% Caliber-style symmetry
  pushPullRatio: number; // push volume / pull volume
  muscles: MuscleStrengthBreakdown[];
  weeklyWorkouts: number;
  streakWeeks: number;
  totalVolume30d: number;
  insights: { type: 'positive' | 'focus' | 'info'; title: string; detail: string }[];
}

export function calculateStrengthOverview(workouts: Workout[], profile: UserProfile): StrengthOverview {
  const now = workouts.length > 0
    ? Math.max(...workouts.map((w) => new Date(w.startTime).getTime()), Date.now())
    : Date.now();
  const dayMs = 24 * 60 * 60 * 1000;

  // Use last 8 weeks for current score, previous 8-16 weeks for delta
  const currentStart = now - 56 * dayMs;
  const prevStart = now - 112 * dayMs;
  const prevEnd = currentStart - 1;

  // Anchor to the most recent workout window if all imported workouts are older
  let effectiveNow = now;
  const hasRecent = workouts.some((w) => new Date(w.startTime).getTime() >= Date.now() - 56 * dayMs);
  if (!hasRecent && workouts.length > 0) {
    effectiveNow = Math.max(...workouts.map((w) => new Date(w.startTime).getTime()));
  }
  const curWindowStart = effectiveNow - 56 * dayMs;
  const pWindowStart = effectiveNow - 112 * dayMs;

  const currentStats = bestScoreForWindow(workouts, profile, curWindowStart, effectiveNow + dayMs);
  const prevStats = bestScoreForWindow(workouts, profile, pWindowStart, curWindowStart - 1);
  const weeklySets = calculateMuscleSetsInWindow(workouts, effectiveNow - 7 * dayMs, effectiveNow + dayMs);

  const muscles: MuscleStrengthBreakdown[] = MUSCLE_GROUPS.map((m) => {
    const cur = currentStats[m.id];
    const prev = prevStats[m.id];
    return {
      muscleGroup: m.id,
      label: m.label,
      score: cur.score,
      tier: getTierForScore(cur.score),
      weeklySets: weeklySets[m.id],
      targetSets: profile.weeklySetTargets[m.id] ?? 10,
      bestExercise: cur.bestExercise,
      bestE1rmLbs: cur.bestE1rmLbs,
      recentVolumeLbs: cur.volumeLbs,
      trendDelta: prev.score > 0 ? cur.score - prev.score : 0,
    };
  });

  const activeMuscles = muscles.filter((m) => m.score > 0);
  const overallScore = activeMuscles.length > 0
    ? Math.round(activeMuscles.reduce((sum, m) => sum + m.score, 0) / activeMuscles.length)
    : 0;

  const prevActive = muscles.filter((m) => prevStats[m.muscleGroup].score > 0);
  const previousScore = prevActive.length > 0
    ? Math.round(prevActive.reduce((sum, m) => sum + prevStats[m.muscleGroup].score, 0) / prevActive.length)
    : overallScore;

  // Caliber-style Strength Balance: based on coefficient of variation across trained muscle groups
  let balanceScore = 0;
  if (activeMuscles.length >= 2) {
    const mean = overallScore || 1;
    const variance = activeMuscles.reduce((sum, m) => sum + Math.pow(m.score - mean, 2), 0) / activeMuscles.length;
    const stdDev = Math.sqrt(variance);
    const cv = stdDev / mean;
    balanceScore = Math.max(40, Math.min(100, Math.round(100 - cv * 140)));
  } else if (activeMuscles.length === 1) {
    balanceScore = 70;
  }

  // Push / Pull ratio over last 30 days relative to effectiveNow
  let pushSets = 0;
  let pullSets = 0;
  let totalVolume30d = 0;
  let weeklyWorkouts = 0;

  for (const w of workouts) {
    const t = new Date(w.startTime).getTime();
    if (t >= effectiveNow - 7 * dayMs && t <= effectiveNow + dayMs) {
      weeklyWorkouts += 1;
    }
    if (t >= effectiveNow - 30 * dayMs && t <= effectiveNow + dayMs) {
      totalVolume30d += workoutVolumeLbs(w);
      for (const ex of w.exercises) {
        const meta = resolveExerciseMeta(ex.name);
        const wc = ex.sets.filter(isWorkingSet).length;
        if (meta.movementPattern === 'push') pushSets += wc;
        if (meta.movementPattern === 'pull') pullSets += wc;
      }
    }
  }

  const pushPullRatio = pullSets > 0 ? Math.round((pushSets / pullSets) * 100) / 100 : pushSets > 0 ? 2.0 : 1.0;

  // Weekly streak calculation
  const weekBuckets = new Set<string>();
  for (const w of workouts) {
    const d = new Date(w.startTime);
    const startOfWeek = new Date(d);
    startOfWeek.setHours(0, 0, 0, 0);
    startOfWeek.setDate(d.getDate() - d.getDay());
    weekBuckets.add(startOfWeek.toISOString().slice(0, 10));
  }
  let streakWeeks = 0;
  const cursor = new Date(effectiveNow);
  cursor.setHours(0, 0, 0, 0);
  cursor.setDate(cursor.getDate() - cursor.getDay());
  for (let i = 0; i < 104; i++) {
    const key = cursor.toISOString().slice(0, 10);
    if (weekBuckets.has(key)) {
      streakWeeks += 1;
      cursor.setDate(cursor.getDate() - 7);
    } else if (i === 0) {
      // Allow current week to be in progress
      cursor.setDate(cursor.getDate() - 7);
    } else {
      break;
    }
  }

  // Generate coaching-style insights (Caliber signature touch)
  const insights: StrengthOverview['insights'] = [];
  if (workouts.length === 0) {
    insights.push({
      type: 'info',
      title: 'Log or import your workouts',
      detail: 'Import your Hevy CSV export or start a live session to unlock your Caliber-style Strength Score and balance analysis.',
    });
  } else {
    const sorted = [...activeMuscles].sort((a, b) => b.score - a.score);
    if (sorted.length >= 2) {
      const strongest = sorted[0];
      const lagging = sorted[sorted.length - 1];
      const gap = strongest.score - lagging.score;
      if (gap > 110) {
        insights.push({
          type: 'focus',
          title: `Bring up ${lagging.label}`,
          detail: `${strongest.label} (${strongest.score}) leads ${lagging.label} (${lagging.score}) by ${gap} pts. Add 2–4 weekly sets to tighten your balance score.`,
        });
      } else {
        insights.push({
          type: 'positive',
          title: 'Well-balanced physique',
          detail: `Your muscle group scores sit within ${gap} pts of each other — strong symmetry across your training.`,
        });
      }
    }

    if (pushPullRatio > 1.35) {
      insights.push({
        type: 'focus',
        title: `Push-heavy balance (${pushPullRatio}:1)`,
        detail: 'Pair more rowing or vertical pulling with your pressing to protect shoulder health and posture.',
      });
    } else if (pushPullRatio < 0.7) {
      insights.push({
        type: 'info',
        title: `Pull-dominant ratio (${pushPullRatio}:1)`,
        detail: 'Back volume is strongly ahead of pressing. You have room to push chest and overhead pressing volume.',
      });
    } else if (pushSets > 0 && pullSets > 0) {
      insights.push({
        type: 'positive',
        title: `Ideal push/pull ratio (${pushPullRatio}:1)`,
        detail: 'Balanced horizontal and vertical pressing vs. pulling over the last 30 days.',
      });
    }

    const biggestGain = [...muscles].sort((a, b) => b.trendDelta - a.trendDelta)[0];
    if (biggestGain && biggestGain.trendDelta > 10) {
      insights.push({
        type: 'positive',
        title: `${biggestGain.label} trending +${biggestGain.trendDelta} pts`,
        detail: `Progressive overload is paying off — best recent lift: ${biggestGain.bestExercise ?? biggestGain.label}.`,
      });
    }
  }

  return {
    overallScore,
    overallTier: getTierForScore(overallScore),
    previousScore,
    scoreDelta: previousScore > 0 ? overallScore - previousScore : 0,
    balanceScore,
    pushPullRatio,
    muscles,
    weeklyWorkouts,
    streakWeeks,
    totalVolume30d: Math.round(totalVolume30d),
    insights: insights.slice(0, 3),
  };
}

export interface ExerciseHistoryPoint {
  date: string;
  label: string;
  fullLabel: string;
  workoutId: string;
  workoutTitle: string;
  bestWeightLbs: number;
  bestReps: number;
  bestE1rmLbs: number;
  volumeLbs: number;
  sets: WorkoutSet[];
}

export function getExerciseHistory(workouts: Workout[], exerciseName: string): ExerciseHistoryPoint[] {
  const target = exerciseName.toLowerCase();
  const points: ExerciseHistoryPoint[] = [];
  const asc = [...workouts].sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());

  for (const w of asc) {
    const matched = w.exercises.filter((e) => e.name.toLowerCase() === target);
    if (matched.length === 0) continue;

    let bestE1rmLbs = 0;
    let bestWeightLbs = 0;
    let bestReps = 0;
    let volumeLbs = 0;
    const allSets: WorkoutSet[] = [];

    for (const ex of matched) {
      for (const s of ex.sets) {
        allSets.push(s);
        if (!isWorkingSet(s)) continue;
        volumeLbs += setVolumeLbs(s);
        const wLbs = s.weightLbs ?? 0;
        const r = s.reps ?? 0;
        const e1rm = estimate1RM(wLbs, r);
        if (e1rm > bestE1rmLbs) {
          bestE1rmLbs = e1rm;
          bestWeightLbs = wLbs;
          bestReps = r;
        }
      }
    }

    if (allSets.length === 0) continue;
    const d = new Date(w.startTime);
    points.push({
      date: w.startTime,
      label: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: '2-digit' }),
      fullLabel: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      workoutId: w.id,
      workoutTitle: w.title,
      bestWeightLbs,
      bestReps,
      bestE1rmLbs: Math.round(bestE1rmLbs * 10) / 10,
      volumeLbs: Math.round(volumeLbs),
      sets: allSets,
    });
  }

  return points;
}

/**
 * Returns the most recent previous working sets for a given exercise (used inline in Hevy-style logger).
 */
export function getPreviousSetsForExercise(workouts: Workout[], exerciseName: string): WorkoutSet[] {
  const target = exerciseName.toLowerCase();
  const desc = sortWorkoutsDesc(workouts);
  for (const w of desc) {
    const found = w.exercises.find((e) => e.name.toLowerCase() === target);
    if (found && found.sets.length > 0) {
      return found.sets;
    }
  }
  return [];
}

export function getWeeklyVolumeSeries(workouts: Workout[], weeks = 12): {
  week: string;
  fullLabel: string;
  volumeLbs: number;
  workouts: number;
  sets: number;
}[] {
  if (workouts.length === 0) return [];
  const latest = Math.max(...workouts.map((w) => new Date(w.startTime).getTime()));
  const endWeek = new Date(latest);
  endWeek.setHours(0, 0, 0, 0);
  endWeek.setDate(endWeek.getDate() - endWeek.getDay());

  const buckets = new Map<string, { week: string; fullLabel: string; volumeLbs: number; workouts: number; sets: number }>();
  for (let i = weeks - 1; i >= 0; i--) {
    const d = new Date(endWeek);
    d.setDate(d.getDate() - i * 7);
    const key = d.toISOString().slice(0, 10);
    buckets.set(key, {
      week: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: '2-digit' }),
      fullLabel: `Week of ${d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`,
      volumeLbs: 0,
      workouts: 0,
      sets: 0,
    });
  }

  for (const w of workouts) {
    const d = new Date(w.startTime);
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - d.getDay());
    const key = d.toISOString().slice(0, 10);
    const bucket = buckets.get(key);
    if (!bucket) continue;
    bucket.workouts += 1;
    bucket.volumeLbs += Math.round(workoutVolumeLbs(w));
    bucket.sets += workoutWorkingSets(w);
  }

  return [...buckets.values()];
}

export function getScoreHistorySeries(workouts: Workout[], profile: UserProfile, pointsCount = 8): {
  label: string;
  fullLabel: string;
  score: number;
}[] {
  if (workouts.length === 0) return [];
  const latest = Math.max(...workouts.map((w) => new Date(w.startTime).getTime()));
  const dayMs = 24 * 60 * 60 * 1000;
  const result: { label: string; fullLabel: string; score: number }[] = [];

  for (let i = pointsCount - 1; i >= 0; i--) {
    const end = latest - i * 14 * dayMs;
    const start = end - 56 * dayMs;
    const stats = bestScoreForWindow(workouts, profile, start, end + dayMs);
    const scores = Object.values(stats).map((s) => s.score).filter((v) => v > 0);
    const avg = scores.length > 0 ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0;
    if (avg > 0) {
      const endDate = new Date(end);
      result.push({
        label: endDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: '2-digit' }),
        fullLabel: endDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
        score: avg,
      });
    }
  }
  return result;
}

export function detectPersonalRecords(workouts: Workout[]): PersonalRecord[] {
  const asc = [...workouts].sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());
  const best1rm = new Map<string, number>();
  const prs: PersonalRecord[] = [];

  for (const w of asc) {
    for (const ex of w.exercises) {
      const key = ex.name.toLowerCase();
      let sessionBest = 0;
      let sessionW = 0;
      let sessionR = 0;
      for (const s of ex.sets) {
        if (!isWorkingSet(s)) continue;
        const e = estimate1RM(s.weightLbs, s.reps);
        if (e > sessionBest) {
          sessionBest = e;
          sessionW = s.weightLbs ?? 0;
          sessionR = s.reps ?? 0;
        }
      }
      if (sessionBest <= 0) continue;
      const prev = best1rm.get(key) ?? 0;
      if (sessionBest > prev && prev > 0) {
        prs.push({
          id: `${w.id}-${key}`,
          exerciseName: ex.name,
          type: '1RM',
          value: Math.round(sessionBest * 10) / 10,
          weightLbs: sessionW,
          reps: sessionR,
          date: w.startTime,
          workoutId: w.id,
          workoutTitle: w.title,
        });
      }
      if (sessionBest > prev) {
        best1rm.set(key, sessionBest);
      }
    }
  }

  return prs.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
}

export function getAllUniqueExercises(workouts: Workout[]): {
  name: string;
  count: number;
  lastDate: string;
  bestE1rmLbs: number;
  bestWeightLbs: number;
  totalVolumeLbs: number;
}[] {
  const map = new Map<
    string,
    { name: string; count: number; lastDate: string; bestE1rmLbs: number; bestWeightLbs: number; totalVolumeLbs: number }
  >();

  for (const w of workouts) {
    for (const ex of w.exercises) {
      const key = ex.name.toLowerCase();
      let entry = map.get(key);
      if (!entry) {
        entry = {
          name: ex.name,
          count: 0,
          lastDate: w.startTime,
          bestE1rmLbs: 0,
          bestWeightLbs: 0,
          totalVolumeLbs: 0,
        };
        map.set(key, entry);
      }
      entry.count += 1;
      if (new Date(w.startTime).getTime() > new Date(entry.lastDate).getTime()) {
        entry.lastDate = w.startTime;
      }
      for (const s of ex.sets) {
        if (!isWorkingSet(s)) continue;
        entry.totalVolumeLbs += setVolumeLbs(s);
        const wLbs = s.weightLbs ?? 0;
        const e1 = estimate1RM(wLbs, s.reps);
        if (e1 > entry.bestE1rmLbs) entry.bestE1rmLbs = Math.round(e1 * 10) / 10;
        if (wLbs > entry.bestWeightLbs) entry.bestWeightLbs = wLbs;
      }
    }
  }

  return [...map.values()].sort((a, b) => b.count - a.count);
}

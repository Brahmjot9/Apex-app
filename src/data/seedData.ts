import { Routine, UserProfile, Workout, WorkoutSet } from '../types';
import { uid } from '../lib/units';

export const DEFAULT_PROFILE: UserProfile = {
  name: 'Athlete',
  bodyweightLbs: 175,
  weightUnit: 'lbs',
  sex: 'male',
  weeklyWorkoutGoal: 4,
  defaultRestSeconds: 90,
  weeklySetTargets: {
    chest: 12,
    back: 14,
    legs: 14,
    shoulders: 10,
    arms: 10,
    core: 8,
  },
};

export const DEFAULT_ROUTINES: Routine[] = [
  {
    id: 'routine-push',
    name: 'Push — Chest, Shoulders & Triceps',
    description: 'Progressive overload barbell bench focus paired with incline hypertrophy and lateral delt volume.',
    folder: 'PPL Split',
    updatedAt: new Date().toISOString(),
    exercises: [
      {
        id: 'r-ex-1',
        name: 'Bench Press (Barbell)',
        supersetId: null,
        notes: 'Controlled descent, brief pause on chest.',
        restSeconds: 150,
        sets: [
          { setType: 'warmup', targetWeightLbs: 135, targetReps: 8 },
          { setType: 'normal', targetWeightLbs: 195, targetReps: 6 },
          { setType: 'normal', targetWeightLbs: 195, targetReps: 6 },
          { setType: 'normal', targetWeightLbs: 195, targetReps: 6 },
        ],
      },
      {
        id: 'r-ex-2',
        name: 'Incline Bench Press (Dumbbell)',
        supersetId: null,
        notes: '30° bench angle, full stretch.',
        restSeconds: 120,
        sets: [
          { setType: 'normal', targetWeightLbs: 70, targetReps: 10 },
          { setType: 'normal', targetWeightLbs: 70, targetReps: 10 },
          { setType: 'normal', targetWeightLbs: 70, targetReps: 9 },
        ],
      },
      {
        id: 'r-ex-3',
        name: 'Overhead Press (Barbell)',
        supersetId: null,
        notes: 'Brace core and squeeze glutes.',
        restSeconds: 120,
        sets: [
          { setType: 'normal', targetWeightLbs: 115, targetReps: 8 },
          { setType: 'normal', targetWeightLbs: 115, targetReps: 8 },
          { setType: 'normal', targetWeightLbs: 115, targetReps: 7 },
        ],
      },
      {
        id: 'r-ex-4',
        name: 'Lateral Raise (Dumbbell)',
        supersetId: 1,
        notes: 'Superset with rope pushdown.',
        restSeconds: 75,
        sets: [
          { setType: 'normal', targetWeightLbs: 25, targetReps: 15 },
          { setType: 'normal', targetWeightLbs: 25, targetReps: 14 },
          { setType: 'dropset', targetWeightLbs: 20, targetReps: 12 },
        ],
      },
      {
        id: 'r-ex-5',
        name: 'Triceps Rope Pushdown',
        supersetId: 1,
        notes: 'Flared wrist lock at bottom.',
        restSeconds: 75,
        sets: [
          { setType: 'normal', targetWeightLbs: 65, targetReps: 12 },
          { setType: 'normal', targetWeightLbs: 65, targetReps: 12 },
          { setType: 'failure', targetWeightLbs: 60, targetReps: 14 },
        ],
      },
    ],
  },
  {
    id: 'routine-pull',
    name: 'Pull — Back, Rear Delts & Biceps',
    description: 'Vertical and horizontal pull balance with posture work and arm isolation.',
    folder: 'PPL Split',
    updatedAt: new Date().toISOString(),
    exercises: [
      {
        id: 'r-ex-6',
        name: 'Deadlift (Barbell)',
        supersetId: null,
        notes: 'Pull slack out before driving floor away.',
        restSeconds: 180,
        sets: [
          { setType: 'warmup', targetWeightLbs: 185, targetReps: 5 },
          { setType: 'normal', targetWeightLbs: 295, targetReps: 5 },
          { setType: 'normal', targetWeightLbs: 315, targetReps: 4 },
        ],
      },
      {
        id: 'r-ex-7',
        name: 'Lat Pulldown (Cable)',
        supersetId: null,
        notes: 'Drive elbows down into back pockets.',
        restSeconds: 90,
        sets: [
          { setType: 'normal', targetWeightLbs: 155, targetReps: 10 },
          { setType: 'normal', targetWeightLbs: 155, targetReps: 10 },
          { setType: 'normal', targetWeightLbs: 165, targetReps: 8 },
        ],
      },
      {
        id: 'r-ex-8',
        name: 'Seated Cable Row - Bar Grip',
        supersetId: null,
        notes: 'Pause briefly at sternum.',
        restSeconds: 90,
        sets: [
          { setType: 'normal', targetWeightLbs: 145, targetReps: 12 },
          { setType: 'normal', targetWeightLbs: 155, targetReps: 10 },
          { setType: 'normal', targetWeightLbs: 155, targetReps: 10 },
        ],
      },
      {
        id: 'r-ex-9',
        name: 'Face Pull',
        supersetId: 1,
        notes: 'External rotation at peak contraction.',
        restSeconds: 60,
        sets: [
          { setType: 'normal', targetWeightLbs: 55, targetReps: 15 },
          { setType: 'normal', targetWeightLbs: 55, targetReps: 15 },
          { setType: 'normal', targetWeightLbs: 55, targetReps: 15 },
        ],
      },
      {
        id: 'r-ex-10',
        name: 'Hammer Curl (Dumbbell)',
        supersetId: 1,
        notes: 'Zero momentum.',
        restSeconds: 60,
        sets: [
          { setType: 'normal', targetWeightLbs: 35, targetReps: 12 },
          { setType: 'normal', targetWeightLbs: 35, targetReps: 11 },
          { setType: 'normal', targetWeightLbs: 35, targetReps: 10 },
        ],
      },
    ],
  },
  {
    id: 'routine-legs',
    name: 'Legs & Core — Lower Strength',
    description: 'Quad and posterior-chain compound session finished with weighted abs.',
    folder: 'PPL Split',
    updatedAt: new Date().toISOString(),
    exercises: [
      {
        id: 'r-ex-11',
        name: 'Squat (Barbell)',
        supersetId: null,
        notes: 'Depth below parallel.',
        restSeconds: 180,
        sets: [
          { setType: 'warmup', targetWeightLbs: 135, targetReps: 8 },
          { setType: 'normal', targetWeightLbs: 235, targetReps: 6 },
          { setType: 'normal', targetWeightLbs: 245, targetReps: 5 },
          { setType: 'normal', targetWeightLbs: 245, targetReps: 5 },
        ],
      },
      {
        id: 'r-ex-12',
        name: 'Romanian Deadlift (Barbell)',
        supersetId: null,
        notes: 'Soft knees, hinge hips back.',
        restSeconds: 120,
        sets: [
          { setType: 'normal', targetWeightLbs: 205, targetReps: 9 },
          { setType: 'normal', targetWeightLbs: 215, targetReps: 8 },
          { setType: 'normal', targetWeightLbs: 215, targetReps: 8 },
        ],
      },
      {
        id: 'r-ex-13',
        name: 'Leg Press (Machine)',
        supersetId: null,
        notes: 'Control eccentric.',
        restSeconds: 90,
        sets: [
          { setType: 'normal', targetWeightLbs: 360, targetReps: 12 },
          { setType: 'normal', targetWeightLbs: 410, targetReps: 10 },
          { setType: 'normal', targetWeightLbs: 410, targetReps: 10 },
        ],
      },
      {
        id: 'r-ex-14',
        name: 'Seated Leg Curl (Machine)',
        supersetId: null,
        notes: 'Full squeeze at bottom.',
        restSeconds: 75,
        sets: [
          { setType: 'normal', targetWeightLbs: 115, targetReps: 12 },
          { setType: 'normal', targetWeightLbs: 125, targetReps: 10 },
          { setType: 'normal', targetWeightLbs: 125, targetReps: 10 },
        ],
      },
      {
        id: 'r-ex-15',
        name: 'Cable Crunch',
        supersetId: null,
        notes: 'Round spine intentionally, hips fixed.',
        restSeconds: 60,
        sets: [
          { setType: 'normal', targetWeightLbs: 95, targetReps: 15 },
          { setType: 'normal', targetWeightLbs: 105, targetReps: 14 },
          { setType: 'normal', targetWeightLbs: 105, targetReps: 12 },
        ],
      },
    ],
  },
];

function makeSet(idx: number, weightLbs: number, reps: number, setType: WorkoutSet['setType'] = 'normal', rpe: number | null = 8): WorkoutSet {
  return {
    id: uid('s'),
    setIndex: idx,
    setType,
    weightLbs,
    reps,
    distanceMiles: null,
    durationSeconds: null,
    rpe,
    completed: true,
  };
}

/**
 * Generates 10 weeks of realistic progressive overload workout history so users immediately see
 * the Caliber Strength Score, Balance Radar, Trend Charts, PR badges, and ghost values in action.
 */
export function createSeedWorkouts(): Workout[] {
  const workouts: Workout[] = [];
  const now = new Date();
  now.setHours(18, 0, 0, 0);

  for (let week = 9; week >= 0; week--) {
    const p = 9 - week; // progression index 0..9

    // PUSH DAY
    const pushStart = new Date(now.getTime() - (week * 7 + 1) * 24 * 60 * 60 * 1000);
    const pushEnd = new Date(pushStart.getTime() + (58 + (p % 3) * 4) * 60 * 1000);
    const benchTop = 175 + Math.floor(p * 2.8 / 2.5) * 2.5;
    const inclineDb = 60 + Math.floor(p / 3) * 5;
    const ohpTop = 100 + Math.floor(p / 2) * 2.5;

    workouts.push({
      id: `seed-push-${week}`,
      title: 'Push — Hypertrophy & Strength',
      startTime: pushStart.toISOString(),
      endTime: pushEnd.toISOString(),
      description: p === 9 ? 'Hit a clean Bench PR! Shoulders felt strong.' : 'Focused on controlled eccentrics and progressive overload.',
      source: 'seed',
      exercises: [
        {
          id: uid('ex'),
          name: 'Bench Press (Barbell)',
          supersetId: null,
          notes: 'Brief chest pause on first rep',
          sets: [
            makeSet(0, 135, 8, 'warmup', 6),
            makeSet(1, benchTop, 6, 'normal', 8),
            makeSet(2, benchTop + (p >= 6 ? 5 : 0), 6, 'normal', 8.5),
            makeSet(3, benchTop + (p >= 8 ? 10 : 5), p >= 8 ? 5 : 6, 'normal', 9),
          ],
        },
        {
          id: uid('ex'),
          name: 'Incline Bench Press (Dumbbell)',
          supersetId: null,
          notes: '30° bench angle',
          sets: [
            makeSet(0, inclineDb, 10, 'normal', 8),
            makeSet(1, inclineDb, 10, 'normal', 8.5),
            makeSet(2, inclineDb, 8 + (p % 3), 'normal', 9),
          ],
        },
        {
          id: uid('ex'),
          name: 'Overhead Press (Barbell)',
          supersetId: null,
          notes: '',
          sets: [
            makeSet(0, ohpTop, 8, 'normal', 8),
            makeSet(1, ohpTop, 8, 'normal', 8.5),
            makeSet(2, ohpTop + 5, 6, 'normal', 9),
          ],
        },
        {
          id: uid('ex'),
          name: 'Lateral Raise (Dumbbell)',
          supersetId: 1,
          notes: 'Superset with rope pushdown',
          sets: [
            makeSet(0, 20 + (p >= 5 ? 5 : 0), 15, 'normal', 8.5),
            makeSet(1, 20 + (p >= 5 ? 5 : 0), 14, 'normal', 9),
            makeSet(2, 20, 13, 'dropset', 9.5),
          ],
        },
        {
          id: uid('ex'),
          name: 'Triceps Rope Pushdown',
          supersetId: 1,
          notes: '',
          sets: [
            makeSet(0, 55 + Math.floor(p / 2) * 5, 12, 'normal', 8),
            makeSet(1, 55 + Math.floor(p / 2) * 5, 12, 'normal', 8.5),
            makeSet(2, 55 + Math.floor(p / 2) * 5, 11, 'failure', 10),
          ],
        },
      ],
    });

    // PULL DAY
    const pullStart = new Date(now.getTime() - (week * 7 + 3) * 24 * 60 * 60 * 1000);
    const pullEnd = new Date(pullStart.getTime() + (62 + (p % 2) * 6) * 60 * 1000);
    const dlTop = 265 + p * 5;
    const pullLat = 135 + Math.floor(p / 2) * 5;
    const rowW = 130 + Math.floor(p / 2) * 5;

    workouts.push({
      id: `seed-pull-${week}`,
      title: 'Pull — Back & Arms',
      startTime: pullStart.toISOString(),
      endTime: pullEnd.toISOString(),
      description: 'Solid deadlift bar speed and crisp lat contraction.',
      source: 'seed',
      exercises: [
        {
          id: uid('ex'),
          name: 'Deadlift (Barbell)',
          supersetId: null,
          notes: '',
          sets: [
            makeSet(0, 185, 5, 'warmup', 5.5),
            makeSet(1, dlTop - 20, 5, 'normal', 7.5),
            makeSet(2, dlTop, 5, 'normal', 8.5),
          ],
        },
        {
          id: uid('ex'),
          name: 'Lat Pulldown (Cable)',
          supersetId: null,
          notes: 'Full stretch at top',
          sets: [
            makeSet(0, pullLat, 10, 'normal', 8),
            makeSet(1, pullLat + 5, 9, 'normal', 8.5),
            makeSet(2, pullLat + 5, 8, 'normal', 9),
          ],
        },
        {
          id: uid('ex'),
          name: 'Seated Cable Row - Bar Grip',
          supersetId: null,
          notes: '',
          sets: [
            makeSet(0, rowW, 11, 'normal', 8),
            makeSet(1, rowW, 10, 'normal', 8.5),
            makeSet(2, rowW + 5, 9, 'normal', 9),
          ],
        },
        {
          id: uid('ex'),
          name: 'Face Pull',
          supersetId: 1,
          notes: 'Squeeze rear delts',
          sets: [
            makeSet(0, 45 + Math.floor(p / 3) * 5, 15, 'normal', 7.5),
            makeSet(1, 45 + Math.floor(p / 3) * 5, 15, 'normal', 8),
            makeSet(2, 45 + Math.floor(p / 3) * 5, 14, 'normal', 8.5),
          ],
        },
        {
          id: uid('ex'),
          name: 'Hammer Curl (Dumbbell)',
          supersetId: 1,
          notes: '',
          sets: [
            makeSet(0, 30 + (p >= 4 ? 5 : 0), 12, 'normal', 8.5),
            makeSet(1, 30 + (p >= 4 ? 5 : 0), 11, 'normal', 9),
            makeSet(2, 30 + (p >= 4 ? 5 : 0), 10, 'normal', 9),
          ],
        },
      ],
    });

    // LEGS DAY
    const legStart = new Date(now.getTime() - (week * 7 + 5) * 24 * 60 * 60 * 1000);
    const legEnd = new Date(legStart.getTime() + (66 + (p % 3) * 3) * 60 * 1000);
    const sqTop = 205 + p * 5;
    const rdlTop = 185 + p * 5;

    workouts.push({
      id: `seed-legs-${week}`,
      title: 'Legs & Core',
      startTime: legStart.toISOString(),
      endTime: legEnd.toISOString(),
      description: 'Deep squats and steady tempo RDLs.',
      source: 'seed',
      exercises: [
        {
          id: uid('ex'),
          name: 'Squat (Barbell)',
          supersetId: null,
          notes: 'High bar, belt on top sets',
          sets: [
            makeSet(0, 135, 8, 'warmup', 5.5),
            makeSet(1, sqTop, 6, 'normal', 8),
            makeSet(2, sqTop + 5, 5, 'normal', 8.5),
            makeSet(3, sqTop + 5, 5, 'normal', 9),
          ],
        },
        {
          id: uid('ex'),
          name: 'Romanian Deadlift (Barbell)',
          supersetId: null,
          notes: '',
          sets: [
            makeSet(0, rdlTop, 8, 'normal', 8),
            makeSet(1, rdlTop, 8, 'normal', 8.5),
            makeSet(2, rdlTop + 10, 7, 'normal', 9),
          ],
        },
        {
          id: uid('ex'),
          name: 'Leg Press (Machine)',
          supersetId: null,
          notes: '',
          sets: [
            makeSet(0, 320 + p * 10, 12, 'normal', 8),
            makeSet(1, 340 + p * 10, 10, 'normal', 8.5),
          ],
        },
        {
          id: uid('ex'),
          name: 'Seated Leg Curl (Machine)',
          supersetId: null,
          notes: '',
          sets: [
            makeSet(0, 105 + Math.floor(p / 2) * 5, 12, 'normal', 8),
            makeSet(1, 105 + Math.floor(p / 2) * 5, 11, 'normal', 8.5),
          ],
        },
        {
          id: uid('ex'),
          name: 'Cable Crunch',
          supersetId: null,
          notes: '',
          sets: [
            makeSet(0, 80 + Math.floor(p / 2) * 5, 15, 'normal', 8),
            makeSet(1, 80 + Math.floor(p / 2) * 5, 14, 'normal', 8.5),
            makeSet(2, 85 + Math.floor(p / 2) * 5, 12, 'normal', 9),
          ],
        },
      ],
    });
  }

  return workouts.sort((a, b) => new Date(b.startTime).getTime() - new Date(a.startTime).getTime());
}

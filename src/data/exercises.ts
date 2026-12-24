import { EquipmentType, ExerciseMeta, MovementPattern, MuscleGroup } from '../types';

export const MUSCLE_GROUPS: { id: MuscleGroup; label: string; color: string; bgClass: string }[] = [
  { id: 'chest', label: 'Chest', color: '#3b82f6', bgClass: 'bg-blue-500' },
  { id: 'back', label: 'Back', color: '#10b981', bgClass: 'bg-emerald-500' },
  { id: 'legs', label: 'Legs', color: '#8b5cf6', bgClass: 'bg-violet-500' },
  { id: 'shoulders', label: 'Shoulders', color: '#f59e0b', bgClass: 'bg-amber-500' },
  { id: 'arms', label: 'Arms', color: '#ec4899', bgClass: 'bg-pink-500' },
  { id: 'core', label: 'Core', color: '#06b6d4', bgClass: 'bg-cyan-500' },
];

export const MUSCLE_GROUP_MAP: Record<MuscleGroup, { id: MuscleGroup; label: string; color: string; bgClass: string }> =
  Object.fromEntries(MUSCLE_GROUPS.map((m) => [m.id, m])) as Record<
    MuscleGroup,
    { id: MuscleGroup; label: string; color: string; bgClass: string }
  >;

export const EXERCISE_LIBRARY: ExerciseMeta[] = [
  // CHEST
  {
    id: 'bench-press-barbell',
    name: 'Bench Press (Barbell)',
    muscleGroup: 'chest',
    primaryMuscles: ['Chest'],
    secondaryMuscles: ['Triceps', 'Front Delts'],
    equipment: 'Barbell',
    movementPattern: 'push',
    standards: {
      male: [0.5, 0.75, 1.0, 1.25, 1.5, 1.85],
      female: [0.3, 0.45, 0.65, 0.85, 1.05, 1.3],
    },
    aliases: ['barbell bench press', 'flat bench press', 'bench press'],
  },
  {
    id: 'incline-bench-press-barbell',
    name: 'Incline Bench Press (Barbell)',
    muscleGroup: 'chest',
    primaryMuscles: ['Chest'],
    secondaryMuscles: ['Front Delts', 'Triceps'],
    equipment: 'Barbell',
    movementPattern: 'push',
    standards: {
      male: [0.42, 0.62, 0.85, 1.05, 1.28, 1.55],
      female: [0.25, 0.38, 0.55, 0.72, 0.9, 1.1],
    },
  },
  {
    id: 'incline-bench-press-dumbbell',
    name: 'Incline Bench Press (Dumbbell)',
    muscleGroup: 'chest',
    primaryMuscles: ['Chest'],
    secondaryMuscles: ['Front Delts', 'Triceps'],
    equipment: 'Dumbbell',
    movementPattern: 'push',
    standards: {
      male: [0.22, 0.33, 0.46, 0.58, 0.7, 0.85],
      female: [0.13, 0.2, 0.28, 0.38, 0.48, 0.6],
    },
    aliases: ['incline dumbbell press', 'incline db bench press'],
  },
  {
    id: 'bench-press-dumbbell',
    name: 'Bench Press (Dumbbell)',
    muscleGroup: 'chest',
    primaryMuscles: ['Chest'],
    secondaryMuscles: ['Triceps', 'Front Delts'],
    equipment: 'Dumbbell',
    movementPattern: 'push',
    standards: {
      male: [0.24, 0.36, 0.5, 0.63, 0.76, 0.92],
      female: [0.14, 0.22, 0.32, 0.42, 0.52, 0.65],
    },
    aliases: ['dumbbell bench press', 'db bench press'],
  },
  {
    id: 'chest-press-machine',
    name: 'Chest Press (Machine)',
    muscleGroup: 'chest',
    primaryMuscles: ['Chest'],
    secondaryMuscles: ['Triceps', 'Front Delts'],
    equipment: 'Machine',
    movementPattern: 'push',
    standards: {
      male: [0.55, 0.8, 1.1, 1.35, 1.6, 1.95],
      female: [0.32, 0.48, 0.7, 0.9, 1.1, 1.35],
    },
  },
  {
    id: 'chest-fly-cable',
    name: 'Cable Fly Crossovers',
    muscleGroup: 'chest',
    primaryMuscles: ['Chest'],
    secondaryMuscles: ['Front Delts'],
    equipment: 'Cable',
    movementPattern: 'isolation',
    aliases: ['chest fly (cable)', 'cable chest fly', 'cable crossover'],
  },
  {
    id: 'chest-fly-machine',
    name: 'Butterfly (Pec Deck)',
    muscleGroup: 'chest',
    primaryMuscles: ['Chest'],
    secondaryMuscles: ['Front Delts'],
    equipment: 'Machine',
    movementPattern: 'isolation',
    aliases: ['pec deck', 'chest fly (machine)', 'machine fly'],
  },
  {
    id: 'chest-fly-dumbbell',
    name: 'Chest Fly (Dumbbell)',
    muscleGroup: 'chest',
    primaryMuscles: ['Chest'],
    secondaryMuscles: ['Front Delts'],
    equipment: 'Dumbbell',
    movementPattern: 'isolation',
  },
  {
    id: 'chest-dip',
    name: 'Chest Dip',
    muscleGroup: 'chest',
    primaryMuscles: ['Chest'],
    secondaryMuscles: ['Triceps', 'Front Delts'],
    equipment: 'Bodyweight',
    movementPattern: 'push',
    isBodyweight: true,
    aliases: ['dips', 'parallel bar dip'],
  },
  {
    id: 'push-up',
    name: 'Push Up',
    muscleGroup: 'chest',
    primaryMuscles: ['Chest'],
    secondaryMuscles: ['Triceps', 'Front Delts', 'Abs'],
    equipment: 'Bodyweight',
    movementPattern: 'push',
    isBodyweight: true,
  },

  // BACK
  {
    id: 'deadlift-barbell',
    name: 'Deadlift (Barbell)',
    muscleGroup: 'back',
    primaryMuscles: ['Lower Back', 'Hamstrings', 'Glutes'],
    secondaryMuscles: ['Upper Back', 'Quads', 'Forearms'],
    equipment: 'Barbell',
    movementPattern: 'hinge',
    standards: {
      male: [0.95, 1.35, 1.75, 2.15, 2.55, 3.0],
      female: [0.65, 0.95, 1.25, 1.55, 1.85, 2.2],
    },
    aliases: ['conventional deadlift', 'barbell deadlift'],
  },
  {
    id: 'bent-over-row-barbell',
    name: 'Bent Over Row (Barbell)',
    muscleGroup: 'back',
    primaryMuscles: ['Upper Back', 'Lats'],
    secondaryMuscles: ['Biceps', 'Lower Back', 'Rear Delts'],
    equipment: 'Barbell',
    movementPattern: 'pull',
    standards: {
      male: [0.45, 0.65, 0.88, 1.1, 1.35, 1.65],
      female: [0.28, 0.42, 0.58, 0.74, 0.9, 1.1],
    },
    aliases: ['barbell row', 'bent over row'],
  },
  {
    id: 'pull-up',
    name: 'Pull Up',
    muscleGroup: 'back',
    primaryMuscles: ['Lats'],
    secondaryMuscles: ['Biceps', 'Upper Back'],
    equipment: 'Bodyweight',
    movementPattern: 'pull',
    isBodyweight: true,
    aliases: ['pullup', 'weighted pull up'],
  },
  {
    id: 'chin-up',
    name: 'Chin Up',
    muscleGroup: 'back',
    primaryMuscles: ['Lats', 'Biceps'],
    secondaryMuscles: ['Upper Back'],
    equipment: 'Bodyweight',
    movementPattern: 'pull',
    isBodyweight: true,
  },
  {
    id: 'lat-pulldown-cable',
    name: 'Lat Pulldown (Cable)',
    muscleGroup: 'back',
    primaryMuscles: ['Lats'],
    secondaryMuscles: ['Biceps', 'Upper Back'],
    equipment: 'Cable',
    movementPattern: 'pull',
    standards: {
      male: [0.5, 0.72, 0.95, 1.15, 1.38, 1.65],
      female: [0.32, 0.48, 0.65, 0.82, 1.0, 1.2],
    },
    aliases: ['lat pulldown', 'wide grip lat pulldown'],
  },
  {
    id: 'seated-cable-row',
    name: 'Seated Cable Row - Bar Grip',
    muscleGroup: 'back',
    primaryMuscles: ['Upper Back', 'Lats'],
    secondaryMuscles: ['Biceps', 'Rear Delts'],
    equipment: 'Cable',
    movementPattern: 'pull',
    standards: {
      male: [0.48, 0.7, 0.92, 1.15, 1.38, 1.65],
      female: [0.32, 0.46, 0.62, 0.78, 0.95, 1.15],
    },
    aliases: ['seated cable row', 'cable row', 'seated row'],
  },
  {
    id: 'dumbbell-row',
    name: 'Dumbbell Row',
    muscleGroup: 'back',
    primaryMuscles: ['Lats', 'Upper Back'],
    secondaryMuscles: ['Biceps', 'Rear Delts'],
    equipment: 'Dumbbell',
    movementPattern: 'pull',
    standards: {
      male: [0.24, 0.36, 0.5, 0.64, 0.78, 0.95],
      female: [0.15, 0.24, 0.34, 0.44, 0.54, 0.66],
    },
    aliases: ['one arm dumbbell row', 'single arm dumbbell row', 'bent over row (dumbbell)'],
  },
  {
    id: 'iso-lateral-row',
    name: 'Iso-Lateral Row (Machine)',
    muscleGroup: 'back',
    primaryMuscles: ['Upper Back', 'Lats'],
    secondaryMuscles: ['Biceps', 'Rear Delts'],
    equipment: 'Machine',
    movementPattern: 'pull',
  },
  {
    id: 't-bar-row',
    name: 'T Bar Row',
    muscleGroup: 'back',
    primaryMuscles: ['Upper Back', 'Lats'],
    secondaryMuscles: ['Biceps', 'Lower Back'],
    equipment: 'Barbell',
    movementPattern: 'pull',
  },
  {
    id: 'chest-supported-row',
    name: 'Seated Row (Machine)',
    muscleGroup: 'back',
    primaryMuscles: ['Upper Back', 'Lats'],
    secondaryMuscles: ['Biceps', 'Rear Delts'],
    equipment: 'Machine',
    movementPattern: 'pull',
  },
  {
    id: 'straight-arm-pulldown',
    name: 'Straight Arm Lat Pulldown (Cable)',
    muscleGroup: 'back',
    primaryMuscles: ['Lats'],
    secondaryMuscles: ['Triceps', 'Abs'],
    equipment: 'Cable',
    movementPattern: 'isolation',
  },
  {
    id: 'shrug-dumbbell',
    name: 'Shrug (Dumbbell)',
    muscleGroup: 'back',
    primaryMuscles: ['Upper Back'],
    secondaryMuscles: ['Forearms'],
    equipment: 'Dumbbell',
    movementPattern: 'isolation',
    aliases: ['shrug (barbell)', 'barbell shrug', 'dumbbell shrug'],
  },
  {
    id: 'back-extension',
    name: 'Back Extension (Hyperextension)',
    muscleGroup: 'back',
    primaryMuscles: ['Lower Back'],
    secondaryMuscles: ['Glutes', 'Hamstrings'],
    equipment: 'Bodyweight',
    movementPattern: 'hinge',
    isBodyweight: true,
  },

  // LEGS
  {
    id: 'squat-barbell',
    name: 'Squat (Barbell)',
    muscleGroup: 'legs',
    primaryMuscles: ['Quads', 'Glutes'],
    secondaryMuscles: ['Hamstrings', 'Lower Back', 'Abs'],
    equipment: 'Barbell',
    movementPattern: 'squat',
    standards: {
      male: [0.75, 1.05, 1.4, 1.75, 2.1, 2.5],
      female: [0.5, 0.72, 0.98, 1.25, 1.5, 1.8],
    },
    aliases: ['back squat', 'barbell squat'],
  },
  {
    id: 'front-squat-barbell',
    name: 'Front Squat',
    muscleGroup: 'legs',
    primaryMuscles: ['Quads'],
    secondaryMuscles: ['Glutes', 'Abs', 'Upper Back'],
    equipment: 'Barbell',
    movementPattern: 'squat',
    standards: {
      male: [0.6, 0.85, 1.12, 1.4, 1.7, 2.05],
      female: [0.4, 0.58, 0.8, 1.0, 1.22, 1.48],
    },
  },
  {
    id: 'romanian-deadlift-barbell',
    name: 'Romanian Deadlift (Barbell)',
    muscleGroup: 'legs',
    primaryMuscles: ['Hamstrings', 'Glutes'],
    secondaryMuscles: ['Lower Back', 'Forearms'],
    equipment: 'Barbell',
    movementPattern: 'hinge',
    standards: {
      male: [0.65, 0.92, 1.22, 1.52, 1.85, 2.2],
      female: [0.45, 0.65, 0.88, 1.12, 1.38, 1.65],
    },
    aliases: ['rdl', 'barbell rdl'],
  },
  {
    id: 'romanian-deadlift-dumbbell',
    name: 'Romanian Deadlift (Dumbbell)',
    muscleGroup: 'legs',
    primaryMuscles: ['Hamstrings', 'Glutes'],
    secondaryMuscles: ['Lower Back', 'Forearms'],
    equipment: 'Dumbbell',
    movementPattern: 'hinge',
  },
  {
    id: 'leg-press-machine',
    name: 'Leg Press (Machine)',
    muscleGroup: 'legs',
    primaryMuscles: ['Quads', 'Glutes'],
    secondaryMuscles: ['Hamstrings'],
    equipment: 'Machine',
    movementPattern: 'squat',
    standards: {
      male: [1.3, 1.9, 2.6, 3.3, 4.0, 4.8],
      female: [0.9, 1.35, 1.85, 2.35, 2.9, 3.5],
    },
    aliases: ['leg press'],
  },
  {
    id: 'bulgarian-split-squat',
    name: 'Bulgarian Split Squat',
    muscleGroup: 'legs',
    primaryMuscles: ['Quads', 'Glutes'],
    secondaryMuscles: ['Hamstrings'],
    equipment: 'Dumbbell',
    movementPattern: 'lunge',
  },
  {
    id: 'lunge-dumbbell',
    name: 'Walking Lunge (Dumbbell)',
    muscleGroup: 'legs',
    primaryMuscles: ['Quads', 'Glutes'],
    secondaryMuscles: ['Hamstrings'],
    equipment: 'Dumbbell',
    movementPattern: 'lunge',
    aliases: ['lunge', 'lunge (dumbbell)'],
  },
  {
    id: 'leg-extension-machine',
    name: 'Leg Extension (Machine)',
    muscleGroup: 'legs',
    primaryMuscles: ['Quads'],
    secondaryMuscles: [],
    equipment: 'Machine',
    movementPattern: 'isolation',
    standards: {
      male: [0.45, 0.65, 0.9, 1.15, 1.4, 1.7],
      female: [0.3, 0.45, 0.62, 0.8, 0.98, 1.2],
    },
  },
  {
    id: 'seated-leg-curl-machine',
    name: 'Seated Leg Curl (Machine)',
    muscleGroup: 'legs',
    primaryMuscles: ['Hamstrings'],
    secondaryMuscles: [],
    equipment: 'Machine',
    movementPattern: 'isolation',
  },
  {
    id: 'lying-leg-curl-machine',
    name: 'Lying Leg Curl (Machine)',
    muscleGroup: 'legs',
    primaryMuscles: ['Hamstrings'],
    secondaryMuscles: [],
    equipment: 'Machine',
    movementPattern: 'isolation',
  },
  {
    id: 'hip-thrust-barbell',
    name: 'Hip Thrust (Barbell)',
    muscleGroup: 'legs',
    primaryMuscles: ['Glutes'],
    secondaryMuscles: ['Hamstrings'],
    equipment: 'Barbell',
    movementPattern: 'hinge',
  },
  {
    id: 'standing-calf-raise',
    name: 'Standing Calf Raise (Machine)',
    muscleGroup: 'legs',
    primaryMuscles: ['Calves'],
    secondaryMuscles: [],
    equipment: 'Machine',
    movementPattern: 'isolation',
    aliases: ['calf raise', 'seated calf raise'],
  },
  {
    id: 'goblet-squat',
    name: 'Goblet Squat',
    muscleGroup: 'legs',
    primaryMuscles: ['Quads', 'Glutes'],
    secondaryMuscles: ['Abs'],
    equipment: 'Dumbbell',
    movementPattern: 'squat',
  },
  {
    id: 'hack-squat-machine',
    name: 'Hack Squat (Machine)',
    muscleGroup: 'legs',
    primaryMuscles: ['Quads', 'Glutes'],
    secondaryMuscles: ['Hamstrings'],
    equipment: 'Machine',
    movementPattern: 'squat',
  },

  // SHOULDERS
  {
    id: 'overhead-press-barbell',
    name: 'Overhead Press (Barbell)',
    muscleGroup: 'shoulders',
    primaryMuscles: ['Front Delts', 'Side Delts'],
    secondaryMuscles: ['Triceps', 'Upper Back', 'Abs'],
    equipment: 'Barbell',
    movementPattern: 'push',
    standards: {
      male: [0.32, 0.48, 0.65, 0.82, 1.0, 1.22],
      female: [0.2, 0.3, 0.42, 0.55, 0.68, 0.84],
    },
    aliases: ['ohp', 'military press', 'shoulder press (barbell)'],
  },
  {
    id: 'shoulder-press-dumbbell',
    name: 'Shoulder Press (Dumbbell)',
    muscleGroup: 'shoulders',
    primaryMuscles: ['Front Delts', 'Side Delts'],
    secondaryMuscles: ['Triceps'],
    equipment: 'Dumbbell',
    movementPattern: 'push',
    standards: {
      male: [0.16, 0.24, 0.34, 0.44, 0.54, 0.66],
      female: [0.1, 0.16, 0.22, 0.3, 0.38, 0.46],
    },
    aliases: ['seated shoulder press (dumbbell)', 'overhead press (dumbbell)', 'arnold press (dumbbell)'],
  },
  {
    id: 'shoulder-press-machine',
    name: 'Shoulder Press (Machine Plates)',
    muscleGroup: 'shoulders',
    primaryMuscles: ['Front Delts', 'Side Delts'],
    secondaryMuscles: ['Triceps'],
    equipment: 'Machine',
    movementPattern: 'push',
    aliases: ['shoulder press (machine)'],
  },
  {
    id: 'lateral-raise-dumbbell',
    name: 'Lateral Raise (Dumbbell)',
    muscleGroup: 'shoulders',
    primaryMuscles: ['Side Delts'],
    secondaryMuscles: [],
    equipment: 'Dumbbell',
    movementPattern: 'isolation',
    standards: {
      male: [0.07, 0.11, 0.15, 0.2, 0.26, 0.32],
      female: [0.04, 0.07, 0.1, 0.13, 0.17, 0.21],
    },
    aliases: ['side lateral raise', 'db lateral raise'],
  },
  {
    id: 'lateral-raise-cable',
    name: 'Lateral Raise (Cable)',
    muscleGroup: 'shoulders',
    primaryMuscles: ['Side Delts'],
    secondaryMuscles: [],
    equipment: 'Cable',
    movementPattern: 'isolation',
  },
  {
    id: 'face-pull',
    name: 'Face Pull',
    muscleGroup: 'shoulders',
    primaryMuscles: ['Rear Delts'],
    secondaryMuscles: ['Upper Back'],
    equipment: 'Cable',
    movementPattern: 'pull',
  },
  {
    id: 'rear-delt-reverse-fly',
    name: 'Rear Delt Reverse Fly (Machine)',
    muscleGroup: 'shoulders',
    primaryMuscles: ['Rear Delts'],
    secondaryMuscles: ['Upper Back'],
    equipment: 'Machine',
    movementPattern: 'isolation',
    aliases: ['reverse fly', 'rear delt fly'],
  },
  {
    id: 'upright-row-cable',
    name: 'Upright Row (Cable)',
    muscleGroup: 'shoulders',
    primaryMuscles: ['Side Delts', 'Upper Back'],
    secondaryMuscles: ['Biceps'],
    equipment: 'Cable',
    movementPattern: 'pull',
  },

  // ARMS
  {
    id: 'bicep-curl-barbell',
    name: 'Bicep Curl (Barbell)',
    muscleGroup: 'arms',
    primaryMuscles: ['Biceps'],
    secondaryMuscles: ['Forearms'],
    equipment: 'Barbell',
    movementPattern: 'isolation',
    standards: {
      male: [0.22, 0.33, 0.45, 0.58, 0.72, 0.88],
      female: [0.13, 0.2, 0.28, 0.36, 0.45, 0.56],
    },
    aliases: ['ez bar biceps curl', 'bicep curl (ez bar)'],
  },
  {
    id: 'bicep-curl-dumbbell',
    name: 'Bicep Curl (Dumbbell)',
    muscleGroup: 'arms',
    primaryMuscles: ['Biceps'],
    secondaryMuscles: ['Forearms'],
    equipment: 'Dumbbell',
    movementPattern: 'isolation',
    standards: {
      male: [0.11, 0.17, 0.24, 0.31, 0.38, 0.47],
      female: [0.06, 0.1, 0.14, 0.19, 0.24, 0.3],
    },
    aliases: ['dumbbell curl', 'alternating bicep curl'],
  },
  {
    id: 'hammer-curl-dumbbell',
    name: 'Hammer Curl (Dumbbell)',
    muscleGroup: 'arms',
    primaryMuscles: ['Biceps', 'Forearms'],
    secondaryMuscles: [],
    equipment: 'Dumbbell',
    movementPattern: 'isolation',
    aliases: ['hammer curl'],
  },
  {
    id: 'incline-curl-dumbbell',
    name: 'Incline Curl (Dumbbell)',
    muscleGroup: 'arms',
    primaryMuscles: ['Biceps'],
    secondaryMuscles: [],
    equipment: 'Dumbbell',
    movementPattern: 'isolation',
  },
  {
    id: 'preacher-curl-machine',
    name: 'Preacher Curl (Machine)',
    muscleGroup: 'arms',
    primaryMuscles: ['Biceps'],
    secondaryMuscles: [],
    equipment: 'Machine',
    movementPattern: 'isolation',
    aliases: ['preacher curl (barbell)', 'preacher curl'],
  },
  {
    id: 'bicep-curl-cable',
    name: 'Bicep Curl (Cable)',
    muscleGroup: 'arms',
    primaryMuscles: ['Biceps'],
    secondaryMuscles: ['Forearms'],
    equipment: 'Cable',
    movementPattern: 'isolation',
  },
  {
    id: 'triceps-rope-pushdown',
    name: 'Triceps Rope Pushdown',
    muscleGroup: 'arms',
    primaryMuscles: ['Triceps'],
    secondaryMuscles: [],
    equipment: 'Cable',
    movementPattern: 'isolation',
    standards: {
      male: [0.24, 0.36, 0.5, 0.65, 0.8, 0.98],
      female: [0.14, 0.22, 0.3, 0.4, 0.5, 0.62],
    },
    aliases: ['triceps pushdown', 'cable pushdown', 'tricep pushdown'],
  },
  {
    id: 'skullcrusher-barbell',
    name: 'Skullcrusher (Barbell)',
    muscleGroup: 'arms',
    primaryMuscles: ['Triceps'],
    secondaryMuscles: [],
    equipment: 'EZ Bar',
    movementPattern: 'isolation',
    aliases: ['skullcrusher', 'skull crusher', 'lying tricep extension'],
  },
  {
    id: 'overhead-triceps-extension-cable',
    name: 'Triceps Extension (Cable)',
    muscleGroup: 'arms',
    primaryMuscles: ['Triceps'],
    secondaryMuscles: [],
    equipment: 'Cable',
    movementPattern: 'isolation',
    aliases: ['overhead tricep extension', 'triceps extension (dumbbell)'],
  },
  {
    id: 'triceps-dip',
    name: 'Triceps Dip',
    muscleGroup: 'arms',
    primaryMuscles: ['Triceps'],
    secondaryMuscles: ['Chest', 'Front Delts'],
    equipment: 'Bodyweight',
    movementPattern: 'push',
    isBodyweight: true,
  },
  {
    id: 'wrist-curl',
    name: 'Wrist Curl (Barbell)',
    muscleGroup: 'arms',
    primaryMuscles: ['Forearms'],
    secondaryMuscles: [],
    equipment: 'Barbell',
    movementPattern: 'isolation',
  },

  // CORE
  {
    id: 'cable-crunch',
    name: 'Cable Crunch',
    muscleGroup: 'core',
    primaryMuscles: ['Abs'],
    secondaryMuscles: [],
    equipment: 'Cable',
    movementPattern: 'core',
    standards: {
      male: [0.3, 0.48, 0.68, 0.9, 1.15, 1.4],
      female: [0.22, 0.34, 0.48, 0.65, 0.82, 1.05],
    },
  },
  {
    id: 'hanging-leg-raise',
    name: 'Hanging Leg Raise',
    muscleGroup: 'core',
    primaryMuscles: ['Abs'],
    secondaryMuscles: ['Forearms'],
    equipment: 'Bodyweight',
    movementPattern: 'core',
    isBodyweight: true,
  },
  {
    id: 'plank',
    name: 'Plank',
    muscleGroup: 'core',
    primaryMuscles: ['Abs'],
    secondaryMuscles: ['Lower Back'],
    equipment: 'Bodyweight',
    movementPattern: 'core',
    isBodyweight: true,
    isTimed: true,
  },
  {
    id: 'ab-wheel',
    name: 'Ab Wheel',
    muscleGroup: 'core',
    primaryMuscles: ['Abs'],
    secondaryMuscles: ['Lats'],
    equipment: 'Other',
    movementPattern: 'core',
    isBodyweight: true,
  },
  {
    id: 'crunch-machine',
    name: 'Crunch (Machine)',
    muscleGroup: 'core',
    primaryMuscles: ['Abs'],
    secondaryMuscles: [],
    equipment: 'Machine',
    movementPattern: 'core',
  },
  {
    id: 'russian-twist',
    name: 'Russian Twist (Weighted)',
    muscleGroup: 'core',
    primaryMuscles: ['Abs'],
    secondaryMuscles: [],
    equipment: 'Other',
    movementPattern: 'core',
  },
  {
    id: 'farmers-walk',
    name: 'Farmers Walk',
    muscleGroup: 'core',
    primaryMuscles: ['Forearms', 'Abs'],
    secondaryMuscles: ['Upper Back'],
    equipment: 'Dumbbell',
    movementPattern: 'carry',
  },

  // CARDIO (tracked in library for Hevy CSV compatibility)
  {
    id: 'running',
    name: 'Running',
    muscleGroup: 'legs',
    primaryMuscles: ['Cardio'],
    secondaryMuscles: ['Quads', 'Calves'],
    equipment: 'Cardio',
    movementPattern: 'cardio',
    isCardio: true,
  },
  {
    id: 'cycling',
    name: 'Cycling',
    muscleGroup: 'legs',
    primaryMuscles: ['Cardio'],
    secondaryMuscles: ['Quads'],
    equipment: 'Cardio',
    movementPattern: 'cardio',
    isCardio: true,
  },
  {
    id: 'rowing-machine',
    name: 'Rowing Machine',
    muscleGroup: 'back',
    primaryMuscles: ['Cardio'],
    secondaryMuscles: ['Upper Back', 'Legs'],
    equipment: 'Cardio',
    movementPattern: 'cardio',
    isCardio: true,
  },
  {
    id: 'incline-treadmill',
    name: 'Treadmill',
    muscleGroup: 'legs',
    primaryMuscles: ['Cardio'],
    secondaryMuscles: ['Calves', 'Glutes'],
    equipment: 'Cardio',
    movementPattern: 'cardio',
    isCardio: true,
  },
];

// Fast lookup maps
const exactByLower = new Map<string, ExerciseMeta>();
const aliasByLower = new Map<string, ExerciseMeta>();

for (const ex of EXERCISE_LIBRARY) {
  exactByLower.set(ex.name.toLowerCase(), ex);
  if (ex.aliases) {
    for (const alias of ex.aliases) {
      aliasByLower.set(alias.toLowerCase(), ex);
    }
  }
}

function inferEquipment(lower: string): EquipmentType {
  if (lower.includes('barbell') || lower.includes('bb ')) return 'Barbell';
  if (lower.includes('dumbbell') || lower.includes('db ')) return 'Dumbbell';
  if (lower.includes('cable')) return 'Cable';
  if (lower.includes('smith')) return 'Smith Machine';
  if (lower.includes('machine') || lower.includes('pec deck') || lower.includes('hack squat')) return 'Machine';
  if (lower.includes('ez bar') || lower.includes('ez-bar')) return 'EZ Bar';
  if (lower.includes('kettlebell') || lower.includes('kb ')) return 'Kettlebell';
  if (lower.includes('trap bar')) return 'Trap Bar';
  if (lower.includes('band')) return 'Band';
  if (lower.includes('run') || lower.includes('treadmill') || lower.includes('cycling') || lower.includes('elliptical') || lower.includes('stair')) return 'Cardio';
  if (lower.includes('pull up') || lower.includes('chin up') || lower.includes('push up') || lower.includes('dip') || lower.includes('plank') || lower.includes('hanging')) return 'Bodyweight';
  return 'Other';
}

function inferMuscleGroup(lower: string): {
  muscleGroup: MuscleGroup;
  primaryMuscles: string[];
  secondaryMuscles: string[];
  movementPattern: MovementPattern;
  isCardio?: boolean;
  isBodyweight?: boolean;
  isTimed?: boolean;
} {
  if (/(running|treadmill|cycling|bike|elliptical|stairmaster|walking|swim|rowing machine|jump rope)/.test(lower)) {
    return { muscleGroup: 'legs', primaryMuscles: ['Cardio'], secondaryMuscles: [], movementPattern: 'cardio', isCardio: true };
  }
  if (/(bench|chest|pec |fly|crossover|push up|push-up|pushup|chest dip)/.test(lower)) {
    return { muscleGroup: 'chest', primaryMuscles: ['Chest'], secondaryMuscles: ['Triceps', 'Front Delts'], movementPattern: lower.includes('fly') ? 'isolation' : 'push' };
  }
  if (/(romanian deadlift|rdl|stiff leg)/.test(lower)) {
    return { muscleGroup: 'legs', primaryMuscles: ['Hamstrings', 'Glutes'], secondaryMuscles: ['Lower Back'], movementPattern: 'hinge' };
  }
  if (/(deadlift|pull up|pull-up|pullup|chin up|chinup|pulldown|row|lat |shrug|back extension|hyperextension)/.test(lower)) {
    return { muscleGroup: 'back', primaryMuscles: lower.includes('deadlift') ? ['Lower Back', 'Hamstrings'] : ['Lats', 'Upper Back'], secondaryMuscles: ['Biceps'], movementPattern: lower.includes('deadlift') ? 'hinge' : 'pull', isBodyweight: /(pull up|chin up)/.test(lower) };
  }
  if (/(squat|leg press|leg ext|leg curl|lunge|split squat|calf|hip thrust|glute|hamstring|quad|adduct|abduct|step up)/.test(lower)) {
    return { muscleGroup: 'legs', primaryMuscles: lower.includes('curl') ? ['Hamstrings'] : lower.includes('calf') ? ['Calves'] : lower.includes('hip thrust') || lower.includes('glute') ? ['Glutes'] : ['Quads', 'Glutes'], secondaryMuscles: [], movementPattern: lower.includes('squat') || lower.includes('leg press') ? 'squat' : lower.includes('lunge') ? 'lunge' : lower.includes('hip thrust') ? 'hinge' : 'isolation' };
  }
  if (/(overhead press|shoulder press|military press|ohp|lateral raise|front raise|rear delt|face pull|reverse fly|arnold|upright row|delt)/.test(lower)) {
    return { muscleGroup: 'shoulders', primaryMuscles: lower.includes('rear') || lower.includes('face pull') || lower.includes('reverse fly') ? ['Rear Delts'] : lower.includes('lateral') ? ['Side Delts'] : ['Front Delts', 'Side Delts'], secondaryMuscles: lower.includes('press') ? ['Triceps'] : [], movementPattern: lower.includes('press') ? 'push' : lower.includes('face pull') ? 'pull' : 'isolation' };
  }
  if (/(curl|bicep|tricep|skullcrusher|skull crusher|pushdown|kickback|dip|forearm|wrist)/.test(lower)) {
    return { muscleGroup: 'arms', primaryMuscles: /(tricep|skull|pushdown|kickback|dip)/.test(lower) ? ['Triceps'] : /(forearm|wrist)/.test(lower) ? ['Forearms'] : ['Biceps'], secondaryMuscles: [], movementPattern: 'isolation', isBodyweight: lower.includes('dip') };
  }
  if (/(plank|crunch|sit up|sit-up|situp|leg raise|ab wheel|russian twist|woodchop|pallof|abs|core|carry|farmers)/.test(lower)) {
    return { muscleGroup: 'core', primaryMuscles: ['Abs'], secondaryMuscles: [], movementPattern: lower.includes('carry') || lower.includes('farmers') ? 'carry' : 'core', isTimed: lower.includes('plank') };
  }
  return { muscleGroup: 'core', primaryMuscles: ['Full Body'], secondaryMuscles: [], movementPattern: 'isolation' };
}

/**
 * Resolves any exercise name (including custom exercises from Hevy CSV imports)
 * into rich metadata so Strength Scores, Balance, and Muscle Volume always work accurately.
 */
export function resolveExerciseMeta(name: string): ExerciseMeta {
  const clean = name.trim();
  const lower = clean.toLowerCase();

  const exact = exactByLower.get(lower);
  if (exact) return exact;

  const alias = aliasByLower.get(lower);
  if (alias) return alias;

  // Partial substring match on known core exercises
  for (const ex of EXERCISE_LIBRARY) {
    if (lower.includes(ex.name.toLowerCase()) || ex.name.toLowerCase().includes(lower)) {
      if (lower.length >= 5) {
        return { ...ex, id: `custom-${slugify(clean)}`, name: clean };
      }
    }
  }

  const inferred = inferMuscleGroup(lower);
  return {
    id: `custom-${slugify(clean)}`,
    name: clean,
    muscleGroup: inferred.muscleGroup,
    primaryMuscles: inferred.primaryMuscles,
    secondaryMuscles: inferred.secondaryMuscles,
    equipment: inferEquipment(lower),
    movementPattern: inferred.movementPattern,
    isCardio: inferred.isCardio,
    isBodyweight: inferred.isBodyweight,
    isTimed: inferred.isTimed,
  };
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

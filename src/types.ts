export type WeightUnit = 'lbs' | 'kg';

export type SetType = 'normal' | 'warmup' | 'failure' | 'dropset';

export type MuscleGroup = 'chest' | 'back' | 'legs' | 'shoulders' | 'arms' | 'core';

export type MovementPattern =
  | 'push'
  | 'pull'
  | 'squat'
  | 'hinge'
  | 'lunge'
  | 'carry'
  | 'core'
  | 'isolation'
  | 'cardio';

export type EquipmentType =
  | 'Barbell'
  | 'Dumbbell'
  | 'Cable'
  | 'Machine'
  | 'Bodyweight'
  | 'Kettlebell'
  | 'EZ Bar'
  | 'Smith Machine'
  | 'Trap Bar'
  | 'Band'
  | 'Cardio'
  | 'Other';

export interface ExerciseMeta {
  id: string;
  name: string;
  muscleGroup: MuscleGroup;
  primaryMuscles: string[];
  secondaryMuscles: string[];
  equipment: EquipmentType;
  movementPattern: MovementPattern;
  isBodyweight?: boolean;
  isCardio?: boolean;
  isTimed?: boolean;
  /** Caliber-style e1RM / Bodyweight ratios for [Beginner, Novice, Intermediate, Proficient, Advanced, Elite] */
  standards?: {
    male: [number, number, number, number, number, number];
    female: [number, number, number, number, number, number];
  };
  aliases?: string[];
}

export interface WorkoutSet {
  id: string;
  setIndex: number;
  setType: SetType;
  weightLbs: number | null;
  reps: number | null;
  distanceMiles: number | null;
  durationSeconds: number | null;
  rpe: number | null;
  completed: boolean;
}

export interface WorkoutExercise {
  id: string;
  name: string;
  supersetId: number | null;
  notes: string;
  restSeconds?: number;
  sets: WorkoutSet[];
}

export interface Workout {
  id: string;
  title: string;
  startTime: string; // ISO
  endTime: string; // ISO
  description: string;
  exercises: WorkoutExercise[];
  source?: 'manual' | 'hevy_csv' | 'seed';
}

export interface RoutineSetTemplate {
  setType: SetType;
  targetWeightLbs: number | null;
  targetReps: number | null;
}

export interface RoutineExercise {
  id: string;
  name: string;
  supersetId: number | null;
  notes: string;
  restSeconds: number;
  sets: RoutineSetTemplate[];
}

export interface Routine {
  id: string;
  name: string;
  description: string;
  folder?: string;
  exercises: RoutineExercise[];
  updatedAt: string;
}

export interface UserProfile {
  name: string;
  bodyweightLbs: number;
  weightUnit: WeightUnit;
  sex: 'male' | 'female';
  weeklyWorkoutGoal: number;
  weeklySetTargets: Record<MuscleGroup, number>;
  defaultRestSeconds: number;
}

export interface StrengthTierInfo {
  label: 'Beginner' | 'Novice' | 'Intermediate' | 'Proficient' | 'Advanced' | 'Elite';
  minScore: number;
  color: string;
  badgeClass: string;
}

export interface MuscleStrengthBreakdown {
  muscleGroup: MuscleGroup;
  label: string;
  score: number; // 0 - 1000 Caliber-style scale
  tier: StrengthTierInfo;
  weeklySets: number;
  targetSets: number;
  bestExercise: string | null;
  bestE1rmLbs: number;
  recentVolumeLbs: number;
  trendDelta: number; // score change vs previous 4 weeks
}

export interface PersonalRecord {
  id: string;
  exerciseName: string;
  type: '1RM' | 'Weight' | 'Volume';
  value: number;
  reps?: number;
  weightLbs?: number;
  date: string;
  workoutId: string;
  workoutTitle: string;
}

export interface ActiveWorkoutState {
  id: string;
  title: string;
  startTime: string;
  description: string;
  routineId?: string;
  exercises: WorkoutExercise[];
}

export interface RestTimerState {
  running: boolean;
  remainingSeconds: number;
  totalSeconds: number;
  label: string;
}

export type AppTab =
  | 'dashboard'
  | 'workout'
  | 'routines'
  | 'history'
  | 'exercises'
  | 'import'
  | 'settings';

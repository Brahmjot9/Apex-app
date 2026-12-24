import Papa from 'papaparse';
import { SetType, WeightUnit, Workout, WorkoutExercise, WorkoutSet } from '../types';
import { kgToLbs, kmToMiles, lbsToKg, milesToKm, uid } from './units';

export type CsvFormat = 'hevy' | 'strong' | 'generic';

export interface ParsedCsvPreview {
  format: CsvFormat;
  detectedUnit: WeightUnit;
  headers: string[];
  rawRowCount: number;
  workouts: Workout[];
  uniqueExercises: number;
  totalSets: number;
  dateRange: { earliest: string; latest: string } | null;
  warnings: string[];
  sampleRows: Record<string, string>[];
}

const MONTH_MAP: Record<string, number> = {
  jan: 0, january: 0,
  feb: 1, february: 1,
  mar: 2, march: 2,
  apr: 3, april: 3,
  may: 4,
  jun: 5, june: 5,
  jul: 6, july: 6,
  aug: 7, august: 7,
  sep: 8, sept: 8, september: 8,
  oct: 9, october: 9,
  nov: 10, november: 10,
  dec: 11, december: 11,
};

/**
 * Parses Hevy timestamps such as "24 Dec 2024, 18:15", "24 Dec 2024, 06:15 PM",
 * ISO-8601 strings, and Strong timestamps like "2024-12-24 18:15:00".
 */
export function parseWorkoutDate(raw: string | undefined): Date | null {
  if (!raw) return null;
  const trimmed = raw.trim().replace(/^"|"$/g, '');
  if (!trimmed) return null;

  // Hevy format: "18 Nov 2024, 07:32" or "18 Nov 2024, 07:32:10" or with AM/PM
  const hevyMatch = trimmed.match(
    /^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4}),?\s+(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)?$/i
  );
  if (hevyMatch) {
    const day = Number(hevyMatch[1]);
    const month = MONTH_MAP[hevyMatch[2].toLowerCase()];
    const year = Number(hevyMatch[3]);
    let hour = Number(hevyMatch[4]);
    const min = Number(hevyMatch[5]);
    const sec = Number(hevyMatch[6] ?? 0);
    const ampm = hevyMatch[7]?.toUpperCase();
    if (ampm === 'PM' && hour < 12) hour += 12;
    if (ampm === 'AM' && hour === 12) hour = 0;
    if (month !== undefined) {
      const d = new Date(year, month, day, hour, min, sec);
      if (!Number.isNaN(d.getTime())) return d;
    }
  }

  // Month-first format: "Nov 18, 2024 07:32"
  const mdyTextMatch = trimmed.match(
    /^([A-Za-z]+)\s+(\d{1,2}),?\s+(\d{4}),?\s+(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)?$/i
  );
  if (mdyTextMatch) {
    const month = MONTH_MAP[mdyTextMatch[1].toLowerCase()];
    const day = Number(mdyTextMatch[2]);
    const year = Number(mdyTextMatch[3]);
    let hour = Number(mdyTextMatch[4]);
    const min = Number(mdyTextMatch[5]);
    const sec = Number(mdyTextMatch[6] ?? 0);
    const ampm = mdyTextMatch[7]?.toUpperCase();
    if (ampm === 'PM' && hour < 12) hour += 12;
    if (ampm === 'AM' && hour === 12) hour = 0;
    if (month !== undefined) {
      const d = new Date(year, month, day, hour, min, sec);
      if (!Number.isNaN(d.getTime())) return d;
    }
  }

  // SQL-style "YYYY-MM-DD HH:MM:SS"
  const sqlMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?/);
  if (sqlMatch) {
    const d = new Date(
      Number(sqlMatch[1]),
      Number(sqlMatch[2]) - 1,
      Number(sqlMatch[3]),
      Number(sqlMatch[4]),
      Number(sqlMatch[5]),
      Number(sqlMatch[6] ?? 0)
    );
    if (!Number.isNaN(d.getTime())) return d;
  }

  const native = new Date(trimmed);
  if (!Number.isNaN(native.getTime())) return native;

  return null;
}

function parseOptionalNumber(raw: string | undefined): number | null {
  if (raw === undefined || raw === null) return null;
  const cleaned = String(raw).trim().replace(/,/g, '');
  if (!cleaned || cleaned === '-' || cleaned.toLowerCase() === 'null' || cleaned.toLowerCase() === 'nan') {
    return null;
  }
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

function parseDurationString(raw: string | undefined): number | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  // Pure seconds
  if (/^\d+(\.\d+)?$/.test(trimmed)) return Math.round(Number(trimmed));
  // "1h 12m" or "55m"
  let total = 0;
  const h = trimmed.match(/(\d+)\s*h/i);
  const m = trimmed.match(/(\d+)\s*m/i);
  const s = trimmed.match(/(\d+)\s*s/i);
  if (h) total += Number(h[1]) * 3600;
  if (m) total += Number(m[1]) * 60;
  if (s) total += Number(s[1]);
  return total > 0 ? total : null;
}

function normalizeSetType(raw: string | undefined): SetType {
  if (!raw) return 'normal';
  const lower = raw.trim().toLowerCase();
  if (lower === 'warmup' || lower === 'warm up' || lower === 'warm-up' || lower === 'w') return 'warmup';
  if (lower === 'failure' || lower === 'fail' || lower === 'f') return 'failure';
  if (lower === 'dropset' || lower === 'drop set' || lower === 'drop-set' || lower === 'drop' || lower === 'd') return 'dropset';
  return 'normal';
}

function detectFormat(headers: string[]): CsvFormat {
  const lower = new Set(headers.map((h) => h.trim().toLowerCase()));
  if (lower.has('exercise_title') && (lower.has('start_time') || lower.has('title'))) return 'hevy';
  if (lower.has('exercise name') && lower.has('workout name') && lower.has('date')) return 'strong';
  return 'generic';
}

function getField(row: Record<string, string>, keys: string[]): string | undefined {
  for (const key of keys) {
    if (row[key] !== undefined) return row[key];
  }
  const lowerKeys = keys.map((k) => k.toLowerCase());
  for (const actualKey of Object.keys(row)) {
    if (lowerKeys.includes(actualKey.trim().toLowerCase())) {
      return row[actualKey];
    }
  }
  return undefined;
}

/**
 * Parses a Hevy CSV export (plus gracefully handles Strong CSV exports) into structured Workouts.
 */
export function parseHevyCsv(csvText: string, fallbackUnit: WeightUnit = 'lbs'): ParsedCsvPreview {
  const sanitized = csvText.replace(/^\uFEFF/, ''); // strip UTF-8 BOM if present
  const parsed = Papa.parse<Record<string, string>>(sanitized, {
    header: true,
    skipEmptyLines: 'greedy',
    transformHeader: (h) => h.trim(),
  });

  const warnings: string[] = [];
  if (parsed.errors.length > 0) {
    const sampleErr = parsed.errors[0];
    const errRow = typeof sampleErr.row === 'number' ? parsed.data[sampleErr.row] : undefined;
    const where = errRow
      ? ` ("${getField(errRow, ['title', 'Workout Name']) ?? '?'}" on ${getField(errRow, ['start_time', 'Date']) ?? '?'} — ${getField(errRow, ['exercise_title', 'Exercise Name']) ?? '?'})`
      : '';
    const extraCount = parsed.errors.length > 1 ? ` (+${parsed.errors.length - 1} more similar warning${parsed.errors.length === 2 ? '' : 's'})` : '';
    warnings.push(
      `CSV warning on record #${typeof sampleErr.row === 'number' ? sampleErr.row + 1 : '?'}${where}: ${sampleErr.message}${extraCount}.`
    );
  }

  const headers = parsed.meta.fields ?? [];
  const rows = parsed.data ?? [];
  const format = detectFormat(headers);
  const lowerHeaders = headers.map((h) => h.toLowerCase());

  const hasWeightKg = lowerHeaders.some((h) => h === 'weight_kg' || h.includes('(kg)'));
  const hasWeightLbs = lowerHeaders.some((h) => h === 'weight_lbs' || h.includes('(lbs)'));
  const detectedUnit: WeightUnit = hasWeightKg && !hasWeightLbs ? 'kg' : hasWeightLbs ? 'lbs' : fallbackUnit;

  const hasDistKm = lowerHeaders.some((h) => h === 'distance_km');
  const hasDistMiles = lowerHeaders.some((h) => h === 'distance_miles');

  if (rows.length === 0) {
    return {
      format,
      detectedUnit,
      headers,
      rawRowCount: 0,
      workouts: [],
      uniqueExercises: 0,
      totalSets: 0,
      dateRange: null,
      warnings: ['No data rows found in CSV file.'],
      sampleRows: [],
    };
  }

  if (format === 'generic') {
    warnings.push('Columns did not match standard Hevy headers exactly — best-effort mapping was applied.');
  }

  // Group rows by workout key (title + start_time)
  const workoutMap = new Map<
    string,
    {
      title: string;
      startDate: Date;
      endDate: Date;
      description: string;
      exerciseMap: Map<string, WorkoutExercise>;
      exerciseOrder: string[];
    }
  >();

  let skippedRows = 0;
  let totalSets = 0;
  const uniqueExerciseNames = new Set<string>();

  for (const row of rows) {
    const title = (getField(row, ['title', 'Workout Name', 'workout_name', 'name']) ?? 'Workout').trim() || 'Workout';
    const rawStart = getField(row, ['start_time', 'Date', 'date', 'start']);
    const rawEnd = getField(row, ['end_time', 'end']);
    const rawDuration = getField(row, ['Duration', 'workout_duration']);
    const description = (getField(row, ['description', 'Workout Notes', 'workout_notes']) ?? '').trim();
    const exerciseTitle = (getField(row, ['exercise_title', 'Exercise Name', 'exercise_name', 'exercise']) ?? '').trim();

    if (!exerciseTitle) {
      skippedRows += 1;
      continue;
    }

    const parsedStart = parseWorkoutDate(rawStart);
    if (!parsedStart) {
      skippedRows += 1;
      continue;
    }

    let parsedEnd = parseWorkoutDate(rawEnd);
    if (!parsedEnd) {
      const durSec = parseDurationString(rawDuration) ?? 3600;
      parsedEnd = new Date(parsedStart.getTime() + durSec * 1000);
    }

    const workoutKey = `${title}__${Math.floor(parsedStart.getTime() / 60000)}`;
    let workoutEntry = workoutMap.get(workoutKey);
    if (!workoutEntry) {
      workoutEntry = {
        title,
        startDate: parsedStart,
        endDate: parsedEnd,
        description,
        exerciseMap: new Map(),
        exerciseOrder: [],
      };
      workoutMap.set(workoutKey, workoutEntry);
    } else if (!workoutEntry.description && description) {
      workoutEntry.description = description;
    }

    const rawSuperset = getField(row, ['superset_id', 'superset']);
    const supersetId = parseOptionalNumber(rawSuperset);
    const exerciseNotes = (getField(row, ['exercise_notes', 'Notes', 'notes']) ?? '').trim();

    // Group same exercise sequentially inside workout (distinguishing if superset differs)
    const exKey = `${exerciseTitle.toLowerCase()}__${supersetId ?? 'none'}`;
    let exEntry = workoutEntry.exerciseMap.get(exKey);
    if (!exEntry) {
      exEntry = {
        id: uid('ex'),
        name: exerciseTitle,
        supersetId,
        notes: exerciseNotes,
        sets: [],
      };
      workoutEntry.exerciseMap.set(exKey, exEntry);
      workoutEntry.exerciseOrder.push(exKey);
      uniqueExerciseNames.add(exerciseTitle);
    } else if (!exEntry.notes && exerciseNotes) {
      exEntry.notes = exerciseNotes;
    }

    // Weight conversion to canonical lbs
    let weightLbs: number | null = null;
    if (hasWeightKg) {
      const kg = parseOptionalNumber(getField(row, ['weight_kg', 'Weight (kg)']));
      if (kg !== null) weightLbs = Math.round(kgToLbs(kg) * 100) / 100;
    }
    if (weightLbs === null && hasWeightLbs) {
      const lbs = parseOptionalNumber(getField(row, ['weight_lbs', 'Weight (lbs)']));
      if (lbs !== null) weightLbs = Math.round(lbs * 100) / 100;
    }
    if (weightLbs === null && !hasWeightKg && !hasWeightLbs) {
      const rawW = parseOptionalNumber(getField(row, ['weight', 'Weight']));
      if (rawW !== null) {
        weightLbs = Math.round((detectedUnit === 'kg' ? kgToLbs(rawW) : rawW) * 100) / 100;
      }
    }

    const reps = parseOptionalNumber(getField(row, ['reps', 'Reps']));
    const rpe = parseOptionalNumber(getField(row, ['rpe', 'RPE']));
    const durationSeconds = parseOptionalNumber(getField(row, ['duration_seconds', 'Seconds', 'duration']));

    let distanceMiles: number | null = null;
    if (hasDistKm) {
      const km = parseOptionalNumber(getField(row, ['distance_km']));
      if (km !== null) distanceMiles = Math.round(kmToMiles(km) * 1000) / 1000;
    } else if (hasDistMiles) {
      const mi = parseOptionalNumber(getField(row, ['distance_miles']));
      if (mi !== null) distanceMiles = Math.round(mi * 1000) / 1000;
    } else {
      const rawD = parseOptionalNumber(getField(row, ['distance', 'Distance']));
      if (rawD !== null) distanceMiles = Math.round((detectedUnit === 'kg' ? kmToMiles(rawD) : rawD) * 1000) / 1000;
    }

    const rawSetIndex = parseOptionalNumber(getField(row, ['set_index', 'Set Order', 'set_order']));
    const rawSetType = getField(row, ['set_type', 'Set Type', 'Set Order']);
    const setType = normalizeSetType(
      rawSetType && ['w', 'd', 'f', 'warmup', 'warm up', 'dropset', 'drop set', 'failure'].includes(rawSetType.trim().toLowerCase())
        ? rawSetType
        : getField(row, ['set_type', 'Set Type'])
    );

    const newSet: WorkoutSet = {
      id: uid('set'),
      setIndex: rawSetIndex !== null ? rawSetIndex : exEntry.sets.length,
      setType,
      weightLbs,
      reps: reps !== null ? Math.round(reps) : null,
      distanceMiles,
      durationSeconds: durationSeconds !== null ? Math.round(durationSeconds) : null,
      rpe,
      completed: true,
    };

    exEntry.sets.push(newSet);
    totalSets += 1;
  }

  if (skippedRows > 0) {
    warnings.push(`Skipped ${skippedRows} row${skippedRows === 1 ? '' : 's'} missing exercise name or valid timestamp.`);
  }

  const workouts: Workout[] = [...workoutMap.values()]
    .map((entry) => {
      const exercises = entry.exerciseOrder.map((k) => {
        const ex = entry.exerciseMap.get(k)!;
        ex.sets.sort((a, b) => a.setIndex - b.setIndex);
        ex.sets = ex.sets.map((s, idx) => ({ ...s, setIndex: idx }));
        return ex;
      });
      return {
        id: uid('w'),
        title: entry.title,
        startTime: entry.startDate.toISOString(),
        endTime: entry.endDate.toISOString(),
        description: entry.description,
        exercises,
        source: 'hevy_csv' as const,
      };
    })
    .sort((a, b) => new Date(b.startTime).getTime() - new Date(a.startTime).getTime());

  let dateRange: ParsedCsvPreview['dateRange'] = null;
  if (workouts.length > 0) {
    dateRange = {
      earliest: workouts[workouts.length - 1].startTime,
      latest: workouts[0].startTime,
    };
  }

  return {
    format,
    detectedUnit,
    headers,
    rawRowCount: rows.length,
    workouts,
    uniqueExercises: uniqueExerciseNames.size,
    totalSets,
    dateRange,
    warnings,
    sampleRows: rows.slice(0, 5),
  };
}

/**
 * Generates a dedupe fingerprint for a workout (title + start minute).
 */
export function workoutFingerprint(w: Workout): string {
  const min = Math.floor(new Date(w.startTime).getTime() / 60000);
  return `${w.title.trim().toLowerCase()}__${min}`;
}

function formatHevyTimestamp(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const day = d.getDate();
  const mon = months[d.getMonth()];
  const year = d.getFullYear();
  const hh = d.getHours().toString().padStart(2, '0');
  const mm = d.getMinutes().toString().padStart(2, '0');
  return `${day} ${mon} ${year}, ${hh}:${mm}`;
}

/**
 * Exports workouts into exact Hevy CSV format (one row per set).
 */
export function exportToHevyCsv(workouts: Workout[], unit: WeightUnit = 'lbs'): string {
  const weightCol = unit === 'kg' ? 'weight_kg' : 'weight_lbs';
  const distCol = unit === 'kg' ? 'distance_km' : 'distance_miles';

  const rows: Record<string, string | number>[] = [];

  for (const w of workouts) {
    const startStr = formatHevyTimestamp(w.startTime);
    const endStr = formatHevyTimestamp(w.endTime);

    for (const ex of w.exercises) {
      ex.sets.forEach((s, idx) => {
        let weightOut: string | number = '';
        if (s.weightLbs !== null) {
          const val = unit === 'kg' ? lbsToKg(s.weightLbs) : s.weightLbs;
          weightOut = Math.round(val * 100) / 100;
        }
        let distOut: string | number = '';
        if (s.distanceMiles !== null) {
          const val = unit === 'kg' ? milesToKm(s.distanceMiles) : s.distanceMiles;
          distOut = Math.round(val * 100) / 100;
        }
        rows.push({
          title: w.title,
          start_time: startStr,
          end_time: endStr,
          description: w.description ?? '',
          exercise_title: ex.name,
          superset_id: ex.supersetId ?? '',
          exercise_notes: ex.notes ?? '',
          set_index: idx,
          set_type: s.setType,
          [weightCol]: weightOut,
          reps: s.reps ?? '',
          [distCol]: distOut,
          duration_seconds: s.durationSeconds ?? '',
          rpe: s.rpe ?? '',
        });
      });
    }
  }

  return Papa.unparse(rows);
}

/**
 * Built-in realistic sample Hevy CSV users can test with one click or download.
 */
export const SAMPLE_HEVY_CSV = `title,start_time,end_time,description,exercise_title,superset_id,exercise_notes,set_index,set_type,weight_lbs,reps,distance_miles,duration_seconds,rpe
Push Day (Hevy Export),"22 Dec 2026, 17:30","22 Dec 2026, 18:35","Great energy today, felt locked in on bench.",Bench Press (Barbell),,Pause first rep on chest,0,warmup,135,8,,,6
Push Day (Hevy Export),"22 Dec 2026, 17:30","22 Dec 2026, 18:35","Great energy today, felt locked in on bench.",Bench Press (Barbell),,Pause first rep on chest,1,normal,185,5,,,7.5
Push Day (Hevy Export),"22 Dec 2026, 17:30","22 Dec 2026, 18:35","Great energy today, felt locked in on bench.",Bench Press (Barbell),,Pause first rep on chest,2,normal,205,6,,,8.5
Push Day (Hevy Export),"22 Dec 2026, 17:30","22 Dec 2026, 18:35","Great energy today, felt locked in on bench.",Bench Press (Barbell),,Pause first rep on chest,3,normal,205,6,,,9
Push Day (Hevy Export),"22 Dec 2026, 17:30","22 Dec 2026, 18:35","Great energy today, felt locked in on bench.",Incline Bench Press (Dumbbell),,30 degree bench,0,normal,75,10,,,8
Push Day (Hevy Export),"22 Dec 2026, 17:30","22 Dec 2026, 18:35","Great energy today, felt locked in on bench.",Incline Bench Press (Dumbbell),,30 degree bench,1,normal,75,9,,,8.5
Push Day (Hevy Export),"22 Dec 2026, 17:30","22 Dec 2026, 18:35","Great energy today, felt locked in on bench.",Lateral Raise (Dumbbell),0,Strict tempo,0,normal,25,15,,,8.5
Push Day (Hevy Export),"22 Dec 2026, 17:30","22 Dec 2026, 18:35","Great energy today, felt locked in on bench.",Lateral Raise (Dumbbell),0,Strict tempo,1,dropset,20,12,,,9.5
Push Day (Hevy Export),"22 Dec 2026, 17:30","22 Dec 2026, 18:35","Great energy today, felt locked in on bench.",Triceps Rope Pushdown,0,Split rope at bottom,0,normal,70,12,,,8
Push Day (Hevy Export),"22 Dec 2026, 17:30","22 Dec 2026, 18:35","Great energy today, felt locked in on bench.",Triceps Rope Pushdown,0,Split rope at bottom,1,failure,70,14,,,10
Pull Day (Hevy Export),"20 Dec 2026, 08:10","20 Dec 2026, 09:18","Focused on full stretch on lats.",Lat Pulldown (Cable),,Wide neutral grip,0,warmup,105,10,,,6
Pull Day (Hevy Export),"20 Dec 2026, 08:10","20 Dec 2026, 09:18","Focused on full stretch on lats.",Lat Pulldown (Cable),,Wide neutral grip,1,normal,160,10,,,8
Pull Day (Hevy Export),"20 Dec 2026, 08:10","20 Dec 2026, 09:18","Focused on full stretch on lats.",Lat Pulldown (Cable),,Wide neutral grip,2,normal,170,8,,,9
Pull Day (Hevy Export),"20 Dec 2026, 08:10","20 Dec 2026, 09:18","Focused on full stretch on lats.",Seated Cable Row - Bar Grip,,,0,normal,155,10,,,8
Pull Day (Hevy Export),"20 Dec 2026, 08:10","20 Dec 2026, 09:18","Focused on full stretch on lats.",Seated Cable Row - Bar Grip,,,1,normal,165,9,,,8.5
Pull Day (Hevy Export),"20 Dec 2026, 08:10","20 Dec 2026, 09:18","Focused on full stretch on lats.",Hammer Curl (Dumbbell),,,0,normal,40,12,,,8.5
Pull Day (Hevy Export),"20 Dec 2026, 08:10","20 Dec 2026, 09:18","Focused on full stretch on lats.",Hammer Curl (Dumbbell),,,1,normal,40,11,,,9
Legs Day (Hevy Export),"18 Dec 2026, 18:00","18 Dec 2026, 19:15","Solid squat depth.",Squat (Barbell),,Belt on top sets,0,warmup,135,8,,,5
Legs Day (Hevy Export),"18 Dec 2026, 18:00","18 Dec 2026, 19:15","Solid squat depth.",Squat (Barbell),,Belt on top sets,1,normal,245,6,,,8
Legs Day (Hevy Export),"18 Dec 2026, 18:00","18 Dec 2026, 19:15","Solid squat depth.",Squat (Barbell),,Belt on top sets,2,normal,265,5,,,8.5
Legs Day (Hevy Export),"18 Dec 2026, 18:00","18 Dec 2026, 19:15","Solid squat depth.",Romanian Deadlift (Barbell),,,0,normal,225,8,,,8
Legs Day (Hevy Export),"18 Dec 2026, 18:00","18 Dec 2026, 19:15","Solid squat depth.",Romanian Deadlift (Barbell),,,1,normal,245,7,,,8.5
Legs Day (Hevy Export),"18 Dec 2026, 18:00","18 Dec 2026, 19:15","Solid squat depth.",Cable Crunch,,,0,normal,115,15,,,8.5
`;

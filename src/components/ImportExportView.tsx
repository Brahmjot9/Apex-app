import { useCallback, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Info,
  RefreshCw,
  Upload,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  exportToHevyCsv,
  ParsedCsvPreview,
  parseHevyCsv,
  SAMPLE_HEVY_CSV,
} from '../lib/hevyCsv';
import { workoutWorkingSets } from '../lib/analytics';
import { formatFullDate, formatShortDate } from '../lib/units';

const RECOGNIZED_COLUMNS = new Set([
  'title',
  'start_time',
  'end_time',
  'description',
  'exercise_title',
  'superset_id',
  'exercise_notes',
  'set_index',
  'set_type',
  'weight_lbs',
  'weight_kg',
  'reps',
  'distance_miles',
  'distance_km',
  'duration_seconds',
  'rpe',
  'date',
  'workout name',
  'exercise name',
  'set order',
  'weight',
  'seconds',
  'notes',
  'workout notes',
]);

export function ImportExportView() {
  const { workouts, profile, importWorkouts, setTab, notify } = useApp();
  const [dragging, setDragging] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const [preview, setPreview] = useState<ParsedCsvPreview | null>(null);
  const [mode, setMode] = useState<'merge' | 'replace'>('merge');
  const [importResult, setImportResult] = useState<{ added: number; skipped: number } | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const handleCsvText = useCallback(
    (text: string, name: string) => {
      setFileName(name);
      setImportResult(null);
      const parsed = parseHevyCsv(text, profile.weightUnit);
      setPreview(parsed);
      if (parsed.workouts.length === 0) {
        notify('Could not find valid workouts in that CSV file.', 'error');
      } else {
        notify(`Parsed ${parsed.workouts.length} workouts (${parsed.totalSets} sets) ready to import.`, 'info');
      }
    },
    [profile.weightUnit, notify]
  );

  const handleFile = useCallback(
    (file: File) => {
      const reader = new FileReader();
      reader.onload = () => {
        const text = String(reader.result ?? '');
        handleCsvText(text, file.name);
      };
      reader.onerror = () => notify('Failed to read file.', 'error');
      reader.readAsText(file);
    },
    [handleCsvText, notify]
  );

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  };

  const handleConfirmImport = () => {
    if (!preview || preview.workouts.length === 0) return;
    const res = importWorkouts(preview.workouts, mode);
    setImportResult(res);
  };

  const handleExport = (unit: 'lbs' | 'kg') => {
    if (workouts.length === 0) {
      notify('No workouts available to export yet.', 'error');
      return;
    }
    const csv = exportToHevyCsv(workouts, unit);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `apexlift-workouts-${unit}-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    notify(`Exported ${workouts.length} workouts to Hevy-compatible CSV (${unit}).`, 'success');
  };

  const downloadSample = () => {
    const blob = new Blob([SAMPLE_HEVY_CSV], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sample-hevy-export.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="animate-fade-in space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white">Hevy CSV Import & Export</h1>
        <p className="mt-1 text-sm text-slate-400">
          Bring your entire Hevy workout history straight in — parsed 100% locally in your browser with zero uploads.
        </p>
      </div>

      {/* Drop Zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={`card-surface rounded-2xl border-2 border-dashed p-8 text-center transition sm:p-10 ${
          dragging ? 'border-emerald-400 bg-emerald-500/10' : 'border-slate-700/80 hover:border-blue-500/60'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".csv,text/csv"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handleFile(file);
            e.target.value = '';
          }}
        />
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-400">
          <Upload className="h-7 w-7" />
        </div>
        <h2 className="mt-4 text-lg font-bold text-white">Drop your Hevy CSV file here</h2>
        <p className="mt-1 text-sm text-slate-400">
          Supports standard Hevy exports (<code className="font-mono text-xs text-slate-300">weight_lbs</code> or{' '}
          <code className="font-mono text-xs text-slate-300">weight_kg</code>), supersets, RPE, notes, set types, and Strong CSVs.
        </p>

        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          <button
            onClick={() => inputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-emerald-600/20 transition hover:bg-emerald-500"
          >
            <FileSpreadsheet className="h-4 w-4" />
            Choose CSV File
          </button>
          <button
            onClick={() => handleCsvText(SAMPLE_HEVY_CSV, 'sample-hevy-export.csv')}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800/80 px-4 py-2.5 text-sm font-medium text-slate-200 transition hover:bg-slate-800"
          >
            <RefreshCw className="h-4 w-4 text-blue-400" />
            Try Sample Hevy CSV
          </button>
          <button
            onClick={downloadSample}
            className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-medium text-slate-400 transition hover:text-white"
          >
            <Download className="h-3.5 w-3.5" />
            Download sample
          </button>
        </div>
      </div>

      {/* Parsed Preview */}
      {preview && (
        <div className="card-surface space-y-5 rounded-2xl p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-lg font-bold text-white">Preview: {fileName}</h3>
                <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold uppercase text-emerald-300">
                  {preview.format} format
                </span>
                <span className="rounded-full bg-blue-500/15 px-2.5 py-0.5 text-[11px] font-semibold uppercase text-blue-300">
                  {preview.detectedUnit}
                </span>
              </div>
              {preview.dateRange && (
                <p className="mt-1 text-xs text-slate-400">
                  Date range: {formatShortDate(preview.dateRange.earliest)} → {formatShortDate(preview.dateRange.latest)} ({preview.rawRowCount} CSV rows)
                </p>
              )}
            </div>
            <button
              onClick={() => {
                setPreview(null);
                setImportResult(null);
                setFileName(null);
              }}
              className="text-xs font-medium text-slate-400 hover:text-white"
            >
              Clear
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3.5">
              <div className="text-[11px] text-slate-400">Workouts</div>
              <div className="mt-0.5 tabular-nums text-2xl font-bold text-white">{preview.workouts.length}</div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3.5">
              <div className="text-[11px] text-slate-400">Total Sets</div>
              <div className="mt-0.5 tabular-nums text-2xl font-bold text-white">{preview.totalSets}</div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3.5">
              <div className="text-[11px] text-slate-400">Unique Exercises</div>
              <div className="mt-0.5 tabular-nums text-2xl font-bold text-white">{preview.uniqueExercises}</div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3.5">
              <div className="text-[11px] text-slate-400">Weight Unit</div>
              <div className="mt-0.5 text-2xl font-bold uppercase text-blue-300">{preview.detectedUnit}</div>
            </div>
          </div>

          {/* Detected CSV columns */}
          <div>
            <div className="mb-2 text-xs font-semibold text-slate-400">Detected CSV Columns</div>
            <div className="flex flex-wrap gap-1.5">
              {preview.headers.map((h) => {
                const recognized = RECOGNIZED_COLUMNS.has(h.trim().toLowerCase());
                return (
                  <span
                    key={h}
                    className={`rounded-md px-2 py-0.5 font-mono text-[11px] ${
                      recognized
                        ? 'border border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                        : 'border border-slate-700 bg-slate-800 text-slate-400'
                    }`}
                  >
                    {h}
                  </span>
                );
              })}
            </div>
          </div>

          {preview.warnings.length > 0 && (
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5">
              {preview.warnings.map((warn, i) => (
                <div key={i} className="flex items-start gap-2 text-xs text-amber-200">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                  <span>{warn}</span>
                </div>
              ))}
            </div>
          )}

          {/* First few workouts */}
          {preview.workouts.length > 0 && (
            <div>
              <div className="mb-2 text-xs font-semibold text-slate-400">
                Sample Parsed Workouts (showing {Math.min(5, preview.workouts.length)} of {preview.workouts.length})
              </div>
              <div className="space-y-2">
                {preview.workouts.slice(0, 5).map((w) => (
                  <div
                    key={w.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-900/50 px-4 py-2.5"
                  >
                    <div>
                      <div className="text-sm font-semibold text-white">{w.title}</div>
                      <div className="text-xs text-slate-400">
                        {formatFullDate(w.startTime)} · {w.exercises.map((e) => e.name).slice(0, 3).join(', ')}
                        {w.exercises.length > 3 ? ` +${w.exercises.length - 3}` : ''}
                      </div>
                    </div>
                    <span className="font-mono text-xs text-blue-300">
                      {w.exercises.length} ex · {workoutWorkingSets(w)} sets
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Import Mode + Action */}
          {preview.workouts.length > 0 && (
            <div className="flex flex-col gap-4 border-t border-slate-800 pt-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => setMode('merge')}
                  className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                    mode === 'merge'
                      ? 'border-blue-500 bg-blue-500/20 text-blue-200'
                      : 'border-slate-700 bg-slate-900 text-slate-400 hover:text-white'
                  }`}
                >
                  Merge (skip duplicates)
                </button>
                <button
                  onClick={() => setMode('replace')}
                  className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                    mode === 'replace'
                      ? 'border-amber-500 bg-amber-500/20 text-amber-200'
                      : 'border-slate-700 bg-slate-900 text-slate-400 hover:text-white'
                  }`}
                >
                  Replace all existing workouts
                </button>
              </div>
              <button
                onClick={handleConfirmImport}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 py-2.5 text-sm font-semibold text-white shadow-lg shadow-emerald-600/25 transition hover:bg-emerald-500"
              >
                <CheckCircle2 className="h-4 w-4" />
                Import {preview.workouts.length} Workout{preview.workouts.length === 1 ? '' : 's'}
              </button>
            </div>
          )}

          {importResult && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4">
              <div className="flex items-center gap-2.5 text-sm font-medium text-emerald-200">
                <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                <span>
                  Success! Added <strong>{importResult.added}</strong> workout{importResult.added === 1 ? '' : 's'}
                  {importResult.skipped > 0 ? ` (${importResult.skipped} duplicates skipped)` : ''}. Your Strength Score and Balance have been updated.
                </span>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setTab('dashboard')}
                  className="rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500"
                >
                  View Dashboard
                </button>
                <button
                  onClick={() => setTab('history')}
                  className="rounded-lg bg-slate-800 px-3.5 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-700"
                >
                  View History
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Help + Export */}
      <div className="grid gap-5 md:grid-cols-2">
        <div className="card-surface rounded-2xl p-6">
          <div className="flex items-center gap-2">
            <Info className="h-4 w-4 text-blue-400" />
            <h3 className="text-base font-bold text-white">How to export from Hevy</h3>
          </div>
          <ol className="mt-3 space-y-2 text-sm text-slate-300">
            <li className="flex gap-2.5">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-blue-500/20 text-[11px] font-bold text-blue-300">
                1
              </span>
              <span>Open the Hevy app and go to <strong>Profile → Settings</strong>.</span>
            </li>
            <li className="flex gap-2.5">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-blue-500/20 text-[11px] font-bold text-blue-300">
                2
              </span>
              <span>Tap <strong>Export & Import Data → Export Workouts</strong>.</span>
            </li>
            <li className="flex gap-2.5">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-blue-500/20 text-[11px] font-bold text-blue-300">
                3
              </span>
              <span>Save the <code className="font-mono text-xs text-slate-200">workouts.csv</code> file and drop it above. Choose <strong>Replace all</strong> if you want to swap out the sample data.</span>
            </li>
          </ol>
        </div>

        <div className="card-surface flex flex-col justify-between rounded-2xl p-6">
          <div>
            <div className="flex items-center gap-2">
              <Download className="h-4 w-4 text-violet-400" />
              <h3 className="text-base font-bold text-white">Export Hevy-Compatible CSV</h3>
            </div>
            <p className="mt-2 text-sm text-slate-400">
              Back up your {workouts.length} workouts into standard Hevy CSV format anytime — compatible with Hevy, spreadsheets, or other analytics tools.
            </p>
          </div>
          <div className="mt-5 flex flex-wrap gap-3">
            <button
              onClick={() => handleExport('lbs')}
              className="inline-flex items-center gap-2 rounded-xl bg-slate-800 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-700"
            >
              <Download className="h-4 w-4 text-blue-400" />
              Export CSV (lbs)
            </button>
            <button
              onClick={() => handleExport('kg')}
              className="inline-flex items-center gap-2 rounded-xl bg-slate-800 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-700"
            >
              <Download className="h-4 w-4 text-violet-400" />
              Export CSV (kg)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

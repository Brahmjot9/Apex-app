import { useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Cloud,
  CloudOff,
  Download,
  ExternalLink,
  Loader2,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { MUSCLE_GROUPS } from '../data/exercises';
import { displayWeight, toCanonicalLbs } from '../lib/units';
import { GITHUB_CREATE_TOKEN_URL, SyncPayload } from '../lib/githubSync';
import { NumericInput } from './NumericInput';

export function SettingsView() {
  const {
    profile,
    workouts,
    updateProfile,
    resetToSeedData,
    clearAllWorkouts,
    syncConfig,
    syncStatus,
    syncError,
    connectGithubSync,
    disconnectGithubSync,
    setAutoSync,
    syncNow,
    forcePushToGithub,
    forcePullFromGithub,
    exportBackupData,
    importBackupData,
    notify,
  } = useApp();
  const [confirmClear, setConfirmClear] = useState(false);
  const [tokenInput, setTokenInput] = useState('');
  const [connecting, setConnecting] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const backupInputRef = useRef<HTMLInputElement | null>(null);

  const bwDisplay = displayWeight(profile.bodyweightLbs, profile.weightUnit) ?? 175;
  const isConnected = Boolean(syncConfig.token && syncConfig.gistId);

  const handleConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    setConnecting(true);
    try {
      await connectGithubSync(tokenInput);
      setTokenInput('');
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Failed to connect GitHub Sync.');
    } finally {
      setConnecting(false);
    }
  };

  const handleDownloadJson = () => {
    const payload = exportBackupData();
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `apexlift-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    notify('Downloaded full JSON backup (workouts, routines & settings).', 'success');
  };

  const handleRestoreJson = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result ?? '')) as SyncPayload;
        if (!Array.isArray(parsed.workouts)) {
          throw new Error('Invalid backup file — missing workouts list.');
        }
        importBackupData(parsed);
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Could not read backup JSON.', 'error');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="animate-fade-in max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white">Profile, Sync & Settings</h1>
        <p className="mt-1 text-sm text-slate-400">
          Connect private GitHub Cloud Auto-Sync so every device always has your latest workouts, routines, and settings.
        </p>
      </div>

      {/* GitHub Cloud Auto-Sync Card */}
      <div className="card-surface space-y-4 rounded-2xl border border-blue-500/25 p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                isConnected ? 'bg-emerald-500/15 text-emerald-400' : 'bg-blue-500/15 text-blue-400'
              }`}
            >
              {syncStatus === 'syncing' ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : isConnected ? (
                <Cloud className="h-5 w-5" />
              ) : (
                <CloudOff className="h-5 w-5" />
              )}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-bold text-white">GitHub Cloud Auto-Sync</h2>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                    syncStatus === 'syncing'
                      ? 'bg-blue-500/20 text-blue-300'
                      : syncStatus === 'error'
                      ? 'bg-rose-500/20 text-rose-300'
                      : isConnected
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {syncStatus === 'syncing'
                    ? 'Syncing…'
                    : syncStatus === 'error'
                    ? 'Sync error'
                    : isConnected
                    ? 'Connected'
                    : 'Not connected'}
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-400">
                Uses a <strong className="text-slate-200">private (secret) GitHub Gist</strong> on your own account — free forever, zero third-party servers, works across desktop & phone.
              </p>
            </div>
          </div>
        </div>

        {(localError || syncError) && (
          <div className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
            <span>{localError ?? syncError}</span>
          </div>
        )}

        {isConnected ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900/60 p-4">
              <div className="flex items-center gap-3">
                {syncConfig.avatarUrl && (
                  <img
                    src={syncConfig.avatarUrl}
                    alt={syncConfig.username ?? 'GitHub'}
                    className="h-9 w-9 rounded-full border border-slate-700"
                  />
                )}
                <div>
                  <div className="flex items-center gap-1.5 text-sm font-semibold text-white">
                    <span>@{syncConfig.username ?? 'GitHub'}</span>
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                  </div>
                  <div className="text-xs text-slate-400">
                    {syncConfig.lastSyncedAt
                      ? `Last synced: ${new Date(syncConfig.lastSyncedAt).toLocaleString()}`
                      : 'Ready to sync'}
                  </div>
                </div>
              </div>

              <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-200">
                <input
                  type="checkbox"
                  checked={syncConfig.autoSync}
                  onChange={(e) => setAutoSync(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-600 bg-slate-900 accent-emerald-500"
                />
                Auto-sync enabled
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                onClick={() => syncNow()}
                disabled={syncStatus === 'syncing'}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-500 disabled:opacity-50"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${syncStatus === 'syncing' ? 'animate-spin' : ''}`} />
                Sync Now
              </button>
              <button
                onClick={() => forcePushToGithub()}
                disabled={syncStatus === 'syncing'}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-slate-700 disabled:opacity-50"
              >
                <Upload className="h-3.5 w-3.5 text-blue-400" />
                Push Local → GitHub
              </button>
              <button
                onClick={() => forcePullFromGithub()}
                disabled={syncStatus === 'syncing'}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-slate-700 disabled:opacity-50"
              >
                <Download className="h-3.5 w-3.5 text-violet-400" />
                Pull GitHub → Local
              </button>
              <button
                onClick={disconnectGithubSync}
                className="ml-auto rounded-xl px-3 py-2 text-xs font-medium text-slate-400 hover:text-rose-300"
              >
                Disconnect
              </button>
            </div>

            <p className="text-[11px] text-slate-500">
              Secret Gist ID: <code className="font-mono text-slate-400">{syncConfig.gistId}</code> · To sync a new phone or laptop, open your hosted ApexLift URL, go to Settings, and paste the same GitHub token — it automatically finds and loads this Gist.
            </p>
          </div>
        ) : (
          <form onSubmit={handleConnect} className="space-y-4">
            <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 text-xs text-slate-300">
              <div className="mb-2 flex items-center gap-1.5 font-semibold text-white">
                <ShieldCheck className="h-4 w-4 text-emerald-400" />
                One-time setup (takes ~30 seconds)
              </div>
              <ol className="list-inside list-decimal space-y-1.5 text-slate-400">
                <li>
                  Click{' '}
                  <a
                    href={GITHUB_CREATE_TOKEN_URL}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-blue-400 hover:text-blue-300"
                  >
                    Create GitHub Sync Token <ExternalLink className="h-3 w-3" />
                  </a>{' '}
                  (only the safe <code className="font-mono text-slate-200">gist</code> checkbox is pre-selected — zero access to your repos).
                </li>
                <li>Set expiration (e.g. <em>No expiration</em> or 1 year) and click <strong>Generate token</strong>.</li>
                <li>Paste the token below — ApexLift automatically creates (or finds) your private sync file on every device.</li>
              </ol>
            </div>

            <div className="flex flex-col gap-2.5 sm:flex-row">
              <input
                type="password"
                value={tokenInput}
                onChange={(e) => setTokenInput(e.target.value)}
                placeholder="ghp_... or github_pat_..."
                className="flex-1 rounded-xl border border-slate-700/70 bg-slate-900 px-3.5 py-2.5 font-mono text-sm text-white placeholder-slate-500 outline-none focus:border-blue-500"
              />
              <button
                type="submit"
                disabled={connecting || !tokenInput.trim()}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:opacity-50"
              >
                {connecting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Cloud className="h-4 w-4" />}
                {connecting ? 'Connecting…' : 'Connect & Auto-Sync'}
              </button>
            </div>
            <p className="text-[11px] text-slate-500">
              Your token stays strictly inside this browser&apos;s local storage and is sent only directly to <code className="font-mono">api.github.com</code>.
            </p>
          </form>
        )}
      </div>

      <div className="card-surface space-y-5 rounded-2xl p-6">
        <h2 className="text-base font-bold text-white">Athlete Profile</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="text-xs font-medium text-slate-400">Display Name</label>
            <input
              type="text"
              value={profile.name}
              onChange={(e) => updateProfile({ name: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-slate-700/70 bg-slate-900 px-3.5 py-2.5 text-sm text-white outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="text-xs font-medium text-slate-400">Preferred Weight Unit</label>
            <div className="mt-1.5 flex rounded-xl border border-slate-700/70 bg-slate-900 p-1">
              {(['lbs', 'kg'] as const).map((u) => (
                <button
                  key={u}
                  onClick={() => updateProfile({ weightUnit: u })}
                  className={`flex-1 rounded-lg py-1.5 text-sm font-semibold uppercase transition ${
                    profile.weightUnit === u ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {u}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-slate-400">
              Bodyweight ({profile.weightUnit}) — used for Strength Score
            </label>
            <NumericInput
              value={bwDisplay}
              min={profile.weightUnit === 'kg' ? 25 : 50}
              max={profile.weightUnit === 'kg' ? 320 : 700}
              allowEmpty={false}
              onChange={(v) => {
                if (v !== null) {
                  const canonical = toCanonicalLbs(v, profile.weightUnit);
                  if (canonical) updateProfile({ bodyweightLbs: canonical });
                }
              }}
              placeholder={profile.weightUnit === 'kg' ? '80' : '175'}
              className="mt-1.5 w-full rounded-xl border border-slate-700/70 bg-slate-900 px-3.5 py-2.5 text-sm font-mono text-white outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="text-xs font-medium text-slate-400">Strength Standard Scale</label>
            <div className="mt-1.5 flex rounded-xl border border-slate-700/70 bg-slate-900 p-1">
              {(['male', 'female'] as const).map((s) => (
                <button
                  key={s}
                  onClick={() => updateProfile({ sex: s })}
                  className={`flex-1 rounded-lg py-1.5 text-sm font-semibold capitalize transition ${
                    profile.sex === s ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-slate-400">Weekly Workout Goal</label>
            <NumericInput
              value={profile.weeklyWorkoutGoal}
              min={1}
              max={14}
              integer
              allowEmpty={false}
              onChange={(v) => {
                if (v !== null) updateProfile({ weeklyWorkoutGoal: v });
              }}
              className="mt-1.5 w-full rounded-xl border border-slate-700/70 bg-slate-900 px-3.5 py-2.5 text-sm font-mono text-white outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="text-xs font-medium text-slate-400">Default Rest Timer (seconds)</label>
            <NumericInput
              value={profile.defaultRestSeconds}
              min={15}
              max={300}
              integer
              allowEmpty={false}
              onChange={(v) => {
                if (v !== null) updateProfile({ defaultRestSeconds: v });
              }}
              className="mt-1.5 w-full rounded-xl border border-slate-700/70 bg-slate-900 px-3.5 py-2.5 text-sm font-mono text-white outline-none focus:border-blue-500"
            />
          </div>
        </div>
      </div>

      {/* Weekly Muscle Set Targets */}
      <div className="card-surface space-y-4 rounded-2xl p-6">
        <div>
          <h2 className="text-base font-bold text-white">Weekly Working Set Targets</h2>
          <p className="text-xs text-slate-400">
            Caliber hypertrophy recommendations typically range from 10–20 sets/week per muscle group.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {MUSCLE_GROUPS.map((mg) => (
            <div key={mg.id} className="rounded-xl border border-slate-800 bg-slate-900/50 p-3">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: mg.color }} />
                <span className="text-xs font-semibold text-slate-200">{mg.label}</span>
              </div>
              <NumericInput
                value={profile.weeklySetTargets[mg.id]}
                min={2}
                max={40}
                integer
                allowEmpty={false}
                onChange={(val) => {
                  if (val !== null) {
                    updateProfile({
                      weeklySetTargets: { ...profile.weeklySetTargets, [mg.id]: val },
                    });
                  }
                }}
                className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 font-mono text-sm text-white outline-none focus:border-blue-500"
              />
            </div>
          ))}
        </div>
      </div>

      {/* Data Management */}
      <div className="card-surface space-y-4 rounded-2xl p-6">
        <div>
          <h2 className="text-base font-bold text-white">Data Management</h2>
          <p className="text-xs text-slate-400">
            Currently storing {workouts.length} workouts locally in your browser (IndexedDB).
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <input
            ref={backupInputRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleRestoreJson(f);
              e.target.value = '';
            }}
          />
          <button
            onClick={handleDownloadJson}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 text-sm font-medium text-slate-200 transition hover:bg-slate-700"
          >
            <Download className="h-4 w-4 text-emerald-400" />
            Save Full Backup (.json)
          </button>
          <button
            onClick={() => backupInputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 text-sm font-medium text-slate-200 transition hover:bg-slate-700"
          >
            <Upload className="h-4 w-4 text-violet-400" />
            Restore Backup (.json)
          </button>
          <button
            onClick={resetToSeedData}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 text-sm font-medium text-slate-200 transition hover:bg-slate-700"
          >
            <RotateCcw className="h-4 w-4 text-blue-400" />
            Reload 10-Week Sample Data
          </button>

          {confirmClear ? (
            <div className="flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/15 px-3 py-1.5">
              <span className="text-xs font-semibold text-rose-200">Delete all {workouts.length} workouts?</span>
              <button
                onClick={() => {
                  clearAllWorkouts();
                  setConfirmClear(false);
                }}
                className="rounded-lg bg-rose-600 px-3 py-1 text-xs font-semibold text-white hover:bg-rose-500"
              >
                Confirm
              </button>
              <button
                onClick={() => setConfirmClear(false)}
                className="rounded-lg bg-slate-700 px-3 py-1 text-xs font-medium text-slate-200"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              onClick={() => setConfirmClear(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-sm font-medium text-rose-300 transition hover:bg-rose-500/20"
            >
              <Trash2 className="h-4 w-4" />
              Clear All Workouts
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

import { useState } from 'react';
import { RotateCcw, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { MUSCLE_GROUPS } from '../data/exercises';
import { displayWeight, toCanonicalLbs } from '../lib/units';

export function SettingsView() {
  const { profile, workouts, updateProfile, resetToSeedData, clearAllWorkouts } = useApp();
  const [confirmClear, setConfirmClear] = useState(false);

  const bwDisplay = displayWeight(profile.bodyweightLbs, profile.weightUnit) ?? 175;

  return (
    <div className="animate-fade-in max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white">Profile & Settings</h1>
        <p className="mt-1 text-sm text-slate-400">
          Your bodyweight, sex, and unit preferences directly calibrate your Caliber Strength Score standards.
        </p>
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
            <input
              type="number"
              step="0.5"
              value={bwDisplay}
              onChange={(e) => {
                const v = Number(e.target.value);
                if (v > 50 && v < 700) {
                  const canonical = toCanonicalLbs(v, profile.weightUnit);
                  if (canonical) updateProfile({ bodyweightLbs: canonical });
                }
              }}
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
            <input
              type="number"
              min="1"
              max="14"
              value={profile.weeklyWorkoutGoal}
              onChange={(e) => updateProfile({ weeklyWorkoutGoal: Math.max(1, Math.min(14, Number(e.target.value) || 4)) })}
              className="mt-1.5 w-full rounded-xl border border-slate-700/70 bg-slate-900 px-3.5 py-2.5 text-sm font-mono text-white outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="text-xs font-medium text-slate-400">Default Rest Timer (seconds)</label>
            <input
              type="number"
              step="15"
              min="15"
              max="300"
              value={profile.defaultRestSeconds}
              onChange={(e) => updateProfile({ defaultRestSeconds: Math.max(15, Math.min(300, Number(e.target.value) || 90)) })}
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
              <input
                type="number"
                min="2"
                max="40"
                value={profile.weeklySetTargets[mg.id]}
                onChange={(e) => {
                  const val = Math.max(2, Math.min(40, Number(e.target.value) || 10));
                  updateProfile({
                    weeklySetTargets: { ...profile.weeklySetTargets, [mg.id]: val },
                  });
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

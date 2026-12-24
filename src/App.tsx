import {
  BarChart3,
  ClipboardList,
  Cloud,
  CloudOff,
  Dumbbell,
  History,
  LayoutDashboard,
  Loader2,
  Play,
  Settings,
  Upload,
} from 'lucide-react';
import { AppProvider, useApp } from './context/AppContext';
import { AppTab } from './types';
import { DashboardView } from './components/DashboardView';
import { WorkoutLoggerView } from './components/WorkoutLoggerView';
import { RoutinesView } from './components/RoutinesView';
import { HistoryView } from './components/HistoryView';
import { ExercisesView } from './components/ExercisesView';
import { ImportExportView } from './components/ImportExportView';
import { SettingsView } from './components/SettingsView';

const NAV_ITEMS: { id: AppTab; label: string; icon: React.FC<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'workout', label: 'Workout', icon: Play },
  { id: 'routines', label: 'Routines', icon: ClipboardList },
  { id: 'history', label: 'History', icon: History },
  { id: 'exercises', label: 'Exercises', icon: BarChart3 },
  { id: 'import', label: 'Import CSV', icon: Upload },
  { id: 'settings', label: 'Settings', icon: Settings },
];

function Shell() {
  const { loaded, tab, setTab, activeWorkout, toasts, profile, updateProfile, syncStatus, syncConfig } = useApp();
  const isSynced = Boolean(syncConfig.token && syncConfig.gistId);

  if (!loaded) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#090d16]">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 animate-spin rounded-full border-2 border-blue-500 border-t-transparent" />
          <p className="text-xs font-medium text-slate-400">Loading ApexLift…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-[#090d16] text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-slate-800/80 bg-[#0b101b] lg:flex">
        <div className="flex items-center gap-2.5 px-5 py-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-lg shadow-blue-600/30">
            <Dumbbell className="h-5 w-5" />
          </div>
          <div>
            <div className="text-base font-extrabold tracking-tight text-white">ApexLift</div>
            <div className="text-[10px] font-medium uppercase tracking-widest text-slate-500">
              Strength Suite
            </div>
          </div>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-2">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            const isLive = item.id === 'workout' && Boolean(activeWorkout);
            return (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                  active
                    ? 'bg-blue-600/20 text-blue-300 ring-1 ring-blue-500/30'
                    : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-100'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-4 w-4" />
                  {item.label}
                </span>
                {isLive && (
                  <span className="flex h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
                )}
              </button>
            );
          })}
        </nav>

        <div className="space-y-2 border-t border-slate-800/80 p-4">
          <button
            onClick={() => setTab('settings')}
            className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-medium transition ${
              syncStatus === 'error'
                ? 'bg-rose-500/15 text-rose-300 ring-1 ring-rose-500/30'
                : isSynced
                ? 'bg-emerald-500/10 text-emerald-300 ring-1 ring-emerald-500/20 hover:bg-emerald-500/15'
                : 'bg-slate-900/80 text-slate-400 hover:bg-slate-800 hover:text-slate-200'
            }`}
          >
            <span className="flex items-center gap-2 truncate">
              {syncStatus === 'syncing' ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-blue-400" />
              ) : isSynced ? (
                <Cloud className="h-3.5 w-3.5" />
              ) : (
                <CloudOff className="h-3.5 w-3.5" />
              )}
              <span className="truncate">
                {syncStatus === 'syncing'
                  ? 'Syncing…'
                  : syncStatus === 'error'
                  ? 'Sync Error'
                  : isSynced
                  ? 'Cloud Synced'
                  : 'Connect Sync'}
              </span>
            </span>
          </button>

          <div className="flex items-center justify-between rounded-xl bg-slate-900/80 px-3 py-2">
            <span className="text-xs text-slate-400">Units</span>
            <div className="flex rounded-lg bg-slate-950 p-0.5">
              {(['lbs', 'kg'] as const).map((u) => (
                <button
                  key={u}
                  onClick={() => updateProfile({ weightUnit: u })}
                  className={`rounded-md px-2.5 py-0.5 text-[11px] font-semibold uppercase transition ${
                    profile.weightUnit === u ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {u}
                </button>
              ))}
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col lg:pl-60">
        {/* Mobile Top Header */}
        <header className="glass-nav sticky top-0 z-20 flex items-center justify-between border-b border-slate-800/70 px-4 py-3 lg:hidden">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500 to-indigo-600 text-white">
              <Dumbbell className="h-4 w-4" />
            </div>
            <span className="text-base font-extrabold tracking-tight text-white">ApexLift</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => updateProfile({ weightUnit: profile.weightUnit === 'lbs' ? 'kg' : 'lbs' })}
              className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] font-semibold uppercase text-slate-300"
            >
              {profile.weightUnit}
            </button>
            <button
              onClick={() => setTab('settings')}
              className={`rounded-lg p-1.5 ${tab === 'settings' ? 'bg-blue-600/20 text-blue-300' : 'text-slate-400'}`}
              aria-label="Settings"
            >
              <Settings className="h-4 w-4" />
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 pb-24 sm:px-6 lg:px-8 lg:pb-10">
          {tab === 'dashboard' && <DashboardView />}
          {tab === 'workout' && <WorkoutLoggerView />}
          {tab === 'routines' && <RoutinesView />}
          {tab === 'history' && <HistoryView />}
          {tab === 'exercises' && <ExercisesView />}
          {tab === 'import' && <ImportExportView />}
          {tab === 'settings' && <SettingsView />}
        </main>
      </div>

      {/* Mobile Bottom Nav */}
      <nav className="glass-nav fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-slate-800/80 px-1 py-2 lg:hidden">
        {NAV_ITEMS.filter((n) => n.id !== 'settings').map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          const isLive = item.id === 'workout' && Boolean(activeWorkout);
          return (
            <button
              key={item.id}
              onClick={() => setTab(item.id)}
              className={`relative flex flex-col items-center gap-0.5 rounded-xl px-2.5 py-1 text-[10px] font-medium transition ${
                active ? 'text-blue-400' : 'text-slate-400'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{item.id === 'import' ? 'Import' : item.label}</span>
              {isLive && (
                <span className="absolute right-2 top-0.5 h-2 w-2 rounded-full bg-emerald-400" />
              )}
            </button>
          );
        })}
      </nav>

      {/* Toasts */}
      <div className="pointer-events-none fixed right-4 top-4 z-50 flex flex-col gap-2">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`animate-fade-in rounded-xl border px-4 py-2.5 text-xs font-medium shadow-xl backdrop-blur-md ${
              t.type === 'success'
                ? 'border-emerald-500/40 bg-emerald-950/90 text-emerald-200'
                : t.type === 'error'
                ? 'border-rose-500/40 bg-rose-950/90 text-rose-200'
                : 'border-blue-500/40 bg-slate-900/95 text-blue-200'
            }`}
          >
            {t.text}
          </div>
        ))}
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <Shell />
    </AppProvider>
  );
}

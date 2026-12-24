import { WeightUnit } from '../types';

const KG_TO_LBS = 2.2046226218;
const MILES_TO_KM = 1.609344;

export function kgToLbs(kg: number): number {
  return kg * KG_TO_LBS;
}

export function lbsToKg(lbs: number): number {
  return lbs / KG_TO_LBS;
}

export function kmToMiles(km: number): number {
  return km / MILES_TO_KM;
}

export function milesToKm(miles: number): number {
  return miles * MILES_TO_KM;
}

/**
 * Convert canonical lbs value to display unit number rounded nicely.
 */
export function displayWeight(weightLbs: number | null, unit: WeightUnit): number | null {
  if (weightLbs === null || weightLbs === undefined || Number.isNaN(weightLbs)) return null;
  const val = unit === 'kg' ? lbsToKg(weightLbs) : weightLbs;
  return Math.round(val * 10) / 10;
}

/**
 * Convert user-entered value in display unit back to canonical lbs.
 */
export function toCanonicalLbs(value: number | null, unit: WeightUnit): number | null {
  if (value === null || value === undefined || Number.isNaN(value)) return null;
  const val = unit === 'kg' ? kgToLbs(value) : value;
  return Math.round(val * 100) / 100;
}

export function formatWeight(weightLbs: number | null, unit: WeightUnit, includeUnit = true): string {
  const num = displayWeight(weightLbs, unit);
  if (num === null) return '—';
  const formatted = num % 1 === 0 ? num.toFixed(0) : num.toFixed(1);
  return includeUnit ? `${formatted} ${unit}` : formatted;
}

export function formatVolume(volumeLbs: number, unit: WeightUnit): string {
  const val = unit === 'kg' ? lbsToKg(volumeLbs) : volumeLbs;
  if (val >= 1000000) return `${(val / 1000000).toFixed(2)}M ${unit}`;
  if (val >= 10000) return `${(val / 1000).toFixed(1)}k ${unit}`;
  return `${Math.round(val).toLocaleString()} ${unit}`;
}

export function formatDuration(seconds: number): string {
  const total = Math.max(0, Math.round(seconds));
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  if (hrs > 0) return `${hrs}h ${mins}m`;
  if (mins > 0) return secs > 0 ? `${mins}m ${secs}s` : `${mins}m`;
  return `${secs}s`;
}

export function formatClock(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  const pad = (n: number) => n.toString().padStart(2, '0');
  return hrs > 0 ? `${hrs}:${pad(mins)}:${pad(secs)}` : `${pad(mins)}:${pad(secs)}`;
}

/**
 * Estimates 1RM using Epley for moderate-high reps and Brzycki for 1-10 reps.
 * Returns 0 if weight <= 0 or reps <= 0.
 */
export function estimate1RM(weightLbs: number | null, reps: number | null): number {
  if (!weightLbs || !reps || weightLbs <= 0 || reps <= 0) return 0;
  if (reps === 1) return weightLbs;
  // Cap reps at 30 to avoid noisy distortion from ultra-high rep sets
  const r = Math.min(reps, 30);
  if (r <= 10) {
    return weightLbs * (36 / (37 - r));
  }
  return weightLbs * (1 + r / 30);
}

export function formatShortDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function formatFullDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatRelativeDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const diffDays = Math.floor((Date.now() - d.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays <= 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays}d ago`;
  if (diffDays < 30) return `${Math.floor(diffDays / 7)}w ago`;
  return formatShortDate(iso);
}

export function uid(prefix = 'id'): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}-${Date.now().toString(36)}`;
}

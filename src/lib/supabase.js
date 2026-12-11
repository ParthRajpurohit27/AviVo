/*
  ============================================================
  AviVo Supabase Setup (10-second SQL schema)
  Run this once inside Supabase Dashboard -> SQL Editor:

  create table if not exists public.user_progress (
    user_id uuid primary key references auth.users(id) on delete cascade,
    display_name text,
    xp integer not null default 0,
    streak integer not null default 1,
    hearts integer not null default 5,
    completed_lessons text[] not null default '{}',
    unlocked_worlds text[] not null default '{"world-1"}',
    active_language text not null default 'bengali',
    learner_stats jsonb not null default '{}'::jsonb,
    last_active_date text,
    updated_at timestamptz not null default now()
  );

  alter table public.user_progress enable row level security;

  create policy "Users can view own progress"
    on public.user_progress for select
    using (auth.uid() = user_id);

  create policy "Users can insert own progress"
    on public.user_progress for insert
    with check (auth.uid() = user_id);

  create policy "Users can update own progress"
    on public.user_progress for update
    using (auth.uid() = user_id);
  ============================================================
*/

import { createClient } from '@supabase/supabase-js'
import { DEFAULT_LEARNER_STATS } from '../utils/adaptiveCoach'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || ''
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || ''

// Check if user actually pasted real credentials instead of example placeholders
export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseAnonKey &&
    !supabaseUrl.includes('your-project-id') &&
    !supabaseAnonKey.includes('your-supabase-anon-key')
)

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null

const LOCAL_PROGRESS_KEY = 'avivo_user_progress_v1'
const LOCAL_DEMO_USER_KEY = 'avivo_demo_user_v1'

export const DEFAULT_PROGRESS = {
  xp: 0,
  streak: 1,
  hearts: 5,
  completed_lessons: [],
  unlocked_worlds: ['world-1'],
  active_language: 'bengali',
  learner_stats: DEFAULT_LEARNER_STATS,
  last_active_date: new Date().toISOString().slice(0, 10),
  display_name: 'Explorer',
}

function normalizeLearnerStats(stats) {
  const base = DEFAULT_LEARNER_STATS
  const incoming = stats && typeof stats === 'object' ? stats : {}
  return {
    total_attempts: incoming.total_attempts || 0,
    total_correct: incoming.total_correct || 0,
    skills: {
      'tap-tiles': { ...base.skills['tap-tiles'], ...(incoming.skills?.['tap-tiles'] || {}) },
      'script-spotter': { ...base.skills['script-spotter'], ...(incoming.skills?.['script-spotter'] || {}) },
      'vibe-check': { ...base.skills['vibe-check'], ...(incoming.skills?.['vibe-check'] || {}) },
      'whatsapp-fill': { ...base.skills['whatsapp-fill'], ...(incoming.skills?.['whatsapp-fill'] || {}) },
    },
    weak_items: Array.isArray(incoming.weak_items) ? incoming.weak_items : [],
    recent_mistakes: Array.isArray(incoming.recent_mistakes) ? incoming.recent_mistakes : [],
  }
}

export function loadLocalProgress() {
  try {
    const raw = localStorage.getItem(LOCAL_PROGRESS_KEY)
    if (!raw) return { ...DEFAULT_PROGRESS }
    const parsed = JSON.parse(raw)
    return {
      ...DEFAULT_PROGRESS,
      ...parsed,
      completed_lessons: Array.isArray(parsed.completed_lessons) ? parsed.completed_lessons : [],
      unlocked_worlds:
        Array.isArray(parsed.unlocked_worlds) && parsed.unlocked_worlds.length > 0
          ? parsed.unlocked_worlds
          : ['world-1'],
      learner_stats: normalizeLearnerStats(parsed.learner_stats),
    }
  } catch {
    return { ...DEFAULT_PROGRESS }
  }
}

export function saveLocalProgress(progress) {
  try {
    localStorage.setItem(LOCAL_PROGRESS_KEY, JSON.stringify(progress))
  } catch {
    // ignore storage quota errors on private tabs
  }
}

// Local demo account helper so auth flow works smoothly even before Supabase keys are added
export function loadDemoUser() {
  try {
    const raw = localStorage.getItem(LOCAL_DEMO_USER_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function saveDemoUser(user) {
  try {
    if (!user) {
      localStorage.removeItem(LOCAL_DEMO_USER_KEY)
    } else {
      localStorage.setItem(LOCAL_DEMO_USER_KEY, JSON.stringify(user))
    }
  } catch {
    // ignore
  }
}

// Merge guest progress with cloud progress when user logs in or signs up
export function mergeProgress(localData, cloudData) {
  if (!cloudData) return localData
  const completedSet = new Set([
    ...(localData.completed_lessons || []),
    ...(cloudData.completed_lessons || []),
  ])
  const worldsSet = new Set([
    'world-1',
    ...(localData.unlocked_worlds || []),
    ...(cloudData.unlocked_worlds || []),
  ])

  const localStats = normalizeLearnerStats(localData.learner_stats)
  const cloudStats = normalizeLearnerStats(cloudData.learner_stats)
  const useCloudStats = cloudStats.total_attempts >= localStats.total_attempts

  return {
    xp: Math.max(localData.xp || 0, cloudData.xp || 0) +
      (cloudData.xp > 0 && localData.xp > 0 && cloudData.xp !== localData.xp
        ? Math.min(localData.xp, 120)
        : 0),
    streak: Math.max(localData.streak || 1, cloudData.streak || 1),
    hearts: Math.max(localData.hearts ?? 5, cloudData.hearts ?? 5),
    completed_lessons: Array.from(completedSet),
    unlocked_worlds: Array.from(worldsSet),
    active_language: cloudData.active_language || localData.active_language || 'bengali',
    learner_stats: useCloudStats ? cloudStats : localStats,
    last_active_date: new Date().toISOString().slice(0, 10),
    display_name: cloudData.display_name || localData.display_name || 'Explorer',
  }
}

export async function fetchCloudProgress(userId) {
  if (!supabase || !userId) return null
  const { data, error } = await supabase
    .from('user_progress')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle()

  if (error) {
    console.warn('Could not fetch cloud progress:', error.message)
    return null
  }
  return data
}

export async function syncCloudProgress(userId, progress) {
  if (!supabase || !userId) return { ok: false, localOnly: true }
  const payload = {
    user_id: userId,
    display_name: progress.display_name || 'Explorer',
    xp: progress.xp ?? 0,
    streak: progress.streak ?? 1,
    hearts: progress.hearts ?? 5,
    completed_lessons: progress.completed_lessons || [],
    unlocked_worlds: progress.unlocked_worlds || ['world-1'],
    active_language: progress.active_language || 'bengali',
    learner_stats: progress.learner_stats || DEFAULT_LEARNER_STATS,
    last_active_date: progress.last_active_date || new Date().toISOString().slice(0, 10),
    updated_at: new Date().toISOString(),
  }

  const { error } = await supabase.from('user_progress').upsert(payload, {
    onConflict: 'user_id',
  })

  if (error) {
    // Fallback if user created the table earlier without learner_stats column
    if (error.message && error.message.toLowerCase().includes('learner_stats')) {
      const { learner_stats: _ignored, ...legacyPayload } = payload
      const retry = await supabase.from('user_progress').upsert(legacyPayload, {
        onConflict: 'user_id',
      })
      if (!retry.error) return { ok: true, warning: 'Saved without learner_stats column' }
      return { ok: false, error: retry.error.message }
    }
    console.warn('Cloud sync skipped:', error.message)
    return { ok: false, error: error.message }
  }
  return { ok: true }
}

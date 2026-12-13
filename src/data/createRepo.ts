import { MemoryRepo } from './memoryRepo'
import type { Repository } from './repository'
import { SupabaseRepo } from './supabaseRepo'

/** Picks the storage from env: demo (in-memory) when VITE_DEMO=1 or Supabase is not configured. */
export function createRepo(): Repository {
  const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
  const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined
  if (import.meta.env.VITE_DEMO === '1' || !url || !key) return new MemoryRepo('demo')
  return new SupabaseRepo(url, key)
}

export const isDemo = (): boolean =>
  import.meta.env.VITE_DEMO === '1' || !import.meta.env.VITE_SUPABASE_URL || !import.meta.env.VITE_SUPABASE_ANON_KEY

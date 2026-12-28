import type { DataApi } from './api'
import { createDemoApi } from './demo'
import { createSupabaseApi } from './supabase'

let instance: DataApi | null = null

export function api(): DataApi {
  if (!instance) {
    const backend = (import.meta.env.VITE_BACKEND ?? 'demo').toLowerCase()
    instance = backend === 'supabase' ? createSupabaseApi() : createDemoApi()
  }
  return instance
}

export type { DataApi }

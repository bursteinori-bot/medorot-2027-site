import type { Notes } from './notes'

export const FAILED = 'משהו השתבש. נסו שוב.'
type Data = { state?: 'setup' | 'locked' | 'open'; notes?: Notes; error?: string }

/** the presenter window's routes in /api/admin; `status` 0 = no answer (offline) */
export async function call(route: string, body?: unknown) {
  try {
    const r = await fetch(`/api/admin?route=${route}`, {
      credentials: 'same-origin',
      cache: 'no-store',
      headers: { accept: 'application/json', ...(body ? { 'content-type': 'application/json', 'x-medorot': '1' } : {}) },
      ...(body ? { method: 'POST', body: JSON.stringify(body) } : {}),
    })
    const data = (await r.json().catch(() => null)) as Data | null
    return { ok: r.ok && !!data, status: data ? r.status : 0, data, error: data?.error ?? FAILED }
  } catch {
    return { ok: false, status: 0, data: null, error: 'אין חיבור לשרת. בדקו את האינטרנט ונסו שוב.' }
  }
}

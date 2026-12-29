import { useCallback, useEffect, useState, type FormEvent } from 'react'
import type { Notes } from './notes'
import { call, FAILED } from './presenterApi'

const input = 'block w-full mt-1 min-h-14 px-4 bg-[#fefaee] text-black text-2xl border-2 border-[#fee801] outline-none focus-visible:ring-4 focus-visible:ring-[#e13d96]'
const button = 'w-full min-h-14 px-6 border-2 border-[#fee801] bg-[#fee801] text-black text-xl font-bold disabled:opacity-60'

/** the presenter window's door: its password, or (the first time, or when it was forgotten) setting one with the team's password */
export function PresenterGate({ onOpen }: { onOpen: (n: Notes) => void }) {
  const [state, setState] = useState<'loading' | 'offline' | 'setup' | 'locked'>('loading')
  const [first, setFirst] = useState(false)
  const [code, setCode] = useState('')
  const [team, setTeam] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const load = useCallback(async () => {
    const r = await call('show-notes')
    if (r.data?.state === 'open' && r.data.notes) return onOpen(r.data.notes)
    const s = r.data?.state === 'setup' || r.data?.state === 'locked' ? r.data.state : 'offline'
    if (s === 'setup') setFirst(true)
    setState(s)
  }, [onOpen])
  useEffect(() => void load(), [load])

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setErr('')
    const r = state === 'setup' ? await call('show-code', { team, code }) : await call('show-enter', { code })
    if (r.ok) await load()
    else setErr(r.error || FAILED)
    setBusy(false)
  }
  return (
    <main dir="rtl" lang="he" className="min-h-dvh bg-[#0a0a0a] text-[#fefaee] p-6 grid place-items-center">
      <div className="w-full max-w-sm">
        <h1 className="text-4xl font-black text-[#fee801] m-0 mb-5">מסך מציג</h1>
        {state === 'loading' && <p role="status" className="text-xl">רגע…</p>}
        {state === 'offline' && (
          <>
            <p role="alert" className="text-xl">אין חיבור לשרת, אז אי אפשר לפתוח את ההערות.</p>
            <button type="button" className={button} onClick={() => { setState('loading'); void load() }}>לנסות שוב</button>
          </>
        )}
        {(state === 'setup' || state === 'locked') && (
          <form key={state} onSubmit={submit} className="space-y-4 text-lg">
            {state === 'setup' && (
              <>
                <p className="m-0">{first ? 'פעם אחת בלבד: קובעים את הסיסמה של מסך המציג.' : 'קובעים סיסמה חדשה למסך המציג.'}</p>
                <label className="block">סיסמת הצוות (של הניהול)
                  <input type="password" dir="ltr" autoComplete="off" autoFocus required className={input} value={team} onChange={(e) => setTeam(e.target.value)} />
                </label>
              </>
            )}
            <label className="block">{state === 'setup' ? 'הסיסמה החדשה למסך המציג' : 'סיסמה'}
              <input type="password" dir="ltr" autoComplete="off" autoFocus={state === 'locked'} required minLength={state === 'setup' ? 6 : undefined} className={input} value={code} onChange={(e) => setCode(e.target.value)} />
            </label>
            {err && <p role="alert" className="m-0 text-[#ff7cc3]">{err}</p>}
            <button type="submit" disabled={busy} className={button}>{busy ? 'רגע…' : state === 'setup' ? 'לקבוע ולהיכנס' : 'כניסה'}</button>
            {!first && <button type="button" className="underline text-base opacity-80" onClick={() => { setErr(''); setCode(''); setState(state === 'locked' ? 'setup' : 'locked') }}>{state === 'locked' ? 'שכחתי את הסיסמה' : 'חזרה'}</button>}
          </form>
        )}
      </div>
    </main>
  )
}

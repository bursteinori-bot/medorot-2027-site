import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { SLIDE_IDS, toPoints, type Notes, type SlideId } from './notes'
import { call } from './presenterApi'

// The talking points in the presenter window: read, edited and saved in place. Whatever happens to the connection or to
// the password's 12 hours, the points already on the screen stay there.
type Drafts = Partial<Record<SlideId, string>>
type Props = { slide: SlideId; btn: string; notes: Notes; setNotes: (n: Notes) => void }

export function NotesPanel({ slide, btn, notes, setNotes }: Props) {
  const [editing, setEditing] = useState(false)
  const [drafts, setDrafts] = useState<Drafts>({}) // kept per slide, so moving between slides loses nothing
  const [login, setLogin] = useState(false)
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ bad: boolean; text: string } | null>(null)
  const box = useRef<HTMLTextAreaElement>(null)

  const load = useCallback(async () => {
    const r = await call('show-notes')
    if (r.data?.notes) setNotes(r.data.notes)
    return r
  }, [setNotes])

  const changed = SLIDE_IDS.filter((id) => drafts[id] !== undefined && toPoints(drafts[id]).join('\n') !== notes[id].join('\n'))
  const dirty = changed.length > 0
  useEffect(() => {
    if (editing) return // what is being edited keeps the text it started from
    window.addEventListener('focus', load)
    return () => window.removeEventListener('focus', load)
  }, [load, editing])
  useEffect(() => {
    if (!dirty) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])
  useEffect(() => {
    if (editing) box.current?.focus()
  }, [editing, slide])

  const start = async () => {
    setMsg(null)
    setBusy(true)
    const r = await load()
    setBusy(false)
    if (r.data?.notes) return setEditing(true)
    if (r.data?.state) return setLogin(true)
    setMsg({ bad: true, text: r.error })
  }
  const signIn = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setMsg(null)
    const r = await call('show-enter', { code: password })
    if (r.ok && !editing) await load()
    setBusy(false)
    if (!r.ok) return setMsg({ bad: true, text: r.error })
    setPassword('')
    setLogin(false)
    setEditing(true)
  }
  const stop = () => {
    setDrafts({})
    setEditing(false)
    setLogin(false)
    setMsg(null)
  }
  const save = async () => {
    if (!dirty) return stop()
    setBusy(true)
    setMsg(null)
    const pick = (from: (id: SlideId) => string[]) => Object.fromEntries(changed.map((id) => [id, from(id)]))
    const r = await call('show-notes-save', { notes: pick((id) => toPoints(drafts[id]!)), base: pick((id) => notes[id]) })
    setBusy(false)
    if (r.ok && r.data?.notes) {
      setNotes(r.data.notes)
      stop()
      return setMsg({ bad: false, text: 'נשמר.' })
    }
    if (r.status === 401) {
      setLogin(true)
      return setMsg({ bad: true, text: 'צריך להקליד שוב את הסיסמה כדי לשמור. מה שכתבתם עדיין כאן.' })
    }
    if (r.status === 409) {
      await load()
      return setMsg({ bad: true, text: 'מישהו אחר שמר בינתיים שינוי באותו שקף. לחיצה נוספת על ״שמירה״ תשמור את הנוסח שלכם במקומו, ו״ביטול״ יציג את הנוסח שלו.' })
    }
    setMsg({ bad: true, text: `לא נשמר. ${r.error} מה שכתבתם עדיין כאן.` })
  }

  return (
    <div className="mt-5 max-w-[60rem]">
      {editing ? (
        <>
          <label htmlFor="show-notes" className="block text-lg opacity-80 mb-2">כל שורה היא נקודה. אפשר לעבור בין השקפים ולשמור הכול בסוף.</label>
          <textarea
            ref={box}
            id="show-notes"
            value={drafts[slide] ?? notes[slide].join('\n')}
            rows={Math.max(6, (drafts[slide]?.split('\n').length ?? notes[slide].length) + 2)}
            onChange={(e) => { setDrafts({ ...drafts, [slide]: e.target.value }); setMsg(null) }}
            className="w-full bg-[#fefaee] text-black text-2xl leading-relaxed p-4 border-2 border-[#fee801] outline-none focus-visible:ring-4 focus-visible:ring-[#e13d96]"
          />
        </>
      ) : (
        <ul className="space-y-3 text-2xl leading-snug max-w-[48ch] list-none p-0 m-0">
          {notes[slide].map((n, k) => <li key={k} className="ps-4 border-s-4 border-[#e13d96]">{n}</li>)}
        </ul>
      )}
      {login && (
        <form onSubmit={signIn} className="mt-4 flex flex-wrap items-end gap-2">
          <label className="text-lg">הסיסמה של מסך המציג
            <input type="password" dir="ltr" autoComplete="off" autoFocus required value={password} onChange={(e) => setPassword(e.target.value)} className="block mt-1 min-h-12 px-3 w-72 max-w-full bg-[#fefaee] text-black text-lg border-2 border-[#fee801]" />
          </label>
          <button type="submit" disabled={busy} className={btn}>{busy ? 'רגע…' : 'כניסה'}</button>
        </form>
      )}
      <div className="mt-4 flex flex-wrap items-center gap-3">
        {editing ? (
          <>
            <button type="button" disabled={busy} className={`${btn} bg-[#fee801] text-black`} onClick={save}>{busy ? 'שומר…' : 'שמירה'}</button>
            <button type="button" disabled={busy} className={btn} onClick={stop}>ביטול</button>
          </>
        ) : (
          !login && <button type="button" disabled={busy} className={btn} onClick={start}>עריכה</button>
        )}
        <span role="status" className={`text-lg ${msg?.bad ? 'text-[#ff7cc3]' : 'text-[#fee801]'}`}>{msg?.text ?? (dirty ? `שינויים שלא נשמרו: ${changed.length === 1 ? 'שקף אחד' : `${changed.length} שקפים`}` : '')}</span>
      </div>
    </div>
  )
}

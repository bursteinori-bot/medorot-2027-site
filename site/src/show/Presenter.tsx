import { useEffect, useRef, useState } from 'react'
import { DECK, mmss, TOTAL } from './deck'
import { NotesPanel } from './NotesPanel'
import type { Notes } from './notes'
import { PresenterGate } from './PresenterGate'
import { nextOf, type At } from './Show'

type Props = { back: () => void; at: At; next: () => void; prev: () => void; go: (i: number) => void }

// The presenters' own window: notes, what comes next, and a clock that says whether the talk is on time.
// It opens with its own password; the talking points arrive only then.
export function Presenter(p: Props) {
  const [notes, setNotes] = useState<Notes | null>(null)
  return notes ? <Desk {...p} notes={notes} setNotes={setNotes} /> : <PresenterGate onOpen={setNotes} />
}

function Desk({ at, next, prev, go, back, notes, setNotes }: Props & { notes: Notes; setNotes: (n: Notes) => void }) {
  const slide = DECK[at.i]
  const steps = slide.steps ?? 0
  const [base, setBase] = useState(0) // ms collected before the last pause
  const [since, setSince] = useState<number | null>(null)
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (since === null) return
    const t = setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(t)
  }, [since])
  const toggle = () => {
    const t = Date.now()
    setNow(t)
    if (since === null) setSince(t)
    else {
      setBase((b) => b + t - since)
      setSince(null)
    }
  }
  const reset = () => { setBase(0); setSince(null) }
  // the clock starts by itself on the first move away from the opening screen
  const started = useRef(false)
  useEffect(() => {
    if (started.current || since !== null || base || (at.i === 0 && at.step === 0) || at.i > 1) return
    started.current = true
    setNow(Date.now())
    setSince(Date.now())
  }, [at, since, base])

  const elapsed = Math.max(0, base + (since === null ? 0 : now - since)) / 1000
  const before = DECK.slice(0, at.i).reduce((a, s) => a + s.seconds, 0)
  const planned = before + slide.seconds // when this slide should be over
  const late = elapsed - planned
  const after = nextOf(at)
  const upcoming = after.i !== at.i ? DECK[after.i].title : at.step < steps ? `עוד ${steps - at.step} קליקים בשקף הזה` : 'סוף'
  const btn = 'min-h-12 px-5 border-2 border-current text-lg font-bold hover:bg-[#fee801] hover:text-black'
  return (
    <main dir="rtl" lang="he" className="min-h-dvh bg-[#0a0a0a] text-[#fefaee] p-5 md:p-8 flex flex-col gap-6">
      <header className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <p className="text-7xl font-black tabular-nums leading-none" dir="ltr">{mmss(elapsed)}</p>
        <p className="text-xl leading-tight">
          <span className="block opacity-80">מתוך {mmss(TOTAL)}</span>
          <span className={`block font-bold ${late > 0 ? 'text-[#ff7cc3]' : 'text-[#fee801]'}`}>{late > 0 ? `באיחור של ${mmss(late)}` : `עוד ${mmss(-late)} לשקף הזה`}</span>
        </p>
        <div className="flex gap-2 ms-auto">
          <button type="button" className={btn} onClick={toggle}>{since === null ? (base ? 'להמשיך' : 'להתחיל שעון') : 'לעצור'}</button>
          <button type="button" className={btn} onClick={reset}>לאפס</button>
          {!window.opener && <button type="button" className={btn} onClick={back}>להצגה</button>}
        </div>
      </header>
      <section className="flex-1">
        <p className="text-lg opacity-80 tabular-nums">שקף {at.i + 1} מתוך {DECK.length} · {mmss(slide.seconds)}{steps ? ` · קליק ${at.step} מתוך ${steps}` : ''}</p>
        <h1 className="text-4xl md:text-5xl font-black leading-tight mt-1 text-[#fee801]">{slide.title}</h1>
        <NotesPanel slide={slide.id} btn={btn} notes={notes} setNotes={setNotes} />
      </section>
      <p className="text-xl">הבא בתור: <b>{upcoming}</b></p>
      <nav className="flex flex-wrap gap-2" aria-label="שקפים">
        <button type="button" className={btn} onClick={prev}>→ אחורה</button>
        <button type="button" className={`${btn} bg-[#fee801] text-black`} onClick={next}>קדימה ←</button>
        <span className="flex flex-wrap gap-1 ms-auto">
          {DECK.map((s, n) => <button key={s.id} type="button" aria-label={`שקף ${n + 1}: ${s.title}`} aria-current={n === at.i ? 'true' : undefined} onClick={() => go(n)} className={`size-11 border-2 border-current tabular-nums ${n === at.i ? 'bg-[#e13d96] text-black font-bold' : 'hover:bg-white/15'}`}>{n + 1}</button>)}
        </span>
      </nav>
    </main>
  )
}

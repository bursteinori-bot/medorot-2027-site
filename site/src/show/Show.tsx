import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { PART_IDS, PARTS, partSrc } from '../sculpture/parts'
import { Logo } from '../shared/Logo'
import { DECK, PRELOAD, SPACES, type Scene } from './deck'
import { OUTLINES } from './outlines'
import { Presenter } from './Presenter'
import type { Rect } from './poses'
import './show.css'
import { Codes, EASE, Headline, NamePost, Tour, u } from './ui'

// The live talk about the festival (/show): slides driven by the keyboard, a clicker, a click or a swipe.
// /show?presenter is the second window with notes and the clock; the two stay together over a BroadcastChannel.
export type At = { i: number; step: number }
export const CHANNEL = 'medorot-show'
const HELLO = 'medorot-show-hello' // another window of the talk has loaded
const stepsOf = (i: number) => DECK[i].steps ?? 0
const clampAt = (i: number, step: number): At => {
  const n = Math.min(DECK.length - 1, Math.max(0, Number.isFinite(i) ? i : 0))
  return { i: n, step: Math.min(stepsOf(n), Math.max(0, Number.isFinite(step) ? step : 0)) }
}
const fromHash = (): At => {
  const [a, b] = window.location.hash.slice(1).split('.').map(Number)
  return clampAt((a || 1) - 1, b || 0)
}
export const nextOf = ({ i, step }: At): At => (step < stepsOf(i) ? { i, step: step + 1 } : i < DECK.length - 1 ? { i: i + 1, step: 0 } : { i, step })
const prevOf = ({ i, step }: At): At => (step > 0 ? { i, step: step - 1 } : i > 0 ? { i: i - 1, step: stepsOf(i - 1) } : { i, step })

/** the position, kept in the address (#slide.step) and shared with the other window */
function useDeck() {
  const [at, setAt] = useState<At>(fromHash)
  const channel = useRef<BroadcastChannel | null>(null)
  const current = useRef(at)
  const apply = useCallback((a: At, tell = true) => {
    current.current = a
    setAt(a)
    window.history.replaceState(window.history.state, '', `#${a.i + 1}${a.step ? `.${a.step}` : ''}`)
    if (tell) channel.current?.postMessage({ at: a })
  }, [])
  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return
    const c = new BroadcastChannel(CHANNEL)
    channel.current = c
    c.onmessage = (e) => {
      if (e.data?.at) apply(clampAt(e.data.at.i, e.data.at.step), false)
      else if (e.data?.hello) {
        c.postMessage({ at: current.current })
        window.dispatchEvent(new Event(HELLO))
      }
    }
    c.postMessage({ hello: true })
    const onHash = () => apply(fromHash())
    window.addEventListener('hashchange', onHash)
    return () => {
      window.removeEventListener('hashchange', onHash)
      c.close()
    }
  }, [apply])
  const next = useCallback(() => apply(nextOf(current.current)), [apply])
  const prev = useCallback(() => apply(prevOf(current.current)), [apply])
  const go = useCallback((i: number, step = 0) => apply(clampAt(i, step)), [apply])
  return { at, next, prev, go }
}

export default function Show() {
  const deck = useDeck()
  const [presenter, setPresenter] = useState(() => new URLSearchParams(window.location.search).has('presenter'))
  useEffect(() => {
    document.title = presenter ? 'מסך מציג · מְדּוֹרוֹת' : 'מְדּוֹרוֹת · ההצגה'
  }, [presenter])
  // physical keys, so the shortcuts work with the Hebrew keyboard layout too
  const { next, prev, go } = deck
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      if (e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLInputElement) return // typing in the notes
      if (e.target instanceof HTMLButtonElement && (e.code === 'Space' || e.code === 'Enter')) return
      if (['ArrowLeft', 'ArrowDown', 'Space', 'Enter', 'PageDown'].includes(e.code)) next()
      else if (['ArrowRight', 'ArrowUp', 'Backspace', 'PageUp'].includes(e.code)) prev()
      else if (e.code === 'Home') go(0)
      else if (e.code === 'End') go(DECK.length - 1)
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [next, prev, go])
  return presenter ? <Presenter {...deck} back={() => setPresenter(false)} /> : <Stage {...deck} present={() => setPresenter(true)} />
}

const SPRING = { type: 'spring', stiffness: 46, damping: 14, mass: 0.9 } as const // the parts glide into place, without a bounce
const YELLOW = '#fee801'
const BEAT_MS = 5200 // while someone talks, the sculpture changes shape by itself now and then

const presenterUrl = () => `${window.location.pathname}?presenter${window.location.hash}`
const toggleFull = () => void (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.())?.catch(() => {})

function Stage({ at, next, prev, present }: { at: At; next: () => void; prev: () => void; present: () => void }) {
  const { i, step } = at
  const slide = DECK[i]
  const reduce = useReducedMotion()
  const [black, setBlack] = useState(false)
  // the presenter's window; if it does not report back that it has loaded, a small dialog offers two other ways
  const [refused, setRefused] = useState(false)
  const waiting = useRef(0)
  useEffect(() => {
    const on = () => {
      window.clearTimeout(waiting.current)
      setRefused(false)
    }
    window.addEventListener(HELLO, on)
    return () => {
      window.removeEventListener(HELLO, on)
      window.clearTimeout(waiting.current)
    }
  }, [])
  const openPresenter = useCallback(() => {
    // a full screen would hide the new window
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {})
    let w: Window | null = null
    try { w = window.open(presenterUrl(), 'medorot-presenter', 'width=1000,height=720') } catch { /* refused */ }
    window.clearTimeout(waiting.current)
    if (w) {
      try { w.focus() } catch { /* a window we may not touch */ }
      waiting.current = window.setTimeout(() => setRefused(true), 2500)
    } else setRefused(true)
  }, [])
  // counted per slide, so a slide never opens on the previous one's beat
  const [count, setCount] = useState({ i, n: 0 })
  const beat = count.i === i ? count.n : 0
  const tick = useCallback(() => setCount((c) => ({ i, n: c.i === i ? c.n + 1 : 1 })), [i])
  const idle = useIdle()
  const f = useFrame()

  useEffect(() => PRELOAD.forEach((src) => { new Image().src = src }), [])
  useEffect(() => setBlack(false), [at])
  useEffect(() => {
    setCount({ i, n: 0 })
    if (reduce) return
    const t = setInterval(tick, slide.beatMs ?? BEAT_MS)
    return () => clearInterval(t)
  }, [slide.beatMs, i, reduce, tick])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return
      // by the key's place, or by its letter when the browser does not tell the place
      const is = (code: string, letters: string) => e.code === code || (!e.code && letters.includes(e.key.toLowerCase()))
      if (is('KeyF', 'fכ')) toggleFull()
      else if (is('KeyP', 'pפ')) openPresenter()
      else if (e.code === 'KeyB' || e.code === 'Period') setBlack((b) => !b)
      else if (e.code === 'KeyS') tick()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [tick, openPresenter])

  const { pose, lines, box, under, photos = [] } = slide.scene(reduce ? (slide.still ?? beat) : beat)
  const rect = ([x, y, w, h]: Rect) => ({ left: u(x), top: u(y), width: u(w), height: u(h) })
  // the parts move in percent of the stage, which springs can animate
  const pct = ([x, y, w, h]: Rect) => ({ left: `${x / 1.6}%`, top: `${y / 0.9}%`, width: `${w / 1.6}%`, height: `${h / 0.9}%` })

  // a part that is not in use waits inside the sculpture, so nothing ever flies over the words or off the screen
  const used = PART_IDS.flatMap((id) => { const p = pose[id]; return p ? [{ x: p.x + p.w / 2, y: p.y + (p.w * PARTS[id].h) / PARTS[id].w / 2 }] : [] })
  const core = used.length ? { x: used.reduce((m, p) => m + p.x, 0) / used.length, y: used.reduce((m, p) => m + p.y, 0) / used.length } : { x: 30, y: 45 }

  return (
    <main dir="rtl" lang="he" className={`show ${idle ? 'idle' : ''}`} onClick={(e) => (e.clientX > window.innerWidth * 0.92 ? prev() : next())}>
      <p className="sr-only" aria-live="polite">{`${i + 1} מתוך ${DECK.length}: ${slide.title}`}</p>

      {/* the sculpture's box from the site; it changes size and color from slide to slide */}
      <motion.div aria-hidden className="absolute" initial={false} animate={{ ...boxRect(box, f), backgroundColor: box?.color ?? YELLOW }} transition={reduce ? { duration: 0 } : { duration: 0.95, ease: [0.4, 0, 0.2, 1] }} style={{ zIndex: 1, boxShadow: box ? '0 0 0 var(--rule) #0a0a0a' : 'none' }} />

      <AnimatePresence>{slide.id === 'tour' && <Tour key="tour" top={44} columns={SPACES} beat={beat} />}</AnimatePresence>

      <div className="show-stage">
        <AnimatePresence>
          {photos.map((p, n) => (
            <motion.div key={p.src} className="absolute overflow-hidden" style={{ ...rect(p.box), zIndex: 3 + n }} initial={{ clipPath: 'inset(100% 0 0 0)' }} animate={{ clipPath: 'inset(0% 0 0 0)', transition: { duration: 1.1, delay: 0.25 + n * 0.18, ease: EASE } }} exit={{ clipPath: 'inset(0 0 100% 0)', transition: { duration: 0.45, ease: [0.6, 0, 0.9, 0.4] } }}>
              <motion.img src={p.src} alt="" className="block w-full h-full object-cover" initial={{ scale: 1.2 }} animate={{ scale: 1 }} transition={{ duration: 1.8, delay: 0.25 + n * 0.18, ease: EASE }} />
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      <AnimatePresence>{slide.id === 'end' && <Codes key="codes" />}</AnimatePresence>

      <AnimatePresence mode="wait" initial={false}>
        {slide.id === 'name' ? (
          <motion.div key="name" className="absolute inset-0" exit={{ opacity: 0, transition: { duration: 0.35 } }}><NamePost step={step} title={slide.title} /></motion.div>
        ) : (
          <motion.div key={slide.id} className="show-stage" style={{ zIndex: 10 }} exit={{ opacity: 1 }}>
            <Headline lines={lines} />
          </motion.div>
        )}
      </AnimatePresence>

      <div aria-hidden className="show-stage pointer-events-none" style={{ zIndex: under ? 1 : 20 }}>
          {PART_IDS.map((id, n) => {
            const on = pose[id]
            const t = on ?? { x: core.x - 5, y: core.y - 5, w: 10, rot: (n % 2 ? 1 : -1) * 40, z: 0, line: false }
            const side = n % 2 ? 1 : -1
            const sway = slide.move === 'dance' ? { y: ['0%', '-7%', '0%'], rotate: [0, 5 * side, 0] } : slide.move === 'groove' ? { y: ['0%', '-2.5%', '0%', '-2.5%', '0%'], rotate: [0, 3.5 * side, 0, -3.5 * side, 0] } : { y: ['0%', '-2.5%', '0%'], rotate: [0, 1.2 * side, 0] }
            const fade = t.line ? 'none' : slide.id === 'missing' ? 'opacity 6s ease-in-out, scale 6s ease-in-out' : 'opacity 0.5s'
            return (
              <motion.div
                key={id}
                className="absolute"
                style={{ zIndex: t.z }}
                initial={false}
                animate={{ ...pct([t.x, t.y, t.w, (t.w * PARTS[id].h) / PARTS[id].w]), rotate: t.rot, opacity: on ? 1 : 0, scale: on ? 1 : 0.4 }}
                transition={reduce ? { duration: 0 } : { ...SPRING, delay: t.z * 0.07, opacity: { duration: 0.4 } }}
              >
                <motion.div
                  key={slide.move ?? 'breathe'}
                  animate={reduce ? { y: 0, rotate: 0 } : sway}
                  transition={slide.move === 'dance' ? { duration: 0.95 + (n % 3) * 0.12, repeat: Infinity, ease: 'easeInOut', delay: 0.9 + n * 0.05 } : slide.move === 'groove' ? { duration: 2.4, repeat: Infinity, ease: 'easeInOut' } : { duration: 5 + (n % 4), repeat: Infinity, ease: 'easeInOut', delay: n * 0.4 }}
                >
                  <img src={partSrc(id)} alt="" draggable={false} className="block w-full h-auto" style={{ opacity: t.line ? 0 : 1, scale: t.line ? '0.96' : '1', transition: fade }} />
                  {OUTLINES[id] && (
                    <svg viewBox={`0 0 ${PARTS[id].w} ${PARTS[id].h}`} className="absolute inset-0 w-full h-full overflow-visible" style={{ opacity: t.line ? 1 : 0, transition: fade }}>
                      <path d={OUTLINES[id]} fill="none" stroke="currentColor" vectorEffect="non-scaling-stroke" strokeLinejoin="round" strokeLinecap="round" style={{ strokeWidth: 'calc(0.26 * var(--u))', strokeDasharray: 'calc(0.9 * var(--u)) calc(0.75 * var(--u))' }} />
                    </svg>
                  )}
                </motion.div>
              </motion.div>
            )
          })}
      </div>
      {/* the logo sits at the top right; on the name slide the corner holds the post's stripes, so it moves to the free strip below */}
      <div className="show-stage pointer-events-none" style={{ zIndex: 15 }}>
        <motion.div className="absolute" initial={false} animate={slide.id === 'name' ? { left: '43%', top: '90.5%' } : { left: '82.5%', top: '6.5%' }} transition={reduce ? { duration: 0 } : { duration: 0.95, ease: [0.4, 0, 0.2, 1] }} style={{ width: '12.5%' }}><Logo /></motion.div>
      </div>
      {refused && (
        <div role="dialog" aria-label="מסך מציג" className="absolute inset-0 z-40 flex items-center justify-center bg-[#0a0a0a]/60" onClick={(e) => { e.stopPropagation(); setRefused(false) }}>
          <div className="bg-[#fefaee] p-8 max-w-[30rem] text-xl font-normal flex flex-col gap-4" onClick={(e) => e.stopPropagation()}>
            <p className="m-0 font-bold text-2xl">החלון של מסך המציג לא נפתח</p>
            <a className="show-btn text-center" href={presenterUrl()} target="_blank" rel="opener" onClick={() => setRefused(false)}>לפתוח בלשונית חדשה</a>
            <button type="button" className="show-btn" onClick={present}>להציג את ההערות במסך הזה</button>
            <button type="button" className="show-btn" onClick={() => setRefused(false)}>לסגור</button>
          </div>
        </div>
      )}
      {black && <div className="absolute inset-0 z-50 bg-[#0a0a0a]" />}
    </main>
  )
}

/** the window in stage units, with the stage centred in it */
type Frame = { W: number; H: number }
const boxRect = (box: Scene['box'], { W, H }: Frame) => {
  const x = box?.right !== undefined ? ((W - 160) / 2 + box.right) / W : box ? 1 : 0
  const y = box?.top !== undefined ? ((H - 90) / 2 + box.top) / H : 0
  return { left: '0%', width: `${x * 100}%`, top: `${y * 100}%`, height: `${(1 - y) * 100}%` }
}
function useFrame(): Frame {
  const read = () => {
    const unit = Math.min(window.innerWidth / 160, window.innerHeight / 90)
    return { W: window.innerWidth / unit, H: window.innerHeight / unit }
  }
  const [f, setF] = useState(read)
  useEffect(() => {
    const on = () => setF(read())
    window.addEventListener('resize', on)
    return () => window.removeEventListener('resize', on)
  }, [])
  return f
}

/** the mouse pointer shows only while it moves */
function useIdle() {
  const [idle, setIdle] = useState(true)
  useEffect(() => {
    let t = 0
    const f = () => {
      setIdle(false)
      window.clearTimeout(t)
      t = window.setTimeout(() => setIdle(true), 2000)
    }
    window.addEventListener('pointermove', f)
    return () => {
      window.removeEventListener('pointermove', f)
      window.clearTimeout(t)
    }
  }, [])
  return idle
}

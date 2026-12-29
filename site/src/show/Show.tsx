import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { PART_IDS, PARTS, partSrc } from '../sculpture/parts'
import { DECK, PRELOAD } from './deck'
import { LOOKS, PHOTOS, visitor, type Scene } from './looks'
import { OUTLINES } from './outlines'
import { Presenter } from './Presenter'
import type { Rect } from './poses'
import './show.css'
import { Band, EASE, Headline, NamePost, u } from './ui'

// The live talk about the festival (/show): slides driven by the keyboard, a clicker, a click or a swipe.
// /show?presenter is the second window with notes and the clock; the two stay together over a BroadcastChannel.
export type At = { i: number; step: number }
export const CHANNEL = 'medorot-show'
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
      else if (e.data?.hello) c.postMessage({ at: current.current })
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
  const [presenter] = useState(() => new URLSearchParams(window.location.search).has('presenter'))
  useEffect(() => {
    document.title = presenter ? 'מסך מציג · מְדּוֹרוֹת' : 'מְדּוֹרוֹת · ההצגה'
  }, [presenter])
  // physical keys, so the shortcuts work with the Hebrew keyboard layout too
  const { next, prev, go } = deck
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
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
  return presenter ? <Presenter {...deck} /> : <Stage {...deck} />
}

const SPRING = { type: 'spring', stiffness: 70, damping: 14, mass: 0.9 } as const // the site's sculpture spring
const YELLOW = '#fee801'
const BEAT_MS = 5200 // while someone talks, the sculpture changes shape by itself now and then

function Stage({ at, next, prev }: { at: At; next: () => void; prev: () => void }) {
  const { i, step } = at
  const slide = DECK[i]
  const reduce = useReducedMotion()
  const [black, setBlack] = useState(false)
  const [beat, setBeat] = useState(0)
  const idle = useIdle()
  const [look, setLook] = useState(() => Math.min(LOOKS.length, Math.max(1, Number(new URLSearchParams(window.location.search).get('v')) || 1)) - 1)
  const f = useFrame()

  useEffect(() => [...PRELOAD, ...Object.values(PHOTOS)].forEach((src) => { new Image().src = src }), [])
  useEffect(() => setBlack(false), [at])
  useEffect(() => {
    setBeat(0)
    if (reduce) return
    const t = setInterval(() => setBeat((n) => n + 1), BEAT_MS)
    return () => clearInterval(t)
  }, [i, reduce])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return
      if (e.code === 'KeyF') void (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.())?.catch(() => {})
      else if (e.code === 'KeyP') window.open(`${window.location.pathname}?presenter${window.location.hash}`, 'medorot-presenter', 'width=1000,height=720')
      else if (e.code === 'KeyB' || e.code === 'Period') setBlack((b) => !b)
      else if (e.code === 'KeyS') setBeat((n) => n + 1)
      else if (/^(Digit|Numpad)[1-9]$/.test(e.code) && LOOKS[Number(e.code.slice(-1)) - 1]) setLook(Number(e.code.slice(-1)) - 1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const full = slide.full?.(step)
  const scene: Scene = slide.id === 'name' ? { color: YELLOW, lines: [], pose: {} } : LOOKS[look].scenes[slide.id](step, beat)
  if (full) Object.assign(scene, { lines: [], photos: [], box: undefined, band: false, pose: visitor(step) })
  const { color, pose, lines, box, photos = [] } = scene
  const rect = ([x, y, w, h]: Rect) => ({ left: u(x), top: u(y), width: u(w), height: u(h) })
  // the parts move in percent of the stage, which springs can animate
  const pct = ([x, y, w, h]: Rect) => ({ left: `${x / 1.6}%`, top: `${y / 0.9}%`, width: `${w / 1.6}%`, height: `${h / 0.9}%` })

  return (
    <main dir="rtl" lang="he" className={`show ${idle ? 'idle' : ''}`} style={{ color: scene.ink }} onClick={(e) => (e.clientX > window.innerWidth * 0.92 ? prev() : next())}>
      <p className="sr-only" aria-live="polite">{`${i + 1} מתוך ${DECK.length}: ${slide.title}`}</p>

      {/* a new color is drawn over the old one like a curtain, in the reading direction */}
      <Curtain color={color} />

      {/* the sculpture's box from the site; it changes size and color from slide to slide */}
      <motion.div aria-hidden className="absolute" initial={false} animate={{ ...boxRect(box, f), backgroundColor: box?.color ?? color }} transition={reduce ? { duration: 0 } : { duration: 0.95, ease: [0.4, 0, 0.2, 1] }} style={{ zIndex: 1, boxShadow: box ? '0 0 0 var(--rule) #0a0a0a' : 'none' }} />

      <AnimatePresence>
        {full && (
          <motion.div key={full} className="absolute overflow-hidden" style={{ inset: u(3.6) }} initial={{ clipPath: 'inset(0 100% 0 0)', zIndex: 2 }} animate={{ clipPath: 'inset(0 0% 0 0)', zIndex: 2 }} exit={{ zIndex: 1, opacity: step ? 0.999 : 0, transition: { duration: step ? 1.1 : 0.4 } }} transition={{ duration: 1.1, ease: [0.7, 0, 0.2, 1] }}>
            <motion.img src={full} alt="" className="block w-full h-full object-cover" initial={{ scale: 1.12 }} animate={{ scale: 1 }} transition={{ duration: 2, ease: EASE }} />
          </motion.div>
        )}
      </AnimatePresence>

      <div className="show-stage">
        <AnimatePresence>
          {photos.map((p, n) => (
            <motion.div key={`${look}${p.src}`} className="absolute overflow-hidden" style={{ ...rect(p.box), zIndex: 3 + n }} initial={{ clipPath: 'inset(100% 0 0 0)' }} animate={{ clipPath: 'inset(0% 0 0 0)', transition: { duration: 1.1, delay: 0.25 + n * 0.18, ease: EASE } }} exit={{ clipPath: 'inset(0 0 100% 0)', transition: { duration: 0.45, ease: [0.6, 0, 0.9, 0.4] } }}>
              <motion.img src={p.src} alt="" className="block w-full h-full object-cover" style={{ objectPosition: p.pos }} initial={{ scale: 1.2 }} animate={{ scale: 1 }} transition={{ duration: 1.8, delay: 0.25 + n * 0.18, ease: EASE }} />
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      <AnimatePresence>{scene.band && <Band key="band" />}</AnimatePresence>

      <AnimatePresence mode="wait" initial={false}>
        {slide.id === 'name' ? (
          <motion.div key="name" className="absolute inset-0" style={{ color: '#0a0a0a' }} exit={{ opacity: 0, transition: { duration: 0.35 } }}><NamePost step={step} title={slide.title} weight={[900, 300, 900, 500][look]} /></motion.div>
        ) : (
          <motion.div key={`${look}${slide.id}${lines.length}`} className="show-stage" style={{ zIndex: 10 }} exit={{ opacity: 1 }}>
            {lines.length > 0 && <Headline lines={lines} />}
          </motion.div>
        )}
      </AnimatePresence>

      {[true, false].map((back) => (
        <div key={String(back)} aria-hidden className="show-stage pointer-events-none" style={{ zIndex: back ? 5 : 20 }}>
          {PART_IDS.map((id, n) => {
            const p = pose[id]
            const on = p && !!p.back === back ? p : undefined
            if (back && !on) return null
            const a = (n / PART_IDS.length) * Math.PI * 2 + 0.6
            const t = on ?? { x: 72 + Math.cos(a) * 100, y: 37 + Math.sin(a) * 60, w: 16, rot: (n % 2 ? 1 : -1) * 70, z: 0, line: false }
            const sway = slide.dance ? { y: ['0%', '-7%', '0%'], rotate: [0, n % 2 ? 5 : -5, 0] } : { y: ['0%', '-2.5%', '0%'], rotate: [0, n % 2 ? 1.2 : -1.2, 0] }
            return (
              <motion.div
                key={id}
                className="absolute"
                style={{ zIndex: t.z }}
                initial={false}
                animate={{ ...pct([t.x, t.y, t.w, (t.w * PARTS[id].h) / PARTS[id].w]), rotate: t.rot, opacity: on ? 1 : 0, scale: on ? 1 : 0.6 }}
                transition={reduce ? { duration: 0 } : { ...SPRING, delay: t.z * 0.07, opacity: { duration: 0.4 } }}
              >
                <motion.div
                  key={String(!!slide.dance)}
                  animate={reduce ? { y: 0, rotate: 0 } : sway}
                  transition={slide.dance ? { duration: 0.95 + (n % 3) * 0.12, repeat: Infinity, ease: 'easeInOut', delay: 0.9 + n * 0.05 } : { duration: 5 + (n % 4), repeat: Infinity, ease: 'easeInOut', delay: n * 0.4 }}
                >
                  <img src={partSrc(id)} alt="" draggable={false} className="block w-full h-auto" style={{ opacity: t.line ? 0 : 1, scale: t.line ? '0.96' : '1', transition: 'opacity 0.6s, scale 0.8s cubic-bezier(0.16, 1, 0.3, 1)' }} />
                  {OUTLINES[id] && (
                    <svg viewBox={`0 0 ${PARTS[id].w} ${PARTS[id].h}`} className="absolute inset-0 w-full h-full overflow-visible" style={{ opacity: t.line ? 1 : 0, transition: 'opacity 0.6s' }}>
                      <path d={OUTLINES[id]} fill="none" stroke="currentColor" vectorEffect="non-scaling-stroke" strokeLinejoin="round" strokeLinecap="round" style={{ strokeWidth: 'calc(0.26 * var(--u))', strokeDasharray: 'calc(0.9 * var(--u)) calc(0.75 * var(--u))' }} />
                    </svg>
                  )}
                </motion.div>
              </motion.div>
            )
          })}
        </div>
      ))}
      {i === 0 && <p className="show-hint absolute m-0 z-30" style={{ insetInlineEnd: u(8), bottom: u(2.6), fontSize: `max(12px, ${u(1.6)})` }}>חץ שמאלה: קדימה · F: מסך מלא · P: מסך מציג</p>}
      {/* for choosing a look: shown only while the mouse moves */}
      <div className="absolute z-40 flex transition-opacity duration-300" style={{ insetInlineEnd: 16, bottom: 14, opacity: idle ? 0 : 1, background: '#0a0a0a', color: YELLOW, fontSize: 15, fontWeight: 400 }} onClick={(e) => e.stopPropagation()}>
        {LOOKS.map((l, n) => (
          <button key={l.name} type="button" aria-pressed={n === look} onClick={(e) => { setLook(n); e.currentTarget.blur() }} className="px-4 min-h-11 cursor-pointer" style={n === look ? { background: YELLOW, color: '#0a0a0a', boxShadow: 'inset 0 0 0 2px #0a0a0a' } : undefined}>{n + 1} · {l.name}</button>
        ))}
      </div>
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

function Curtain({ color }: { color: string }) {
  const [[under, over, n], set] = useState<[string, string, number]>([color, color, 0])
  if (over !== color) set([over, color, n + 1])
  return (
    <div aria-hidden className="absolute inset-0" style={{ background: under }}>
      <motion.div key={n} className="absolute inset-0" style={{ background: over }} initial={n ? { clipPath: 'inset(0 100% 0 0)' } : false} animate={{ clipPath: 'inset(0 0% 0 0)' }} transition={{ duration: 1, ease: [0.7, 0, 0.2, 1] }} />
    </div>
  )
}

/** hides the mouse pointer after two quiet seconds */
function useIdle() {
  const [idle, setIdle] = useState(false)
  useEffect(() => {
    let t = window.setTimeout(() => setIdle(true), 2000)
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

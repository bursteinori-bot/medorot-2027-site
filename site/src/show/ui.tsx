import { AnimatePresence, motion } from 'motion/react'
import type { CSSProperties, ReactNode } from 'react'
import { LETTERS } from './letters'
import { QR } from './qr'

export const u = (n: number) => `calc(${n} * var(--u))`
export const EASE = [0.16, 1, 0.3, 1] as const
const MAGENTA = '#e13d96'
const INK = '#0a0a0a'

/** one line of a headline; `x` is the distance from the right edge of the stage */
export type Line = { text: string; x: number; y: number; size: number; weight: number; center?: boolean }

const place = (l: Line): CSSProperties => (l.center ? { left: '50%', translate: '-50%' } : { right: u(l.x) })

/** a large headline; the words rise out of the baseline and leave the same way */
export function Headline({ lines }: { lines: Line[] }) {
  let n = 0
  return (
    <h1 aria-label={lines.map((l) => l.text).join(' ')} className="m-0">
      {lines.map((l) => (
        <span key={l.text} aria-hidden className="absolute whitespace-nowrap flex" style={{ ...place(l), top: u(l.y), fontSize: u(l.size), fontWeight: l.weight, lineHeight: 1, letterSpacing: '-0.02em', gap: '0.24em' }}>
          {l.text.split(' ').map((w) => {
            const delay = 0.12 + n++ * 0.09
            return (
              <span key={`${w}${n}`} className="inline-block" style={{ clipPath: 'inset(-0.02em -0.2em -0.12em -0.2em)' }}>
                <motion.span className="inline-block" initial={{ y: '118%' }} animate={{ y: 0, transition: { delay, duration: 1.1, ease: EASE } }} exit={{ y: '-118%', transition: { duration: 0.4, ease: [0.6, 0, 0.9, 0.4] } }}>{w}</motion.span>
              </span>
            )
          })}
        </span>
      ))}
    </h1>
  )
}

const MARKS = /[\u0591-\u05bd\u05bf-\u05c7]/g
const Nik = ({ children }: { children: string }) => (
  <span className="show-nik">{children}<span aria-hidden>{children.replace(MARKS, '')}</span></span>
)

/* ---------- the name: the festival's Instagram post, come alive ---------- */

// the shuruk's dot climbs along the dashed arc and becomes the holam (positions measured on the post)
const FROM = { x: 1368, y: 387 }
const TO = { x: 1492, y: 8 }
const ARC = 'M1368 387 A199 199 0 0 1 1421 -6'
const CLIMB = Array.from({ length: 13 }, (_, i) => {
  const a = ((97 + (i / 12) * 181) * Math.PI) / 180
  return i === 0 ? { x: 1439, y: 396 } : i === 12 ? TO : { x: 1394 + 199 * Math.cos(a), y: 190 + 199 * Math.sin(a) }
})
const DOTS = [[2391, 815], [2391, 929], [1809, 396], [711, 8]]

function NameWord({ moved }: { moved: boolean }) {
  return (
    <svg viewBox="-20 -70 2720 1060" className="block w-full h-full overflow-visible" role="img" aria-label="מְדּוֹרוֹת">
      <mask id="show-arc" maskUnits="userSpaceOnUse" x="1100" y="-120" width="500" height="620">
        <motion.path d={ARC} fill="none" stroke="#fff" strokeWidth="60" initial={{ pathLength: 0 }} animate={{ pathLength: moved ? 1 : 0 }} transition={{ duration: 1.1, ease: 'easeInOut' }} />
      </mask>
      {LETTERS.map((d, i) => (
        <motion.g key={i} initial={{ y: 260, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.45 + i * 0.07, type: 'spring', stiffness: 120, damping: 13 }}>
          {/* a small wave runs through the letters when the dot lands */}
          <motion.path d={d} fill={INK} initial={false} animate={{ y: moved ? [0, -46, 0] : 0 }} transition={{ delay: moved ? 1.1 + Math.abs(i - 2) * 0.08 : 0, duration: 0.5, ease: 'easeOut' }} />
        </motion.g>
      ))}
      {DOTS.map(([x, y], i) => (
        <motion.circle key={i} cx={x} cy={y} r="40" fill={MAGENTA} initial={{ y: -420, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 1 + i * 0.12, type: 'spring', stiffness: 220, damping: 13 }} />
      ))}
      <motion.g initial={{ opacity: 0 }} animate={{ opacity: moved ? 1 : 0 }} transition={{ duration: 0.3 }}>
        <path d={ARC} mask="url(#show-arc)" fill="none" stroke={MAGENTA} strokeWidth="19" strokeDasharray="42 26" strokeLinecap="round" />
        <circle cx={FROM.x + 71} cy={FROM.y + 9} r="35" fill="none" stroke={MAGENTA} strokeWidth="11" strokeDasharray="20 12" />
      </motion.g>
      <motion.g initial={{ y: -420, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 1.6, type: 'spring', stiffness: 220, damping: 13 }}>
        <motion.circle
          r="40"
          fill={MAGENTA}
          initial={false}
          animate={moved ? { cx: CLIMB.map((p) => p.x), cy: CLIMB.map((p) => p.y) } : { cx: CLIMB[0].x, cy: CLIMB[0].y }}
          transition={{ duration: moved ? 1.15 : 0.5, ease: 'easeInOut' }}
        />
      </motion.g>
    </svg>
  )
}

// the post's black bars with their magenta edge, growing out from behind the cream band
const Bars = ({ flipX, flipY }: { flipX?: boolean; flipY?: boolean }) => (
  <svg aria-hidden viewBox="0 0 255 221" className="absolute" style={{ height: `min(100%, ${u(24)})`, [flipY ? 'top' : 'bottom']: 0, [flipX ? 'right' : 'left']: 0, scale: `${flipX ? -1 : 1} ${flipY ? -1 : 1}` }}>
    {[
      ['0,0 255,221 242,221 0,12', '0,11 243,221 205,221 0,44'],
      ['0,99 145,221 136,221 0,107', '0,106 137,221 92,221 0,146'],
      ['', '0,166 50,221 16,221 0,203'],
    ].map(([m, k], i) => (
      <motion.g key={i} initial={{ x: 260, y: 225 }} animate={{ x: 0, y: 0 }} transition={{ delay: 0.35 + i * 0.12, duration: 1, ease: EASE }}>
        {m && <polygon points={m} fill={MAGENTA} />}
        <polygon points={k} fill={INK} />
      </motion.g>
    ))}
  </svg>
)

/** the post's ground: bars in the corners and a cream band that opens from its middle */
export function Band({ children }: { children?: ReactNode }) {
  return (
    <motion.div className="absolute inset-0" style={{ zIndex: 1 }} exit={{ opacity: 0, transition: { duration: 0.35 } }}>
      <div className="absolute inset-x-0 top-0 overflow-hidden" style={{ height: 'calc(50% - 23 * var(--u))' }}><Bars /><Bars flipX /></div>
      <div className="absolute inset-x-0 bottom-0 overflow-hidden" style={{ height: 'calc(50% - 29 * var(--u))' }}><Bars flipY /><Bars flipX flipY /></div>
      <motion.div className="absolute inset-x-0 bg-[#fefaee] overflow-hidden" style={{ top: 'calc(50% - 23 * var(--u))', height: u(52) }} initial={{ clipPath: 'inset(50% 0 50% 0)' }} animate={{ clipPath: 'inset(0% 0 0% 0)' }} transition={{ duration: 1, ease: EASE }}>
        {children}
      </motion.div>
    </motion.div>
  )
}

/** the one slide with more than a headline: the post itself, one move per step */
export function NamePost({ step, title }: { step: number; title: string }) {
  return (
    <>
      <div className="show-stage" style={{ zIndex: 2 }}><Headline lines={[{ text: title, center: true, x: 0, y: 7, size: 8.8, weight: 800 }]} /></div>
      <Band>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <motion.div initial={false} animate={{ width: u(step >= 2 ? 84 : 108) }} transition={{ duration: 0.9, ease: EASE }} style={{ aspectRatio: '2720 / 1060' }}><NameWord moved={step >= 1} /></motion.div>
          <motion.div className="font-normal flex items-center justify-center overflow-hidden" initial={false} animate={{ height: u(step >= 2 ? 13 : 0), opacity: step >= 2 ? 1 : 0 }} transition={{ duration: 0.9, ease: EASE }} aria-hidden={step < 2} style={{ fontSize: u(9), gap: '0.35em' }}>
            <motion.span initial={false} animate={{ x: step >= 2 ? 0 : 120 }} transition={{ type: 'spring', stiffness: 90, damping: 13 }}><Nik>מְדוּרוֹת</Nik></motion.span>
            <motion.span initial={false} animate={{ rotate: step >= 2 ? 0 : -180, scale: step >= 2 ? 1 : 0 }} transition={{ delay: 0.25, type: 'spring', stiffness: 140, damping: 12 }} style={{ color: MAGENTA }}>+</motion.span>
            <motion.span initial={false} animate={{ x: step >= 2 ? 0 : -120 }} transition={{ type: 'spring', stiffness: 90, damping: 13 }}><Nik>דּוֹרוֹת</Nik></motion.span>
          </motion.div>
        </div>
      </Band>
    </>
  )
}

const OUT = { duration: 0.45, ease: [0.6, 0, 0.9, 0.4] } as const

/** the lower half of the tour slide: the three spaces side by side, each going through its own photographs */
export function Tour({ top, columns, beat }: { top: number; columns: string[][]; beat: number }) {
  return (
    <div className="absolute inset-x-0 bottom-0 flex" style={{ top: `calc(50% + ${top - 45} * var(--u))`, zIndex: 2 }}>
      {columns.map((photos, i) => {
        // one column changes on each beat, in turn
        const src = photos[Math.floor((beat + 2 - i) / 3) % photos.length]
        return (
          <motion.div key={i} className="relative flex-1 overflow-hidden" style={{ borderInlineStart: i ? 'var(--rule) solid #0a0a0a' : undefined }} initial={{ clipPath: 'inset(100% 0 0 0)' }} animate={{ clipPath: 'inset(0% 0 0 0)', transition: { duration: 1.1, delay: 0.3 + i * 0.16, ease: EASE } }} exit={{ clipPath: 'inset(100% 0 0 0)', transition: OUT }}>
            <AnimatePresence initial={false}>
              <motion.img key={src} src={src} alt="" className="absolute inset-0 w-full h-full object-cover" initial={{ opacity: 0, scale: 1.08 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 1.4, ease: 'easeInOut' }} />
            </AnimatePresence>
          </motion.div>
        )
      })}
    </div>
  )
}

/** two photographs that run edge to edge across the top of the sculpture's box, side by side */
export function Duo({ photos, right }: { photos: string[]; right: number }) {
  return (
    <div className="absolute top-0 left-0 flex" style={{ width: `calc(50% + ${right - 80} * var(--u))`, height: 'calc(50% + 9 * var(--u))', borderBottom: 'var(--rule) solid #0a0a0a', zIndex: 3 }}>
      {photos.map((src, i) => (
        <motion.div key={src} className="relative flex-1 min-w-0 overflow-hidden" style={{ borderInlineStart: i ? 'var(--rule) solid #0a0a0a' : undefined }} initial={{ clipPath: 'inset(0 0 100% 0)' }} animate={{ clipPath: 'inset(0 0 0% 0)', transition: { duration: 1.1, delay: 0.25 + i * 0.18, ease: EASE } }} exit={{ clipPath: 'inset(0 0 100% 0)', transition: OUT }}>
          <motion.img src={src} alt="" className="absolute inset-0 w-full h-full object-cover" initial={{ scale: 1.15 }} animate={{ scale: 1 }} transition={{ duration: 1.8, delay: 0.25 + i * 0.18, ease: EASE }} />
        </motion.div>
      ))}
    </div>
  )
}

/** the last slide's two codes, on an ivory field of their own: exactly the left half, with four clear modules around each code */
export function Codes() {
  return (
    <motion.div className="absolute left-0 top-0 bg-[#fefaee]" style={{ width: '50%', height: 'calc(50% + 9 * var(--u))', borderRight: 'var(--rule) solid #0a0a0a', borderBottom: 'var(--rule) solid #0a0a0a', zIndex: 2 }} initial={{ clipPath: 'inset(0 0 100% 0)' }} animate={{ clipPath: 'inset(0 0 0% 0)', transition: { duration: 0.95, delay: 0.25, ease: EASE } }} exit={{ clipPath: 'inset(0 0 100% 0)', transition: OUT }}>
      {([['instagram', 'אינסטגרם', 7], ['site', 'האתר', 43]] as const).map(([id, label, right]) => (
        <figure key={id} className="absolute m-0 text-center" style={{ right: u(right), bottom: u(13), width: u(30) }}>
          <figcaption style={{ fontSize: u(3.6), fontWeight: 500, lineHeight: 1, marginBottom: u(2.6) }}>{label}</figcaption>
          <svg viewBox={`0 0 ${QR[id].size} ${QR[id].size}`} role="img" aria-label={`ברקוד: ${label}, ${QR[id].url}`} shapeRendering="crispEdges" className="block w-full"><path d={QR[id].path} fill={INK} /></svg>
        </figure>
      ))}
    </motion.div>
  )
}

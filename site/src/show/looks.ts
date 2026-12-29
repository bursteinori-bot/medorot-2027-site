// Four looks for the same talk, to choose from (keys 1-4, or ?v=1..4). A look says, for every slide, where the headline,
// the sculpture and the photographs stand. Once one is chosen, the other three can simply be deleted from LOOKS.
import { asset } from '../content'
import { creature, group, part, type Pose, type Rect } from './poses'
import type { Line } from './ui'

const YELLOW = '#fee801'
const CREAM = '#fefaee'
const MAGENTA = '#e13d96'
const INK = '#0a0a0a'

export type Scene = {
  color: string
  ink?: string
  /** the site's sculpture box: from the window's left edge to `right`, or from `top` down to the window's bottom */
  box?: { right?: number; top?: number; color: string }
  /** the Instagram post's cream band and corner bars */
  band?: boolean
  lines: Line[]
  pose: Pose
  photos?: { src: string; box: Rect; pos?: string }[]
}
/** `beat` counts up every few seconds, so the sculpture keeps moving while someone is talking */
type SceneOf = (step: number, beat: number) => Scene
type SlideId = 'open' | 'who' | 'shapes' | 'tour' | 'community' | 'missing' | 'end'
export type Look = { name: string; scenes: Record<SlideId, SceneOf> }

const show = (f: string) => asset(`show/${f}`)
export const PHOTOS = { chair: show('reel-chair.webp'), stage: show('horamania.webp'), tour: show('reel-tour.webp') }
const pick = <T,>(list: T[], n: number) => list[n % list.length]
const SHAPES = ['two-heads', 'bird-watcher', 'antler-dancer', 'crowned-wings', 'reader']
const OPENERS = ['yellow', 'bird-watcher', 'reader']

/** the sculpture is only a fine outline; every need that is named fills in one part */
const unfinished = (s: number, box: Rect): Pose => {
  const filled = ['yellow_part1', 'yellow_part2', 'yellow_part0'].slice(0, s)
  return Object.fromEntries(Object.entries(creature('yellow', box)).map(([id, p]) => [id, { ...p!, line: !filled.includes(id) }]))
}
/** the whole sculpture behind the headline */
const behind = (pose: Pose): Pose => Object.fromEntries(Object.entries(pose).map(([id, p]) => [id, { ...p!, back: true }]))
// the tour's three photographs fill the window, and one creature walks into each
export const visitor = (step: number): Pose => [{}, creature('cream', [10, 30, 44, 52]), creature('yellow', [104, 28, 44, 54]), creature('pink', [8, 32, 50, 50])][step]

const light = (text: string, size: number, y: number, more: Partial<Line> = {}): Line => ({ text, size, y, x: 8, weight: 300, ...more })
const heavy = (text: string, size: number, y: number, more: Partial<Line> = {}): Line => ({ text, size, y, x: 8, weight: 900, ...more })

/* 1. The site: the sculpture's box behind a black rule, a light lead-in and one huge word that crosses the rule */
const site: Look = {
  name: 'האתר',
  scenes: {
    open: (_, b) => ({ color: YELLOW, box: { right: 60, color: MAGENTA }, lines: [light('במאי קורה', 14, 6), heavy('איזה', 29, 18), heavy('פסטיבל', 37, 46)], pose: creature(pick(OPENERS, b), [6, 7, 46, 62]) }),
    who: () => ({
      color: YELLOW,
      box: { right: 64, color: CREAM },
      lines: [light('שני שותפים לדירה', 12, 6), heavy('נכנסים', 29, 19), heavy('לבית כנסת', 28, 51)],
      photos: [{ src: PHOTOS.chair, box: [34, 6, 25, 44.4] }, { src: PHOTOS.stage, box: [5, 6, 25, 44.4], pos: '50% 70%' }],
      pose: group({ pink: [9, 52, 38, 36] }),
    }),
    shapes: (s, b) => ({ color: YELLOW, box: { right: 64, color: pick([MAGENTA, YELLOW, CREAM], s) }, lines: [light('ליהדות אין', 14, 6), heavy('צורה אחת', 24, 19), heavy('נכונה', 47, 38)], pose: creature(pick(SHAPES, s + b), [5, 9, 55, 72]) }),
    tour: () => ({ color: YELLOW, box: { right: 62, color: CREAM }, lines: [light('קצת מתביישות', 13, 6), heavy('אבל עשינו', 23.5, 21), heavy('לכם.ן סיור', 26, 51)], photos: [{ src: PHOTOS.tour, box: [6, 7, 50, 76], pos: '50% 62%' }], pose: part('cream_part2', 8, 74, 36, 12) }),
    community: (s) => ({
      color: YELLOW,
      box: { right: 60, color: pick([YELLOW, CREAM, MAGENTA], s) },
      lines: [light('ומה יוצא מזה', 14, 6), heavy('לקהילה?', 32, 31)],
      pose: group([{ cream: [5, 16, 46, 58] }, { cream: [2, 6, 32, 40], yellow: [25, 42, 29, 44] }, { cream: [2, 3, 29, 37], pink: [27, 25, 30, 33], yellow: [5, 47, 27, 41] }][s] as Parameters<typeof group>[0]),
    }),
    missing: (s) => ({ color: YELLOW, box: { right: 60, color: s === 3 ? MAGENTA : CREAM }, lines: [light('מה חסר כדי', 14, 6), heavy('להדליק', 39, 28)], pose: unfinished(s, [4, 8, 46, 68]) }),
    end: () => ({ color: YELLOW, box: { top: 47, color: MAGENTA }, lines: [light('ומה איתכן', 14, 2), heavy('בנותתת???', 33, 13)], pose: group({ pink: [6, 43, 46, 44], cream: [60, 41, 40, 46], yellow: [112, 41, 38, 46] }) }),
  },
}

/* 2. Light letters: the headline alone, very large and light, with the sculpture walking between the words */
const airy: Look = {
  name: 'אות דקה',
  scenes: {
    open: (_, b) => ({ color: YELLOW, lines: [light('במאי קורה', 31.5, 6), light('איזה פסטיבל', 31.5, 46)], pose: creature(pick(OPENERS, b), [1, 3, 38, 50]) }),
    who: () => ({
      color: CREAM,
      lines: [light('שני שותפים', 23, 7), light('לדירה נכנסים', 23, 32), light('לבית כנסת', 23, 57)],
      photos: [{ src: PHOTOS.chair, box: [18, 6, 25, 44.4] }, { src: PHOTOS.stage, box: [5, 39, 25, 44.4], pos: '50% 70%' }],
      pose: group({ pink: [32, 50, 32, 37] }),
    }),
    shapes: (s, b) => ({ color: pick([MAGENTA, YELLOW, CREAM], s), lines: [light('ליהדות אין', 32, 1), light('צורה אחת', 32, 29, { x: 7, left: true }), light('נכונה', 32, 57)], pose: creature(pick(SHAPES, s + b), [20, 53, 62, 36]) }),
    tour: () => ({ color: YELLOW, lines: [light('קצת מתביישות', 22, 7), light('אבל עשינו', 22, 32), light('לכם.ן סיור', 22, 57)], photos: [{ src: PHOTOS.tour, box: [6, 9, 35, 70], pos: '50% 60%' }], pose: part('cream_part2', 47, 77, 34, 8) }),
    community: (s) => ({ color: CREAM, lines: [light('ומה יוצא מזה', 30, 6), light('לקהילה?', 28, 45)], pose: group([{ cream: [14, 38, 46, 49] }, { cream: [2, 42, 33, 42], yellow: [33, 41, 28, 43] }, { cream: [1, 44, 22, 34], yellow: [20, 42, 21, 38], pink: [38, 47, 25, 34] }][s] as Parameters<typeof group>[0]) }),
    missing: (s) => ({ color: s === 3 ? MAGENTA : YELLOW, lines: [light('מה חסר', 32, 6), light('כדי להדליק', 32, 46)], pose: unfinished(s, [3, 3, 42, 50]) }),
    end: () => ({ color: MAGENTA, lines: [light('ומה איתכן', 31, 6), light('בנותתת???', 27, 48, { x: 6, left: true })], pose: group({ pink: [5, 5, 42, 40], cream: [112, 48, 21, 36], yellow: [133, 46, 24, 40] }) }),
  },
}

/* 3. Poster: one headline across the whole width, bright letters, and the sculpture standing behind them */
const center = { center: true }
const poster: Look = {
  name: 'פוסטר',
  scenes: {
    open: (_, b) => ({ color: MAGENTA, ink: CREAM, lines: [light('במאי קורה', 17, 2, center), heavy('איזה פסטיבל', 32.5, 50, center)], pose: behind(creature(pick(OPENERS, b), [44, 17, 72, 68])) }),
    who: () => ({
      color: INK,
      ink: YELLOW,
      lines: [light('שני שותפים לדירה', 14, 2, center), heavy('נכנסים לבית כנסת', 23, 60, center)],
      photos: [{ src: PHOTOS.chair, box: [82, 20, 29, 51.5] }, { src: PHOTOS.stage, box: [49, 20, 29, 51.5], pos: '50% 70%' }],
      pose: behind(group({ cream: [114, 20, 42, 48], pink: [2, 22, 45, 42] })),
    }),
    shapes: (s, b) => ({ color: pick([MAGENTA, INK], s), ink: pick([CREAM, YELLOW], s), lines: [light('ליהדות אין', 17, 2, center), heavy('צורה אחת נכונה', 25.5, 56, center)], pose: behind(creature(pick(SHAPES, s + b), [44, 17, 72, 68])) }),
    tour: () => ({ color: MAGENTA, ink: CREAM, lines: [light('קצת מתביישות', 15, 2, center), heavy('אבל עשינו לכם.ן סיור', 18.6, 64, center)], photos: [{ src: PHOTOS.tour, box: [58, 18, 44, 50], pos: '50% 66%' }], pose: behind(part('cream_part2', 48, 54, 40, 8)) }),
    community: (s) => ({ color: INK, ink: YELLOW, lines: [light('ומה יוצא מזה', 17, 2, center), heavy('לקהילה?', 42, 42, center)], pose: behind(group([{ cream: [52, 18, 56, 66] }, { cream: [22, 18, 54, 60], yellow: [86, 18, 50, 60] }, { cream: [4, 20, 48, 54], pink: [56, 20, 48, 46], yellow: [110, 18, 44, 56] }][s] as Parameters<typeof group>[0])) }),
    missing: (s) => ({ color: s === 3 ? MAGENTA : INK, ink: s === 3 ? CREAM : YELLOW, lines: [light('מה חסר כדי', 17, 2, center), heavy('להדליק', 48, 38, center)], pose: behind(unfinished(s, [44, 17, 72, 70])) }),
    end: () => ({ color: MAGENTA, ink: CREAM, lines: [light('ומה איתכן', 17, 2, center), heavy('בנותתת???', 33, 49, center)], pose: behind(group({ pink: [6, 18, 46, 46], cream: [57, 20, 46, 54], yellow: [110, 17, 42, 56] })) }),
  },
}

/* 4. The post: the Instagram post's cream band, corner bars and magenta word, with the sculpture stepping out of the band */
const two = (a: string, b: string, size: number, accent: string): Line[] => [a, b].map((text, i) => ({ text, size, x: 9, y: 48 - size * 1.04 + i * size * 1.08, weight: 500, accent }))
const post: Look = {
  name: 'הפוסט',
  scenes: {
    open: (_, b) => ({ color: YELLOW, band: true, lines: two('במאי קורה', 'איזה פסטיבל', 22.5, 'פסטיבל'), pose: creature(pick(OPENERS, b), [5, 9, 45, 68]) }),
    who: () => ({
      color: YELLOW,
      band: true,
      lines: two('שני שותפים לדירה', 'נכנסים לבית כנסת', 14.8, 'לבית כנסת'),
      photos: [{ src: PHOTOS.chair, box: [26, 8, 25, 44.4] }, { src: PHOTOS.stage, box: [5, 20, 25, 44.4], pos: '50% 70%' }],
      pose: group({ pink: [22, 54, 34, 32] }),
    }),
    shapes: (s, b) => ({ color: YELLOW, band: true, lines: two('ליהדות אין', 'צורה אחת נכונה', 17.5, 'צורה'), pose: creature(pick(SHAPES, s + b), [3, 10, 50, 70]) }),
    tour: () => ({ color: YELLOW, band: true, lines: two('קצת מתביישות', 'אבל עשינו לכם.ן סיור', 13, 'סיור'), photos: [{ src: PHOTOS.tour, box: [9, 10, 38, 68], pos: '50% 62%' }], pose: part('cream_part2', 47, 74, 30, 8) }),
    community: (s) => ({ color: YELLOW, band: true, lines: two('ומה יוצא מזה', 'לקהילה?', 21, 'לקהילה?'), pose: group([{ cream: [4, 13, 48, 62] }, { cream: [1, 10, 34, 42], yellow: [25, 36, 31, 46] }, { cream: [1, 7, 30, 37], pink: [28, 22, 30, 31], yellow: [6, 45, 27, 40] }][s] as Parameters<typeof group>[0]) }),
    missing: (s) => ({ color: s === 3 ? MAGENTA : YELLOW, band: true, lines: two('מה חסר', 'כדי להדליק', 24, 'להדליק'), pose: unfinished(s, [4, 8, 46, 70]) }),
    end: () => ({ color: YELLOW, band: true, lines: two('ומה איתכן', 'בנותתת???', 22, 'בנותתת???'), pose: group({ pink: [2, 8, 32, 34], cream: [3, 44, 27, 38], yellow: [28, 32, 28, 46] }) }),
  },
}

export const LOOKS: Look[] = [site, airy, poster, post]

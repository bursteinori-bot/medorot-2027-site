// Where the sculpture stands on each slide, in stage units (the stage is 160x90, centred in the window). All eight parts
// stay mounted for the whole talk, so moving on is always the sculpture taking itself apart and coming together again.
import { ARRANGEMENTS, fit } from '../sculpture/arrangements'
import { PARTS, original, type PartId, type Placement } from '../sculpture/parts'

export type Rect = [x: number, y: number, w: number, h: number]
/** `back`: behind the headline. `line`: only a fine outline, a place waiting to be filled */
export type Pose = Partial<Record<PartId, { x: number; y: number; w: number; rot: number; z: number; back?: boolean; line?: boolean }>>

function inBox(placements: Placement[], [bx, by, bw, bh]: Rect): Pose {
  const out: Pose = {}
  for (const s of fit(placements, bw / bh, 0)) out[s.part] = { x: bx + (s.x / 100) * bw, y: by + (s.y / 100) * bh, w: (s.w / 100) * bw, rot: s.rot, z: s.z + 1 }
  return out
}

/** a whole creature (an arrangement id) fitted into a box */
export function creature(id: string, box: Rect): Pose {
  const { placements } = ARRANGEMENTS.find((a) => a.id === id) ?? ARRANGEMENTS[0]
  // at projector size this arrangement shows a gap at the neck, so the head sits a little lower here
  return inBox(id === 'two-heads' ? placements.map((p) => (p.part === 'cream_part2' ? { ...p, y: p.y + p.w * 0.13 } : p)) : placements, box)
}

/** several poster creatures at once: the three of them use all eight parts exactly once */
export const group = (boxes: Partial<Record<'yellow' | 'cream' | 'pink', Rect>>): Pose =>
  Object.assign({}, ...(Object.entries(boxes) as ['yellow' | 'cream' | 'pink', Rect][]).map(([id, box]) => inBox(original(id), box)))

/** one part centred on a point, `size` units along its longer side */
export function part(id: PartId, cx: number, cy: number, size: number, rot = 0, back = false): Pose {
  const p = PARTS[id]
  const w = p.w >= p.h ? size : (size * p.w) / p.h
  return { [id]: { x: cx - w / 2, y: cy - (w * p.h) / p.w / 2, w, rot, z: 1, back } }
}

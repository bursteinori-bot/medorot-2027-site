// The slides of the live talk (/show) that have talking points. Used by the presenter window and by the server functions.
export const SLIDE_IDS = ['open', 'who', 'shapes', 'name', 'tour', 'community', 'missing', 'end'] as const
export type SlideId = (typeof SLIDE_IDS)[number]
export type Notes = Record<SlideId, string[]>

/** one point per line, without the empty lines */
export const toPoints = (text: string) => text.split('\n').map((l) => l.trim()).filter(Boolean)

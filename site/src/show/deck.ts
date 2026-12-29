// The 15-minute talk. On screen there are only headlines, the sculpture and photographs; everything else is said out
// loud. The look is the site's: the sculpture's box behind a black rule, a light lead-in and one heavy line. The text
// always stays on the yellow side of the rule.
// `seconds` add up to 15:00; `steps` are the extra clicks inside a slide; `notes` show only in the presenter window.
import { asset } from '../content'
import { creature, group, part, type Pose, type Rect } from './poses'
import type { Line } from './ui'

const YELLOW = '#fee801'
const CREAM = '#fefaee'
const MAGENTA = '#e13d96'

export type Scene = {
  /** the sculpture's box: from the window's left edge to `right`, or from `top` down to the window's bottom */
  box?: { right?: number; top?: number; color: string }
  lines: Line[]
  pose: Pose
  photos?: { src: string; box: Rect }[]
  /** the sculpture stands behind the photographs in the lower box and looks out over the rule */
  under?: boolean
}

export type Slide = {
  id: 'open' | 'who' | 'shapes' | 'name' | 'tour' | 'community' | 'missing' | 'end'
  title: string
  seconds: number
  steps?: number
  /** `beat` counts up every few seconds, so things keep moving by themselves while someone is talking */
  scene: (beat: number) => Scene
  /** how long a beat is, in milliseconds */
  beatMs?: number
  /** the beat to show at once when the computer asks for reduced motion */
  still?: number
  /** how the sculpture moves while it waits: `groove` sways to a beat, `dance` jumps; otherwise it only breathes */
  move?: 'groove' | 'dance'
  notes: string[]
}

const show = (f: string) => asset(`show/${f}`)
const pick = <T,>(list: T[], n: number) => list[n % list.length]

// The type is one system for the whole talk: a light lead-in that is always the same size, then the punchline in one
// heavy size. Lines break where the sentence breathes, and every
// block is centred on the same height, a touch below the middle because of the logo above it.
const RULE = 61
const LEAD = 11
const lead = (text: string, y: number): Line => ({ text, weight: 300, size: LEAD, x: 8, y })
const column = (first: string, ...heavy: string[]): Line[] => {
  const y = 32 - (heavy.length - 1) * 8.5
  return [lead(first, y), ...heavy.map((text, n): Line => ({ text, weight: 800, size: 18, x: 8, y: y + 13 + n * 17 }))]
}
const wide = (first: string, second: string, y: number): Line[] => [lead(first, y), { text: second, weight: 800, size: 14, x: 8, y: y + 12 }]

/** the synagogue's three spaces, right to left; each column of the tour slide goes through its own photographs */
const venue = (...names: string[]) => names.map((f) => asset(`venue/${f}_960.webp`))
export const SPACES = [venue('hall_1', 'hall_4', 'hall_2', 'hall_5'), venue('gallery2_2', 'gallery2_3', 'gallery2_1', 'hall_gallery1_below'), venue('patio_2', 'patio_1')]
const NAVE = show('nave.webp')
const TOHAR = show('tohar.webp')
export const PRELOAD = [NAVE, TOHAR, ...SPACES.flat()]

export const DECK: Slide[] = [
  {
    id: 'open',
    title: 'במאי קורה איזה פסטיבל',
    seconds: 45,
    scene: (b) => ({ box: { right: RULE, color: MAGENTA }, lines: column('במאי קורה', 'איזה', 'פסטיבל'), pose: creature(pick(['yellow', 'bird-watcher', 'reader'], b), [6.5, 10, 48, 68]) }),
    notes: ['מחכים רגע עם הכותרת. לא ממהרים.', 'משפט אחד: פסטיבל לאמנות יהודית עכשווית, בל״ג בעומר, במאי 2027, בבית כנסת בבקעה.'],
  },
  {
    id: 'who',
    title: 'שני שותפים לדירה נכנסים לבית כנסת',
    seconds: 120,
    scene: () => ({
      box: { right: RULE, color: CREAM },
      lines: column('שני שותפים לדירה', 'נכנסים', 'לבית כנסת'),
      photos: [{ src: TOHAR, box: [31.6, 6, 26.4, 47] }, { src: NAVE, box: [3, 6, 26.4, 47] }],
      pose: group({ pink: [14, 55, 33, 32] }),
    }),
    notes: ['הכרנו כשותפים לדירה בנחלאות. מהמטבח המשותף יצא פסטיבל.', 'טהר: אמנות רב תחומית בבצלאל, רכזת הקהילה בכל הנשמה.', 'נוה: רקדן, שחקן ויוצר, רוקד בקולבן דאנס.', 'יצרנו יחד את ״ג׳ארה של כוכבים״.', 'לסיים ב: אז מה רקדן ואמנית עושים בבית כנסת?', 'קרדיט לתמונה מבית הכנסת: @hadassa.chava.'],
  },
  {
    id: 'shapes',
    title: 'ליהדות אין צורה אחת נכונה',
    seconds: 135,
    // the sculpture and the box's color change by themselves, to a slow groove
    beatMs: 2400,
    move: 'groove',
    scene: (b) => ({
      box: { right: RULE, color: pick([MAGENTA, YELLOW, CREAM], Math.floor(b / 2)) },
      lines: column('ליהדות אין', 'צורה אחת', 'נכונה'),
      pose: creature(pick(['two-heads', 'bird-watcher', 'antler-dancer', 'crowned-wings', 'reader', 'yellow', 'cream', 'pink'], b), [3.5, 9, 54, 72]),
    }),
    notes: ['הפסל מתחלף לבד כל כמה שניות. מקש S מחליף אותו מתי שרוצים.', 'לשאול את הקהל: אמנות ויהדות, זה לא מתנגש? הרבה פעמים נראה שהן רחוקות זו מזו.', 'נקודות מבט נשיות, קוויריות ופמיניסטיות.', 'המסורת היא ארכיון חי: כל דור בוחר, מפרש ויוצר מחדש. אנחנו פותחים את היהדות לאלפי פנים וצורות.'],
  },
  {
    id: 'name',
    title: 'זה לא טעות בניקוד, זה הלחם',
    seconds: 75,
    steps: 2,
    scene: () => ({ lines: [], pose: {} }),
    notes: ['כל הזמן כותבים לנו שיש טעות בניקוד. אין.', 'קליק: הנקודה של השורוק מטפסת ונהיית חולם.', 'קליק: מדורות ועוד דורות.', 'בעל פה: האש כסמל לבעירה הפנימית של היוצר.ת, והמפגש בין דורות של אמנים, יוצרים וחברי קהילה.'],
  },
  {
    id: 'tour',
    title: 'קצת מתביישות אבל עשינו לכם.ן סיור',
    seconds: 180,
    beatMs: 2200,
    // shy: only the bird's head came, and it stands on the photographs
    scene: () => ({ box: { top: 44, color: YELLOW }, under: true, lines: wide('קצת מתביישות', 'אבל עשינו לכם.ן סיור', 14.5), pose: part('cream_part2', 22, 27.5, 30, 0) }),
    notes: ['התמונות בכל טור מתחלפות לבד.', 'מימין, חלל בית הכנסת המרכזי: פרפורמנס, מחול ותיאטרון.', 'באמצע, הגלריות: ציור, הדפס, פיסול, צילום ווידאו.', 'משמאל, פטיו הכניסה והטריבונות: מיצגים, והמפגש בין אמנים, קהילה וקהל.'],
  },
  {
    id: 'community',
    title: 'ומה יוצא מזה לקהילה?',
    seconds: 120,
    scene: () => ({ box: { right: RULE, color: MAGENTA }, lines: column('ומה יוצא מזה', 'לקהילה?'), pose: group({ cream: [3, 3, 31, 39], pink: [28, 25, 30, 34], yellow: [5, 46, 30, 42] }) }),
    notes: ['ותיקה וצעיר עומדים מול אותה עבודה ומתחילים לדבר.', 'באים לראות חברה מופיעה, ומכירים קהילה.', 'היכרויות שנמשכות גם אחרי ל״ג בעומר.'],
  },
  {
    id: 'missing',
    title: 'מה חסר כדי להדליק?',
    seconds: 120,
    // the sculpture starts as a fine outline and slowly builds itself, part by part; then the box lights up
    scene: (b) => {
      const filled = ['yellow_part1', 'yellow_part2', 'yellow_part0'].slice(0, b)
      const whole = Object.entries(creature('yellow', [7, 9, 47, 70]))
      return { box: { right: RULE, color: b > 3 ? MAGENTA : CREAM }, lines: column('מה חסר כדי', 'להדליק?'), pose: Object.fromEntries(whole.map(([id, p]) => [id, { ...p!, line: !filled.includes(id) }])) }
    },
    beatMs: 8000,
    still: 4,
    notes: ['הפסל מתחיל כקו מתאר ונבנה לבד, לאט, תוך כחצי דקה. בסוף התיבה נדלקת.', 'מה חסר: שכר הוגן לאמניות ולאמנים, הפקה והצגה של העבודות, ושותפים שרוצים לקחת חלק.', 'מי כבר איתנו: קהילת כל הנשמה, JCU ועמותת בר־קיימא.'],
  },
  {
    id: 'end',
    title: 'ומה איתכן בנותתת???',
    seconds: 105,
    scene: () => ({ box: { top: 54, color: MAGENTA }, lines: wide('ומה איתכן', 'בנותתת???', 15), pose: group({ pink: [8, 48, 43, 40], cream: [62, 47, 36, 41], yellow: [114, 47, 34, 41] }) }),
    move: 'dance',
    notes: ['משאירים את השקף הזה פתוח לשאלות. שני הברקודים: האינסטגרם והאתר.', 'שלוש בקשות: להעביר את הקול הקורא באופן אישי, לחבר אותנו למי שצריך, ולבוא במאי.'],
  },
]

export const TOTAL = DECK.reduce((a, s) => a + s.seconds, 0)
export const mmss = (sec: number) => `${sec < 0 ? '-' : ''}${Math.floor(Math.abs(sec) / 60)}:${String(Math.floor(Math.abs(sec) % 60)).padStart(2, '0')}`

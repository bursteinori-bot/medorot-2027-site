// The 15-minute talk. On screen there are only headlines, the sculpture and photographs; everything else is said out
// loud. The look is the site's: the sculpture's box behind a black rule, a light lead-in and one heavy line. The text
// always stays on the yellow side of the rule.
// `seconds` add up to 15:00; `steps` are the extra clicks inside a slide; `notes` show only in the presenter window.
import { asset } from '../content'
import { creature, group, part, type Pose } from './poses'
import type { Line } from './ui'

const YELLOW = '#fee801'
const CREAM = '#fefaee'
const MAGENTA = '#e13d96'

export type Scene = {
  /** the sculpture's box: from the window's left edge to `right`, or from `top` down to the window's bottom */
  box?: { right?: number; top?: number; color: string }
  lines: Line[]
  pose: Pose
  /** two photographs side by side, across the top of the box */
  duo?: string[]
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

// One system for the whole talk. The rule stands at 61 of 160 (the golden section) and does not move, or lies low.
// One size of type per layout, light and heavy, and the last line always ends on the same baseline.
const RULE = 61
const column = (...lines: [text: string, weight: 300 | 800][]): Line[] => lines.map(([text, weight], n) => ({ text, weight, size: 15, x: 8, y: 68 - (lines.length - 1 - n) * 14.8 }))
const wide = (first: string, second: string): Line[] => [{ text: first, weight: 300, size: 12.4, x: 8, y: 17.5 }, { text: second, weight: 800, size: 12.4, x: 8, y: 29.5 }]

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
    scene: (b) => ({ box: { right: RULE, color: MAGENTA }, lines: column(['במאי קורה', 300], ['איזה', 800], ['פסטיבל', 800]), pose: creature(pick(['yellow', 'bird-watcher', 'reader'], b), [3, 8, 54, 77]) }),
    notes: ['מחכים רגע עם הכותרת. לא ממהרים.', 'משפט אחד: פסטיבל לאמנות יהודית עכשווית, בל״ג בעומר, במאי 2027, בבית כנסת בבקעה.'],
  },
  {
    id: 'who',
    title: 'שני שותפים לדירה נכנסים לבית כנסת',
    seconds: 120,
    scene: () => ({
      box: { right: RULE, color: CREAM },
      lines: column(['שני שותפים', 300], ['לדירה', 300], ['נכנסים', 800], ['לבית כנסת', 800]),
      duo: [TOHAR, NAVE],
      pose: group({ pink: [12, 47, 40, 41] }),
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
      lines: column(['ליהדות אין', 300], ['צורה אחת', 800], ['נכונה', 800]),
      pose: creature(pick(['two-heads', 'bird-watcher', 'antler-dancer', 'crowned-wings', 'reader', 'yellow', 'cream', 'pink'], b), [4, 8, 53, 75]),
    }),
    notes: ['הפסל מתחלף לבד כל כמה שניות. מקש S מחליף אותו מתי שרוצים.', 'לשאול את הקהל: אמנות ויהדות, זה לא מתנגש? הרבה פעמים נראה שהן רחוקות זו מזו.', 'נקודות מבט נשיות, קוויריות ופמיניסטיות.', 'המסורת היא ארכיון חי: כל דור בוחר, מפרש ויוצר מחדש. אנחנו פותחים את היהדות לאלפי פנים וצורות.'],
  },
  {
    id: 'name',
    title: 'זה לא טעות בניקוד, זה הלחם',
    seconds: 75,
    steps: 2,
    // two of them climb onto the band, one on each side of the name
    scene: () => ({ lines: [], pose: group({ pink: [0, 44, 25, 31], yellow: [137, 42, 21, 32] }) }),
    notes: ['כל הזמן כותבים לנו שיש טעות בניקוד. אין.', 'קליק: הנקודה של השורוק מטפסת ונהיית חולם.', 'קליק: מדורות ועוד דורות.', 'בעל פה: האש כסמל לבעירה הפנימית של היוצר.ת, והמפגש בין דורות של אמנים, יוצרים וחברי קהילה.'],
  },
  {
    id: 'tour',
    title: 'קצת מתביישות אבל עשינו לכם.ן סיור',
    seconds: 180,
    beatMs: 2200,
    // shy: only the bird's head looks out, from behind the photographs
    scene: () => ({ box: { top: 50, color: YELLOW }, under: true, lines: wide('קצת מתביישות', 'אבל עשינו לכם.ן סיור'), pose: part('cream_part2', 25, 38, 38, 4) }),
    notes: ['התמונות בכל טור מתחלפות לבד.', 'מימין, חלל בית הכנסת המרכזי: פרפורמנס, מחול ותיאטרון.', 'באמצע, הגלריות: ציור, הדפס, פיסול, צילום ווידאו.', 'משמאל, פטיו הכניסה והטריבונות: מיצגים, והמפגש בין אמנים, קהילה וקהל.'],
  },
  {
    id: 'community',
    title: 'ומה יוצא מזה לקהילה?',
    seconds: 120,
    scene: () => ({ box: { right: RULE, color: MAGENTA }, lines: column(['ומה יוצא', 300], ['מזה', 300], ['לקהילה?', 800]), pose: group({ cream: [2, 3, 34, 44], pink: [27, 27, 32, 34], yellow: [2, 47, 34, 46] }) }),
    notes: ['ותיקה וצעיר עומדים מול אותה עבודה ומתחילים לדבר.', 'באים לראות חברה מופיעה, ומכירים קהילה.', 'היכרויות שנמשכות גם אחרי ל״ג בעומר.'],
  },
  {
    id: 'missing',
    title: 'מה חסר כדי להדליק?',
    seconds: 120,
    // the sculpture starts as a fine outline and slowly builds itself, part by part; then the box lights up
    scene: (b) => {
      const filled = ['yellow_part1', 'yellow_part2', 'yellow_part0'].slice(0, b)
      const whole = Object.entries(creature('yellow', [4, 8, 53, 75]))
      return { box: { right: RULE, color: b > 3 ? MAGENTA : CREAM }, lines: column(['מה חסר כדי', 300], ['להדליק?', 800]), pose: Object.fromEntries(whole.map(([id, p]) => [id, { ...p!, line: !filled.includes(id) }])) }
    },
    beatMs: 8000,
    still: 4,
    notes: ['הפסל מתחיל כקו מתאר ונבנה לבד, לאט, תוך כחצי דקה. בסוף התיבה נדלקת.', 'מה חסר: שכר הוגן לאמניות ולאמנים, הפקה והצגה של העבודות, ושותפים שרוצים לקחת חלק.', 'מי כבר איתנו: קהילת כל הנשמה, JCU ועמותת בר־קיימא.'],
  },
  {
    id: 'end',
    title: 'ומה איתכן בנותתת???',
    seconds: 105,
    scene: () => ({ box: { top: 54, color: MAGENTA }, lines: wide('ומה איתכן', 'בנותתת???'), pose: group({ pink: [8, 45, 46, 43], cream: [62, 44, 37, 44], yellow: [114, 44, 36, 44] }) }),
    move: 'dance',
    notes: ['משאירים את השקף הזה פתוח לשאלות. שני הברקודים: האינסטגרם והאתר.', 'שלוש בקשות: להעביר את הקול הקורא באופן אישי, לחבר אותנו למי שצריך, ולבוא במאי.'],
  },
]

export const TOTAL = DECK.reduce((a, s) => a + s.seconds, 0)
export const mmss = (sec: number) => `${sec < 0 ? '-' : ''}${Math.floor(Math.abs(sec) / 60)}:${String(Math.floor(Math.abs(sec) % 60)).padStart(2, '0')}`

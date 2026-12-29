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
}

export type Slide = {
  id: 'open' | 'who' | 'shapes' | 'name' | 'tour' | 'community' | 'missing' | 'end'
  title: string
  seconds: number
  steps?: number
  /** `beat` counts up every few seconds, so things keep moving by themselves while someone is talking */
  scene: (beat: number) => Scene
  /** the beat to show at once when the computer asks for reduced motion */
  still?: number
  dance?: boolean
  notes: string[]
}

const show = (f: string) => asset(`show/${f}`)
const pick = <T,>(list: T[], n: number) => list[n % list.length]
const light = (text: string, size: number, y: number): Line => ({ text, size, y, x: 8, weight: 300 })
const heavy = (text: string, size: number, y: number): Line => ({ text, size, y, x: 8, weight: 900 })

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
    scene: (b) => ({ box: { right: 58, color: MAGENTA }, lines: [light('במאי קורה', 16, 7), heavy('איזה', 32, 21), heavy('פסטיבל', 32, 49)], pose: creature(pick(['yellow', 'bird-watcher', 'reader'], b), [5, 10, 48, 68]) }),
    notes: ['מחכים רגע עם הכותרת. לא ממהרים.', 'משפט אחד: פסטיבל לאמנות יהודית עכשווית, בל״ג בעומר, במאי 2027, בבית כנסת בבקעה.'],
  },
  {
    id: 'who',
    title: 'שני שותפים לדירה נכנסים לבית כנסת',
    seconds: 120,
    scene: () => ({
      box: { right: 65, color: CREAM },
      lines: [light('שני שותפים לדירה', 13, 11), heavy('נכנסים', 32.5, 23), heavy('לבית כנסת', 21.4, 56)],
      photos: [{ src: TOHAR, box: [34.5, 6, 27, 50] }, { src: NAVE, box: [4, 6, 27, 50] }],
      pose: group({ pink: [16, 53, 34, 34] }),
    }),
    notes: ['הכרנו כשותפים לדירה בנחלאות. מהמטבח המשותף יצא פסטיבל.', 'טהר: אמנות רב תחומית בבצלאל, רכזת הקהילה בכל הנשמה.', 'נוה: רקדן, שחקן ויוצר, רוקד בקולבן דאנס.', 'יצרנו יחד את ״ג׳ארה של כוכבים״.', 'לסיים ב: אז מה רקדן ואמנית עושים בבית כנסת?', 'קרדיט לתמונה מבית הכנסת: @hadassa.chava.'],
  },
  {
    id: 'shapes',
    title: 'ליהדות אין צורה אחת נכונה',
    seconds: 135,
    // the sculpture and the box's color change by themselves
    scene: (b) => ({
      box: { right: 64, color: pick([MAGENTA, YELLOW, CREAM], b) },
      lines: [light('ליהדות אין', 16, 6), heavy('צורה אחת', 23, 23), heavy('נכונה', 42, 41)],
      pose: creature(pick(['two-heads', 'bird-watcher', 'antler-dancer', 'crowned-wings', 'reader', 'yellow', 'cream', 'pink'], b), [5, 9, 54, 72]),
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
    // shy: only the bird's head looks in, from under the photographs
    scene: () => ({ box: { top: 43, color: YELLOW }, lines: [light('קצת מתביישות', 15, 2), heavy('אבל עשינו לכם.ן סיור', 18.4, 17)], pose: part('cream_part2', 12, 79, 32, 12) }),
    notes: ['התמונות בכל טור מתחלפות לבד.', 'מימין, חלל בית הכנסת המרכזי: פרפורמנס, מחול ותיאטרון.', 'באמצע, הגלריות: ציור, הדפס, פיסול, צילום ווידאו.', 'משמאל, פטיו הכניסה והטריבונות: מיצגים, והמפגש בין אמנים, קהילה וקהל.'],
  },
  {
    id: 'community',
    title: 'ומה יוצא מזה לקהילה?',
    seconds: 120,
    scene: () => ({ box: { right: 58, color: MAGENTA }, lines: [light('ומה יוצא מזה', 20, 17), heavy('לקהילה?', 27, 40)], pose: group({ cream: [2, 3, 30, 38], pink: [27, 25, 29, 33], yellow: [5, 47, 28, 41] }) }),
    notes: ['ותיקה וצעיר עומדים מול אותה עבודה ומתחילים לדבר.', 'באים לראות חברה מופיעה, ומכירים קהילה.', 'היכרויות שנמשכות גם אחרי ל״ג בעומר.'],
  },
  {
    id: 'missing',
    title: 'מה חסר כדי להדליק?',
    seconds: 120,
    // the sculpture starts as a fine outline and slowly builds itself, part by part; then the box lights up
    scene: (b) => {
      const filled = ['yellow_part1', 'yellow_part2', 'yellow_part0'].slice(0, b)
      const whole = Object.entries(creature('yellow', [4, 9, 47, 70]))
      return { box: { right: 56, color: b > 3 ? MAGENTA : CREAM }, lines: [light('מה חסר כדי', 20, 16), heavy('להדליק?', 28.5, 38)], pose: Object.fromEntries(whole.map(([id, p]) => [id, { ...p!, line: !filled.includes(id) }])) }
    },
    still: 4,
    notes: ['הפסל מתחיל כקו מתאר ונבנה לבד, לאט, תוך כ-20 שניות. בסוף התיבה נדלקת.', 'מה חסר: שכר הוגן לאמניות ולאמנים, הפקה והצגה של העבודות, ושותפים שרוצים לקחת חלק.', 'מי כבר איתנו: קהילת כל הנשמה, JCU ועמותת בר־קיימא.'],
  },
  {
    id: 'end',
    title: 'ומה איתכן בנותתת???',
    seconds: 105,
    scene: () => ({ box: { top: 49, color: MAGENTA }, lines: [light('ומה איתכן', 16, 4), heavy('בנותתת???', 21.5, 20)], pose: group({ pink: [8, 46, 44, 42], cream: [61, 44, 38, 44], yellow: [112, 44, 36, 44] }) }),
    dance: true,
    notes: ['משאירים את השקף הזה פתוח לשאלות. שני הברקודים: האינסטגרם והאתר.', 'שלוש בקשות: להעביר את הקול הקורא באופן אישי, לחבר אותנו למי שצריך, ולבוא במאי.'],
  },
]

export const TOTAL = DECK.reduce((a, s) => a + s.seconds, 0)
export const mmss = (sec: number) => `${sec < 0 ? '-' : ''}${Math.floor(Math.abs(sec) / 60)}:${String(Math.floor(Math.abs(sec) % 60)).padStart(2, '0')}`

// The 15-minute talk. On screen there are only headlines, the sculpture and our photographs; everything else is said out
// loud. `seconds` add up to 15:00; `steps` are the extra clicks inside a slide; `notes` show only in the presenter window.
import { asset } from '../content'

export type Slide = {
  id: 'open' | 'who' | 'shapes' | 'name' | 'tour' | 'community' | 'missing' | 'end'
  title: string
  seconds: number
  steps?: number
  /** a photograph that fills the window, inside a thin margin */
  full?: (step: number) => string | null
  dance?: boolean
  notes: string[]
}

const venue = (f: string) => asset(`venue/${f}_2000.webp`)
const SPACES = ['hall_1', 'gallery2_2', 'patio_2']

export const DECK: Slide[] = [
  {
    id: 'open',
    title: 'במאי קורה איזה פסטיבל',
    seconds: 45,
    notes: ['מחכים רגע עם הכותרת. לא ממהרים.', 'משפט אחד: פסטיבל לאמנות יהודית עכשווית, בל״ג בעומר, במאי 2027, בבית כנסת בבקעה.'],
  },
  {
    id: 'who',
    title: 'שני שותפים לדירה נכנסים לבית כנסת',
    seconds: 120,
    notes: ['הכרנו כשותפים לדירה בנחלאות. מהמטבח המשותף יצא פסטיבל.', 'טהר: אמנות רב תחומית בבצלאל, רכזת הקהילה בכל הנשמה.', 'נוה: רקדן, שחקן ויוצר, רוקד בקולבן דאנס.', 'יצרנו יחד את ״ג׳ארה של כוכבים״.', 'לסיים ב: אז מה רקדן ואמנית עושים בבית כנסת?', 'קרדיט לתמונת הבמה: HoraMania, צילום יקיר מאיר פרץ.'],
  },
  {
    id: 'shapes',
    title: 'ליהדות אין צורה אחת נכונה',
    seconds: 135,
    steps: 4,
    notes: ['לשאול את הקהל: אמנות ויהדות, זה לא מתנגש? הרבה פעמים נראה שהן רחוקות זו מזו.', 'בכל קליק (4) הפסל מתחבר לצורה אחרת והצבע מתחלף: נשית, קווירית, פמיניסטית, ליברלית.', 'המסורת היא ארכיון חי: כל דור בוחר, מפרש ויוצר מחדש. אנחנו פותחים את היהדות לאלפי פנים וצורות.'],
  },
  {
    id: 'name',
    title: 'זה לא טעות בניקוד, זה הלחם',
    seconds: 75,
    steps: 3,
    notes: ['כל הזמן כותבים לנו שיש טעות בניקוד. אין.', 'קליק: הנקודה של השורוק מטפסת ונהיית חולם.', 'קליק: מדורות ועוד דורות.', 'קליק: האש כבעירה פנימית, והמפגש בין דורות.'],
  },
  {
    id: 'tour',
    title: 'קצת מתביישות אבל עשינו לכם.ן סיור',
    seconds: 180,
    steps: 3,
    full: (s) => (s ? venue(SPACES[s - 1]) : null),
    notes: ['שלוש תחנות, קליק לכל אחת. בערך 50 שניות לכל חלל.', 'חלל בית הכנסת המרכזי: פרפורמנס, מחול ותיאטרון.', 'גלריות בית הכנסת: ציור, הדפס, פיסול, צילום ווידאו.', 'פטיו הכניסה והטריבונות: מיצגים, והמפגש בין אמנים, קהילה וקהל.', 'קרדיט לתמונת הסיור: @hadassa.chava.'],
  },
  {
    id: 'community',
    title: 'ומה יוצא מזה לקהילה?',
    seconds: 120,
    steps: 2,
    notes: ['ותיקה וצעיר עומדים מול אותה עבודה ומתחילים לדבר.', 'קליק, מצטרף יצור שני: באים לראות חברה מופיעה, ומכירים קהילה.', 'קליק, כל השלושה: היכרויות שנמשכות גם אחרי ל״ג בעומר.'],
  },
  {
    id: 'missing',
    title: 'מה חסר כדי להדליק',
    seconds: 120,
    steps: 3,
    notes: ['הפסל הוא רק קו מתאר. כל דבר שחסר ממלא בו חלק.', 'קליק: שכר הוגן לאמניות ולאמנים.', 'קליק: הפקה והצגה של העבודות.', 'קליק: שותפים שרוצים לקחת חלק. הפסל שלם והמסך נדלק.', 'מי כבר איתנו: קהילת כל הנשמה, JCU ועמותת בר־קיימא.'],
  },
  {
    id: 'end',
    title: 'ומה איתכן בנותתת???',
    seconds: 105,
    dance: true,
    notes: ['משאירים את השקף הזה פתוח לשאלות.', 'שלוש בקשות: להעביר את הקול הקורא באופן אישי, לחבר אותנו למי שצריך, ולבוא במאי.', 'האתר: medorot-2027.vercel.app, האינסטגרם: @medorott.'],
  },
]

export const TOTAL = DECK.reduce((a, s) => a + s.seconds, 0)
export const mmss = (sec: number) => `${sec < 0 ? '-' : ''}${Math.floor(Math.abs(sec) / 60)}:${String(Math.floor(Math.abs(sec) % 60)).padStart(2, '0')}`
export const PRELOAD = SPACES.map(venue)

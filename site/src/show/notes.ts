// What the two presenters say on each slide of the live talk (/show): only the talking points, one per line.
// These are the starting texts. The team edits them inside the presenter window itself; the saved ones live in the
// database (table show_notes), apart from the site's public content, and only signed-in people can read or change them.
// The server functions import this file too, so it stays free of browser code.
export const NOTES = {
  open: ['פסטיבל לאמנות יהודית עכשווית, בל״ג בעומר, במאי 2027, בבית כנסת בבקעה.'],
  who: [
    'הכרנו כשותפים לדירה בנחלאות. מהמטבח המשותף יצא פסטיבל.',
    'טהר: אמנות רב תחומית בבצלאל, רכזת הקהילה בכל הנשמה.',
    'נוה: רקדן, שחקן ויוצר, רוקד בקולבן דאנס.',
    'יצרנו יחד את ״ג׳ארה של כוכבים״.',
    'אז מה רקדן ואמנית עושים בבית כנסת?',
  ],
  shapes: [
    'לשאול את הקהל: אמנות ויהדות, זה לא מתנגש? הרבה פעמים נראה שהן רחוקות זו מזו.',
    'נקודות מבט נשיות, קוויריות ופמיניסטיות.',
    'המסורת היא ארכיון חי: כל דור בוחר, מפרש ויוצר מחדש.',
    'אנחנו פותחים את היהדות לאלפי פנים וצורות.',
  ],
  name: [
    'כל הזמן כותבים לנו שיש טעות בניקוד. אין.',
    'מדורות ועוד דורות.',
    'האש כסמל לבעירה הפנימית של היוצר.ת.',
    'המפגש בין דורות של אמנים, יוצרים וחברי קהילה.',
  ],
  tour: [
    'חלל בית הכנסת המרכזי: פרפורמנס, מחול ותיאטרון.',
    'הגלריות: ציור, הדפס, פיסול, צילום ווידאו.',
    'פטיו הכניסה והטריבונות: מיצגים, והמפגש בין אמנים, קהילה וקהל.',
  ],
  community: [
    'ותיקה וצעיר עומדים מול אותה עבודה ומתחילים לדבר.',
    'באים לראות חברה מופיעה, ומכירים קהילה.',
    'היכרויות שנמשכות גם אחרי ל״ג בעומר.',
  ],
  missing: [
    'שכר הוגן לאמניות ולאמנים.',
    'הפקה והצגה של העבודות.',
    'שותפים שרוצים לקחת חלק.',
    'מי כבר איתנו: קהילת כל הנשמה, JCU ועמותת בר־קיימא.',
  ],
  end: ['להעביר את הקול הקורא באופן אישי.', 'לחבר אותנו למי שצריך.', 'לבוא במאי.'],
} satisfies Record<string, string[]>

export type SlideId = keyof typeof NOTES
export type Notes = Record<SlideId, string[]>
export const SLIDE_IDS = Object.keys(NOTES) as SlideId[]

/** one point per line, without the empty lines */
export const toPoints = (text: string) => text.split('\n').map((l) => l.trim()).filter(Boolean)

/** saved notes in full shape; a slide that was never saved keeps its starting text */
export const withDefaults = (saved: Partial<Record<string, string[]>> | null | undefined): Notes =>
  Object.fromEntries(SLIDE_IDS.map((id) => [id, saved?.[id] ?? NOTES[id]])) as Notes

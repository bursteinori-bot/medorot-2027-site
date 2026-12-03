// English for the CMS-editable content (src/content.ts and what the team publishes from the admin).
//
// How English content is chosen, per text (see src/i18n/localize.ts and site/README.md):
//   1. English written in the CMS for that text (the content document's `en` field, edited in the admin's English tab)
//   2. an exact translation of the current Hebrew text: MEMORY below, plus every seed text paired with EN_SEED
//   3. the built-in English for that key (EN_SEED), even if the Hebrew has since been edited
//   Dates, deadline and venue never fall back to old English: without a translation they show the Hebrew value.
import type { SectionId } from '../content'

type Space = { name: string; desc: string; photos: Record<string, string> } // photos: alt text by file name
export type EnContent = {
  festival: string
  tagline: string
  settings: { festivalDate: string; deadline: string; responseDate: string; venue: string }
  nav: Record<SectionId, string>
  navHint: string
  home: { invite: string; about: string; fields: string; closing: string; ctaPrimary: string; ctaSecondary: string }
  about: { title: string; paragraphs: string[]; words: string[]; nameNote: string }
  openCall: {
    fundingTitle: string
    fundingText: string
    paragraphs: string[]
    spaces: string
    who: string
    stages: Record<'idea' | 'developing' | 'existing' | 'new', { label: string; desc: string }>
    stagesNote: string
    disciplines: string[]
    criteriaIntro: string
    criteria: string[]
  }
  spaces: Record<'galleries' | 'hall' | 'patio', Space>
  support: { title: string; paragraphs: string[]; closing: string; button: string; notLive: string }
  campaign: { rewardsTitle: string; rewards: Record<string, { title: string; desc: string; perks: string[] }> } // support tiers by id
  finalCta: { text: string; button: string }
  confirmation: { title: string; lines: string[] }
  partners: Record<string, string> // partner name by logo file name
}

type DeepPartial<T> = T extends string ? T : T extends (infer U)[] ? U[] : { [K in keyof T]?: DeepPartial<T[K]> }
// What the CMS may store under `en` in the content document. Every field is optional; lists replace the whole list.
export type EnOverrides = DeepPartial<Omit<EnContent, 'spaces' | 'partners'>> & {
  spaces?: Record<string, { name?: string; desc?: string; photos?: Record<string, string> }>
  partners?: Record<string, string>
  legal?: { privacy?: string | null; accessibility?: string | null }
}

// The built-in English of the seed (src/content.ts), key by key.
export const EN_SEED: EnContent = {
  festival: 'Medorot',
  tagline: 'Jewish art that sparks thought',
  settings: {
    festivalDate: 'To be announced',
    deadline: 'To be announced',
    responseDate: 'To be announced',
    venue: 'Kol HaNeshama Congregation, Baka, Jerusalem',
  },
  nav: {
    home: 'Home',
    about: 'About',
    'open-call': 'Open Call',
    spaces: 'Festival Spaces',
    apply: 'Apply',
    support: 'Support the Festival',
    details: 'Details',
  },
  navHint: 'Select a topic to explore the site.',
  home: {
    invite: 'Artists, makers and collectives: we invite you to submit proposals for Medorot 2027.',
    about: 'Medorot (Hebrew for “bonfires”) is a contemporary art festival in Jerusalem that brings contemporary art into dialogue with Jewish culture and thought, connects tradition with innovation and brings together artists from different generations.',
    fields: 'Dance, performance, theatre, visual art and more: we welcome existing works, works in progress and new ideas.',
    closing: 'The path is open. We can’t wait to see your proposals.',
    ctaPrimary: 'Submit a proposal',
    ctaSecondary: 'Discover the festival',
  },
  about: {
    title: 'What’s burning?',
    paragraphs: [
      'Medorot seeks to bring contemporary art into conversation with the Jewish world in all its diversity.',
      'For the festival, fire symbolises both the inner flame at the heart of every artist and the act of passing that flame on, keeping the embers of Jewish culture alive.',
      'By bringing together artists and makers from different generations, the festival seeks to create space for dialogue, experimentation and new work.',
    ],
    words: ['Fire', 'Embers', 'Tradition', 'Generations', 'Creation', 'Encounter'],
    nameNote: 'The name Medorot plays on two Hebrew words: medurot (“bonfires”) and dorot (“generations”). It evokes each artist’s inner fire and the meeting of generations of artists, makers and community members.',
  },
  openCall: {
    fundingTitle: 'Selected works will receive festival funding',
    fundingText: 'From the proposals submitted, selected works will receive funding to support their development and presentation at Medorot.',
    paragraphs: [
      'Medorot invites artists, makers, students and collectives to submit proposals for works and projects for the festival.',
      'We welcome proposals across the arts, including dance, performance, theatre, visual art, music, sound, video, installation, art in public spaces and more. Proposals may be for existing works, works in development or entirely new ideas.',
      'Medorot seeks to bring contemporary art into conversation with the Jewish world in all its diversity. We are interested in connections to tradition, Jewish sources and texts, prayer, rituals, history, Jewish identity and culture. We welcome proposals that offer a fresh reading, a personal interpretation, an unexpected connection or a different perspective on this encounter.',
    ],
    spaces: 'The synagogue is central to the festival’s artistic vision, alongside other spaces in Jerusalem. We welcome proposals that respond to the place itself, its character and significance, as well as works that extend beyond the synagogue into the courtyard, the street, public spaces or alternative venues.',
    who: 'The open call welcomes students, emerging artists, practising artists, independent makers, groups and collectives.',
    stages: {
      idea: { label: 'Initial idea', desc: 'A project at the idea stage, before development has begun.' },
      developing: { label: 'Work in Process', desc: 'A work that is already taking shape.' },
      existing: { label: 'Existing work', desc: 'A completed project that is ready to be presented.' },
      new: { label: 'New work for the festival', desc: 'An idea for a piece to be developed especially for Medorot.' },
    },
    stagesNote: 'You do not need to have a finished piece. We also welcome ideas at the very earliest stage.',
    disciplines: ['Dance', 'Performance', 'Visual art', 'Theatre', 'Music / Sound', 'Video / Film', 'Installation / spatial art', 'Art in public space', 'Other'],
    criteriaIntro: 'Proposals will be assessed against the following criteria:',
    criteria: [
      'Originality and artistic quality.',
      'Connection to the festival’s areas of interest and artistic direction.',
      'A connection to the Jewish world, including its cultural, historical and personal dimensions.',
      'Suitability for the festival’s spaces and the possibilities they offer for presenting the work.',
      'Potential for further development, creation and engagement with an audience.',
    ],
  },
  spaces: {
    galleries: {
      name: 'The Synagogue Galleries',
      desc: 'Two galleries for visual art, including painting, printmaking, sculpture, photography and video.',
      photos: {
        gallery2_2: 'Gallery 2: a long, carpeted corridor running alongside a glass wall overlooking the synagogue hall.',
        gallery2_1: 'Gallery 2: a view along the gallery, with a wooden wall and windows on one side and a glass wall on the other.',
        gallery2_3: 'Gallery 2: a view through the glass into the main hall.',
        gallery2_4: 'Gallery 2: the far end of the gallery, with a wooden wall and a tall window.',
        hall_gallery1_below: 'A view of Gallery 1 from the synagogue hall below.',
        hall_gallery2_below_3: 'Gallery 2 seen from below, with its windows above the hall.',
      },
    },
    hall: {
      name: 'The Main Synagogue Hall',
      desc: 'A space for performance, dance and theatre.',
      photos: {
        hall_1: 'The main synagogue hall: a grid-patterned stone floor and a triangular skylight.',
        hall_2: 'The synagogue hall: the Torah ark and the bimah (raised reading platform).',
        hall_4: 'The synagogue hall: a wide view of the bimah, with daylight coming through the skylight.',
        hall_5: 'The synagogue hall: a view from the far end',
        hall_gallery2_below_1: 'The synagogue hall and the gallery above it',
        hall_gallery2_below_6: 'The synagogue hall: the bimah, columns and gallery.',
        hall_gallery2_below_2: 'The synagogue hall: a view towards the entrance and the gallery.',
      },
    },
    patio: {
      name: 'The Entrance Patio and Tiered Seating',
      desc: 'An open gathering space for performances, DJ sets and encounters among artists, community members and audiences.',
      photos: {
        patio_2: 'The entrance patio: a courtyard paved with Jerusalem stone, with trees and a view of the synagogue façade.',
        patio_1: 'The entrance patio: the stone courtyard facing the synagogue’s glass façade.',
      },
    },
  },
  support: {
    title: 'Lighting the Fire Together',
    paragraphs: [
      'Medorot was created out of a desire to make space for creativity, connection and new ways of thinking.',
      'We believe art needs room to burn, and that independent artistic work needs people who believe in it.',
      'We invite you to become part of the festival and support independent art in Jerusalem.',
      'Every contribution helps us give artists and makers the opportunity to present new work, develop ideas, bring people together and spark more creativity.',
    ],
    closing: 'Join us and become a partner in bringing the festival to life.',
    button: 'Support the festival',
    notLive: 'Online support isn’t open yet. We’ll update this page as soon as it is. In the meantime, you can reach us on Instagram.',
  },
  campaign: {
    rewardsTitle: 'Choose your level of support',
    rewards: {
      spark: { title: 'Spark', desc: 'Thank you for helping us light the bonfire.', perks: [] },
      flame: { title: 'Flame', desc: '', perks: ['One admission ticket.'] },
      chai: { title: 'Ten Chai', desc: '', perks: ['Two admission tickets.'] },
      circle: { title: 'Full Circle', desc: '', perks: ['Two admission tickets.', 'A print of a work by one of the festival artists.'] },
      taryag: { title: 'Taryag (613)', desc: '', perks: ['Two admission tickets.', 'A print of a work by one of the festival artists.', 'A book, as a gift.'] },
      'hundred-chai': { title: 'A Hundred Times Chai', desc: '', perks: ['Official supporters of the festival.', 'A pair of admission tickets.', 'Recognition on the website and in the festival’s publicity.', 'Thanks at the festival itself.'] },
      'fire-lighters': { title: 'Fire Lighters', desc: '', perks: ['Official supporters of the festival.', 'A pair of admission tickets.', 'Prominent recognition on the website and in the festival materials.', 'A print of a work by one of the festival artists.', 'A handmade jug, made especially for Medorot’s supporters.'] },
    },
  },
  finalCta: {
    text: 'Have an idea? Make way for it. Send us your proposal.',
    button: 'Submit a proposal',
  },
  confirmation: {
    title: 'Your proposal is on its way to us!',
    lines: [
      'Thank you for taking the time to imagine Medorot 2027 alongside us.',
      'We’ve received your submission, and we’ll be in touch.',
      'Good luck, and perhaps we’ll meet by the bonfire.',
    ],
  },
  partners: {
    'kol-haneshama.png': 'Kol HaNeshama Congregation',
    'jcu.png': 'JCU',
    'bk.png': 'Partner logo (ant emblem)',
  },
}

// Exact translations of Hebrew texts that differ from the seed: versions the team has published from the admin, and
// earlier wordings. Key = the Hebrew text exactly as published (spacing and line breaks don't matter).
// When the team edits a Hebrew text in the CMS, either add its English in the admin's English tab, or add a line here.
export const MEMORY: Record<string, string> = {
  // published 24.11.2026
  'על הפסטיבל': 'About the festival',
  'מְדּוֹרוֹת': 'Medorot',
  'פרשנות': 'Interpretation',
  'שבטיות': 'Tribe',
  'הד': 'Echo',
  'הצתה': 'Ignition',
  'פמיניזם': 'Feminism',
  'הרבה פעמים, נראה לנו שיצירה אמנותית ועולם היהדות רחוקים או אפילו מתנגשים אחד בשנייה. \nלשם כך אנחנו, טהר דהאן ונוה מושון, אמנים ירושלמים, יצרנו את- פסטיבל מְדּוֹרוֹת שנועד לפרוץ את הסטיגמה הזו ולפתוח את עולם היהדות לאלפי פנים וצורות, מתוך ההבנה שליהדות אין צורה אחת נכונה.':
    'Art-making and the Jewish world can often seem far apart, or even at odds with each other. That is why we, Tohar Dahan and Nave Moshon, two Jerusalem artists, created Medorot: a festival that sets out to break this stigma and open the Jewish world to a thousand faces and forms, knowing that Judaism has no single right shape.',
  'הפסטיבל, שיתקיים בחודש מאי בבית הכנסת הרפורמי-שוויוני ׳כל הנשמה׳, מבקש ליצור מפגש בין אמנות מציתה מחשבה לעולם היהודי, על שלל גווניו. ':
    'The festival, taking place in May at Kol HaNeshama, an egalitarian Reform synagogue in Jerusalem, seeks to bring art that sparks thought into conversation with the Jewish world in all its diversity.',
  'הפסטיבל שיתקיים לרגל ל״ג בעומר, יעסוק באש כסמל לבעירה פנימית בליבו של היוצר.ת ויבקש להתבונן בחג מחדש, ולהציע פרשנות נוספת לחגיגתו.':
    'Held around Lag BaOmer, the spring holiday traditionally marked with bonfires, the festival explores fire as a symbol of the inner flame in the artist’s heart, and invites a fresh look at the holiday and a new way of celebrating it.',
  'גלריה 1: קצה הגלריה': 'Gallery 1: the far end of the gallery.',
  'מרחב מפגש פתוח למיצגים ומפגש בין אמנים, חברי הקהילה והקהל.': 'An open gathering space for performances and encounters among artists, community members and audiences.',
  'מציתות ביחד אש': 'Kindling the Fire Together',
  'מְדּוֹרוֹת נוצר מתוך רצון לפתוח מרחב ליצירה, למפגש ולמחשבה חדשה.\nהפסטיבל נתמך ע״י ארגון JCU ועמותת בר-קיימא.':
    'Medorot was created out of a desire to make space for creativity, connection and new ways of thinking. The festival is supported by JCU and the Bar-Kayma association.',
  'אנחנו מאמינות שאמנות צריכה מרחב לבעור בו, ושיצירה עצמאית זקוקה לא.נשים שמאמינים בה.': 'We believe art needs room to burn, and that independent artistic work needs people who believe in it.',
  'אנחנו מזמינות אתכם.ן להיות חלק מהפסטיבל ולתמוך ביצירה אמנותית עצמאית בירושלים.': 'We invite you to become part of the festival and support independent art in Jerusalem.',
  'אמנים.ות, יוצרים.ות, סטודנטים.ות וקולקטיבים - פסטיבל מְדּוֹרוֹת מזמין אתכם.ן להגיש הצעות לפרויקטים וליצירות לקראת הפסטיבל':
    'Medorot invites artists, makers, students and collectives to submit proposals for works and projects for the festival.',
  'מדורות מבקש ליצור מפגש בין אמנות מציתה מחשבה לעולם היהודי, על שלל גווניו. אנחנו מתעניינים בחיבורים למסורת, למקורות, לטקסטים, לתפילות, לטקסים, להיסטוריה, לזהות ולתרבות היהודית. נשמח להצעות שמציעות קריאה חדשה, פרשנות אישית, חיבור בלתי צפוי או נקודת מבט אחרת על המפגש הזה.':
    'Medorot seeks to bring art that sparks thought into conversation with the Jewish world in all its diversity. We are interested in connections to tradition, Jewish sources and texts, prayer, rituals, history, Jewish identity and culture. We welcome proposals that offer a fresh reading, a personal interpretation, an unexpected connection or a different perspective on this encounter.',
  'בית הכנסת עומד במרכז המחשבה האמנותית של הפסטיבל. אנחנו מזמינים הצעות שמתייחסות למקום עצמו, לאופיו ולמשמעותו, וכן עבודות שמבקשות להשתמש במרחבי בית הכנסת באופן המגיב להם.':
    'The synagogue is central to the festival’s artistic vision. We welcome proposals that respond to the place itself, its character and significance, as well as works that use the synagogue’s spaces in ways that respond to them.',
  'מאי 2027': 'May 2027',
  // the success line before the reply timeline was dropped (still in the published version until it is republished)
  'קיבלנו את ההגשה שלכם.ן ונחזור אליכם.ן בהתאם ללוח הזמנים שיפורסם.': 'We’ve received your submission and will get back to you according to the timeline we’ll publish.',
  // the wording before "תרומה" became "תמיכה בפסטיבל" (still in the published version until it is republished)
  'לתרומה': 'Support the festival',
  'התרומות המקוונות עדיין לא פעילות. נעדכן כאן ברגע שיהיו. בינתיים אפשר לפנות אלינו באינסטגרם.': 'Online support isn’t open yet. We’ll update this page as soon as it is. In the meantime, you can reach us on Instagram.',
  'כל תרומה עוזרת לנו לאפשר לאמנים ויוצרים להציג עבודות חדשות, לפתח רעיונות, ליצור מפגשים ולהדליק עוד ניצוצות של יצירה.':
    'Every contribution helps us give artists and makers the opportunity to present new work, develop ideas, bring people together and spark more creativity.',
}

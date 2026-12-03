// Every fixed English text of the site. Same shape as he.ts (typed against it): a missing key is a TypeScript error.
// CMS-editable content has its English in content.en.ts. Every text here can also be replaced from the admin
// ("All site texts", src/i18n/ui.ts).
import { YEAR } from '../content'
import { adminEn } from './admin.en'
import type { Dict, LegalSection } from './he'

export const en: Dict = {
  toggle: { text: 'עב', textLang: 'he', aria: 'Switch to Hebrew (עברית)' },

  meta: {
    site: 'Medorot Festival 2027',
    descriptions: {
      home: 'Medorot 2027 is a contemporary art festival in Jerusalem. Open call: Make way… We welcome proposals from artists, makers and collectives.',
      'open-call': 'Discover the Medorot 2027 open call: who can apply, what you can propose and which artistic fields are welcome.',
      apply: 'Submit a proposal to Medorot 2027 using our four-step form. We welcome ideas at every stage, including those just taking shape.',
    },
    ogTitle: 'Medorot Festival 2027',
    ogDescription: 'Jewish art that sparks thought · Open call: Make way…',
    ogLocale: 'en_US',
    ogImageAlt: 'The Medorot Festival logo and a creature-like sculpture assembled from fragments of other sculptures, set against a yellow background.',
  },

  brand: {
    festival: 'Medorot',
    year: YEAR,
    openCallLead: 'Open Call:',
    openCallPunch: 'Make way…',
    logoAlt: 'Medorot Festival',
    logoMarkAlt: 'Medorot Festival emblem',
    fwd: '→',
    back: '←',
  },

  site: {
    skip: 'Skip to content',
    homeLink: 'Medorot home page',
    mainNav: 'Main navigation',
    room: (n: string) => `Room ${n}`,
    sculpture: 'Shape-shifting sculpture',
    footerNav: 'Footer navigation',
    privacy: 'Privacy policy',
    accessibility: 'Accessibility statement',
    instagram: 'Medorot on Instagram (opens in a new window)',
    festivalDate: 'Festival date',
    deadline: 'Submission deadline',
    venue: 'Venue',
    keyWords: 'Keywords',
    toOpenCall: 'Read the open call',
    disciplines: 'Fields',
    who: 'Who can apply?',
    what: 'What can you propose?',
    spaces: 'The spaces',
    toSpacePhotos: 'View photos of the spaces',
    apply: 'Submit a proposal',
    enlarge: (alt: string) => `Enlarge image: ${alt}`,
    photosHint: (n: number) => `${n} photos · scroll horizontally or select a photo to enlarge`,
    applyIntro: 'Four short steps, and you can go back at any point without losing what you’ve written.',
    loadingForm: 'Loading the form…',
  },

  mobileNav: { open: 'Open site menu +', close: 'Close menu ×' },
  lightbox: { close: 'Close ×', prev: 'Previous photo', next: 'Next photo' },
  info: {
    festivalDate: 'Festival date',
    deadline: 'Submission deadline',
    venue: 'Venue',
    instagram: 'Instagram',
    whatsapp: 'WhatsApp',
    contact: 'Contact',
    partners: 'Partners',
    creators: 'Festival directors',
    creatorsNames: 'Nave Moshon and Tohar Dahan',
  },

  support: {
    amountLegend: 'Suggested donation',
    amount: (n: number | string) => `₪${n}`,
    campaignAria: 'Festival fundraising progress',
    raised: 'raised so far',
    goalOf: (n: string) => `of a ₪${n} goal`,
    progressAria: 'Fundraising progress',
    funded: 'of the goal raised',
    remaining: 'still to go',
    goalReached: 'We reached the goal! Every extra bit of support makes the bonfire bigger.',
    backers: 'supporters',
    tierBackers: (n: number | string) => `${n} supporters`,
    daysLeft: 'days left',
    lastDay: 'Last day',
    ended: 'Campaign ended',
    rewardsHint: 'Choose a level and the secure payment form opens right here, with the amount already filled in.',
    supportFor: (n: string) => `Support with ₪${n}`,
    customTitle: 'Another amount',
    customHint: 'Every amount brings us closer to the goal.',
    minAmount: (n: string) => `At least ₪${n}`,
    opening: 'Opening the payment form…',
    checkoutLead: 'Your support:',
    changeLevel: 'Change level',
    prefilled: 'The amount is already filled in. Just add your details and pay.',
    fallback: (n: string) => `When the form asks for the amount, enter ₪${n}.`,
    thanksTitle: 'Thank you! Your support was received.',
    thanksText: 'Kol HaNeshama will email you the receipt. It may take a few minutes for the amount to show on the bar.',
    failedText: 'The payment wasn’t completed. You can try again.',
    other: 'Other amount',
    otherAria: 'Other amount (in shekels)',
    nextPage: 'You can enter your donation amount and payment details on the next page.',
    chosen: (n: string) => `You selected ₪${n}. Please enter this amount on the next page.`,
    opensNewWindow: '(opens in a new window)',
    trust: 'Donations are processed through the Kol HaNeshama Congregation’s secure iCredit system. Receipts are issued by the Congregation.',
    frameTitle: 'Festival donation form, hosted on the Kol HaNeshama Congregation’s secure payment system.',
    openSeparately: 'Form not loading? Open it in a new window.',
    frameLangNote: 'The external payment form is in Hebrew. Enter your surname, first name, email address and phone number, followed by the donation amount and card details.',
    instagram: (handle: string) => `Contact us on Instagram: @${handle}`,
  },

  sculpture: {
    label: 'An interactive sculpture assembled from original sculptural elements from the festival poster.',
    swap: (part: string) => `Swap part: ${part}`,
    parts: {
      yellow_part2: 'The antler crown',
      yellow_part1: 'The bronze figure with an eye',
      yellow_part0: 'The silver clover',
      cream_part2: 'The black bird’s head',
      cream_part0: 'The green figure with raised arms',
      cream_part1: 'The silver brooch',
      pink_part1: 'The winged creature',
      pink_part0: 'The silver cross',
    },
    arrangements: {
      yellow: 'The yellow creature, as shown on the poster',
      cream: 'The ivory creature, as shown on the poster',
      pink: 'The pink creature, as shown on the poster',
      'antler-dancer': 'The antlered dancer',
      'bird-watcher': 'The watchful bird',
      'crowned-wings': 'The crowned winged figure',
      'two-heads': 'Two generations',
      reader: 'The reader',
    },
  },

  preview: {
    title: 'Preview',
    note: 'This is how the site will look with the draft. Visitors still see the published version.',
    failed: 'The draft couldn’t be loaded',
  },

  form: {
    steps: ['Personal details', 'Project details', 'Supporting materials', 'Final details and submission'],
    stepsAria: 'Form steps',
    stepStatus: (n: number, name: string) => `Step ${n} of 4: ${name}`,
    honeypot: 'Website',
    required: ' (required)',
    optional: ' (optional)',
    words: (n: number, max: number) => `${n} / ${max} words`,
    name: 'Full name',
    email: 'Email address',
    phone: 'Phone number',
    age: 'Age',
    city: 'Place of residence',
    identity: 'Which best describes you?',
    identityOther: 'Please specify',
    bio: 'Tell us about yourself',
    bioHint: 'A few words about your artistic background, the areas you work in and your creative practice.',
    project: 'Project title',
    disciplines: 'Artistic field',
    disciplinesHint: 'You can choose more than one',
    disciplineOther: 'Which field?',
    description: 'Project description',
    descriptionHint: 'Tell us about the idea, its content and how you envisage the work.',
    location: 'Where would you like the project to be presented?',
    locationHint: 'Please note: Gallery 2 is not wheelchair accessible.',
    jewish: 'Connection to the Jewish world',
    jewishHint: 'How does your project connect to the Jewish world?',
    stage: 'What stage is the project at?',
    portfolio: 'Portfolio',
    portfolioHint: 'A link to your portfolio or previous work. If your portfolio is a PDF, upload it to Google Drive or Dropbox and make sure anyone with the link can view it.',
    portfolioPlaceholder: 'https://',
    social: 'Instagram profile / artist website',
    socialHint: 'A link to your Instagram profile or website. Optional.',
    socialPlaceholder: 'https://instagram.com/...',
    visuals: 'Visual materials for the proposed project',
    visualsHint: 'For an existing work or a work in progress, you can attach photos, videos and documentation. For an initial idea, you can attach a mood board, references, sketches, drawings or visualisations.',
    uploadRules: (imgMb: number, mb: number, files: number) =>
      `Images (JPG, PNG, WEBP): up to ${imgMb} MB and resized automatically. PDFs and short videos (MP4, MOV): up to ${mb} MB. You may upload up to ${files} files. Uploads are optional. For longer videos, paste a link in the field below.`,
    chooseFiles: '+ Choose files',
    dropHere: 'or drag them here',
    links: 'Links to large files',
    linksHint: 'Long video? Paste a link (Vimeo, YouTube, Google Drive, etc.). Optional.',
    notes: 'Anything else you’d like to add?',
    notesHint: 'Anything you’d like us to know. Optional.',
    filesToSend: (n: number) => `Files to be submitted (${n})`,
    consentBefore: 'I have read the ',
    consentLink: 'privacy policy',
    consentAfter: ' and agree that the materials I submit may be used to assess my proposal.',
    back: 'Back',
    next: 'Continue',
    sending: 'Submitting…',
    retry: 'Try again',
    submit: 'Submit proposal',
    errorCount: (n: number) => (n === 1 ? 'There is 1 field to correct.' : `There are ${n} fields to correct.`),
    sendingNote: 'Submitting your proposal. Please don’t close this page.',
    sendingNoteFiles: 'Submitting your proposal and uploading your files. Please don’t close this page.',
    uploaded: (pct: number) => `${pct}% uploaded`,
    ready: (mb: string) => `${mb} MB · ready to upload`,
    remove: 'Remove',
    removeAria: (name: string) => `Remove ${name}`,
    demoStrong: 'This is a prototype for review only.',
    demoText: ' Your proposal has not been sent or saved. On the live site, the confirmation screen appears only after the server confirms that your submission and files have been saved. This is what it will look like:',
    backToForm: 'Back to the form',
    closedTitle: 'Online submissions are not yet open.',
    closedText: (deadline: string) => `We’ll post an update here and on Instagram as soon as submissions open. Submission deadline: ${deadline}.`,
    identities: { 'סטודנט.ית': 'Student', 'אמן.ית בתחילת הדרך': 'Emerging artist', 'אמן.ית פעיל.ה': 'Practising artist', 'קולקטיב / קבוצה': 'Collective / group', 'אחר': 'Other' },
    disciplineOptions: {
      'מחול': 'Dance',
      'פרפורמנס': 'Performance',
      'אמנות פלסטית': 'Visual art',
      'תיאטרון': 'Theatre',
      'מוזיקה / סאונד': 'Music / Sound',
      'וידאו / קולנוע': 'Video / Film',
      'מיצב / אמנות במרחב': 'Installation / spatial art',
      'אחר': 'Other',
    },
    locations: { 'חלל בית הכנסת המרכזי': 'Main Synagogue Hall', 'גלריה 1/2': 'Gallery 1 or 2', 'פטיו': 'Entrance patio', 'פתוח להצעות': 'Open to suggestions' },
  },

  issues: {
    required: 'This field is required',
    tooLong: 'This text is too long',
    email: 'That email address doesn’t look valid. Check that it includes an @ and a dot, for example: name@example.com.',
    phone: 'That phone number is too short. Please enter the full number, including the area or country code.',
    age: 'Please enter your age using numbers only.',
    chooseOne: 'Please choose one option',
    identityOther: 'Please describe yourself in a word or two.',
    disciplines: 'Please select at least one artistic field.',
    disciplineOther: 'Please specify the field.',
    stage: 'Please select the project stage that best describes your work.',
    portfolioRequired: 'This field is required. Please add a link to your portfolio.',
    portfolioUrl: 'That link doesn’t look valid. Please enter the full URL, for example: https://...',
    socialUrl: 'That link doesn’t look valid.',
    privacy: 'Please accept the privacy policy before submitting your proposal.',
    fileType: 'This file type is not supported.',
    fileTooBig: (mb: number) => `The file is larger than ${mb} MB.`,
    fileTooBigLink: (mb: number) => `The file is larger than ${mb} MB. You can paste a link to it in the field below.`,
    filesBlocked: 'Some files could not be uploaded. Please remove or replace them.',
    words: (what: 'text' | 'description', over: number, max: number) =>
      `The ${what === 'text' ? 'text' : 'description'} exceeds the ${max}-word limit by ${over}.`,
    check: 'Please check this field.',
  },

  errors: {
    generic: 'Something went wrong while submitting your proposal. Please try again in a moment.',
    genericSaved: 'Something went wrong while submitting your proposal. Please try again in a moment. Everything you’ve entered is still saved in the form.',
    network: 'We can’t reach the server. Check your internet connection and try again. Everything you wrote is still in the form.',
    uploadFailed: (name: string) => `Uploading ${name} failed. Please try again.`,
    uploadNetwork: (name: string) => `Uploading ${name} failed. Check your connection and try again.`,
    server: {
      closed: 'Online submissions are not yet open.',
      invalid: 'Some fields need fixing before you can send.',
      rejected: 'We couldn’t accept your submission. Please try again in a moment.',
      rateLimited: 'Too many submissions have been sent from this connection in the past hour. Please try again later.',
      saveFailed: 'We couldn’t save your submission. Please try again in a moment. Everything you wrote is still in the form.',
      badRequest: 'Something was wrong with the request. Please try again.',
      fileNotAnnounced: 'This file wasn’t listed in the submission. Please try sending again.',
      fileTooBig: (detail: string) => `The file is larger than ${detail} MB.`,
      fileTypeMismatch: 'The file type doesn’t match what was declared.',
      fileIncomplete: 'The file didn’t arrive in full. Please try again.',
      notFound: 'We couldn’t find your submission. Please try sending again.',
      filesMissing: (detail: string) => `These files didn’t arrive in full: ${detail}. Please try sending again.`,
    },
  },

  legalDetails: {
    operator: 'Kehillat Kol HaNeshama (a registered non-profit association)',
    amutaNumber: '580111698',
    address: '1 Asher Street, Jerusalem 9347001, Israel',
    email: 'programs@kkh.org.il',
    phone: '054-964-7767',
    accessibilityCoordinator: 'Tohar Dahan',
    privacyUpdated: '2026-11-25',
    accessibilityUpdated: '2026-11-25',
  },

  legal: {
    translationNote: 'This English translation is provided for convenience. If it differs from the Hebrew version in any way, the Hebrew version prevails.',
    translationSwitch: 'Read the Hebrew version',
    contactEmail: 'by email at',
    contactPhone: 'or by phone at',
    dateLocale: 'en-GB',
    privacy: {
      title: 'Privacy Policy',
      updated: 'Last updated:',
      sections: [
        {
          title: 'Who we are',
          body: [
            'The website and open call are run by the Medorot 2027 festival team. Medorot is a contemporary art festival in Jerusalem, taking place on Lag BaOmer 2027 at the Kol HaNeshama Congregation in Baka (the “Festival”, “we” or “us”). The Festival is operated by {operator}, amuta (non-profit) no. {amutaNumber}, {address}, which owns the database and is responsible for the information collected through the website.',
            'This policy explains what information we collect through the website and application form, why we collect it, who we may share it with, how long we retain it and what rights you have. It applies to everyone who visits the website or submits a proposal.',
            'For any privacy-related matter, including requests to access, correct or delete your information, contact us {contact}.',
          ],
        },
        {
          title: 'What information we collect',
          body: [
            '**When you submit a proposal through the form:**',
            {
              list: [
                'Personal information: your full name, email address, phone number, age, city of residence, how you identify yourself (for example, as a student or artist), and a short description of yourself.',
                'Project information: title, artistic fields, description, preferred location at the venue, connection to the Jewish world and stage of development.',
                'A link to your portfolio; an optional link to your Instagram profile or personal website; links to large files; uploaded files (images, PDFs and short videos); and notes.',
                'Your consent to this policy and the date and time of submission.',
              ],
            },
            '**For security and to prevent automated submissions:** a one-way salted hash of your IP address, which cannot be used to reconstruct the original address, and a hidden field that detects automated submission software.',
            '**Anonymous usage statistics:** see “Cookies, browser storage and statistics” below.',
          ],
        },
        {
          title: 'How the information is used',
          body: [
            {
              list: [
                'To review proposals and select works.',
                'To contact you about your proposal and the selection results.',
                'If your proposal is selected, to plan, produce and document the festival, and to publish the work in coordination with you and with your consent (see “Copyright in the materials you submit”).',
                'To secure the website, prevent misuse and improve it using statistical data only.',
                'To meet our legal obligations.',
              ],
            },
            'We will not use this information for marketing, sell it or share it with others for their own purposes. We will not use it for any purpose other than those described here without first obtaining your consent.',
          ],
        },
        {
          title: 'Consent, and what happens if you don’t provide information',
          body: [
            'Submitting a proposal is voluntary, and providing information is based on your consent, which you give by ticking the consent box on the form. You are not legally required to provide this information. However, we cannot accept or review your proposal unless you complete the fields marked as required.',
            'You may withdraw your consent at any time by contacting us. If you do, we will delete your submission. Your proposal will then either not be reviewed or, if it is already in the selection process, be withdrawn.',
          ],
        },
        {
          title: 'Who sees the information',
          body: [
            'Only authorised members of the festival team can view submissions, through a password-protected admin system with role-based access. Files you upload are not publicly accessible.',
            'We use service providers to process information solely on our behalf, in accordance with our instructions and not for their own purposes:',
            {
              list: [
                'Vercel (United States): website hosting and server operation.',
                'Neon (Frankfurt, Germany, European Union): database hosting, including storage of submissions and files.',
                'In the future, we may add an email service provider to send messages and notifications. Any such provider will process information solely on our behalf, and we will update this policy accordingly.',
              ],
            },
            'If your proposal is selected and we need to share details with another party for production purposes, we will do so only in coordination with you. We will disclose information to public authorities only when required by law or court order.',
          ],
        },
        {
          title: 'Supporting the festival and payments',
          body: [
            'Payments to support the festival are made on the secure iCredit payment page operated for the Kol HaNeshama Congregation. Card details are entered only there: our website does not receive or store them. Receipts are issued by Kol HaNeshama. The payment processor’s own privacy policy applies to the information entered on the payment page.',
          ],
        },
        {
          title: 'Transfer of information outside Israel',
          body: [
            'The database and files are stored in the European Union (Frankfurt, Germany), whose data protection framework is recognised as providing an adequate level of protection. The website is hosted by a provider based in the United States, so information transmitted through the website may also be processed there. Transfers are made in accordance with the Privacy Protection (Transfer of Data to Databases Abroad) Regulations, 5761-2001. By submitting the form, you consent to the transfer of your information as described here.',
          ],
        },
        {
          title: 'How long we keep it',
          body: [
            {
              list: [
                'Unselected submissions: kept for up to 24 months after the festival ends, so we can respond to questions about the selection process, and then deleted.',
                'Selected submissions: kept for the duration of the festival and up to 24 months afterwards, or longer if needed for festival documentation or as required by law.',
                'Salted IP hash: kept for no longer than the related submission is retained.',
                'Usage statistics: kept for up to 13 months.',
              ],
            },
            'You may ask us to delete your submission at any time. If we wish to keep your details so we can contact you about future festivals, we will ask for your separate consent.',
          ],
        },
        {
          title: 'Information security',
          body: [
            'We take reasonable and customary measures to protect the information, in keeping with the Privacy Protection (Data Security) Regulations, 5777-2017. The website connection is encrypted (HTTPS); access to submissions is restricted to authorised team members according to their roles and protected by passwords; files are stored in a restricted-access database rather than at a public URL; and every field and file is validated on the server.',
            'No computer system is completely secure, so we cannot guarantee absolute protection against intrusion or unauthorised access. If a security incident affects your information, we will take steps to limit the damage, notify you and report it as required by law.',
          ],
        },
        {
          title: 'Your rights',
          body: [
            {
              list: [
                'To access the information we hold about you (section 13 of Israel’s Privacy Protection Law, 5741-1981).',
                'To ask us to correct or delete information that is inaccurate, incomplete, unclear or out of date (section 14 of the Law).',
                'To ask us to delete your entire submission or withdraw your consent, without giving a reason.',
              ],
            },
            'To make a request, contact us {contact}. To protect your information, we may ask you to verify your identity before responding. We will reply within 30 days. If you are dissatisfied with how your request was handled, you may also contact the Privacy Protection Authority.',
          ],
        },
        {
          title: 'Applicants under 18',
          body: [
            'Anyone under the age of 18 may submit a proposal only with the consent of a parent or guardian. By submitting, you confirm that you have obtained that consent. We may ask the parent or guardian to confirm it. A parent or guardian may also contact us to access or request deletion of the information.',
          ],
        },
        {
          title: 'Copyright in the materials you submit',
          body: [
            'Copyright and all other intellectual property rights in the works, descriptions and files you submit remain yours. By submitting, you grant the Festival a limited, non-exclusive, royalty-free licence to store, copy and make the materials available to the festival team solely for the purpose of reviewing your proposal.',
            'If your proposal is selected, we will use the materials to promote the festival (for example, on the website and social media) only in coordination with you, with your approval and with credit to you as the creator(s). This permission ends when the materials are deleted, except for publications you have already approved.',
            'By submitting, you confirm that you own the materials or have permission to submit them, and that anyone shown in them has agreed to their use. You are responsible for the content of the materials and for ensuring that you have the necessary rights.',
          ],
        },
        {
          title: 'Cookies, browser storage and statistics',
          body: [
            'This website does not use cookies or third-party tracking or advertising tools.',
            {
              list: [
                '**Form draft:** the text you enter in the form (files are not included) is saved only in your browser (localStorage), so it will not be lost if you close the page. The draft is not sent to us until you submit the form, and it is deleted after a successful submission. You can delete it at any time by clearing this website’s data in your browser.',
                '**Usage statistics:** our own statistics system records page views, device type, city or country (based on the content delivery network), the website that referred you and the step of the form you reached. It uses a random identifier stored only in your browser tab (sessionStorage), which is deleted when you close the tab. It does not store IP addresses. The data is retained for up to 13 months.',
                'Visitors who have enabled “Do Not Track” or “Global Privacy Control” in their browser are not counted.',
              ],
            },
          ],
        },
        {
          title: 'Links to other websites',
          body: [
            'This website includes links to third-party websites and services, such as Instagram. Submissions may also include links to portfolios and file-hosting services. These third parties operate under their own terms of use and privacy policies. We do not control them and are not responsible for their content or how they handle information.',
          ],
        },
        {
          title: 'Changes to this policy',
          body: [
            'We may update this policy from time to time, for example when we add a service provider. The updated version will be published on this page with its revision date, and any significant change will be clearly highlighted on the website. We will not use information already provided to us for a new purpose without first obtaining your consent.',
          ],
        },
        {
          title: 'Governing law and jurisdiction',
          body: ['The laws of the State of Israel govern this policy and your use of the website. The courts with jurisdiction in Jerusalem have exclusive jurisdiction over any matter relating to this policy or the website.'],
        },
      ] as LegalSection[],
    },
    accessibility: {
      title: 'Accessibility Statement',
      updated: 'Statement date:',
      sections: [
        {
          title: 'Our commitment',
          body: [
            'Medorot Festival aims to make information about the festival and the proposal submission process accessible to everyone. We have worked to make this website accessible in accordance with the Equal Rights for Persons with Disabilities (Service Accessibility Adjustments) Regulations, 5773-2013, including Regulation 35, and Israeli Standard IS 5568, which is based on the WCAG 2.0 guidelines, Level AA.',
          ],
        },
        {
          title: 'What we have done',
          body: [
            {
              list: [
                'The site can be navigated entirely by keyboard, with a clear focus indicator and a “Skip to content” link.',
                'Headings and page regions are properly structured and labelled. Screen readers announce changes as users move between site sections and form steps.',
                'Venue photos have alternative text, while decorative images are hidden from screen readers.',
                'Every form field has a label. Error messages are shown in the language of the page and linked to the relevant field, and focus moves automatically to the first field that needs attention.',
                'The site uses high-contrast colours and adapts to phones, tablets and computers.',
                'The site respects the operating system’s “Reduce Motion” setting: animations stop, and all content remains accessible without them.',
                'The sculpture on the home page is a decorative element that changes form on its own. It stops moving when “Reduce Motion” is enabled and does not obscure content. Visitors can click its parts to swap them, but this interaction is not necessary to use the site.',
              ],
            },
          ],
        },
        {
          title: 'Known limitations',
          body: [
            {
              list: [
                'Venue photos currently have only partial written descriptions. We are happy to describe any space in more detail on request.',
                'Content on external websites linked from our site, such as Instagram, is outside our control.',
              ],
            },
            'We continue to test and improve the website. If any part of the site, including the application form, is not accessible to you, please contact us. We will help you access the information or submit your proposal another way.',
          ],
        },
        {
          title: 'Physical accessibility at the festival venue',
          body: [
            'The festival will take place at the Kol HaNeshama Congregation, {address}, in the Baka neighbourhood.',
            {
              list: [
                '**Entrance:** step-free and accessible.',
                '**Main Synagogue Hall:** wheelchair accessible.',
                '**Gallery 1:** accessible by lift.',
                '**Gallery 2:** not accessible.',
                '**Patio:** accessible via a step-free route.',
                '**Lift:** serves Gallery 1 only.',
                '**Toilets:** accessible toilets are available.',
                '**Seating:** spaces are available for audience members who use wheelchairs.',
                '**Parking:** there is no designated accessible parking nearby.',
                '**Hearing:** no assistive listening system or induction loop is available.',
                '**Assistance dogs** are welcome.',
              ],
            },
            '**Known accessibility limitations at the venue:**',
            {
              list: [
                'Gallery 2 is not accessible.',
                'The lift does not serve Gallery 2.',
                'There is no designated accessible parking nearby.',
                'There is no induction loop or other assistive listening system.',
              ],
            },
            'We are happy to help you plan your visit. Please contact the accessibility coordinator.',
          ],
        },
        {
          title: 'Accessibility coordinator and reporting a problem',
          body: [
            'Have you encountered an accessibility issue or have a suggestion for improvement? Please contact the festival’s accessibility coordinator, {coordinator}, {contact}. To help us respond promptly, tell us which page is affected, describe the issue and let us know which browser or assistive technology you were using.',
            'We will reply within five working days.',
          ],
        },
      ] as LegalSection[],
    },
  },

  concepts: {
    privacyTitle: 'Privacy policy',
    privacyText: '[The draft privacy policy will be added here once the team approves it. The final wording will be approved before submissions open.]',
  },

  admin: adminEn,
}

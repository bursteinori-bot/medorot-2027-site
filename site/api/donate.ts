// Festival support through Kol HaNeshama's iCredit account, with the amount already filled in, shown inside the site.
//
//   POST /api/donate                 {tier?, amount?, lang} -> {id, url}  an iCredit payment page for exactly that
//                                    amount (GetUrl). The site shows it in an iframe on the support page.
//   POST /api/donate?ipn=1           iCredit's server notification after a payment. Answered at once (iCredit waits
//                                    only 1.25 s); the payment is confirmed with Verify afterwards (_lib/donations.ts).
//   GET  /api/donate?return=paid|failed&id=..   where iCredit sends the visitor afterwards (inside the iframe): takes the
//                                    whole window back to the support page with a thank-you (or "not completed") message.
//   GET  /api/donate                 -> {raised, backers, tiers}  confirmed payments, for the progress bar.
//
// Environment (Vercel): ICREDIT_GROUP_TOKEN = the GroupPrivateToken of the payment page in Kol HaNeshama's iCredit
// dashboard (דפי תשלום -> רשימת דפי תשלום -> ערוך -> הגדרות הדף -> מזהה דף תשלום). ICREDIT_TEST=true = iCredit's test
// system. SITE_URL = the site's address. Without the token POST answers 503 {code:'notConfigured'} and the page shows
// Kol HaNeshama's existing donation page instead (its "תרומה עבור" field pre-filled; the amount typed by the visitor).
// Every step is logged as one JSON line ({"scope":"donate",...}) in the Vercel logs; the admin has a payments log.
import { z } from 'zod'
import { CAMPAIGN, DONATION_COMMENT, type Reward } from '../src/content.js'
import { icredit, icreditToken, log, verifyPending } from './_lib/donations.js'
import { configured, fail, ipHash, isUuid, json, sql } from './_lib/server.js'

const site = (req: Request) => (process.env.SITE_URL?.trim() || new URL(req.url).origin).replace(/\/$/, '')

const MIN_AMOUNT = 10
const MAX_AMOUNT = 100_000
const body = z.object({
  tier: z.string().max(60).optional(),
  amount: z.number().int().min(MIN_AMOUNT).max(MAX_AMOUNT).optional(),
  lang: z.enum(['he', 'en']).default('he'),
})

// the support levels as published in the CMS (the seed until something is published)
async function rewards(): Promise<{ list: Reward[]; custom: boolean }> {
  try {
    const [row] = await sql()`select content -> 'campaign' as c from site_content_versions where status = 'published' limit 1`
    const c = row?.c as Partial<typeof CAMPAIGN> | undefined
    if (c?.rewards?.length) return { list: c.rewards, custom: c.customAmount ?? true }
  } catch (e) {
    log('levels_read_failed', { message: (e as Error).message }, 'error')
  }
  return { list: CAMPAIGN.rewards, custom: CAMPAIGN.customAmount }
}

async function create(req: Request) {
  if (!configured() || !icreditToken()) {
    log('not_configured', { db: configured(), token: !!icreditToken() })
    return fail(503, 'התשלום המקוון עוד לא מחובר.', undefined, { code: 'notConfigured' })
  }
  const d = body.safeParse(await req.json().catch(() => null))
  if (!d.success) return fail(400, 'סכום לא תקין.', undefined, { code: 'badAmount' })
  const { list, custom } = await rewards()
  const tier = d.data.tier ? list.find((r) => r.id === d.data.tier) : undefined
  if (d.data.tier && !tier) return fail(400, 'מדרגת התמיכה לא נמצאה.', undefined, { code: 'badTier' })
  if (!tier && (!custom || !d.data.amount)) return fail(400, 'סכום לא תקין.', undefined, { code: 'badAmount' })
  const amount = tier ? tier.amount : d.data.amount!

  // a light brake on scripted abuse: at most 20 payment pages per sender per hour
  const sender = ipHash(req)
  const [{ n }] = await sql()`select count(*)::int as n from donations where created_at > now() - interval '1 hour' and sender = ${sender}`
  if (n >= 20) {
    log('rate_limited', { sender: sender.slice(0, 8) })
    return fail(429, 'יותר מדי ניסיונות. נסו שוב בעוד שעה.', undefined, { code: 'rateLimited' })
  }

  const [row] = await sql()`insert into donations (tier, amount, lang, sender) values (${tier?.id ?? null}, ${amount}, ${d.data.lang}, ${sender}) returning id`
  const id = row.id as string
  const base = site(req)
  const back = (r: string) => `${base}/api/donate?return=${r}&id=${id}&lang=${d.data.lang}`
  // what the payment is for, as it reaches Kol HaNeshama's accounting (always Hebrew)
  const forWhat = tier ? `${DONATION_COMMENT} · ${tier.title} (${amount} ₪)` : `${DONATION_COMMENT} (${amount} ₪)`
  const r = await icredit<{ Status?: number; URL?: string; PrivateSaleToken?: string; DebugMessage?: string }>('GetUrl', {
    GroupPrivateToken: icreditToken(),
    Items: [{ UnitPrice: amount, Quantity: 1, Description: forWhat }],
    Comments: forWhat,
    RedirectURL: back('paid'),
    FailRedirectURL: back('failed'),
    IPNURL: `${base}/api/donate?ipn=1`,
    IPNMethod: 1,
    Custom1: id,
    Custom2: tier?.id ?? 'custom',
    MaxPayments: 1,
    DocumentLanguage: d.data.lang,
  })
  if (!r.data?.URL || (r.data.Status !== undefined && r.data.Status !== 0)) {
    log('geturl_failed', { id, amount, tier: tier?.id, httpStatus: r.status, status: r.data?.Status, debug: r.data?.DebugMessage, ms: r.ms }, 'error')
    await sql()`delete from donations where id = ${id}`
    return fail(502, 'עמוד התשלום לא נפתח. נסו שוב.', undefined, { code: 'providerError' })
  }
  await sql()`update donations set sale_token = ${r.data.PrivateSaleToken ?? null} where id = ${id}`
  log('payment_page_created', { id, amount, tier: tier?.id ?? 'custom', lang: d.data.lang, ms: r.ms })
  return json({ id, url: r.data.URL })
}

// iCredit posts the notification as a form (or JSON, or only ?SaleId= in GET mode); names are matched case-insensitively
async function readIpn(req: Request): Promise<Record<string, string>> {
  const out: Record<string, string> = {}
  const add = (k: string, v: unknown) => (typeof v === 'string' || typeof v === 'number' ? (out[k.toLowerCase()] = String(v)) : undefined)
  new URL(req.url).searchParams.forEach((v, k) => add(k, v))
  const text = await req.text().catch(() => '')
  if (text.trim().startsWith('{')) {
    try {
      for (const [k, v] of Object.entries(JSON.parse(text))) add(k, v)
    } catch { /* not JSON */ }
  } else new URLSearchParams(text).forEach((v, k) => add(k, v))
  return out
}
// what is kept from a notification: identifiers and amounts only, nothing card-like or personal
const SAFE = /^(saleid|transactionamount|transactiontoken|custom\d|customertransactionid|paymenttype|numberofpayments|currency|transactiontype|documentnum|documenturl)$/

async function ipn(req: Request) {
  const ok = () => new Response('OK', { status: 200 })
  const v = await readIpn(req)
  const id = v.custom1
  const saleId = v.saleid
  log('ipn_received', { id, saleId, amount: v.transactionamount })
  if (!configured()) return ok()
  if (!saleId) {
    log('ipn_without_sale_id', { keys: Object.keys(v) }, 'error')
    return ok()
  }
  const kept = JSON.stringify(Object.fromEntries(Object.entries(v).filter(([k]) => SAFE.test(k))))
  // the same sale may be notified more than once: only the first notification of a pending payment counts
  const rows = isUuid(id ?? null)
    ? await sql()`update donations set status = 'notified', sale_id = ${saleId}, ipn = ${kept}::jsonb where id = ${id} and status = 'pending' returning id`
    : []
  if (!rows.length) log('ipn_ignored', { id, saleId, reason: isUuid(id ?? null) ? 'already handled or unknown' : 'no Custom1' })
  return ok()
}

// the visitor lands here inside the iframe after paying (or failing): bring the whole window back to the support page
async function returned(url: URL) {
  const result = url.searchParams.get('return') === 'paid' ? 'paid' : 'failed'
  const id = url.searchParams.get('id')
  const en = url.searchParams.get('lang') === 'en'
  log('visitor_returned', { id, result })
  if (result === 'paid' && isUuid(id) && configured()) await verifyPending({ id }).catch((e) => log('verify_failed', { id, message: (e as Error).message }, 'error'))
  const target = `/support?${en ? 'lang=en&' : ''}${result === 'paid' ? 'paid=1' : 'payment=failed'}`
  const html = `<!doctype html><meta charset="utf-8"><title>…</title><script>(window.top||window).location.replace(${JSON.stringify(target)})</script><a href="${target}" target="_top">${en ? 'Back to the site' : 'חזרה לאתר'}</a>`
  return new Response(html, { status: 200, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } })
}

export async function GET(req: Request) {
  const url = new URL(req.url)
  if (url.searchParams.has('return')) return returned(url)
  if (!configured()) return json({ raised: 0, backers: 0, tiers: {} })
  try {
    await verifyPending({ limit: 5 }).catch((e) => log('verify_failed', { message: (e as Error).message }, 'error'))
    const rows = await sql()`select tier, coalesce(sum(paid_amount), 0)::float as raised, count(*)::int as backers from donations where status = 'paid' group by tier`
    const tiers: Record<string, number> = {}
    for (const r of rows) if (r.tier) tiers[r.tier] = r.backers
    const raised = rows.reduce((a, r) => a + r.raised, 0)
    const backers = rows.reduce((a, r) => a + r.backers, 0)
    return json({ raised: Math.round(raised), backers, tiers }, 200, { 'cache-control': 'public, s-maxage=20, stale-while-revalidate=120' })
  } catch (e) {
    // before the table exists (migration 003 not run yet) the page simply shows the team's own numbers
    log('totals_failed', { message: (e as Error).message }, 'error')
    return json({ raised: 0, backers: 0, tiers: {} })
  }
}

export async function POST(req: Request) {
  const isIpn = new URL(req.url).searchParams.has('ipn')
  try {
    return isIpn ? await ipn(req) : await create(req)
  } catch (e) {
    log(isIpn ? 'ipn_error' : 'create_error', { message: (e as Error).message }, 'error')
    // a failed IPN answers 500 so iCredit sends it again
    return fail(500, 'משהו השתבש. נסו שוב.', undefined, { code: 'serverError' })
  }
}

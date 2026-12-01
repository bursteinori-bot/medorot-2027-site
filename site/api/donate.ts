// Festival support through Kol HaNeshama's iCredit (Rivhit) account, with the amount already filled in.
//
//   POST /api/donate            {tier?, amount?, lang}  -> {url}  a payment page for exactly that amount (iCredit GetUrl)
//   POST /api/donate?ipn=1      iCredit's server-to-server notification (IPN) after a payment; confirmed with Verify
//   GET  /api/donate                                    -> {raised, backers}  confirmed payments, for the progress bar
//
// Environment (Vercel): ICREDIT_GROUP_TOKEN = the payment page's GroupPrivateToken from Kol HaNeshama's iCredit
// dashboard (דפי תשלום -> רשימת דפי תשלום -> ערוך). ICREDIT_TEST=true uses iCredit's test system. SITE_URL = the site's
// address, for the return and notification links. Without the token POST answers 503 {code:'notConfigured'} and the page
// falls back to the plain donation page (amount typed by the visitor).
// Only payments that iCredit itself confirms are counted; nothing about the card is stored.
import { z } from 'zod'
import { CAMPAIGN, DONATION_COMMENT, type Reward } from '../src/content.js'
import { configured, fail, ipHash, isUuid, json, sql } from './_lib/server.js'

const env = (k: string) => process.env[k]?.trim() || undefined
const icredit = () => `https://${env('ICREDIT_TEST') === 'true' ? 'testicredit' : 'icredit'}.rivhit.co.il/API/PaymentPageRequest.svc`
const token = () => env('ICREDIT_GROUP_TOKEN')
const site = (req: Request) => (env('SITE_URL') ?? new URL(req.url).origin).replace(/\/$/, '')

export const MIN_AMOUNT = 10
export const MAX_AMOUNT = 100_000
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
    console.error('donate: reading the published levels failed', e)
  }
  return { list: CAMPAIGN.rewards, custom: CAMPAIGN.customAmount }
}

async function create(req: Request) {
  if (!configured() || !token()) return fail(503, 'התשלום המקוון עוד לא מחובר.', undefined, { code: 'notConfigured' })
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
  if (n >= 20) return fail(429, 'יותר מדי ניסיונות. נסו שוב בעוד שעה.', undefined, { code: 'rateLimited' })

  const [row] = await sql()`insert into donations (tier, amount, lang, sender) values (${tier?.id ?? null}, ${amount}, ${d.data.lang}, ${sender}) returning id`
  const id = row.id as string
  const base = site(req)
  const back = `${base}/support${d.data.lang === 'en' ? '?lang=en&' : '?'}`
  const description = tier ? `${DONATION_COMMENT} · ${tier.title}` : DONATION_COMMENT
  const r = await fetch(`${icredit()}/GetUrl`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      GroupPrivateToken: token(),
      Items: [{ UnitPrice: amount, Quantity: 1, Description: description }],
      RedirectURL: `${back}paid=${id}`,
      FailRedirectURL: `${back}payment=failed`,
      IPNURL: `${base}/api/donate?ipn=1`,
      Comments: DONATION_COMMENT,
      Custom1: id,
      Custom2: tier?.id ?? 'custom',
      MaxPayments: 1,
    }),
  }).catch((e: Error) => e)
  const out = r instanceof Error ? null : await r.json().catch(() => null)
  if (!out?.URL) {
    console.error('donate: GetUrl failed', r instanceof Error ? r.message : r.status, out)
    await sql()`delete from donations where id = ${id}`
    return fail(502, 'עמוד התשלום לא נפתח. נסו שוב.', undefined, { code: 'providerError' })
  }
  await sql()`update donations set sale_token = ${out.PrivateSaleToken ?? null} where id = ${id}`
  return json({ url: out.URL })
}

// iCredit posts the notification as a form (or sends it as query values); field names are matched case-insensitively
async function readIpn(req: Request): Promise<Record<string, string>> {
  const out: Record<string, string> = {}
  const add = (k: string, v: unknown) => typeof v === 'string' || typeof v === 'number' ? (out[k.toLowerCase()] = String(v)) : undefined
  new URL(req.url).searchParams.forEach((v, k) => add(k, v))
  const text = await req.text().catch(() => '')
  if (text.trim().startsWith('{')) {
    try {
      for (const [k, v] of Object.entries(JSON.parse(text))) add(k, v)
    } catch { /* not JSON */ }
  } else new URLSearchParams(text).forEach((v, k) => add(k, v))
  return out
}
// keep the notification for the record, without anything card-like
const SAFE = /^(saleid|transactionamount|transactiontoken|custom\d|customertransactionid|paymenttype|numberofpayments|currency|transactiontype|customername|customerfirstname|customerlastname)$/

async function ipn(req: Request) {
  const ok = () => new Response('OK', { status: 200 }) // iCredit expects 200; failures are logged, never retried by status
  if (!configured() || !token()) return ok()
  const v = await readIpn(req)
  const id = v.custom1
  const saleId = v.saleid
  if (!isUuid(id ?? null) || !saleId) {
    console.error('donate ipn: missing Custom1/SaleId', Object.keys(v))
    return ok()
  }
  const [row] = await sql()`select amount, status from donations where id = ${id}`
  if (!row) return ok()
  if (row.status === 'paid') return ok()
  // the notification is only trusted after iCredit confirms it for this exact sale and amount
  const r = await fetch(`${icredit()}/Verify`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ GroupPrivateToken: token(), SaleId: saleId, TotalAmount: Number(row.amount) }),
  }).catch((e: Error) => e)
  const verified = r instanceof Error ? null : await r.json().catch(() => null)
  if (String(verified?.Status ?? '').toUpperCase() !== 'VERIFIED') {
    console.error('donate ipn: not verified', saleId, r instanceof Error ? r.message : verified)
    return ok()
  }
  const kept = Object.fromEntries(Object.entries(v).filter(([k]) => SAFE.test(k)))
  const paid = Number(v.transactionamount) > 0 ? Number(v.transactionamount) : Number(row.amount)
  await sql()`update donations set status = 'paid', sale_id = ${saleId}, paid_amount = ${paid}, paid_at = now(), ipn = coalesce(ipn, '{}'::jsonb) || ${JSON.stringify(kept)}::jsonb
              where id = ${id} and status <> 'paid'`
  return ok()
}

export async function GET() {
  if (!configured()) return json({ raised: 0, backers: 0, tiers: {}, live: false })
  try {
    const rows = await sql()`select tier, coalesce(sum(paid_amount), 0)::float as raised, count(*)::int as backers from donations where status = 'paid' group by tier`
    const tiers: Record<string, number> = {}
    for (const r of rows) if (r.tier) tiers[r.tier] = r.backers
    const raised = rows.reduce((a, r) => a + r.raised, 0)
    const backers = rows.reduce((a, r) => a + r.backers, 0)
    return json({ raised: Math.round(raised), backers, tiers, live: !!token() }, 200, { 'cache-control': 'public, s-maxage=20, stale-while-revalidate=120' })
  } catch (e) {
    // before the table exists (migration 003 not run yet) the page simply shows the team's own numbers
    console.error('donate: totals failed', e)
    return json({ raised: 0, backers: 0, tiers: {}, live: false })
  }
}

export async function POST(req: Request) {
  try {
    return new URL(req.url).searchParams.has('ipn') ? await ipn(req) : await create(req)
  } catch (e) {
    console.error('donate', e)
    return fail(500, 'משהו השתבש. נסו שוב.', undefined, { code: 'serverError' })
  }
}

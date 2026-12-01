// Festival support payments through Kol HaNeshama's iCredit (Rivhit) account. Shared by api/donate.ts (the public
// side) and api/admin.ts (the payments log). Field names follow iCredit's API reference (rivhit-api.readme.io):
// GetUrl, IPN (SaleId, TransactionAmount, Custom1..9) and Verify ({GroupPrivateToken, SaleId, TotalAmount} -> Status "VERIFIED").
import { sql } from './server.js'

const env = (k: string) => process.env[k]?.trim() || undefined
export const icreditToken = () => env('ICREDIT_GROUP_TOKEN')
export const icreditApi = () => `https://${env('ICREDIT_TEST') === 'true' ? 'testicredit' : 'icredit'}.rivhit.co.il/API/PaymentPageRequest.svc`

/** One line per step, as JSON, so the Vercel logs can be searched by `"scope":"donate"`. Never includes the token or card data. */
export function log(event: string, data: Record<string, unknown> = {}, level: 'info' | 'error' = 'info') {
  const line = JSON.stringify({ scope: 'donate', event, ...data })
  if (level === 'error') console.error(line)
  else console.log(line)
}

export async function icredit<T = Record<string, unknown>>(method: string, body: Record<string, unknown>): Promise<{ ok: boolean; status: number; data: T | null; ms: number }> {
  const t0 = Date.now()
  try {
    const r = await fetch(`${icreditApi()}/${method}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(15_000) })
    const data = (await r.json().catch(() => null)) as T | null
    return { ok: r.ok, status: r.status, data, ms: Date.now() - t0 }
  } catch (e) {
    log('icredit_network_error', { method, message: (e as Error).message, ms: Date.now() - t0 }, 'error')
    return { ok: false, status: 0, data: null, ms: Date.now() - t0 }
  }
}

/**
 * Confirms notified payments with iCredit's Verify call and marks them paid (or rejected). iCredit gives an IPN only
 * 1.25 s to be answered, so the IPN itself just records the notification and this runs afterwards: when the visitor
 * comes back from the payment page, when the page loads the totals, and when the team opens the payments log.
 */
export async function verifyPending(opts: { id?: string; limit?: number } = {}) {
  const token = icreditToken()
  if (!token) return
  const rows = opts.id
    ? await sql()`select id, sale_id, amount, ipn from donations where id = ${opts.id} and status = 'notified'`
    : await sql()`select id, sale_id, amount, ipn from donations where status = 'notified' order by created_at limit ${opts.limit ?? 5}`
  for (const row of rows) {
    const r = await icredit<{ Status?: string }>('Verify', { GroupPrivateToken: token, SaleId: row.sale_id, TotalAmount: Number(row.amount) })
    if (!r.data) continue // network trouble: try again next time
    const status = String(r.data.Status ?? '').toUpperCase()
    if (status === 'VERIFIED') {
      const reported = Number((row.ipn as Record<string, string> | null)?.transactionamount)
      const paid = reported > 0 ? reported : Number(row.amount)
      await sql()`update donations set status = 'paid', paid_amount = ${paid}, paid_at = now() where id = ${row.id} and status = 'notified'`
      log('verified', { id: row.id, saleId: row.sale_id, amount: paid, ms: r.ms })
    } else {
      await sql()`update donations set status = 'rejected' where id = ${row.id} and status = 'notified'`
      log('verify_rejected', { id: row.id, saleId: row.sale_id, answer: r.data, ms: r.ms }, 'error')
    }
  }
}

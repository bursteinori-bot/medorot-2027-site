import { useEffect, useState } from 'react'
import { useContent } from '../cms/content'
import { apiGet, useAdmin } from './api'
import { Card, Notice, PageTitle, Spinner } from './ui'

// "יומן תשלומים": the crowdfunding page's payments (api/donate.ts, table `donations`). Opening this page also confirms
// any notified payments with iCredit, so the list (and the site's progress bar) are current.
type Row = { id: string; created_at: string; tier: string | null; amount: number; status: 'pending' | 'notified' | 'paid' | 'rejected'; sale_id: string | null; paid_amount: number | null; paid_at: string | null }
type Data = { configured: boolean; rows: Row[]; totals: { paid: number; count: number; opened: number }; missingTable?: boolean }

const COLOR: Record<Row['status'], string> = { pending: 'bg-black/10', notified: 'bg-[#fee801]', paid: 'bg-[#1f7a3d] text-white', rejected: 'bg-[#b3261e] text-white' }

export default function Donations() {
  const { t: all, fmt, errText, lang } = useAdmin()
  const t = all.donations
  const { campaign } = useContent()
  const [data, setData] = useState<Data | null>(null)
  const [err, setErr] = useState('')
  useEffect(() => {
    apiGet<Data>('donations').then(setData).catch((e) => setErr(errText(e)))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const num = (n: number) => n.toLocaleString(lang === 'en' ? 'en-US' : 'he-IL')
  const level = (id: string | null) => (id ? (campaign.rewards.find((r) => r.id === id)?.title ?? id) : t.custom)

  if (err) return <Notice kind="error">{err}</Notice>
  if (!data) return <Spinner />
  return (
    <div className="max-w-5xl space-y-6">
      <PageTitle>{t.title}</PageTitle>
      <p className="text-black/70">{t.intro}</p>
      {!data.configured && <Notice>{t.notConfigured}</Notice>}
      <div className="grid sm:grid-cols-3 gap-4">
        <Card><p className="text-sm text-black/60">{t.paidTotal}</p><p className="text-3xl font-bold tabular-nums">₪{num(data.totals.paid)}</p></Card>
        <Card><p className="text-sm text-black/60">{t.paidCount}</p><p className="text-3xl font-bold tabular-nums">{num(data.totals.count)}</p></Card>
        <Card><p className="text-sm text-black/60">{t.opened}</p><p className="text-3xl font-bold tabular-nums">{num(data.totals.opened)}</p></Card>
      </div>
      <Card className="overflow-x-auto">
        {data.rows.length === 0 ? (
          <p className="text-black/60">{t.empty}</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-start border-b border-black/15">
                {[t.when, t.level, t.amount, t.status, t.saleId].map((h) => <th key={h} className="text-start font-bold py-2 pe-4">{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {data.rows.map((r) => (
                <tr key={r.id} className="border-b border-black/10">
                  <td className="py-2 pe-4 whitespace-nowrap tabular-nums">{fmt(r.paid_at ?? r.created_at)}</td>
                  <td className="py-2 pe-4">{level(r.tier)}</td>
                  <td className="py-2 pe-4 tabular-nums">₪{num(r.paid_amount ?? r.amount)}</td>
                  <td className="py-2 pe-4"><span className={`px-2 py-0.5 rounded font-bold whitespace-nowrap ${COLOR[r.status]}`}>{t.statuses[r.status]}</span></td>
                  <td className="py-2 pe-4 font-mono text-xs" dir="ltr">{r.sale_id ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  )
}

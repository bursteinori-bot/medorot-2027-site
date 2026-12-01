import { useEffect, useRef, useState } from 'react'
import { track } from '../analytics'
import { useContent } from '../cms/content'
import { DONATION_COMMENT, type Reward } from '../content'
import { useLang, useT } from '../i18n/lang'
import { donationPage } from './Donation'

// The support page as a crowdfunding page (Headstart-style): how much was raised toward the goal, what is still
// missing, supporters, days left, then the support levels with their rewards. Choosing a level asks the server
// (api/donate.ts) for an iCredit payment page with that amount already filled in, and sends the visitor there.
// The bar counts payments iCredit has confirmed (GET /api/donate) plus what the team typed in by hand in the admin.
// If the payment connection isn't set up yet, the visitor gets the plain donation page and is told which amount to type.

const DAY = 86_400_000
const MIN = 10
// whole days left, counting the campaign's last day (yyyy-mm-dd) as a full day; null = no valid end date
function daysLeft(endDate: string | null): number | null {
  if (!endDate || !/^\d{4}-\d{2}-\d{2}$/.test(endDate)) return null
  const end = new Date(`${endDate}T23:59:59`)
  if (Number.isNaN(end.getTime())) return null
  return Math.ceil((end.getTime() - Date.now()) / DAY)
}

type Totals = { raised: number; backers: number; tiers: Record<string, number> }
const ZERO: Totals = { raised: 0, backers: 0, tiers: {} }

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div className="min-w-0">
      <p className="text-3xl md:text-4xl font-black tabular-nums leading-none whitespace-nowrap">{value}</p>
      <p className="mt-1.5 text-base md:text-lg leading-snug">{label}</p>
    </div>
  )
}

export function SupportCampaign() {
  const { campaign: C, settings: S, support: SUPPORT } = useContent()
  const { lang } = useLang()
  const t = useT().support
  const num = (n: number) => n.toLocaleString(lang === 'en' ? 'en-US' : 'he-IL')
  const [online, setOnline] = useState<Totals>(ZERO)
  const [busy, setBusy] = useState<string | null>(null) // tier id (or 'custom') being sent to payment
  // the payment step, shown inside the page: iCredit's page with the amount filled in (prefilled), or, until the payment
  // connection is set up, Kol HaNeshama's existing donation page with "תרומה עבור" filled in and the amount to type
  const [checkout, setCheckout] = useState<{ amount: number; title: string; url: string; prefilled: boolean } | null>(null)
  const [custom, setCustom] = useState('')
  const [returned] = useState(() => {
    const q = new URLSearchParams(window.location.search)
    return q.has('paid') ? 'paid' : q.get('payment') === 'failed' ? 'failed' : null
  })
  const live = S.paymentsEnabled && !!S.donationUrl

  useEffect(() => {
    let alive = true
    fetch('/api/donate', { headers: { accept: 'application/json' } })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => alive && d && typeof d.raised === 'number' && setOnline({ raised: d.raised, backers: d.backers ?? 0, tiers: d.tiers ?? {} }))
      .catch(() => {}) // no backend: the team's own numbers only
    return () => {
      alive = false
    }
  }, [])
  // back from iCredit: show the result where the visitor is looking, and drop it from the address so a reload doesn't repeat it
  const banner = useRef<HTMLDivElement>(null)
  const checkoutBox = useRef<HTMLElement>(null)
  useEffect(() => {
    if (!returned) return
    track('donation_return', { result: returned })
    banner.current?.scrollIntoView({ block: 'center' })
    const u = new URL(window.location.href)
    u.searchParams.delete('paid')
    u.searchParams.delete('payment')
    window.history.replaceState(window.history.state, '', u)
  }, [returned])
  useEffect(() => {
    if (!checkout) return
    checkoutBox.current?.scrollIntoView({ block: 'start', behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
    checkoutBox.current?.focus({ preventScroll: true })
  }, [checkout])

  const raised = online.raised + (C.raised || 0)
  const backers = online.backers + (C.backers || 0)
  const goal = typeof C.goal === 'number' && C.goal > 0 ? C.goal : null
  const pct = goal ? Math.floor((raised / goal) * 100) : 0
  const left = daysLeft(C.endDate)

  // the existing donation page, with its "תרומה עבור" field (English page: "Purpose") naming the level and amount
  const plainPage = (amount: number, title: string) => {
    const u = new URL(donationPage(lang, S.donationUrl)!)
    if (lang === 'en') u.searchParams.set('Custom3', `Support for Medorot Festival 2027 · ${title} (₪${amount})`)
    else u.searchParams.set('Comments', `${DONATION_COMMENT} · ${title} (${amount} ₪)`)
    return u.toString()
  }
  const pay = async (key: string, amount: number, tier?: Reward) => {
    if (!live || busy) return
    setBusy(key)
    const title = tier?.title ?? t.customTitle
    track('donation_click', { amount, tier: tier?.id ?? 'custom' })
    let next: typeof checkout = null
    try {
      const r = await fetch('/api/donate', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(tier ? { tier: tier.id, lang } : { amount, lang }),
      })
      const d = await r.json().catch(() => null)
      if (r.ok && d?.url) next = { amount, title, url: d.url, prefilled: true }
      else track('donation_fallback', { reason: d?.code ?? String(r.status) })
    } catch {
      track('donation_fallback', { reason: 'network' })
    }
    setCheckout(next ?? { amount, title, url: plainPage(amount, title), prefilled: false })
    setBusy(null)
  }
  const customAmount = Number(custom)
  const customOk = customAmount >= MIN

  return (
    <div className="mt-10 space-y-10">
      {returned && (
        <div ref={banner} role="status" className={`scroll-mt-36 border-2 border-black p-5 md:p-6 ${returned === 'paid' ? 'bg-black text-[color:var(--paper)]' : 'bg-white'}`}>
          {returned === 'paid' ? (
            <>
              <p className="text-2xl md:text-3xl font-black">{t.thanksTitle}</p>
              <p className="mt-2 text-lg">{t.thanksText}</p>
            </>
          ) : (
            <p className="text-xl font-bold">{t.failedText}</p>
          )}
        </div>
      )}

      {goal && (
        <section aria-label={t.campaignAria} className="border-2 border-black bg-[var(--accent)] p-6 md:p-8">
          <p className="text-5xl md:text-7xl font-black tabular-nums leading-none">{t.amount(num(raised))}</p>
          <p className="mt-2 text-xl md:text-2xl">{t.raised} · {t.goalOf(num(goal))}</p>
          <div
            role="progressbar"
            aria-label={t.progressAria}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.min(pct, 100)}
            aria-valuetext={`${pct}% ${t.funded}`}
            className="mt-6 h-7 border-2 border-black bg-white"
          >
            <div className="h-full bg-black transition-[width] duration-700 motion-reduce:transition-none" style={{ width: `${Math.min(pct, 100)}%` }} />
          </div>
          {raised >= goal ? (
            <p className="mt-4 text-xl font-bold">{t.goalReached}</p>
          ) : null}
          <div className="mt-6 grid grid-cols-2 gap-x-6 gap-y-6">
            <Stat value={`${pct}%`} label={t.funded} />
            <Stat value={raised >= goal ? '0' : t.amount(num(goal - raised))} label={t.remaining} />
            <Stat value={num(backers)} label={t.backers} />
            {left !== null && (left > 1 ? <Stat value={num(left)} label={t.daysLeft} /> : left === 1 ? <Stat value="1" label={t.lastDay} /> : <Stat value="–" label={t.ended} />)}
          </div>
        </section>
      )}

      {checkout && (
        <section ref={checkoutBox} tabIndex={-1} aria-labelledby="checkout-title" className="scroll-mt-36 outline-none">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-lg">{t.checkoutLead}</p>
              <h3 id="checkout-title" className="text-3xl md:text-4xl font-black">{checkout.title} · <span className="tabular-nums">{t.amount(num(checkout.amount))}</span></h3>
            </div>
            <button type="button" onClick={() => setCheckout(null)} className="min-h-12 px-5 border-2 border-black bg-white text-lg font-bold">{t.changeLevel}</button>
          </div>
          <p className={`mt-4 text-lg ${checkout.prefilled ? '' : 'p-4 border-2 border-black bg-white font-bold'}`}>{checkout.prefilled ? t.prefilled : t.fallback(num(checkout.amount))}</p>
          {!checkout.prefilled && lang !== 'en' && t.frameLangNote && <p className="mt-2 text-base">{t.frameLangNote}</p>}
          <div className="mt-4 border-2 border-black bg-white">
            <iframe
              key={checkout.url}
              src={checkout.url}
              title={t.frameTitle}
              allow="payment"
              referrerPolicy="strict-origin-when-cross-origin"
              onLoad={() => track('donation_frame_loaded')}
              className={`block w-full border-0 bg-white ${checkout.prefilled ? 'h-[1450px] md:h-[1300px]' : lang === 'en' ? 'h-[2150px] md:h-[1950px]' : 'h-[1620px] md:h-[1520px]'}`}
            />
          </div>
          <p className="mt-4 text-base opacity-80">
            {t.trust}{' '}
            <a href={checkout.url} target="_blank" rel="noopener noreferrer" onClick={() => track('donation_click', { from: 'fallback' })} className="underline underline-offset-4">
              {t.openSeparately}
              <span className="sr-only"> {t.opensNewWindow}</span>
            </a>
          </p>
        </section>
      )}

      {!checkout && C.rewards.length > 0 && (
        <section aria-labelledby="rewards-title">
          <h3 id="rewards-title" className="text-3xl md:text-4xl font-black">{C.rewardsTitle}</h3>
          <p className="mt-2 text-lg">{live ? t.rewardsHint : SUPPORT.notLive}</p>
          <ul className="mt-5 grid gap-3 sm:grid-cols-2">
            {C.rewards.map((r) => {
              const n = online.tiers[r.id] ?? 0
              return (
                <li key={r.id} className="flex flex-col p-5 border-2 border-black bg-white">
                  <p className="text-4xl font-black tabular-nums">{t.amount(num(r.amount))}</p>
                  <h4 className="mt-1 text-2xl font-bold">{r.title}</h4>
                  {r.desc && <p className="mt-2 text-lg leading-snug">{r.desc}</p>}
                  {r.perks?.length > 0 && (
                    <ul className="mt-3 space-y-1.5 text-lg leading-snug">
                      {r.perks.map((p) => (
                        <li key={p} className="flex gap-2"><span aria-hidden className="mt-[0.6em] size-2 shrink-0 bg-black" />{p}</li>
                      ))}
                    </ul>
                  )}
                  {n > 0 && <p className="mt-3 text-base opacity-75">{t.tierBackers(num(n))}</p>}
                  <div className="mt-auto pt-5">
                    <button
                      type="button"
                      disabled={!live || !!busy}
                      onClick={() => pay(r.id, r.amount, r)}
                      className="w-full min-h-14 px-4 bg-black text-[color:var(--paper)] text-xl font-bold disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      {busy === r.id ? t.opening : t.supportFor(num(r.amount))}
                    </button>
                  </div>
                </li>
              )
            })}
            {C.customAmount && (
              <li className="flex flex-col p-5 border-2 border-dashed border-black bg-white/60">
                <h4 className="text-2xl font-bold">{t.customTitle}</h4>
                <p className="mt-2 text-lg">{t.customHint}</p>
                <label className="mt-4 flex items-center gap-2 text-2xl">
                  <span aria-hidden>₪</span>
                  <input
                    inputMode="numeric"
                    value={custom}
                    onChange={(e) => setCustom(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    aria-label={t.otherAria}
                    aria-describedby="custom-min"
                    className="w-full min-w-0 bg-[var(--field)] border-2 border-black px-3 py-2 tabular-nums"
                  />
                </label>
                <p id="custom-min" className="mt-1.5 text-base opacity-75">{t.minAmount(num(MIN))}</p>
                <div className="mt-auto pt-5">
                  <button
                    type="button"
                    disabled={!live || !!busy || !customOk}
                    onClick={() => pay('custom', customAmount)}
                    className="w-full min-h-14 px-4 bg-black text-[color:var(--paper)] text-xl font-bold disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    {busy === 'custom' ? t.opening : t.supportFor(customOk ? num(customAmount) : '…')}
                  </button>
                </div>
              </li>
            )}
          </ul>
          {live && <p className="mt-5 text-base opacity-80">{t.trust}</p>}
        </section>
      )}
    </div>
  )
}

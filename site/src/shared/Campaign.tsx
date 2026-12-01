import { motion } from 'motion/react'
import { useState } from 'react'
import { track } from '../analytics'
import { useContent } from '../cms/content'
import { useLang, useT } from '../i18n/lang'
import { Donation, DonationFrame } from './Donation'

// The support page as a crowdfunding page (Headstart-style): how much was raised against the goal, supporters, days
// left, then the support tiers, then the payment form. The payment page cannot report back, so the numbers are typed in
// by the team (admin: "תמיכה בפסטיבל"). Without a goal the progress block is hidden rather than showing an invented one.
// Choosing a tier only tells the visitor which amount to type in the form: the provider's page takes no amount from the address.

const DAY = 86_400_000
// whole days left, counting the campaign's last day (yyyy-mm-dd) as a full day; null = no valid end date
function daysLeft(endDate: string | null): number | null {
  if (!endDate || !/^\d{4}-\d{2}-\d{2}$/.test(endDate)) return null
  const end = new Date(`${endDate}T23:59:59`)
  if (Number.isNaN(end.getTime())) return null
  return Math.ceil((end.getTime() - Date.now()) / DAY)
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div className="min-w-0">
      <p className="text-3xl md:text-4xl font-black tabular-nums leading-none">{value}</p>
      <p className="mt-1.5 text-base md:text-lg">{label}</p>
    </div>
  )
}

export function SupportCampaign() {
  const { campaign: C, settings: S } = useContent()
  const { lang } = useLang()
  const t = useT().support
  const [picked, setPicked] = useState<string | null>(null)
  const live = S.paymentsEnabled && !!S.donationUrl
  const num = (n: number) => n.toLocaleString(lang === 'en' ? 'en-US' : 'he-IL')

  const hasGoal = typeof C.goal === 'number' && C.goal > 0
  const pct = hasGoal ? Math.round((C.raised / C.goal!) * 100) : 0
  const left = daysLeft(C.endDate)
  const reward = C.rewards.find((r) => r.id === picked)

  const pick = (id: string, amount: number) => {
    setPicked(id)
    track('donation_amount', { amount })
    if (live) {
      const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
      document.getElementById('donation-frame')?.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' })
    }
  }

  return (
    <div className="mt-10 space-y-10">
      {hasGoal && (
        <section aria-label={t.campaignAria} className="border-2 border-black bg-[var(--accent)] p-6 md:p-8">
          <p className="text-5xl md:text-7xl font-black tabular-nums leading-none">
            {t.amount(num(C.raised))}
            <span className="block mt-2 text-xl md:text-2xl font-normal">{t.raised} · {t.goalOf(num(C.goal!))}</span>
          </p>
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
          <div className="mt-6 grid grid-cols-3 gap-4">
            <Stat value={`${pct}%`} label={t.funded} />
            <Stat value={num(C.backers)} label={t.backers} />
            {left !== null && (left > 1 ? <Stat value={num(left)} label={t.daysLeft} /> : left === 1 ? <Stat value="1" label={t.lastDay} /> : <Stat value="–" label={t.ended} />)}
          </div>
        </section>
      )}

      {C.rewards.length > 0 && (
        <section aria-labelledby="rewards-title">
          <h3 id="rewards-title" className="text-3xl md:text-4xl font-black">{C.rewardsTitle}</h3>
          <p className="mt-2 text-lg">{t.rewardsHint}</p>
          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {C.rewards.map((r) => {
              const on = picked === r.id
              return (
                <motion.button
                  key={r.id}
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  aria-pressed={on}
                  onClick={() => pick(r.id, r.amount)}
                  className={`text-start flex flex-col gap-2 min-h-40 p-5 border-2 border-black ${on ? 'bg-black text-[color:var(--paper)]' : 'bg-white'}`}
                >
                  <span className="text-4xl font-black tabular-nums">{t.amount(num(r.amount))}</span>
                  <span className="text-xl font-bold">{r.title}</span>
                  {r.desc && <span className="text-base leading-snug">{r.desc}</span>}
                  <span className="mt-auto pt-2 text-base underline underline-offset-4">{on ? t.picked : t.pick}</span>
                </motion.button>
              )
            })}
          </div>
          {reward && (
            <p className="mt-4 text-xl font-bold" aria-live="polite">
              {t.chosenBelow(num(reward.amount))}
            </p>
          )}
        </section>
      )}

      <div id="donation-frame" className="scroll-mt-6">
        {live ? <DonationFrame /> : <Donation />}
      </div>
    </div>
  )
}

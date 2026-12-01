-- Festival support payments made from the crowdfunding page (api/donate.ts).
-- pending  = a visitor chose an amount and got an iCredit payment page (GetUrl)
-- notified = iCredit's server notification (IPN) arrived; not counted yet
-- paid     = iCredit's Verify call confirmed it: counted on the progress bar
-- rejected = Verify did not confirm it
-- No card details are ever stored here (they are entered only on iCredit's page).
create table donations (
  id                uuid primary key default gen_random_uuid(),
  created_at        timestamptz not null default now(),
  tier              text,                                  -- support level id, null = custom amount
  amount            numeric(10, 2) not null check (amount > 0),
  lang              text not null default 'he',
  sender            text,                                  -- salted IP hash, only to rate-limit (same as applications)
  status            text not null default 'pending' check (status in ('pending', 'notified', 'paid', 'rejected')),
  sale_token        text,                                  -- iCredit PrivateSaleToken from GetUrl
  sale_id           text unique,                           -- iCredit SaleId from the IPN
  paid_amount       numeric(10, 2),
  paid_at           timestamptz,
  ipn               jsonb                                  -- the notification's identifiers and amount (nothing card-like or personal)
);
create index donations_status_idx on donations (status, paid_at desc);
create index donations_sender_idx on donations (sender, created_at desc);

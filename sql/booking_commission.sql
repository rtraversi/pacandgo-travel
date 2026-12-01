-- Commission tracking on bookings, modelled on Tern:
--   commission_amount        (existing) the full commission the supplier pays on the booking
--   commission_split_pct     the agent's share of that commission, e.g. 100 on your own
--                            bookings, 75 on others. Not the supplier's commission rate.
--   commission_expected_date when the agent expects to be paid
--   commission_received_on   when it arrived (set when "Commission received" is ticked)
--
-- The agent's take-home is commission_amount * commission_split_pct / 100, worked out in
-- the app (lib/commission.ts), so it can't drift from the two numbers it comes from.
--
-- No new table, so no new Data API grants: bookings already has them.
-- Safe to run more than once.

alter table public.bookings
  add column if not exists commission_split_pct numeric(5,2) not null default 100,
  add column if not exists commission_expected_date date,
  add column if not exists commission_received_on date;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.bookings'::regclass and conname = 'bookings_commission_split_pct_check'
  ) then
    alter table public.bookings
      add constraint bookings_commission_split_pct_check
      check (commission_split_pct >= 0 and commission_split_pct <= 100);
  end if;
end $$;

-- Mini-CRM, step 1: give quotes a status so a client's Trips tab can show
-- where each one stands (Quoted → Booked), and "Mark as booked" can close it.
--
-- No new table, so no new Data API grants: quotes already has them.
-- Safe to run more than once.

alter table public.quotes
  add column if not exists status text not null default 'draft';

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.quotes'::regclass and conname = 'quotes_status_check'
  ) then
    alter table public.quotes
      add constraint quotes_status_check check (status in ('draft', 'sent', 'booked', 'lost'));
  end if;
end $$;

-- Quotes that already turned into a booking.
update public.quotes q
set status = 'booked'
where q.status = 'draft'
  and exists (select 1 from public.bookings b where b.quote_id = q.id);

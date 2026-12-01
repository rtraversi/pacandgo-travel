-- Things to Book (travelapp, trips.iurisos.com) is Rob's main source of trips.
-- The Trips page's "Check Things to Book" button copies new cruise trips across;
-- this column remembers which travelapp trip a row came from, so a trip is only
-- ever added once (and a listing Rob made by hand can be linked instead of duplicated).
--
-- No new table, so no new Data API grants: trips already has them.
-- Safe to run more than once.

alter table public.trips
  add column if not exists travelapp_trip_id integer;

create unique index if not exists trips_agent_travelapp_uidx
  on public.trips (agent_id, travelapp_trip_id)
  where travelapp_trip_id is not null;

-- Teil 10: Gruppen für alle registrierten Spieler (auch ohne «Resultate teilen»).
-- Was ein Spieler trainiert, sehen Coach und Gruppe weiterhin nur, wenn er teilt.
-- Das Skript kann mehrmals ausgeführt werden. Es setzt Teil 8 + 9 voraus.
drop policy if exists "gm_coach_all_read" on public.group_members;
drop policy if exists "gm_coach_all_insert" on public.group_members;
drop policy if exists "gm_coach_all_update" on public.group_members;
drop policy if exists "gm_coach_all_delete" on public.group_members;
create policy "gm_coach_all_read" on public.group_members for select using (exists (select 1 from public.groups g where g.id = group_members.group_id and g.coach_id = auth.uid()));
create policy "gm_coach_all_insert" on public.group_members for insert with check (exists (select 1 from public.groups g where g.id = group_members.group_id and g.coach_id = auth.uid()) and public.is_registered_player(player_id));
create policy "gm_coach_all_update" on public.group_members for update using (exists (select 1 from public.groups g where g.id = group_members.group_id and g.coach_id = auth.uid())) with check (exists (select 1 from public.groups g where g.id = group_members.group_id and g.coach_id = auth.uid()) and public.is_registered_player(player_id));
create policy "gm_coach_all_delete" on public.group_members for delete using (exists (select 1 from public.groups g where g.id = group_members.group_id and g.coach_id = auth.uid()));
grant select, insert, update, delete on public.group_members to authenticated;
grant select, insert, update, delete on public.groups to authenticated;
-- Erkennungszeichen für die Start-Seite
create or replace function public.cz_sql_version() returns int language sql stable as $fn$ select 10 $fn$;
grant execute on function public.cz_sql_version() to authenticated;

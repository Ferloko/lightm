-- Los anuncios comparten los permisos de Banners.
create or replace function public.site_setting_section(p_key text)
returns text language sql immutable set search_path = public as $$
  select case p_key
    when 'public:masthead-team' then 'masthead'
    when 'public:homepage-feature' then 'homepage-feature'
    when 'public:homepage-voices' then 'homepage-feature'
    when 'public:archive-placements' then 'homepage-feature'
    when 'public:site-menu' then 'homepage-feature'
    when 'public:magazine-editions' then 'editions'
    when 'public:page-banners' then 'banners'
    when 'public:ads' then 'banners'
    when 'public:living-guide' then 'living'
    when 'public:runway-categories' then 'runway'
    else 'team'
  end
$$;

-- Only aggregate totals. No reader identifiers or page URLs.
create table if not exists public.ad_counts (
  campaign uuid not null,
  area text not null,
  mobile boolean not null,
  impressions bigint not null default 0,
  clicks bigint not null default 0,
  primary key (campaign, area, mobile)
);
alter table public.ad_counts enable row level security;
revoke all on table public.ad_counts from anon, authenticated;
grant select on table public.ad_counts to authenticated;
drop policy if exists "Dashboard ad totals" on public.ad_counts;
create policy "Dashboard ad totals" on public.ad_counts for select to authenticated
  using (public.can_dashboard('banners', 'view'));

-- Restrict anonymous writes to one increment for a currently eligible campaign.
create or replace function public.count_ad(campaign_id uuid, placement text, small_screen boolean, clicked boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if campaign_id is null or small_screen is null or clicked is null or placement is null or
    placement not in ('home','latest','article','moda','belleza','eventos','living','review','runway','magazine')
  then return; end if;
  if not exists (
    select 1 from public.site_settings s
    cross join lateral jsonb_array_elements(s.value->'ads') ad
    where s.key = 'public:ads' and s.value->>'enabled' = 'true' and s.value->'areas' ? placement
      and ad->>'id' = campaign_id::text and ad->>'active' = 'true' and ad->'areas' ? placement
      and (not clicked or coalesce(ad->>'link','') <> '')
      and coalesce(nullif(ad->>'start','')::timestamptz, '-infinity') <= now()
      and coalesce(nullif(ad->>'end','')::timestamptz, 'infinity') > now()
  ) then return; end if;
  insert into public.ad_counts as totals (campaign, area, mobile, impressions, clicks)
    values (campaign_id, placement, small_screen, (not clicked)::int, clicked::int)
  on conflict (campaign, area, mobile) do update
    set impressions = totals.impressions + excluded.impressions, clicks = totals.clicks + excluded.clicks;
end;
$$;
revoke all on function public.count_ad(uuid,text,boolean,boolean) from public;
grant execute on function public.count_ad(uuid,text,boolean,boolean) to anon, authenticated;

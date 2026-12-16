-- Daily totals only. Readers never need direct access to the table.
create table if not exists public.audience_daily (
  day date not null default (now() at time zone 'UTC')::date,
  volume text not null,
  metric text not null,
  detail text not null,
  amount bigint not null,
  primary key(day, volume, metric, detail)
);
alter table public.audience_daily enable row level security;
revoke all on public.audience_daily from public, anon, authenticated;

create or replace function public.count_audience(p_volume text,p_metric text,p_detail text,p_amount integer)
returns void language plpgsql security definer strict set search_path = '' as $$
begin
  if p_volume <> '' and (p_volume !~ '^[0-9]{1,8}$' or not exists (
    select 1 from jsonb_array_elements(coalesce(
      (select nullif(s.value, '[]'::jsonb) from public.site_settings s where s.key = 'public:magazine-editions'),
      '[{"number":"01"},{"number":"02"}]'::jsonb
    )) item where item->>'number' = p_volume
  )) then return; end if;
  if p_volume = '' and p_metric <> 'visit' then return; end if;
  if p_metric <> 'seconds' and p_amount <> 1 then return; end if;
  if not (case p_metric
    when 'visit' then p_detail ~ '^(mobile|tablet|desktop)/(direct|internal|search|social|other)$'
    when 'page' then p_detail ~ '^[1-9][0-9]{0,3}$'
    when 'sample' then p_detail ~ '^([1-9]|1[0-2])$'
    when 'seconds' then p_detail = '' and p_amount between 1 and 30
    else p_metric in ('open','external','finish') and p_detail = ''
  end) then return; end if;
  insert into public.audience_daily as a(volume,metric,detail,amount)
  values(p_volume,p_metric,p_detail,p_amount)
  on conflict(day,volume,metric,detail) do update set amount=a.amount+excluded.amount;
end;
$$;
revoke all on function public.count_audience(text,text,text,integer) from public;
grant execute on function public.count_audience(text,text,text,integer) to anon, authenticated;

create or replace function public.audience_stats(p_days integer)
returns table(volume text, metric text, detail text, amount bigint)
language sql stable security definer set search_path = '' as $$
  select a.volume,a.metric,a.detail,sum(a.amount)::bigint
  from public.audience_daily a
  where public.can_dashboard('overview','view')
    and a.day >= (now() at time zone 'UTC')::date - (least(90,greatest(1,p_days))-1)
  group by a.volume,a.metric,a.detail
$$;
revoke all on function public.audience_stats(integer) from public, anon;
grant execute on function public.audience_stats(integer) to authenticated;

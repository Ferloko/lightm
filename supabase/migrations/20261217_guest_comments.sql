-- Guest capabilities are random UUIDs. Store only their digests, never expose them in feeds.
create table if not exists public.story_comments (
  id uuid primary key default gen_random_uuid(),
  story text not null,
  parent uuid references public.story_comments(id) on delete cascade,
  guest bytea not null,
  nickname text not null,
  message text not null,
  posted timestamptz not null default now(),
  edited boolean not null default false,
  hidden boolean not null default false,
  removed boolean not null default false,
  pinned boolean not null default false
);
create index if not exists story_comments_feed on public.story_comments(story,posted desc);
create index if not exists story_comments_guest on public.story_comments(guest,posted desc);
create table if not exists public.story_reactions (
  comment_id uuid references public.story_comments(id) on delete cascade,
  guest bytea not null,
  kind text not null check (kind in ('like','report')),
  primary key(comment_id,guest,kind)
);
create table if not exists public.story_discussion (
  story text primary key,
  mode text not null check (mode in ('open','closed','hidden'))
);
alter table public.story_comments enable row level security;
alter table public.story_reactions enable row level security;
alter table public.story_discussion enable row level security;
revoke all on public.story_comments, public.story_reactions, public.story_discussion from public,anon,authenticated;

create or replace function public.guest_discussion(p_story text, p_token uuid, p_action text default 'list',
  p_id uuid default null,p_name text default '',p_body text default '',p_limit int default 5)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
  actor bytea := sha256(uuid_send(p_token));
  staff boolean := p_action in ('moderate','hide','restore','pin','unpin','dismiss','erase','open','closed','hidden');
  target public.story_comments%rowtype;
  state text;
  result jsonb;
  signature text;
begin
  if p_token is null or p_story is null or p_action is null then raise exception 'Solicitud incompleta.'; end if;
  if staff then
    if not coalesce(public.can_dashboard('comments',case when p_action='moderate' then 'view' else 'edit' end),false)
    then raise exception 'Acceso restringido.'; end if;
  end if;
  if p_story <> 'legacy:vestirse-de-futuro' and not exists (
    select 1 from public.articles a where a.id::text=p_story and (staff or (a.status='published' and a.is_visible))
  ) then raise exception 'Artículo no disponible.'; end if;
  if p_action <> 'list' and p_action <> 'moderate' then
    perform pg_advisory_xact_lock(hashtextextended(p_story,0));
  end if;
  if staff and p_action in ('open','closed','hidden') then
    insert into public.story_discussion values(p_story,p_action)
    on conflict(story) do update set mode=excluded.mode;
  end if;
  state := coalesce((select mode from public.story_discussion where story=p_story),'open');
  if not staff and state='hidden' then return jsonb_build_object('mode',state,'items','[]'::jsonb,'total',0,'more',false); end if;
  if state='closed' and p_action in ('post','edit','like','unlike') then raise exception 'Los comentarios están cerrados.'; end if;
  if p_id is not null then
    select * into target from public.story_comments c where c.id=p_id and c.story=p_story;
    if not found or target.removed or (not staff and (target.hidden or exists(
      select 1 from public.story_comments where id=target.parent and hidden
    ))) then raise exception 'Comentario no disponible.'; end if;
  elsif p_action in ('edit','delete','like','unlike','report','hide','restore','pin','unpin','dismiss','erase') then
    raise exception 'Selecciona un comentario.';
  end if;
  if p_action in ('edit','delete') and (target.guest<>actor or target.posted < now()-interval '15 minutes')
    then raise exception 'El plazo para modificar este comentario ha terminado.'; end if;
  if p_action in ('post','edit') then
    p_body := regexp_replace(coalesce(p_body,''),'^[[:space:]]+|[[:space:]]+$','','g');
    if length(p_body) not between 1 and 1500 then raise exception 'Escribe entre 1 y 1500 caracteres.'; end if;
    if p_body ~* '(https?://|www\.|[[:alnum:]-]+\.[a-z]{2,}(/|[[:space:]]|$))' then raise exception 'Los invitados no pueden publicar enlaces.'; end if;
    perform pg_advisory_xact_lock(hashtextextended(p_token::text,1));
    if exists(select 1 from public.story_comments c where c.guest=actor and c.story=p_story and not c.removed
      and (p_action='post' or c.id<>p_id) and lower(c.message)=lower(p_body) and posted > now()-interval '1 day')
    then raise exception 'Ya publicaste ese comentario.'; end if;
  end if;
  if p_action='post' then
    if target.parent is not null then raise exception 'Responde al comentario principal.'; end if;
    p_name := trim(regexp_replace(coalesce(p_name,''),'[[:space:]]+',' ','g'));
    if length(p_name) not between 2 and 40 or p_name !~ '^[[:alnum:]][[:alnum:] ''_-]+$' then raise exception 'Usa un nombre de 2 a 40 caracteres sin enlaces.'; end if;
    signature := regexp_replace(lower(p_name),'[^[:alnum:]]','','g');
    if signature in ('light','lightmagazine','equipolight','admin','moderador','redaccionlight') or exists(
      select 1 from public.site_settings s,
        jsonb_array_elements(case when s.key='public:masthead-team' then s.value else '[]'::jsonb end) m,
        jsonb_array_elements(m->'people') person
      where s.key='public:masthead-team' and signature in (
        regexp_replace(lower(person->>'name'),'[^[:alnum:]]','','g'),
        regexp_replace(lower(person->>'byline'),'[^[:alnum:]]','','g'))
    ) then raise exception 'Nombre reservado por LIGHT. Elige otro.'; end if;
    if exists(select 1 from public.story_comments where guest=actor and posted > now()-interval '30 seconds')
      then raise exception 'Espera 30 segundos entre publicaciones.'; end if;
    insert into public.story_comments(story,parent,guest,nickname,message) values(p_story,p_id,actor,p_name,p_body);
  elsif p_action='edit' then
    update public.story_comments set message=p_body,edited=true where id=p_id;
  elsif p_action in ('erase','delete') then
    update public.story_comments set removed=true,nickname='',message='',pinned=false where id=p_id;
    delete from public.story_reactions where comment_id=p_id;
  elsif p_action in ('like','report') then
    insert into public.story_reactions values(p_id,actor,p_action) on conflict do nothing;
  elsif p_action='unlike' then
    delete from public.story_reactions where comment_id=p_id and guest=actor and kind='like';
  elsif p_action='dismiss' then
    delete from public.story_reactions where comment_id=p_id and kind='report';
  elsif p_action in ('hide','restore') then
    update public.story_comments set hidden=p_action='hide' where id=p_id;
  elsif p_action in ('pin','unpin') then
    update public.story_comments set pinned=p_action='pin' where id=p_id and parent is null;
  end if;
  with visible as (
    select c.* from public.story_comments c left join public.story_comments root on root.id=c.parent
    where c.story=p_story and (staff or (not c.hidden and not coalesce(root.hidden,false)))
      and (not c.removed or exists(select 1 from public.story_comments r where r.parent=c.id and not r.removed and (staff or not r.hidden)))
  ), roots as (
    select id from visible where parent is null order by pinned desc,posted desc,id limit greatest(5,least(p_limit,500))
  ), feed as (
    select c.* from visible c where coalesce(c.parent,c.id) in (select id from roots)
  )
  select jsonb_build_object('mode',state,'total',(select count(*) from visible where not removed),
    'more',(select count(*) from visible where parent is null)>(select count(*) from roots),
    'items',coalesce((select jsonb_agg(jsonb_build_object(
      'id',c.id,'parent',c.parent,'name',c.nickname,'body',c.message,'posted',c.posted,
      'editable',c.guest=actor and not c.removed and c.posted>=now()-interval '15 minutes',
      'edited',c.edited,'removed',c.removed,'pinned',c.pinned,'hidden',c.hidden,
      'likes',(select count(*) from public.story_reactions where comment_id=c.id and kind='like'),
      'liked',exists(select 1 from public.story_reactions where comment_id=c.id and guest=actor and kind='like'),
      'reported',exists(select 1 from public.story_reactions where comment_id=c.id and guest=actor and kind='report'),
      'reports',case when staff then (select count(*) from public.story_reactions where comment_id=c.id and kind='report') end
    ) order by c.pinned desc,c.posted desc,c.id) from feed c),'[]'::jsonb)) into result;
  return result;
end;
$$;
revoke all on function public.guest_discussion(text,uuid,text,uuid,text,text,int) from public;
grant execute on function public.guest_discussion(text,uuid,text,uuid,text,text,int) to anon,authenticated;

-- Run against an isolated database with the schema installed.
begin;
set local role anon;
do $$
declare
  story text := 'legacy:vestirse-de-futuro';
  author uuid := gen_random_uuid();
  reader uuid := gen_random_uuid();
  nickname text := 'Test_' || left(author::text,8);
  result jsonb;
  root_id uuid;
begin
  begin
    perform public.guest_discussion(story, reader, 'moderate');
    raise exception 'Expected access check';
  exception when raise_exception then
    if sqlerrm <> 'Acceso restringido.' then raise; end if;
  end;
  begin
    perform public.guest_discussion(story, reader, 'post', null, nickname, 'https://example.org');
    raise exception 'Expected link check';
  exception when raise_exception then
    if sqlerrm <> 'Los invitados no pueden publicar enlaces.' then raise; end if;
  end;
  result := public.guest_discussion(story, author, 'post', null, nickname, 'Primer mensaje');
  select (item->>'id')::uuid into strict root_id from jsonb_array_elements(result->'items') item
    where item->>'name'=nickname and (item->>'editable')::boolean;
  assert position(author::text in result::text)=0;
  begin
    perform public.guest_discussion(story, author, 'post', null, nickname, 'Segundo mensaje');
    raise exception 'Expected cooldown';
  exception when raise_exception then
    if sqlerrm <> 'Espera 30 segundos entre publicaciones.' then raise; end if;
  end;
  begin
    perform public.guest_discussion(story, reader, 'delete', root_id);
    raise exception 'Expected guest ownership check';
  exception when raise_exception then
    if sqlerrm <> 'El plazo para modificar este comentario ha terminado.' then raise; end if;
  end;
  perform public.guest_discussion(story, reader, 'post', root_id, 'Otra persona', 'Respuesta');
  perform public.guest_discussion(story, reader, 'like', root_id);
  result := public.guest_discussion(story, reader, 'like', root_id);
  assert exists(select 1 from jsonb_array_elements(result->'items') item
    where item->>'id'=root_id::text and item->>'likes'='1' and item->>'editable'='false');
  result := public.guest_discussion(story, author, 'delete', root_id);
  assert exists(select 1 from jsonb_array_elements(result->'items') item where item->>'parent'=root_id::text);
  assert position('Primer mensaje' in result::text)=0;
end $$;
rollback;

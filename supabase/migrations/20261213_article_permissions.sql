-- Requiere las migraciones de Equipo y de lectura de borradores de noviembre.
-- current_editorial_role() devuelve NULL para cuentas inactivas.
drop policy if exists "Staff can create their drafts" on public.articles;
drop policy if exists "Active editors can create articles" on public.articles;
create policy "Active editors can create articles" on public.articles
  for insert to authenticated with check (
    author_id = auth.uid() and (
      public.current_editorial_role() in ('owner', 'admin')
      or (public.current_editorial_role() = 'staff_writer' and status = 'draft' and published_at is null)
    )
  );

drop policy if exists "Authors can edit their drafts" on public.articles;
create policy "Authors can edit their drafts" on public.articles
  for update to authenticated
  using (public.current_editorial_role() = 'staff_writer' and author_id = auth.uid() and status = 'draft')
  with check (public.current_editorial_role() = 'staff_writer' and author_id = auth.uid() and status = 'draft');

-- El acceso a borradores propios también requiere un perfil activo.
drop policy if exists "Visitors and admins can read eligible articles" on public.articles;
create policy "Visitors and admins can read eligible articles" on public.articles
  for select to anon, authenticated using (
    (status = 'published' and is_visible)
    or public.current_editorial_role() in ('owner', 'admin')
    or (public.current_editorial_role() = 'staff_writer' and (
      author_id = auth.uid() or (status = 'draft' and public.is_editorial_lead(author_id))
    ))
  );

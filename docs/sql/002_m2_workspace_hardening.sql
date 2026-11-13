-- SyncSpace 002 - M2 workspace hardening. Jalankan SEKALI di Supabase SQL Editor.

-- 1. Workspace Pribadi tidak boleh dihapus
drop policy ws_delete on public.workspaces;
create policy ws_delete on public.workspaces for delete to authenticated
  using (public.member_role(id) = 'owner' and type = 'group');

-- 2. Workspace dari API hanya bertipe group (pribadi dibuat trigger handle_new_user)
drop policy ws_insert on public.workspaces;
create policy ws_insert on public.workspaces for insert to authenticated
  with check (owner_id = auth.uid() and type = 'group');

-- 3. owner_id dan type workspace tidak boleh berubah
create or replace function public.guard_workspace_immutable()
returns trigger language plpgsql as $$
begin
  if new.owner_id <> old.owner_id or new.type <> old.type then
    raise exception 'owner_id dan type workspace tidak dapat diubah';
  end if;
  return new;
end $$;
create trigger trg_workspace_immutable before update on public.workspaces
  for each row execute function public.guard_workspace_immutable();

-- 4. workspace_id dan user_id anggota tidak boleh berubah (hanya role)
create or replace function public.guard_member_immutable()
returns trigger language plpgsql as $$
begin
  if new.workspace_id <> old.workspace_id or new.user_id <> old.user_id then
    raise exception 'workspace_id dan user_id anggota tidak dapat diubah';
  end if;
  return new;
end $$;
create trigger trg_member_immutable before update on public.workspace_members
  for each row execute function public.guard_member_immutable();
-- =====================================================================
-- SyncSpace - 001_schema.sql  (Supabase PostgreSQL)
-- Jalankan di Supabase Dashboard > SQL Editor (sekali, di project baru).
-- Isi: tabel, constraint, indeks, fungsi bantu, trigger, RLS.
-- =====================================================================

-- ---------- Fungsi umum ----------
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

-- ---------- Tabel ----------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  display_name text not null check (char_length(display_name) between 1 and 60),
  avatar_url text,
  theme_preference text not null default 'system' check (theme_preference in ('light','dark','system')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.workspaces (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id),
  name text not null check (char_length(name) between 1 and 60),
  description text check (char_length(description) <= 500),
  type text not null default 'group' check (type in ('personal','group')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.workspace_members (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null check (role in ('owner','admin','member')),
  joined_at timestamptz not null default now(),
  unique (workspace_id, user_id)
);
create unique index one_owner_per_workspace on public.workspace_members(workspace_id) where role = 'owner';

create table public.documents (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  created_by uuid not null references public.profiles(id),
  title text not null check (char_length(title) between 1 and 120),
  content text not null default '' check (char_length(content) <= 50000),
  category text check (char_length(category) <= 40),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.boards (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  created_by uuid not null references public.profiles(id),
  name text not null check (char_length(name) between 1 and 60),
  description text check (char_length(description) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.board_columns (
  id uuid primary key default gen_random_uuid(),
  board_id uuid not null references public.boards(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  position numeric not null,
  is_done boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  column_id uuid not null references public.board_columns(id) on delete cascade,
  assignee_id uuid references public.profiles(id) on delete set null,
  created_by uuid not null references public.profiles(id),
  title text not null check (char_length(title) between 1 and 120),
  description text check (char_length(description) <= 2000),
  priority text not null default 'medium' check (priority in ('low','medium','high','urgent')),
  due_date timestamptz,
  position numeric not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.labels (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 30),
  color text check (color ~ '^#[0-9A-Fa-f]{6}$'),
  created_at timestamptz not null default now(),
  unique (workspace_id, name)
);

create table public.task_labels (
  task_id uuid not null references public.tasks(id) on delete cascade,
  label_id uuid not null references public.labels(id) on delete cascade,
  primary key (task_id, label_id)
);

create table public.comments (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.tasks(id) on delete cascade,
  author_id uuid not null references public.profiles(id),
  content text not null check (char_length(content) between 1 and 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  workspace_id uuid references public.workspaces(id) on delete cascade,
  type text not null check (type in ('task_assigned','task_commented','task_moved','member_added')),
  message text not null check (char_length(message) <= 300),
  entity_type text,
  entity_id uuid,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  actor_id uuid not null references public.profiles(id),
  action text not null check (action in ('created','updated','moved','deleted','commented','member_added','member_removed','role_changed')),
  entity_type text not null,
  entity_id uuid not null,
  metadata jsonb,
  created_at timestamptz not null default now()
);

-- ---------- Indeks ----------
create index on public.documents (workspace_id, updated_at desc);
create index on public.boards (workspace_id);
create index on public.board_columns (board_id, position);
create index on public.tasks (column_id, position);
create index on public.tasks (assignee_id, due_date);
create index on public.comments (task_id, created_at);
create index on public.notifications (recipient_id, is_read, created_at desc);
create index on public.activity_logs (workspace_id, created_at desc);
create index on public.workspace_members (user_id);

-- ---------- Trigger updated_at ----------
create trigger trg_profiles_upd before update on public.profiles for each row execute function public.set_updated_at();
create trigger trg_workspaces_upd before update on public.workspaces for each row execute function public.set_updated_at();
create trigger trg_documents_upd before update on public.documents for each row execute function public.set_updated_at();
create trigger trg_boards_upd before update on public.boards for each row execute function public.set_updated_at();
create trigger trg_tasks_upd before update on public.tasks for each row execute function public.set_updated_at();
create trigger trg_comments_upd before update on public.comments for each row execute function public.set_updated_at();

-- ---------- Fungsi bantu RLS (security definer agar tidak rekursif) ----------
create or replace function public.member_role(ws uuid)
returns text language sql stable security definer set search_path = public as $$
  select role from public.workspace_members where workspace_id = ws and user_id = auth.uid() $$;

create or replace function public.is_member(ws uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.workspace_members where workspace_id = ws and user_id = auth.uid()) $$;

create or replace function public.is_admin_or_owner(ws uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(public.member_role(ws) in ('owner','admin'), false) $$;

create or replace function public.is_member_of(ws uuid, uid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.workspace_members where workspace_id = ws and user_id = uid) $$;

create or replace function public.shares_workspace(uid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.workspace_members a join public.workspace_members b on a.workspace_id = b.workspace_id
    where a.user_id = auth.uid() and b.user_id = uid) $$;

create or replace function public.workspace_of_board(b uuid)
returns uuid language sql stable security definer set search_path = public as $$
  select workspace_id from public.boards where id = b $$;

create or replace function public.workspace_of_column(c uuid)
returns uuid language sql stable security definer set search_path = public as $$
  select b.workspace_id from public.board_columns c2 join public.boards b on b.id = c2.board_id where c2.id = c $$;

create or replace function public.workspace_of_task(t uuid)
returns uuid language sql stable security definer set search_path = public as $$
  select b.workspace_id from public.tasks t2
  join public.board_columns c on c.id = t2.column_id
  join public.boards b on b.id = c.board_id where t2.id = t $$;

create or replace function public.workspace_of_label(l uuid)
returns uuid language sql stable security definer set search_path = public as $$
  select workspace_id from public.labels where id = l $$;

-- ---------- Trigger bisnis ----------
-- Pemilik otomatis menjadi anggota dengan peran owner.
create or replace function public.add_owner_member()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.workspace_members (workspace_id, user_id, role) values (new.id, new.owner_id, 'owner');
  return new;
end $$;
create trigger trg_workspace_owner after insert on public.workspaces for each row execute function public.add_owner_member();

-- Workspace pribadi hanya boleh punya satu anggota.
create or replace function public.guard_personal_workspace()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from public.workspaces w where w.id = new.workspace_id and w.type = 'personal')
     and exists (select 1 from public.workspace_members m where m.workspace_id = new.workspace_id) then
    raise exception 'Workspace pribadi tidak dapat memiliki anggota lain';
  end if;
  return new;
end $$;
create trigger trg_personal_guard before insert on public.workspace_members for each row execute function public.guard_personal_workspace();

-- Board baru otomatis punya 3 kolom default.
create or replace function public.add_default_columns()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.board_columns (board_id, name, position, is_done) values
    (new.id, 'To Do', 1000, false), (new.id, 'In Progress', 2000, false), (new.id, 'Done', 3000, true);
  return new;
end $$;
create trigger trg_board_columns after insert on public.boards for each row execute function public.add_default_columns();

-- Assignee harus anggota workspace tempat task berada.
create or replace function public.guard_task_assignee()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.assignee_id is not null
     and not public.is_member_of(public.workspace_of_column(new.column_id), new.assignee_id) then
    raise exception 'Assignee harus anggota workspace';
  end if;
  return new;
end $$;
create trigger trg_task_assignee before insert or update on public.tasks for each row execute function public.guard_task_assignee();

-- Akun baru: buat profil + workspace pribadi.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare dname text;
begin
  dname := coalesce(nullif(trim(new.raw_user_meta_data->>'display_name'), ''), split_part(new.email, '@', 1));
  insert into public.profiles (id, email, display_name) values (new.id, new.email, left(dname, 60));
  insert into public.workspaces (owner_id, name, type) values (new.id, 'Workspace Pribadi', 'personal');
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- ---------- RLS ----------
alter table public.profiles enable row level security;
alter table public.workspaces enable row level security;
alter table public.workspace_members enable row level security;
alter table public.documents enable row level security;
alter table public.boards enable row level security;
alter table public.board_columns enable row level security;
alter table public.tasks enable row level security;
alter table public.labels enable row level security;
alter table public.task_labels enable row level security;
alter table public.comments enable row level security;
alter table public.notifications enable row level security;
alter table public.activity_logs enable row level security;

-- profiles
create policy profiles_select on public.profiles for select to authenticated
  using (id = auth.uid() or public.shares_workspace(id));
create policy profiles_update on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

-- workspaces
create policy ws_select on public.workspaces for select to authenticated
  using (public.is_member(id) or owner_id = auth.uid());
create policy ws_insert on public.workspaces for insert to authenticated
  with check (owner_id = auth.uid());
create policy ws_update on public.workspaces for update to authenticated
  using (public.is_admin_or_owner(id)) with check (public.is_admin_or_owner(id));
create policy ws_delete on public.workspaces for delete to authenticated
  using (public.member_role(id) = 'owner');

-- workspace_members
create policy wm_select on public.workspace_members for select to authenticated
  using (public.is_member(workspace_id));
create policy wm_insert on public.workspace_members for insert to authenticated
  with check (role <> 'owner' and (public.member_role(workspace_id) = 'owner'
                                   or (public.member_role(workspace_id) = 'admin' and role = 'member')));
create policy wm_update on public.workspace_members for update to authenticated
  using (public.member_role(workspace_id) = 'owner' and role <> 'owner')
  with check (role in ('admin','member'));
create policy wm_delete on public.workspace_members for delete to authenticated
  using (role <> 'owner' and (public.member_role(workspace_id) = 'owner'
         or (public.member_role(workspace_id) = 'admin' and role = 'member')
         or user_id = auth.uid()));

-- documents
create policy doc_select on public.documents for select to authenticated using (public.is_member(workspace_id));
create policy doc_insert on public.documents for insert to authenticated
  with check (public.is_member(workspace_id) and created_by = auth.uid());
create policy doc_update on public.documents for update to authenticated
  using (public.is_member(workspace_id)) with check (public.is_member(workspace_id));
create policy doc_delete on public.documents for delete to authenticated
  using (public.is_admin_or_owner(workspace_id) or (created_by = auth.uid() and public.is_member(workspace_id)));

-- boards
create policy board_select on public.boards for select to authenticated using (public.is_member(workspace_id));
create policy board_insert on public.boards for insert to authenticated
  with check (public.is_admin_or_owner(workspace_id) and created_by = auth.uid());
create policy board_update on public.boards for update to authenticated
  using (public.is_admin_or_owner(workspace_id)) with check (public.is_admin_or_owner(workspace_id));
create policy board_delete on public.boards for delete to authenticated using (public.is_admin_or_owner(workspace_id));

-- board_columns
create policy col_select on public.board_columns for select to authenticated
  using (public.is_member(public.workspace_of_board(board_id)));
create policy col_insert on public.board_columns for insert to authenticated
  with check (public.is_admin_or_owner(public.workspace_of_board(board_id)));
create policy col_update on public.board_columns for update to authenticated
  using (public.is_admin_or_owner(public.workspace_of_board(board_id)))
  with check (public.is_admin_or_owner(public.workspace_of_board(board_id)));
create policy col_delete on public.board_columns for delete to authenticated
  using (public.is_admin_or_owner(public.workspace_of_board(board_id)));

-- tasks
create policy task_select on public.tasks for select to authenticated
  using (public.is_member(public.workspace_of_column(column_id)));
create policy task_insert on public.tasks for insert to authenticated
  with check (public.is_member(public.workspace_of_column(column_id)) and created_by = auth.uid());
create policy task_update on public.tasks for update to authenticated
  using (public.is_member(public.workspace_of_column(column_id)))
  with check (public.is_member(public.workspace_of_column(column_id)));
create policy task_delete on public.tasks for delete to authenticated
  using (public.is_admin_or_owner(public.workspace_of_column(column_id))
         or (created_by = auth.uid() and public.is_member(public.workspace_of_column(column_id))));

-- labels
create policy label_select on public.labels for select to authenticated using (public.is_member(workspace_id));
create policy label_write on public.labels for all to authenticated
  using (public.is_member(workspace_id)) with check (public.is_member(workspace_id));

-- task_labels (label harus satu workspace dengan task)
create policy tl_select on public.task_labels for select to authenticated
  using (public.is_member(public.workspace_of_task(task_id)));
create policy tl_insert on public.task_labels for insert to authenticated
  with check (public.is_member(public.workspace_of_task(task_id))
              and public.workspace_of_label(label_id) = public.workspace_of_task(task_id));
create policy tl_delete on public.task_labels for delete to authenticated
  using (public.is_member(public.workspace_of_task(task_id)));

-- comments
create policy cm_select on public.comments for select to authenticated
  using (public.is_member(public.workspace_of_task(task_id)));
create policy cm_insert on public.comments for insert to authenticated
  with check (public.is_member(public.workspace_of_task(task_id)) and author_id = auth.uid());
create policy cm_update on public.comments for update to authenticated
  using (author_id = auth.uid()) with check (author_id = auth.uid());
create policy cm_delete on public.comments for delete to authenticated
  using (author_id = auth.uid() or public.is_admin_or_owner(public.workspace_of_task(task_id)));

-- notifications
create policy nt_select on public.notifications for select to authenticated using (recipient_id = auth.uid());
create policy nt_insert on public.notifications for insert to authenticated
  with check (workspace_id is not null and public.is_member(workspace_id)
              and public.is_member_of(workspace_id, recipient_id));
create policy nt_update on public.notifications for update to authenticated
  using (recipient_id = auth.uid()) with check (recipient_id = auth.uid());
create policy nt_delete on public.notifications for delete to authenticated using (recipient_id = auth.uid());

-- activity_logs (append-only: tidak ada policy update/delete)
create policy al_select on public.activity_logs for select to authenticated using (public.is_member(workspace_id));
create policy al_insert on public.activity_logs for insert to authenticated
  with check (actor_id = auth.uid() and public.is_member(workspace_id));

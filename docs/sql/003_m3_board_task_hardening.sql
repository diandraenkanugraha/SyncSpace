-- =====================================================================
-- SyncSpace - docs/sql/003_m3_board_task_hardening.sql
-- Jalankan SEKALI di Supabase SQL Editor (sudah dijalankan 13 Nov 2026).
-- Tujuan: menutup celah RLS M3. Policy update tidak membatasi kolom,
-- sehingga anggota bisa mengubah created_by task (lalu menghapus task
-- orang lain) atau memindahkan baris ke workspace lain.
-- schema.sql TIDAK diubah. Tidak ada tabel/kolom berubah, ERD tetap.
-- Setelah migrasi: 41 policy, 16 trigger, 22 fungsi di schema public.
-- =====================================================================

create or replace function public.guard_board_immutable()
returns trigger language plpgsql set search_path = public as $$
begin
  if new.workspace_id <> old.workspace_id or new.created_by <> old.created_by then
    raise exception 'workspace_id dan created_by board tidak dapat diubah';
  end if;
  return new;
end $$;
create trigger trg_board_immutable before update on public.boards
  for each row execute function public.guard_board_immutable();

create or replace function public.guard_column_immutable()
returns trigger language plpgsql set search_path = public as $$
begin
  if new.board_id <> old.board_id then
    raise exception 'board_id kolom tidak dapat diubah';
  end if;
  return new;
end $$;
create trigger trg_column_immutable before update on public.board_columns
  for each row execute function public.guard_column_immutable();

create or replace function public.guard_task_immutable()
returns trigger language plpgsql set search_path = public as $$
begin
  if new.created_by <> old.created_by then
    raise exception 'created_by task tidak dapat diubah';
  end if;
  if new.column_id <> old.column_id
     and public.workspace_of_column(new.column_id) is distinct from public.workspace_of_column(old.column_id) then
    raise exception 'Task tidak dapat dipindah ke workspace lain';
  end if;
  return new;
end $$;
create trigger trg_task_immutable before update on public.tasks
  for each row execute function public.guard_task_immutable();

create or replace function public.guard_label_immutable()
returns trigger language plpgsql set search_path = public as $$
begin
  if new.workspace_id <> old.workspace_id then
    raise exception 'workspace_id label tidak dapat diubah';
  end if;
  return new;
end $$;
create trigger trg_label_immutable before update on public.labels
  for each row execute function public.guard_label_immutable();

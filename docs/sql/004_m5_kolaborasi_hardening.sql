-- 004: hardening komentar dan notifikasi (M5). Jalankan SEKALI.
create or replace function public.guard_comment_immutable()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.task_id is distinct from old.task_id
     or new.author_id is distinct from old.author_id
     or new.created_at is distinct from old.created_at then
    raise exception 'Kolom komentar ini tidak boleh diubah';
  end if;
  return new;
end $$;
create trigger trg_comment_immutable before update on public.comments
  for each row execute function public.guard_comment_immutable();

-- Notifikasi: penerima hanya boleh mengubah is_read.
create or replace function public.guard_notification_immutable()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.recipient_id is distinct from old.recipient_id
     or new.workspace_id is distinct from old.workspace_id
     or new.type is distinct from old.type
     or new.message is distinct from old.message
     or new.entity_type is distinct from old.entity_type
     or new.entity_id is distinct from old.entity_id
     or new.created_at is distinct from old.created_at then
    raise exception 'Hanya status dibaca yang boleh diubah';
  end if;
  return new;
end $$;
create trigger trg_notification_immutable before update on public.notifications
  for each row execute function public.guard_notification_immutable();
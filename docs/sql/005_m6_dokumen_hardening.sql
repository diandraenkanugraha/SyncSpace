-- docs/sql/005_m6_dokumen_hardening.sql
create or replace function public.guard_document_immutable()
returns trigger language plpgsql set search_path = public as $$
begin
  if new.workspace_id is distinct from old.workspace_id then
    raise exception 'workspace_id dokumen tidak dapat diubah';
  end if;
  if new.created_by is distinct from old.created_by then
    raise exception 'created_by dokumen tidak dapat diubah';
  end if;
  return new;
end $$;

create trigger trg_document_immutable
  before update on public.documents
  for each row execute function public.guard_document_immutable();
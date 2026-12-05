-- Agreements on the broker's own PDF: logo, layout and footer kept exactly as they are.
-- 1. A PDF form can now be an agreement as well as an offer.
alter table public.pdf_templates drop constraint if exists pdf_templates_kind_check;
alter table public.pdf_templates add constraint pdf_templates_kind_check check (kind in ('offer', 'agreement'));
-- 2. A document sent for signature can carry the filled PDF, and where the signatures go on it.
alter table public.documents add column if not exists source_pdf_path text;
alter table public.documents add column if not exists pdf_fields jsonb;

-- Breve descripción de cada tecnología, para que quien no la conozca
-- (por ejemplo, recruiters) sepa qué es al hacer clic en ella.
alter table public.technologies
  add column if not exists description text;

alter table public.technologies
  drop constraint if exists technologies_description_length;

alter table public.technologies
  add constraint technologies_description_length
  check (description is null or char_length(description) <= 300);

-- Permite guardar varias imágenes por proyecto.
-- Cada elemento: { "url": "<url pública>", "path": "<ruta en el bucket projects>" }
-- image_url / image_path se siguen completando con la primera imagen (portada)
-- para mantener compatibilidad con lo existente.

alter table public.projects
  add column if not exists images jsonb not null default '[]'::jsonb;

-- Copia la imagen actual de cada proyecto existente al nuevo campo
update public.projects
set images = jsonb_build_array(jsonb_build_object('url', image_url, 'path', image_path))
where image_url is not null
  and (images is null or images = '[]'::jsonb);

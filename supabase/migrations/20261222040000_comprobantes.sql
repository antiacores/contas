-- Foto del comprobante de un movimiento. La foto vive en Storage, en un espacio
-- privado; el movimiento solo guarda su ruta: "<usuario>/<foto>.jpg".
--
-- Solo agrega cosas: la versión anterior de la app sigue funcionando.

alter table public.movements add column receipt_path text;
comment on column public.movements.receipt_path is 'Foto del comprobante, dentro del espacio "comprobantes" de Storage.';

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('comprobantes', 'comprobantes', false, 5242880, array['image/jpeg']);

-- Cada persona solo ve y cambia las fotos de su propia carpeta.
create policy "Users can view their own receipts" on storage.objects for select to authenticated
  using (bucket_id = 'comprobantes' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Users can add their own receipts" on storage.objects for insert to authenticated
  with check (bucket_id = 'comprobantes' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Users can delete their own receipts" on storage.objects for delete to authenticated
  using (bucket_id = 'comprobantes' and (storage.foldername(name))[1] = (select auth.uid())::text);

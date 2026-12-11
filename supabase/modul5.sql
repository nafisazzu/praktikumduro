-- =====================================================
-- MyDuro - Modul 5 (Device Access): kolom lokasi + foto nota + bucket Storage
-- Jalankan SETELAH setup.sql di Supabase Dashboard -> SQL Editor -> New query -> Run
-- =====================================================

-- 1) Kolom baru di tabel transaksi (semua opsional, data lama tetap aman)
alter table public.transaksi
  add column if not exists latitude  double precision,
  add column if not exists longitude double precision,
  add column if not exists akurasi   double precision,
  add column if not exists foto_nota text;   -- path file di Storage, contoh: <user_id>/1765432100000.jpg

-- 2) Bucket PRIVAT untuk foto nota
insert into storage.buckets (id, name, public)
values ('nota', 'nota', false)
on conflict (id) do nothing;

-- 3) Policy: user hanya boleh mengakses file di folder yang namanya = user id miliknya
create policy "nota_select_own" on storage.objects
  for select to authenticated
  using (bucket_id = 'nota' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "nota_insert_own" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'nota' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "nota_delete_own" on storage.objects
  for delete to authenticated
  using (bucket_id = 'nota' and (storage.foldername(name))[1] = (select auth.uid())::text);

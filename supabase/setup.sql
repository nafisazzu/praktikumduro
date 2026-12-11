-- =====================================================
-- MyDuro - Modul 4: tabel transaksi + Row Level Security
-- Jalankan di Supabase Dashboard -> SQL Editor -> New query -> Run
-- =====================================================

-- 1) Tabel transaksi (nilai "jenis" sama persis dengan di aplikasi)
create table if not exists public.transaksi (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users(id) on delete cascade,
  tanggal      date not null default current_date,
  nama_barang  text not null,
  jumlah       numeric not null check (jumlah > 0),
  satuan       text not null default 'pcs',
  harga_satuan numeric not null check (harga_satuan > 0),
  jenis        text not null check (jenis in ('penjualan', 'pembelian')),
  catatan      text,
  created_at   timestamptz not null default now()
);

create index if not exists transaksi_user_tanggal_idx
  on public.transaksi (user_id, tanggal desc);

-- 2) Aktifkan RLS
alter table public.transaksi enable row level security;

-- 3) Policy: user hanya boleh mengakses baris miliknya sendiri
create policy "transaksi_select_own" on public.transaksi
  for select to authenticated using ((select auth.uid()) = user_id);

create policy "transaksi_insert_own" on public.transaksi
  for insert to authenticated with check ((select auth.uid()) = user_id);

create policy "transaksi_update_own" on public.transaksi
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "transaksi_delete_own" on public.transaksi
  for delete to authenticated using ((select auth.uid()) = user_id);

-- =====================================================
-- OPSIONAL: data contoh untuk akun yang BARU didaftarkan di aplikasi.
-- Jalankan SEKALI saja (dua kali = data dobel).
-- Ganti email di bawah dengan email akun kamu.
-- =====================================================
-- insert into public.transaksi (user_id, tanggal, nama_barang, jumlah, satuan, harga_satuan, jenis, catatan)
-- select u.id, d.tanggal::date, d.nama, d.jumlah, d.satuan, d.harga, d.jenis, d.catatan
-- from (select id from auth.users where email = 'email-kamu@contoh.com') u,
-- (values
--   (current_date - 2, 'Beras Premium 5kg', 2,  'karung',  78000, 'penjualan', null),
--   (current_date - 2, 'Gula Pasir',        20, 'kg',      15500, 'pembelian', 'Stok dari agen Pak Slamet'),
--   (current_date - 1, 'Minyak Goreng 2L',  3,  'pcs',     36000, 'penjualan', null),
--   (current_date - 1, 'Mie Instan Goreng', 40, 'pcs',      2800, 'pembelian', 'Restock 1 dus'),
--   (current_date,     'Kopi Kapal Api',    5,  'renteng', 12000, 'penjualan', 'Pelanggan warung sebelah')
-- ) as d(tanggal, nama, jumlah, satuan, harga, jenis, catatan);

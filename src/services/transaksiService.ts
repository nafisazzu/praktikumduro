// =============================================
// SERVICE: CRUD transaksi ke Supabase (Modul 4 - Codelab 5)
// Keamanan data diatur RLS di database: user hanya bisa membaca/mengubah baris miliknya.
// =============================================
import { supabase } from "../lib/supabase";
import { JenisTransaksi, Transaksi } from "../types/transaksi";

// Bentuk 1 baris tabel "transaksi" (nama kolom snake_case sesuai database)
interface BarisTransaksi {
  id: string;
  user_id: string;
  tanggal: string; // "YYYY-MM-DD"
  nama_barang: string;
  jumlah: number;
  satuan: string;
  harga_satuan: number;
  jenis: JenisTransaksi;
  catatan: string | null;
  latitude: number | null; // Modul 5
  longitude: number | null;
  akurasi: number | null;
  foto_nota: string | null;
}

// Baris database (snake_case) -> object aplikasi (camelCase)
function ubahKeTransaksi(b: BarisTransaksi): Transaksi {
  return {
    id: b.id,
    tanggal: b.tanggal,
    namaBarang: b.nama_barang,
    jumlah: Number(b.jumlah),
    satuan: b.satuan,
    hargaSatuan: Number(b.harga_satuan),
    jenis: b.jenis,
    catatan: b.catatan ?? undefined,
    latitude: b.latitude ?? undefined,
    longitude: b.longitude ?? undefined,
    akurasi: b.akurasi ?? undefined,
    fotoNota: b.foto_nota ?? undefined,
  };
}

// SELECT: RLS otomatis hanya mengembalikan transaksi milik user yang login
export async function getDaftarTransaksi(): Promise<Transaksi[]> {
  const { data, error } = await supabase
    .from("transaksi")
    .select("*")
    .order("tanggal", { ascending: false })
    .order("created_at", { ascending: false });

  if (error) throw new Error(error.message);
  return (data as BarisTransaksi[]).map(ubahKeTransaksi);
}

// INSERT: user_id diambil dari user yang sedang login
export async function tambahTransaksiDb(
  userId: string,
  data: Omit<Transaksi, "id">
): Promise<Transaksi> {
  const { data: baris, error } = await supabase
    .from("transaksi")
    .insert({
      user_id: userId,
      tanggal: data.tanggal,
      nama_barang: data.namaBarang,
      jumlah: data.jumlah,
      satuan: data.satuan,
      harga_satuan: data.hargaSatuan,
      jenis: data.jenis,
      catatan: data.catatan ?? null,
      latitude: data.latitude ?? null,
      longitude: data.longitude ?? null,
      akurasi: data.akurasi ?? null,
      foto_nota: data.fotoNota ?? null,
    })
    .select()
    .single();

  if (error) throw new Error(error.message);
  return ubahKeTransaksi(baris as BarisTransaksi);
}

// DELETE
export async function hapusTransaksiDb(id: string): Promise<void> {
  const { error } = await supabase.from("transaksi").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

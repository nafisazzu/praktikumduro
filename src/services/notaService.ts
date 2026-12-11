// =============================================
// SERVICE: foto nota di Supabase Storage (Modul 5)
// Foto dari kamera (file lokal) -> diunggah ke bucket privat "nota".
// Di tabel transaksi yang disimpan hanya PATH-nya, URL dibuat saat dibutuhkan.
// =============================================
import { File } from "expo-file-system";
import { supabase } from "../lib/supabase";

const BUCKET = "nota";

// Unggah foto. Path: <user_id>/<waktu>.jpg -> folder pertama = id pemilik (dicek policy storage)
export async function unggahNota(userId: string, uriLokal: string): Promise<string> {
  const path = `${userId}/${Date.now()}.jpg`;

  // Baca file hasil kamera menjadi bytes (ArrayBuffer)
  const isiFile = await new File(uriLokal).arrayBuffer();

  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(path, isiFile, { contentType: "image/jpeg" });

  if (error) throw new Error("Gagal mengunggah foto nota: " + error.message);
  return path;
}

// Bucket privat -> butuh signed URL yang berlaku sementara (1 jam)
export async function ambilUrlNota(path: string): Promise<string> {
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(path, 3600);
  if (error || !data) throw new Error(error?.message ?? "Foto nota tidak ditemukan.");
  return data.signedUrl;
}

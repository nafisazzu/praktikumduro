// =============================================
// DEVICE ACCESS 3: EKSPOR CSV (Modul 5 - expo-file-system + expo-sharing)
// Alur: ubah daftar transaksi jadi teks CSV -> tulis ke file sementara -> buka menu Bagikan
// =============================================
import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { Transaksi } from "../types/transaksi";
import { hitungTotal } from "./hitung";

// Sel yang mengandung koma / tanda kutip / baris baru harus dibungkus tanda kutip
function escapeCsv(nilai: string | number | undefined): string {
  const teks = String(nilai ?? "");
  if (/[",\n]/.test(teks)) {
    return '"' + teks.replace(/"/g, '""') + '"';
  }
  return teks;
}

export function buatCsv(data: Transaksi[]): string {
  const header = ["tanggal", "jenis", "barang", "jumlah", "satuan", "harga_satuan", "total", "catatan", "latitude", "longitude"];
  const baris = data.map((t) =>
    [
      t.tanggal,
      t.jenis,
      t.namaBarang,
      t.jumlah,
      t.satuan,
      t.hargaSatuan,
      hitungTotal(t),
      t.catatan,
      t.latitude,
      t.longitude,
    ]
      .map(escapeCsv)
      .join(",")
  );
  return [header.join(","), ...baris].join("\n");
}

export async function eksporCsv(data: Transaksi[]): Promise<void> {
  if (data.length === 0) throw new Error("Belum ada transaksi untuk diekspor.");

  // Fitur Bagikan tidak tersedia di semua platform (misalnya sebagian browser)
  if (!(await Sharing.isAvailableAsync())) {
    throw new Error("Fitur bagikan file tidak tersedia di perangkat ini.");
  }

  // File sementara di folder cache
  const nama = `riwayat-myduro-${new Date().toISOString().slice(0, 10)}.csv`;
  const file = new File(Paths.cache, nama);
  file.create({ overwrite: true });
  file.write(buatCsv(data));

  await Sharing.shareAsync(file.uri, {
    mimeType: "text/csv",
    UTI: "public.comma-separated-values-text",
    dialogTitle: "Bagikan riwayat transaksi",
  });
}

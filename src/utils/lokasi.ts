// =============================================
// DEVICE ACCESS 1: LOKASI / GPS (Modul 5 - expo-location)
// Alur: minta izin -> jika diizinkan baca posisi -> kembalikan latitude, longitude, akurasi
// =============================================
import * as Location from "expo-location";
import { TitikLokasi } from "../types/transaksi";

export async function ambilLokasi(): Promise<TitikLokasi> {
  // 1) Minta izin lokasi saat aplikasi dibuka (foreground)
  const { status } = await Location.requestForegroundPermissionsAsync();
  if (status !== "granted") {
    throw new Error("Izin lokasi ditolak. Aktifkan izin lokasi di pengaturan perangkat.");
  }

  // 2) Baca posisi saat ini. Balanced = cukup akurat dan hemat baterai
  const posisi = await Location.getCurrentPositionAsync({
    accuracy: Location.Accuracy.Balanced,
  });

  return {
    latitude: posisi.coords.latitude,
    longitude: posisi.coords.longitude,
    akurasi: posisi.coords.accuracy ?? 0, // accuracy bisa null -> beri nilai awal 0
  };
}

// Tautan Google Maps untuk membuka titik koordinat (dipakai di halaman detail)
export function urlPeta(latitude: number, longitude: number): string {
  return `https://www.google.com/maps?q=${latitude},${longitude}`;
}

// Format tampilan: "-7.966620, 112.632630"
export function formatKoordinat(latitude: number, longitude: number): string {
  return `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;
}

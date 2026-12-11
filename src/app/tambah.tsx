import { useEffect, useState } from "react";
import {
  View,
  Text,
  TextInput,
  ScrollView,
  Pressable,
  ActivityIndicator,
  Modal,
} from "react-native";
import { Image } from "expo-image";
import * as Haptics from "expo-haptics";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useTransaksi } from "../context/TransaksiContext";
import { useAuth } from "../context/AuthContext";
import { formatRupiah } from "../utils/hitung";
import { ambilLokasi, formatKoordinat } from "../utils/lokasi";
import { unggahNota } from "../services/notaService";
import KameraNota from "../components/KameraNota";
import { styles, warna } from "../styles/styles";
import { JenisTransaksi, TitikLokasi } from "../types/transaksi";

export default function TambahTransaksi() {
  const router = useRouter();
  const { tambahTransaksi } = useTransaksi();
  const { user } = useAuth();

  const [namaBarang, setNamaBarang] = useState<string>("");
  const [jumlah, setJumlah] = useState<string>("");
  const [satuan, setSatuan] = useState<string>("");
  const [hargaSatuan, setHargaSatuan] = useState<string>("");
  const [jenis, setJenis] = useState<JenisTransaksi>("penjualan");
  const [catatan, setCatatan] = useState<string>("");
  const [error, setError] = useState<string>("");
  const [menyimpan, setMenyimpan] = useState<boolean>(false);

  // ---- Modul 5: device access ----
  const [lokasi, setLokasi] = useState<TitikLokasi | null>(null); // hasil GPS
  const [mengambilLokasi, setMengambilLokasi] = useState<boolean>(false);
  const [fotoUri, setFotoUri] = useState<string | null>(null); // alamat file foto di HP
  const [kameraTerbuka, setKameraTerbuka] = useState<boolean>(false);

  // Pesan error dihapus setiap kali pengguna mengubah isian utama
  useEffect(() => {
    setError("");
  }, [namaBarang, jumlah, hargaSatuan]);

  const total = (Number(jumlah) || 0) * (Number(hargaSatuan) || 0);

  // Tombol "Tandai lokasi": minta izin -> baca GPS -> simpan ke state
  const handleAmbilLokasi = async () => {
    setMengambilLokasi(true);
    setError("");
    try {
      setLokasi(await ambilLokasi());
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal membaca lokasi.");
    } finally {
      setMengambilLokasi(false);
    }
  };

  // Dipanggil KameraNota setelah foto diambil: simpan uri lalu tutup kamera
  const handleFotoDiambil = (uri: string) => {
    setFotoUri(uri);
    setKameraTerbuka(false);
  };

  const handleSimpan = async () => {
    if (menyimpan) return; // cegah klik ganda
    if (namaBarang.trim() === "" || !(Number(jumlah) > 0) || !(Number(hargaSatuan) > 0)) {
      setError("Nama barang, jumlah, dan harga satuan harus diisi dengan benar.");
      return;
    }

    setMenyimpan(true);
    try {
      // 1) Jika ada foto nota, unggah dulu ke Supabase Storage -> dapat path-nya
      let fotoNota: string | undefined;
      if (fotoUri && user) {
        fotoNota = await unggahNota(user.id, fotoUri);
      }

      // 2) INSERT ke Supabase (user_id diisi dari user yang login di dalam context)
      await tambahTransaksi({
        tanggal: new Date().toISOString().slice(0, 10),
        namaBarang: namaBarang.trim(),
        jumlah: Number(jumlah),
        satuan: satuan.trim() || "pcs",
        hargaSatuan: Number(hargaSatuan),
        jenis,
        catatan: catatan.trim() || undefined,
        latitude: lokasi?.latitude,
        longitude: lokasi?.longitude,
        akurasi: lokasi?.akurasi,
        fotoNota,
      });

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      // back: kembali ke halaman utama yang ada di bawah stack
      router.back();
    } catch (err) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      setError(err instanceof Error ? err.message : "Gagal menyimpan transaksi.");
    } finally {
      setMenyimpan(false);
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.isi}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={styles.label}>Jenis transaksi</Text>
      <View style={styles.filterBaris}>
        {(["penjualan", "pembelian"] as JenisTransaksi[]).map((opsi) => (
          <Pressable
            key={opsi}
            style={[styles.chip, jenis === opsi && styles.chipAktif]}
            onPress={() => setJenis(opsi)}
          >
            <Text style={[styles.teksChip, jenis === opsi && styles.teksChipAktif]}>
              {opsi}
            </Text>
          </Pressable>
        ))}
      </View>

      <Text style={styles.label}>Nama barang</Text>
      <TextInput
        style={styles.input}
        placeholder="Contoh: Gula Pasir"
        value={namaBarang}
        onChangeText={setNamaBarang}
      />

      <Text style={styles.label}>Jumlah</Text>
      <TextInput
        style={styles.input}
        placeholder="Contoh: 5"
        keyboardType="numeric"
        value={jumlah}
        onChangeText={setJumlah}
      />

      <Text style={styles.label}>Satuan</Text>
      <TextInput
        style={styles.input}
        placeholder="pcs, kg, dus, ..."
        value={satuan}
        onChangeText={setSatuan}
      />

      <Text style={styles.label}>Harga satuan (Rp)</Text>
      <TextInput
        style={styles.input}
        placeholder="Contoh: 15500"
        keyboardType="numeric"
        value={hargaSatuan}
        onChangeText={setHargaSatuan}
      />

      <Text style={styles.label}>Catatan (opsional)</Text>
      <TextInput
        style={styles.input}
        placeholder="Contoh: Restock mingguan"
        value={catatan}
        onChangeText={setCatatan}
      />

      {/* ---------- Modul 5: LOKASI (expo-location) ---------- */}
      <Text style={styles.label}>Lokasi transaksi (opsional)</Text>
      {lokasi ? (
        <View style={styles.kartuDetail}>
          <Text style={styles.nilaiDetail}>{formatKoordinat(lokasi.latitude, lokasi.longitude)}</Text>
          <Text style={styles.labelDetail}>Akurasi ± {Math.round(lokasi.akurasi)} meter</Text>
          <Pressable onPress={() => setLokasi(null)} style={{ marginTop: 8 }}>
            <Text style={{ color: warna.merah, fontWeight: "bold" }}>Hapus lokasi</Text>
          </Pressable>
        </View>
      ) : (
        <Pressable
          style={[styles.tombolSekunder, { marginTop: 0 }]}
          onPress={handleAmbilLokasi}
          disabled={mengambilLokasi}
        >
          {mengambilLokasi ? (
            <ActivityIndicator color={warna.utama} />
          ) : (
            <Text style={styles.teksTombolSekunder}>
              <Ionicons name="location" size={15} /> Tandai lokasi saat ini
            </Text>
          )}
        </Pressable>
      )}

      {/* ---------- Modul 5: FOTO NOTA (expo-camera) ---------- */}
      <Text style={styles.label}>Foto nota (opsional)</Text>
      {fotoUri ? (
        <View>
          <Image source={{ uri: fotoUri }} style={styles.gambarDetail} contentFit="cover" />
          <Pressable onPress={() => setFotoUri(null)} style={{ marginTop: 8 }}>
            <Text style={{ color: warna.merah, fontWeight: "bold" }}>Hapus foto</Text>
          </Pressable>
        </View>
      ) : (
        <Pressable
          style={[styles.tombolSekunder, { marginTop: 0 }]}
          onPress={() => setKameraTerbuka(true)}
        >
          <Text style={styles.teksTombolSekunder}>
            <Ionicons name="camera" size={15} /> Ambil foto nota
          </Text>
        </Pressable>
      )}

      <Text style={styles.totalPreview}>Total: {formatRupiah(total)}</Text>
      {error !== "" && <Text style={styles.pesanError}>{error}</Text>}

      <Pressable
        style={[styles.tombolUtama, menyimpan && { opacity: 0.6 }]}
        onPress={handleSimpan}
        disabled={menyimpan}
      >
        {menyimpan ? (
          <ActivityIndicator color={warna.putih} />
        ) : (
          <Text style={styles.teksTombolUtama}>Simpan</Text>
        )}
      </Pressable>
      <Pressable style={styles.tombolSekunder} onPress={() => router.back()}>
        <Text style={styles.teksTombolSekunder}>Batal</Text>
      </Pressable>

      {/* Kamera tampil layar penuh di atas form saat kameraTerbuka = true */}
      <Modal
        visible={kameraTerbuka}
        animationType="slide"
        onRequestClose={() => setKameraTerbuka(false)}
      >
        <KameraNota
          onFotoDiambil={handleFotoDiambil}
          onTutup={() => setKameraTerbuka(false)}
        />
      </Modal>
    </ScrollView>
  );
}

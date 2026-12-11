// =============================================
// HALAMAN UTAMA MyDuro - Riwayat Transaksi
// =============================================
import { useMemo, useState } from "react";
import { View, Text, ScrollView, Pressable, ActivityIndicator, RefreshControl } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { eksporCsv } from "../utils/ekspor";
import { hitungRingkasan, formatRupiah } from "../utils/hitung";
import { styles, warna } from "../styles/styles";
import { JenisTransaksi } from "../types/transaksi";
import { useTransaksi } from "../context/TransaksiContext";
import { useAuth } from "../context/AuthContext";
import ErrorMessage from "../components/ErrorMessage";
import TransaksiCard from "../components/TransaksiCard";

type Filter = "semua" | JenisTransaksi;
const OPSI_FILTER: Filter[] = ["semua", "penjualan", "pembelian"];

export default function Index() {
  const router = useRouter();
  const { daftar, loading, error, muatUlang } = useTransaksi();
  const { user, namaToko, signOut } = useAuth();
  const [filter, setFilter] = useState<Filter>("semua");
  const [refreshing, setRefreshing] = useState<boolean>(false);

  // Pull-to-refresh: tarik layar ke bawah untuk mengambil data terbaru dari Supabase
  const handleRefresh = async () => {
    setRefreshing(true);
    await muatUlang();
    setRefreshing(false);
  };

  // Modul 5: ekspor daftar yang sedang tampil (sesuai filter) ke file CSV lalu dibagikan
  const [mengekspor, setMengekspor] = useState<boolean>(false);
  const [pesanEkspor, setPesanEkspor] = useState<string>("");

  const handleEkspor = async () => {
    setMengekspor(true);
    setPesanEkspor("");
    try {
      await eksporCsv(daftarTampil);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (err) {
      setPesanEkspor(err instanceof Error ? err.message : "Gagal mengekspor data.");
    } finally {
      setMengekspor(false);
    }
  };

  // Dihitung ulang hanya jika daftar berubah
  const ringkasan = useMemo(() => hitungRingkasan(daftar), [daftar]);

  // Dihitung ulang hanya jika daftar atau filter berubah
  const daftarTampil = useMemo(
    () => (filter === "semua" ? daftar : daftar.filter((trx) => trx.jenis === filter)),
    [daftar, filter]
  );

  if (loading) {
    return (
      <View style={styles.tengah}>
        <ActivityIndicator size="large" color={warna.utama} />
      </View>
    );
  }

  if (error && daftar.length === 0) {
    return <ErrorMessage pesan={error} onCobaLagi={muatUlang} />;
  }

  const untung = ringkasan.selisih >= 0;

  return (
    <View style={styles.container}>
      <ScrollView
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}
      >
        {/* ---------- HEADER ---------- */}
        <View style={styles.header}>
          <View style={styles.headerBaris}>
            <View style={styles.headerKiri}>
              <Ionicons name="storefront" size={28} color={warna.putih} />
              <Text style={styles.judulApp}>MyDuro</Text>
            </View>

            <View style={styles.headerKiri}>
              {/* Modul 3: buka katalog barang yang datanya diambil dari API */}
              <Pressable
                style={[styles.tombolTambah, { marginRight: 8 }]}
                onPress={() => router.push("/barang")}
              >
                <Ionicons name="cube" size={16} color={warna.utama} />
                <Text style={styles.teksTombol}>Katalog</Text>
              </Pressable>

              {/* push: membuka halaman tambah di atas stack */}
              <Pressable style={styles.tombolTambah} onPress={() => router.push("/tambah")}>
                <Ionicons name="add" size={18} color={warna.utama} />
                <Text style={styles.teksTombol}>Tambah</Text>
              </Pressable>

              {/* Modul 4: keluar -> sesi dihapus, route guard otomatis kembali ke /login */}
              <Pressable
                style={[styles.tombolTambah, { marginLeft: 8, paddingHorizontal: 10 }]}
                onPress={signOut}
              >
                <Ionicons name="log-out-outline" size={18} color={warna.utama} />
              </Pressable>
            </View>
          </View>
          <Text style={styles.subJudul}>
            {namaToko ?? user?.email ?? "Toko"} · {ringkasan.jumlahTransaksi} transaksi
          </Text>

          {/* ---------- RINGKASAN ---------- */}
          <View style={styles.ringkasanBaris}>
            <View style={[styles.kotakRingkasan, { marginRight: 6 }]}>
              <Ionicons name="trending-up" size={20} color={warna.hijau} />
              <Text style={styles.labelRingkasan}>Penjualan</Text>
              <Text style={[styles.nilaiRingkasan, { color: warna.hijau }]}>
                {formatRupiah(ringkasan.totalPenjualan)}
              </Text>
            </View>

            <View style={[styles.kotakRingkasan, { marginLeft: 6 }]}>
              <Ionicons name="trending-down" size={20} color={warna.merah} />
              <Text style={styles.labelRingkasan}>Pembelian</Text>
              <Text style={[styles.nilaiRingkasan, { color: warna.merah }]}>
                {formatRupiah(ringkasan.totalPembelian)}
              </Text>
            </View>
          </View>

          <View style={styles.kotakSelisih}>
            <Text style={styles.labelRingkasan}>Selisih (penjualan − pembelian)</Text>
            <Text
              style={{
                fontSize: 22,
                fontWeight: "bold",
                color: untung ? warna.hijau : warna.merah,
              }}
            >
              {formatRupiah(ringkasan.selisih)}
            </Text>
          </View>
        </View>

        {/* ---------- FILTER + DAFTAR TRANSAKSI ---------- */}
        <View style={styles.isi}>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <Text style={styles.judulBagian}>Riwayat Transaksi</Text>
            {/* Modul 5: ekspor CSV (expo-file-system + expo-sharing) */}
            <Pressable
              style={[styles.chip, { flexDirection: "row", alignItems: "center", marginTop: 12 }]}
              onPress={handleEkspor}
              disabled={mengekspor}
            >
              {mengekspor ? (
                <ActivityIndicator size="small" color={warna.utama} />
              ) : (
                <Ionicons name="download-outline" size={14} color={warna.utama} />
              )}
              <Text style={[styles.teksChip, { marginLeft: 4 }]}>Ekspor CSV</Text>
            </Pressable>
          </View>
          {pesanEkspor !== "" && <Text style={styles.pesanError}>{pesanEkspor}</Text>}

          <View style={styles.filterBaris}>
            {OPSI_FILTER.map((opsi) => (
              <Pressable
                key={opsi}
                style={[styles.chip, filter === opsi && styles.chipAktif]}
                onPress={() => setFilter(opsi)}
              >
                <Text style={[styles.teksChip, filter === opsi && styles.teksChipAktif]}>
                  {opsi}
                </Text>
              </Pressable>
            ))}
          </View>

          {daftarTampil.length === 0 ? (
            <Text style={styles.kosong}>Belum ada transaksi.</Text>
          ) : (
            daftarTampil.map((trx) => (
              <TransaksiCard
                key={trx.id}
                data={trx}
                onPress={() =>
                  router.push({ pathname: "../detail/[id]", params: { id: trx.id } })
                }
              />
            ))
          )}
        </View>
      </ScrollView>
    </View>
  );
}


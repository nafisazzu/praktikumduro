import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Linking,
  Platform,
  View,
  Text,
  ScrollView,
  Pressable,
} from "react-native";
import { Image } from "expo-image";
import { useLocalSearchParams, useRouter } from "expo-router";
import { ambilUrlNota } from "../../services/notaService";
import { formatKoordinat, urlPeta } from "../../utils/lokasi";
import { useTransaksi } from "../../context/TransaksiContext";
import { hitungTotal, formatRupiah, formatTanggal, kodeTransaksi } from "../../utils/hitung";
import { styles, warna } from "../../styles/styles";

function BarisDetail({ label, nilai }: { label: string; nilai: string }) {
  return (
    <View style={styles.barisDetail}>
      <Text style={styles.labelDetail}>{label}</Text>
      <Text style={styles.nilaiDetail}>{nilai}</Text>
    </View>
  );
}

export default function DetailTransaksi() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { daftar, hapusTransaksi } = useTransaksi();
  const trx = daftar.find((t) => t.id === id);
  const [error, setError] = useState<string>("");

  // ---- Modul 5: foto nota dimuat dari Supabase Storage lewat signed URL ----
  const [urlNota, setUrlNota] = useState<string | null>(null);
  const [memuatNota, setMemuatNota] = useState<boolean>(false);
  const [notaGagal, setNotaGagal] = useState<boolean>(false);
  const pathNota = trx?.fotoNota;

  useEffect(() => {
    if (!pathNota) return;
    let batal = false; // cegah setState setelah halaman ditutup
    setMemuatNota(true);
    setNotaGagal(false);
    ambilUrlNota(pathNota)
      .then((url) => {
        if (!batal) setUrlNota(url);
      })
      .catch(() => {
        if (!batal) setNotaGagal(true);
      })
      .finally(() => {
        if (!batal) setMemuatNota(false);
      });
    return () => {
      batal = true;
    };
  }, [pathNota]);

  const handleBukaPeta = () => {
    if (trx?.latitude === undefined || trx?.longitude === undefined) return;
    Linking.openURL(urlPeta(trx.latitude, trx.longitude)).catch(() =>
      setError("Tidak dapat membuka peta.")
    );
  };

  const handleKembali = () => {
    // canGoBack: pengaman jika halaman dibuka tanpa riwayat sebelumnya
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/");
    }
  };

  // DELETE: minta konfirmasi dulu (Alert.alert tidak punya tombol di web, jadi pakai confirm)
  const handleHapus = () => {
    if (!trx) return;
    const jalankan = async () => {
      try {
        await hapusTransaksi(trx.id);
        handleKembali();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Gagal menghapus transaksi.");
      }
    };
    if (Platform.OS === "web") {
      if (window.confirm("Hapus transaksi ini?")) jalankan();
    } else {
      Alert.alert("Hapus transaksi", "Transaksi ini akan dihapus permanen.", [
        { text: "Batal", style: "cancel" },
        { text: "Hapus", style: "destructive", onPress: jalankan },
      ]);
    }
  };

  if (!trx) {
    return (
      <View style={styles.tengah}>
        <Text>Transaksi tidak ditemukan.</Text>
        <Pressable style={styles.tombolUtama} onPress={handleKembali}>
          <Text style={styles.teksTombolUtama}>Kembali</Text>
        </Pressable>
      </View>
    );
  }

  const isPenjualan = trx.jenis === "penjualan";

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.isi}>
      <View style={styles.kartuDetail}>
        <BarisDetail label="Kode" nilai={kodeTransaksi(trx.id)} />
        <BarisDetail label="Tanggal" nilai={formatTanggal(trx.tanggal)} />
        <BarisDetail label="Jenis" nilai={trx.jenis} />
        <BarisDetail label="Barang" nilai={trx.namaBarang} />
        <BarisDetail label="Jumlah" nilai={`${trx.jumlah} ${trx.satuan}`} />
        <BarisDetail label="Harga satuan" nilai={formatRupiah(trx.hargaSatuan)} />
        <BarisDetail label="Catatan" nilai={trx.catatan ?? "-"} />
        <BarisDetail
          label="Lokasi"
          nilai={
            trx.latitude !== undefined && trx.longitude !== undefined
              ? formatKoordinat(trx.latitude, trx.longitude)
              : "-"
          }
        />
        <Text
          style={[
            styles.totalPreview,
            { color: isPenjualan ? warna.hijau : warna.merah },
          ]}
        >
          Total: {formatRupiah(hitungTotal(trx))}
        </Text>
      </View>

      {trx.latitude !== undefined && trx.longitude !== undefined && (
        <Pressable style={styles.tombolSekunder} onPress={handleBukaPeta}>
          <Text style={styles.teksTombolSekunder}>Buka lokasi di peta</Text>
        </Pressable>
      )}

      {/* Foto nota: loading -> gagal -> tampil */}
      {pathNota && (
        <View style={{ marginTop: 16 }}>
          <Text style={styles.label}>Foto nota</Text>
          {memuatNota && <ActivityIndicator color={warna.utama} />}
          {notaGagal && <Text style={styles.pesanError}>Foto nota gagal dimuat.</Text>}
          {urlNota && !notaGagal && (
            <Image source={{ uri: urlNota }} style={styles.gambarDetail} contentFit="contain" />
          )}
        </View>
      )}

      {error !== "" && <Text style={styles.pesanError}>{error}</Text>}

      <Pressable style={styles.tombolUtama} onPress={handleKembali}>
        <Text style={styles.teksTombolUtama}>Kembali</Text>
      </Pressable>
      <Pressable
        style={[styles.tombolSekunder, { borderColor: warna.merah }]}
        onPress={handleHapus}
      >
        <Text style={[styles.teksTombolSekunder, { color: warna.merah }]}>Hapus Transaksi</Text>
      </Pressable>
    </ScrollView>
  );
}
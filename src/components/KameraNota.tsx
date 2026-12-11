// =============================================
// DEVICE ACCESS 2: KAMERA (Modul 5 - expo-camera)
// Komponen layar penuh untuk memotret nota. Mengikuti alur modul:
//   1) cek permission  2) minta izin  3) tampilkan CameraView  4) ambil foto
// Codelab 3: tombol Ganti Kamera = state `facing` ("back" | "front")
// =============================================
import { useRef, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { CameraType, CameraView, useCameraPermissions } from "expo-camera";
import * as Haptics from "expo-haptics";
import { Ionicons } from "@expo/vector-icons";
import { styles, warna } from "../styles/styles";

interface KameraNotaProps {
  onFotoDiambil: (uri: string) => void; // dipanggil dengan alamat file foto
  onTutup: () => void;
}

export default function KameraNota({ onFotoDiambil, onTutup }: KameraNotaProps) {
  // ---------- STATE ----------
  const [permission, requestPermission] = useCameraPermissions();
  const [facing, setFacing] = useState<CameraType>("back"); // Codelab 3
  const [memotret, setMemotret] = useState<boolean>(false);
  const [pesan, setPesan] = useState<string>("");
  const kameraRef = useRef<CameraView>(null); // "remote control" untuk memanggil takePictureAsync

  // ---------- FUNCTION ----------
  const gantiKamera = () => {
    setFacing((sekarang) => (sekarang === "back" ? "front" : "back"));
  };

  const ambilFoto = async () => {
    if (memotret || !kameraRef.current) return; // cegah tekan berkali-kali
    setMemotret(true);
    setPesan("");
    try {
      const foto = await kameraRef.current.takePictureAsync({ quality: 0.5 }); // 0.5 = file lebih kecil
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      onFotoDiambil(foto.uri);
    } catch {
      setPesan("Gagal mengambil foto. Coba lagi.");
    } finally {
      setMemotret(false);
    }
  };

  // ---------- CONDITIONAL RENDERING (sama seperti modul) ----------
  // Status permission masih dimuat
  if (!permission) {
    return (
      <View style={styles.tengah}>
        <ActivityIndicator color={warna.utama} />
        <Text style={styles.teksInfo}>Memeriksa permission kamera...</Text>
      </View>
    );
  }

  // Izin belum diberikan
  if (!permission.granted) {
    return (
      <View style={styles.tengah}>
        <Text style={{ color: warna.teks, textAlign: "center", marginBottom: 12 }}>
          Aplikasi membutuhkan akses kamera untuk memotret nota.
        </Text>
        <Pressable style={styles.tombolUtama} onPress={requestPermission}>
          <Text style={styles.teksTombolUtama}>Izinkan Kamera</Text>
        </Pressable>
        <Pressable style={styles.tombolSekunder} onPress={onTutup}>
          <Text style={styles.teksTombolSekunder}>Batal</Text>
        </Pressable>
      </View>
    );
  }

  // ---------- MAIN RENDER ----------
  // CameraView WAJIB punya ukuran (flex: 1), kalau tidak layar tampak kosong (debug di modul)
  return (
    <View style={{ flex: 1, backgroundColor: "#000" }}>
      <CameraView ref={kameraRef} style={{ flex: 1 }} facing={facing} />

      <View style={tambahan.panel}>
        <Pressable style={tambahan.tombolKecil} onPress={onTutup}>
          <Ionicons name="close" size={26} color="#fff" />
        </Pressable>

        <Pressable
          style={[tambahan.tombolFoto, memotret && { opacity: 0.5 }]}
          onPress={ambilFoto}
          disabled={memotret}
        >
          <View style={tambahan.lingkaranDalam} />
        </Pressable>

        <Pressable style={tambahan.tombolKecil} onPress={gantiKamera}>
          <Ionicons name="camera-reverse" size={26} color="#fff" />
        </Pressable>
      </View>

      {pesan !== "" && <Text style={tambahan.pesan}>{pesan}</Text>}
    </View>
  );
}

const tambahan = StyleSheet.create({
  panel: {
    position: "absolute",
    bottom: 32,
    left: 0,
    right: 0,
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
  },
  tombolKecil: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  tombolFoto: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 4,
    borderColor: "#fff",
    justifyContent: "center",
    alignItems: "center",
  },
  lingkaranDalam: { width: 56, height: 56, borderRadius: 28, backgroundColor: "#fff" },
  pesan: {
    position: "absolute",
    top: 60,
    alignSelf: "center",
    color: "#fff",
    backgroundColor: "rgba(220,38,38,0.85)",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
});

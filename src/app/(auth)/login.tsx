// =============================================
// DAFTAR & MASUK (Modul 4 - Codelab 3)
// =============================================
import { useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { supabase } from "../../lib/supabase";
import { styles, warna } from "../../styles/styles";

interface Pesan {
  jenis: "error" | "sukses";
  teks: string;
}

export default function Login() {
  const [namaToko, setNamaToko] = useState<string>("");
  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [isRegistering, setIsRegistering] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [pesan, setPesan] = useState<Pesan | null>(null);

  const handleAuth = async () => {
    if (loading) return; // cegah submit ganda

    // .trim(): keyboard HP sering menambah spasi di akhir email
    const cleanEmail = email.trim();
    const cleanNama = namaToko.trim();

    if (cleanEmail === "" || password === "") {
      setPesan({ jenis: "error", teks: "Email dan password wajib diisi." });
      return;
    }
    if (isRegistering && cleanNama === "") {
      setPesan({ jenis: "error", teks: "Nama toko wajib diisi saat mendaftar." });
      return;
    }

    setLoading(true);
    setPesan(null);
    try {
      if (isRegistering) {
        // DAFTAR: nama toko dikirim sebagai metadata user
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: { data: { nama_toko: cleanNama } },
        });
        if (error) throw error;

        if (!data.session) {
          // "Confirm email" masih aktif di Supabase -> user harus klik link di email dulu
          setPesan({
            jenis: "sukses",
            teks: "Pendaftaran berhasil. Cek email kamu untuk konfirmasi, lalu masuk.",
          });
          setIsRegistering(false);
        }
        // Kalau session ada, AuthContext + route guard otomatis mengarahkan ke beranda
      } else {
        // MASUK
        const { error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });
        if (error) throw error;
        // Berhasil: onAuthStateChange di AuthContext -> route guard pindah ke beranda
      }
    } catch (err) {
      setPesan({
        jenis: "error",
        teks: err instanceof Error ? err.message : "Terjadi kesalahan. Coba lagi.",
      });
    } finally {
      setLoading(false);
    }
  };

  const gantiMode = () => {
    setIsRegistering((prev) => !prev);
    setPesan(null);
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={[styles.isi, { flexGrow: 1, justifyContent: "center" }]}
      keyboardShouldPersistTaps="handled"
    >
      <View style={{ alignItems: "center", marginBottom: 24 }}>
        <Ionicons name="storefront" size={56} color={warna.utama} />
        <Text style={{ fontSize: 28, fontWeight: "bold", color: warna.utama, marginTop: 8 }}>
          MyDuro
        </Text>
        <Text style={styles.subJudulGelap}>
          {isRegistering ? "Daftarkan toko kamu" : "Masuk untuk mengelola transaksi toko"}
        </Text>
      </View>

      <View style={styles.kartuDetail}>
        {isRegistering && (
          <>
            <Text style={styles.label}>Nama toko</Text>
            <TextInput
              style={styles.input}
              placeholder="Contoh: Toko Madura Barokah"
              value={namaToko}
              onChangeText={setNamaToko}
              editable={!loading}
            />
          </>
        )}

        <Text style={styles.label}>Email</Text>
        <TextInput
          style={styles.input}
          placeholder="nama@email.com"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          value={email}
          onChangeText={setEmail}
          editable={!loading}
        />

        <Text style={styles.label}>Password</Text>
        <TextInput
          style={styles.input}
          placeholder="Minimal 6 karakter"
          secureTextEntry
          autoCapitalize="none"
          value={password}
          onChangeText={setPassword}
          editable={!loading}
        />

        {pesan && (
          <Text
            style={[styles.pesanError, pesan.jenis === "sukses" && { color: warna.hijau }]}
          >
            {pesan.teks}
          </Text>
        )}

        <Pressable
          style={[styles.tombolUtama, loading && { opacity: 0.6 }]}
          onPress={handleAuth}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color={warna.putih} />
          ) : (
            <Text style={styles.teksTombolUtama}>{isRegistering ? "Daftar" : "Masuk"}</Text>
          )}
        </Pressable>

        <Pressable style={{ marginTop: 16, alignItems: "center" }} onPress={gantiMode} disabled={loading}>
          <Text style={{ color: warna.utama, fontWeight: "bold" }}>
            {isRegistering ? "Sudah punya akun? Masuk di sini" : "Belum punya akun? Daftar di sini"}
          </Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

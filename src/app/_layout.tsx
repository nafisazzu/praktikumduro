import { useEffect } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { Stack, useRouter, useSegments } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { AuthProvider, useAuth } from "../context/AuthContext";
import { TransaksiProvider } from "../context/TransaksiContext";
import { styles, warna } from "../styles/styles";

// =============================================
// ROUTE GUARD (Modul 4 - Codelab 4)
// Belum login -> paksa ke /login. Sudah login tapi di halaman login -> ke beranda.
// =============================================
function RootNavigator() {
  const { user, isLoading } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  const grup: string | undefined = segments[0];
  const diHalamanAuth = grup === "(auth)";
  const perluRedirect = !isLoading && ((!user && !diHalamanAuth) || (!!user && diHalamanAuth));

  useEffect(() => {
    if (isLoading) return; // jangan redirect sebelum status login pasti
    if (!user && !diHalamanAuth) {
      router.replace("/login");
    } else if (user && diHalamanAuth) {
      router.replace("/");
    }
  }, [user, isLoading, diHalamanAuth, router]);

  return (
    <>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: warna.utama },
          headerTintColor: warna.putih,
          headerTitleAlign: "center",
        }}
      >
        <Stack.Screen name="(auth)" options={{ headerShown: false }} />
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="tambah" options={{ title: "Tambah Transaksi" }} />
        <Stack.Screen name="detail/[id]" options={{ title: "Detail Transaksi" }} />
        <Stack.Screen name="barang/index" options={{ title: "Katalog Barang" }} />
        <Stack.Screen name="barang/[id]" options={{ title: "Detail Barang" }} />
      </Stack>

      {/* Spinner menutupi layar selama cek sesi / redirect -> tidak ada "flicker" */}
      {(isLoading || perluRedirect) && (
        <View style={[StyleSheet.absoluteFill, styles.tengah]}>
          <ActivityIndicator size="large" color={warna.utama} />
        </View>
      )}
    </>
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <TransaksiProvider>
        <RootNavigator />
      </TransaksiProvider>
    </AuthProvider>
  );
}

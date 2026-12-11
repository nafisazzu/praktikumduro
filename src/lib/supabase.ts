// =============================================
// CLOUD BRIDGE (Modul 4 - Codelab 2)
// Satu client Supabase (singleton) yang dipakai di seluruh aplikasi.
// Sesi login disimpan lewat expo-secure-store (Keychain iOS / Keystore Android).
// =============================================
import { createClient } from "@supabase/supabase-js";
import * as SecureStore from "expo-secure-store";
import { AppState, Platform } from "react-native";

// URL & Anon Key dibaca dari file .env, JANGAN ditulis langsung di kode
const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    "EXPO_PUBLIC_SUPABASE_URL / EXPO_PUBLIC_SUPABASE_ANON_KEY belum diisi. " +
      "Buat file .env (lihat .env.example), lalu jalankan ulang: npx expo start -c"
  );
}

// Adapter 1 (HP): Supabase menyimpan token ke SecureStore (terenkripsi)
const SecureStoreAdapter = {
  getItem: (key: string) => SecureStore.getItemAsync(key),
  setItem: (key: string, value: string) => SecureStore.setItemAsync(key, value),
  removeItem: (key: string) => SecureStore.deleteItemAsync(key),
};

// Adapter 2 (Web): SecureStore tidak tersedia di browser, pakai localStorage.
// typeof window dicek karena build web "static" dirender dulu di server (tanpa window).
const WebStorageAdapter = {
  getItem: (key: string) =>
    Promise.resolve(typeof window === "undefined" ? null : window.localStorage.getItem(key)),
  setItem: (key: string, value: string) => {
    if (typeof window !== "undefined") window.localStorage.setItem(key, value);
    return Promise.resolve();
  },
  removeItem: (key: string) => {
    if (typeof window !== "undefined") window.localStorage.removeItem(key);
    return Promise.resolve();
  },
};

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: Platform.OS === "web" ? WebStorageAdapter : SecureStoreAdapter,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false, // di React Native tidak ada URL callback dari browser
  },
});

// Token hanya di-refresh otomatis saat aplikasi sedang dibuka (foreground)
if (Platform.OS !== "web") {
  AppState.addEventListener("change", (state) => {
    if (state === "active") {
      supabase.auth.startAutoRefresh();
    } else {
      supabase.auth.stopAutoRefresh();
    }
  });
}

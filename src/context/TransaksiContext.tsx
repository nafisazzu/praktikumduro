import { createContext, useCallback, useContext, useEffect, useState, ReactNode } from "react";
import { Transaksi } from "../types/transaksi";
import { useAuth } from "./AuthContext";
import {
  getDaftarTransaksi,
  hapusTransaksiDb,
  tambahTransaksiDb,
} from "../services/transaksiService";

interface TransaksiContextType {
  daftar: Transaksi[];
  loading: boolean;
  error: string;
  muatUlang: () => Promise<void>;
  tambahTransaksi: (data: Omit<Transaksi, "id">) => Promise<void>;
  hapusTransaksi: (id: string) => Promise<void>;
}

const TransaksiContext = createContext<TransaksiContextType | null>(null);

export function TransaksiProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const userId = user?.id;

  const [daftar, setDaftar] = useState<Transaksi[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>("");

  // awal = true  -> tampilkan loading layar penuh (pertama kali / ganti akun)
  // awal = false -> pull-to-refresh, daftar lama tetap terlihat
  const muat = useCallback(
    async (awal: boolean) => {
      if (!userId) {
        // Logout: kosongkan data supaya tidak bocor ke akun berikutnya
        setDaftar([]);
        setError("");
        setLoading(false);
        return;
      }
      if (awal) setLoading(true);
      setError("");
      try {
        setDaftar(await getDaftarTransaksi());
      } catch (err) {
        setError(err instanceof Error ? err.message : "Gagal memuat transaksi");
      } finally {
        setLoading(false);
      }
    },
    [userId]
  );

  useEffect(() => {
    muat(true);
  }, [muat]);

  const muatUlang = () => muat(false);

  const tambahTransaksi = async (data: Omit<Transaksi, "id">) => {
    if (!userId) throw new Error("Kamu belum login.");
    const baru = await tambahTransaksiDb(userId, data);
    setDaftar((prev) => [baru, ...prev]);
  };

  const hapusTransaksi = async (id: string) => {
    await hapusTransaksiDb(id);
    setDaftar((prev) => prev.filter((t) => t.id !== id));
  };

  return (
    <TransaksiContext.Provider
      value={{ daftar, loading, error, muatUlang, tambahTransaksi, hapusTransaksi }}
    >
      {children}
    </TransaksiContext.Provider>
  );
}

export function useTransaksi() {
  const ctx = useContext(TransaksiContext);
  if (!ctx) throw new Error("useTransaksi harus dipakai di dalam TransaksiProvider");
  return ctx;
}

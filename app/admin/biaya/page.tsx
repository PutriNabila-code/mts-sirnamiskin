
"use client";

import { useEffect, useState } from "react";
import { supabase } from "../../utils/supabase";

type Biaya = {
  id: number;
  program_kelas: string;
  biaya_pendaftaran: number;
  infak_bangunan: number;
  infak_bulanan: number;
  buku_penunjang: number;
  pembelian_seragam: number;
  biaya_ekstrakurikuler: number;
  biaya_prasarana_pesantren: number;
  syahriah_pesantren: number;
};

const urutanProgram = ["Reguler", "KBP", "Fullday", "Boarding"];

const rupiah = (angka: number) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(angka) || 0);

const rincian = [
  { key: "biaya_pendaftaran", label: "Biaya Pendaftaran" },
  { key: "infak_bangunan", label: "Infak Bangunan" },
  { key: "infak_bulanan", label: "Infak Bulanan" },
  { key: "buku_penunjang", label: "Buku Penunjang Pembelajaran" },
  { key: "pembelian_seragam", label: "Pembelian Seragam" },
  { key: "biaya_ekstrakurikuler", label: "Biaya Ekstrakurikuler" },
  {
    key: "biaya_prasarana_pesantren",
    label: "Biaya Prasarana Pesantren",
  },
  { key: "syahriah_pesantren", label: "Syahriah Pesantren" },
] as const;

export default function KelolaBiayaPage() {
  const [data, setData] = useState<Biaya[]>([]);
  const [loading, setLoading] = useState(true);
  const [menyimpan, setMenyimpan] = useState<number | null>(null);
  const [menyimpanSeragam, setMenyimpanSeragam] = useState(false);
  const [pesan, setPesan] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    loadBiaya();
  }, []);

  // AMBIL DATA BIAYA
  async function loadBiaya() {
    setLoading(true);
    setError("");

    try {
      const { data: biaya, error: errorBiaya } = await supabase
        .from("biaya_spmb")
        .select("*")
        .order("id", { ascending: true });

      if (errorBiaya) throw errorBiaya;

      if (!biaya || biaya.length === 0) {
        setData([]);
        setError("Data biaya SPMB belum tersedia.");
        return;
      }

      const hasil = [...biaya].sort((a, b) => {
        const posisiA = urutanProgram.indexOf(a.program_kelas);
        const posisiB = urutanProgram.indexOf(b.program_kelas);

        return (
          (posisiA === -1 ? 999 : posisiA) -
          (posisiB === -1 ? 999 : posisiB)
        );
      });

      setData(hasil as Biaya[]);
    } catch (err: any) {
      setData([]);
      setError(err.message || "Gagal mengambil data biaya.");
    } finally {
      setLoading(false);
    }
  }

  // UBAH NILAI INPUT
  function ubahNilai(
    id: number,
    kolom: keyof Biaya,
    nilai: string
  ) {
    setData((sebelumnya) =>
      sebelumnya.map((item) =>
        item.id === id
          ? { ...item, [kolom]: Number(nilai) || 0 }
          : item
      )
    );
  }

  // UBAH SERAGAM SEMUA PROGRAM
  function ubahSeragam(nilai: string) {
    const harga = Number(nilai) || 0;

    setData((sebelumnya) =>
      sebelumnya.map((item) => ({
        ...item,
        pembelian_seragam: harga,
      }))
    );
  }

  // HITUNG TOTAL
  function hitungTotal(item: Biaya) {
    return (
      Number(item.biaya_pendaftaran || 0) +
      Number(item.infak_bangunan || 0) +
      Number(item.infak_bulanan || 0) +
      Number(item.buku_penunjang || 0) +
      Number(item.pembelian_seragam || 0) +
      Number(item.biaya_ekstrakurikuler || 0) +
      Number(item.biaya_prasarana_pesantren || 0) +
      Number(item.syahriah_pesantren || 0)
    );
  }

  // SIMPAN BIAYA PROGRAM
  async function simpanBiaya(item: Biaya) {
    setMenyimpan(item.id);
    setPesan("");
    setError("");

    try {
      // PERIKSA SESI LOGIN ADMIN
      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (authError) throw authError;

      const userId = authData.user?.id;

      if (!userId) {
        throw new Error(
          "Sesi login admin tidak ditemukan. Silakan login kembali."
        );
      }

      const perubahan = {
        biaya_pendaftaran: Number(item.biaya_pendaftaran),
        infak_bangunan: Number(item.infak_bangunan),
        infak_bulanan: Number(item.infak_bulanan),
        buku_penunjang: Number(item.buku_penunjang),
        pembelian_seragam: Number(item.pembelian_seragam),
        biaya_ekstrakurikuler: Number(item.biaya_ekstrakurikuler),
        biaya_prasarana_pesantren: Number(
          item.biaya_prasarana_pesantren
        ),
        syahriah_pesantren: Number(item.syahriah_pesantren),
      };

      // UPDATE DATA
      const { data: hasil, error: errorSimpan } = await supabase
        .from("biaya_spmb")
        .update(perubahan)
        .eq("id", item.id)
        .select("id, program_kelas");

      if (errorSimpan) {
        throw new Error(errorSimpan.message);
      }

      if (!hasil || hasil.length === 0) {
        throw new Error(
          `Tidak ada data yang berhasil diperbarui.
UID login: ${userId}
ID biaya: ${item.id}
Program: ${item.program_kelas}

Periksa izin UPDATE Supabase dan kecocokan ID data.`
        );
      }

      setPesan(
        `Alhamdulillah! Biaya ${item.program_kelas} berhasil disimpan.`
      );

      await loadBiaya();
    } catch (err: any) {
      setError("Gagal menyimpan biaya: " + err.message);
    } finally {
      setMenyimpan(null);
    }
  }

  // SIMPAN SERAGAM SEMUA PROGRAM
  async function simpanSeragam() {
    if (data.length === 0) return;

    setMenyimpanSeragam(true);
    setPesan("");
    setError("");

    try {
      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (authError) throw authError;

      if (!authData.user?.id) {
        throw new Error(
          "Sesi login admin tidak ditemukan. Silakan login kembali."
        );
      }

      const hargaSeragam =
        Number(data[0].pembelian_seragam) || 0;

      for (const item of data) {
        const { data: hasil, error: errorSimpan } = await supabase
          .from("biaya_spmb")
          .update({
            pembelian_seragam: hargaSeragam,
          })
          .eq("id", item.id)
          .select("id, program_kelas, pembelian_seragam");

        if (errorSimpan) {
          throw new Error(
            `${item.program_kelas}: ${errorSimpan.message}`
          );
        }

        if (!hasil || hasil.length === 0) {
          throw new Error(
            `Harga seragam ${item.program_kelas} tidak berhasil disimpan. Periksa izin UPDATE Supabase.`
          );
        }

        if (
          Number(hasil[0].pembelian_seragam) !== hargaSeragam
        ) {
          throw new Error(
            `Harga seragam ${item.program_kelas} tidak sesuai.`
          );
        }
      }

      setPesan(
        "Alhamdulillah! Harga seragam berhasil disimpan untuk semua program kelas."
      );

      await loadBiaya();
    } catch (err: any) {
      setError("Gagal menyimpan harga seragam: " + err.message);
    } finally {
      setMenyimpanSeragam(false);
    }
  }

  // TAMPILAN
  return (
    <main className="min-h-screen bg-gray-50 px-4 py-8 md:px-8">
      <div className="mx-auto max-w-5xl">

        {/* HEADER */}
        <div className="mb-8">
          <p className="text-sm font-bold uppercase tracking-[0.25em] text-green-600">
            SPMB ONLINE
          </p>

          <h1 className="mt-2 text-3xl font-black text-slate-900 md:text-4xl">
            Kelola Biaya SPMB
          </h1>

          <p className="mt-2 text-slate-600">
            Kelola Program Kelas & Rincian Biaya MTs SIRNAMISKIN
            Tahun Pelajaran 2026/2027.
          </p>

          <button
            type="button"
            onClick={() => (window.location.href = "/admin/spmb")}
            className="mt-5 rounded-xl border border-gray-200 bg-white px-5 py-3 font-bold text-slate-700 shadow-sm transition hover:bg-gray-100"
          >
            ← Kembali ke SPMB
          </button>
        </div>

        {/* PESAN BERHASIL */}
        {pesan && (
          <div className="mb-6 rounded-xl border border-green-200 bg-green-50 p-4 font-semibold text-green-700">
            {pesan}
          </div>
        )}

        {/* PESAN ERROR */}
        {error && (
          <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-5 text-red-700">
            <h3 className="font-black">Terjadi Masalah</h3>

            <p className="mt-2 text-sm whitespace-pre-wrap">
              {error}
            </p>

            <button
              type="button"
              onClick={loadBiaya}
              className="mt-4 rounded-xl bg-red-600 px-5 py-3 font-bold text-white transition hover:bg-red-700"
            >
              Coba Lagi
            </button>
          </div>
        )}

        {/* LOADING */}
        {loading ? (
          <div className="rounded-2xl border border-gray-200 bg-white p-12 text-center shadow-sm">
            <div className="text-4xl">⏳</div>
            <p className="mt-3 font-semibold text-slate-600">
              Memuat data biaya...
            </p>
          </div>
        ) : data.length === 0 ? (
          <div className="rounded-2xl border border-gray-200 bg-white p-12 text-center shadow-sm">
            <div className="text-5xl">📋</div>
            <h2 className="mt-4 text-xl font-bold text-slate-800">
              Data biaya belum dapat ditampilkan
            </h2>
            <p className="mt-2 text-slate-500">
              Silakan periksa pesan error di atas.
            </p>
          </div>
        ) : (
          <div className="space-y-8">

            {/* PROGRAM KELAS */}
            {data.map((item) => (
              <section
                key={item.id}
                className="overflow-hidden rounded-3xl border border-gray-200 bg-white shadow-sm"
              >
                <div className="border-b border-gray-200 bg-green-50 px-6 py-5">
                  <h2 className="text-2xl font-black text-slate-900">
                    {item.program_kelas === "Reguler"
                      ? "Kelas Reguler"
                      : item.program_kelas === "Boarding"
                      ? "Kelas Boarding"
                      : item.program_kelas === "Fullday"
                      ? "Kelas Fullday"
                      : item.program_kelas}
                  </h2>

                  <p className="mt-2 text-sm text-slate-600">
                    Program {item.program_kelas}. Rincian biaya mengikuti
                    ketentuan SPMB MTs SIRNAMISKIN Tahun Pelajaran 2026/2027.
                  </p>
                </div>

                <div className="space-y-4 p-6">
                  {rincian.map((kolom) => {
                    const nilai = Number(item[kolom.key] || 0);

                    if (
                      item.program_kelas !== "Boarding" &&
                      (
                        kolom.key === "biaya_prasarana_pesantren" ||
                        kolom.key === "syahriah_pesantren"
                      )
                    ) {
                      return null;
                    }

                    if (kolom.key === "pembelian_seragam") {
                      return (
                        <div key={kolom.key}>
                          <label className="mb-2 block text-sm font-semibold text-slate-700">
                            {kolom.label}
                          </label>

                          <div className="rounded-xl border border-green-200 bg-green-50 px-4 py-3">
                            <p className="font-bold text-green-700">
                              {rupiah(nilai)}
                            </p>
                            <p className="mt-1 text-xs text-green-700">
                              Harga diatur pada bagian Pembelian Seragam di bawah.
                            </p>
                          </div>
                        </div>
                      );
                    }

                    return (
                      <div key={kolom.key}>
                        <label className="mb-2 block text-sm font-semibold text-slate-700">
                          {kolom.label}
                        </label>

                        <div className="flex items-center overflow-hidden rounded-xl border border-gray-300 bg-white focus-within:border-green-500 focus-within:ring-2 focus-within:ring-green-100">
                          <span className="border-r border-gray-200 bg-gray-50 px-4 py-3 font-semibold text-slate-500">
                            Rp
                          </span>

                          <input
                            type="number"
                            min="0"
                            value={nilai}
                            onChange={(e) =>
                              ubahNilai(item.id, kolom.key, e.target.value)
                            }
                            className="w-full px-4 py-3 font-semibold text-slate-800 outline-none"
                          />
                        </div>

                        <p className="mt-1 text-xs text-slate-500">
                          {rupiah(nilai)}
                        </p>
                      </div>
                    );
                  })}

                  {/* TOTAL */}
                  <div className="mt-6 rounded-2xl bg-green-50 p-5">
                    <p className="text-sm font-bold text-green-800">
                      Jumlah Biaya {item.program_kelas}
                    </p>
                    <p className="mt-1 text-2xl font-black text-green-700">
                      {rupiah(hitungTotal(item))}
                    </p>
                  </div>

                  {/* SIMPAN */}
                  <button
                    type="button"
                    disabled={menyimpan === item.id}
                    onClick={() => simpanBiaya(item)}
                    className="w-full rounded-xl bg-green-600 px-5 py-4 font-bold text-white transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {menyimpan === item.id
                      ? "Menyimpan..."
                      : `💾 Simpan Perubahan ${item.program_kelas}`}
                  </button>
                </div>
              </section>
            ))}

            {/* SERAGAM */}
            <section className="rounded-3xl border border-green-200 bg-white p-6 shadow-sm">
              <h2 className="text-2xl font-black text-slate-900">
                Pembelian Seragam
              </h2>

              <p className="mt-2 text-slate-600">
                Ubah harga pembelian seragam. Harga ini berlaku untuk
                semua program kelas.
              </p>

              <label className="mb-2 mt-5 block font-semibold text-slate-700">
                Biaya Pembelian Seragam
              </label>

              <div className="flex items-center overflow-hidden rounded-xl border-2 border-green-300 bg-white focus-within:border-green-500 focus-within:ring-2 focus-within:ring-green-100">
                <span className="border-r border-green-200 bg-green-50 px-4 py-4 font-bold text-green-700">
                  Rp
                </span>

                <input
                  type="number"
                  min="0"
                  value={data[0]?.pembelian_seragam ?? 0}
                  onChange={(e) => ubahSeragam(e.target.value)}
                  className="w-full px-4 py-4 text-xl font-bold text-slate-800 outline-none"
                />
              </div>

              <p className="mt-2 text-lg font-bold text-green-700">
                {rupiah(Number(data[0]?.pembelian_seragam || 0))}
              </p>

              <h3 className="mt-6 font-bold text-slate-800">
                Seragam yang tercantum dalam dokumen:
              </h3>

              <ul className="mt-3 space-y-2 text-slate-600">
                {[
                  "Seragam Harian",
                  "Seragam Batik",
                  "Seragam Olahraga",
                  "Seragam Taqwa",
                  "Seragam Pramuka",
                ].map((seragam) => (
                  <li key={seragam}>• {seragam}</li>
                ))}
              </ul>

              <button
                type="button"
                disabled={menyimpanSeragam}
                onClick={simpanSeragam}
                className="mt-6 w-full rounded-xl bg-green-600 px-5 py-4 font-bold text-white transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {menyimpanSeragam
                  ? "Menyimpan Harga Seragam..."
                  : "💾 Simpan Harga Seragam"}
              </button>
            </section>

            {/* INFORMASI PEMBAYARAN */}
            <section className="rounded-3xl border border-gray-200 bg-white p-6 shadow-sm">
              <h2 className="text-2xl font-black text-slate-900">
                Informasi Pembayaran
              </h2>
              <p className="mt-3 text-slate-600">
                Untuk urusan biaya pendaftaran silakan datang langsung ke sekolah.
              </p>
            </section>
          </div>
        )}
      </div>
    </main>
  );
}

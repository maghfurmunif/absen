import React, { useState } from "react";
import { 
  Tv, Users, CheckCircle, Clock, AlertCircle, Download, Trash2, 
  UserCheck, FileSpreadsheet, FileText, RefreshCw, Activity, Calendar, Eye
} from "lucide-react";
import { Teacher, AttendanceLog, TeachingReport, TokenInfo } from "../types";

interface Props {
  teachers: Teacher[];
  logs: AttendanceLog[];
  reports: TeachingReport[];
  tokenInfo: TokenInfo;
  onRefresh: () => void;
  onReset: () => void;
}

export default function AdminSimulator({ teachers, logs, reports, tokenInfo, onRefresh, onReset }: Props) {
  const [selectedReportPhoto, setSelectedReportPhoto] = useState<string | null>(null);
  const [exporting, setExporting] = useState<"excel" | "pdf" | null>(null);

  // Perhitungan statistik real-time
  const totalTeachers = teachers.length;
  const presentTeachers = teachers.filter(t => t.status === "Hadir" || t.status === "Terlambat").length;
  const lateTeachers = teachers.filter(t => t.status === "Terlambat").length;
  const absentTeachers = totalTeachers - presentTeachers;
  const reportsCount = reports.length;
  const attendancePercentage = totalTeachers > 0 ? Math.round((presentTeachers / totalTeachers) * 100) : 0;

  // Handler Simulasi Unduh Excel
  const triggerExcelExport = () => {
    setExporting("excel");
    setTimeout(() => {
      setExporting(null);
      // Membuat format CSV sederhana untuk diunduh sebagai XLSX/CSV
      const header = "Hari/Tanggal,ID Guru,Nama Lengkap,Mata Pelajaran,Jam Absen,Status Kehadiran,Jurnal Mengajar,Kelas,Ringkasan Materi\n";
      const rows = teachers.map(t => {
        const report = reports.find(r => r.teacherId === t.id);
        const tDate = new Date().toLocaleDateString("id-ID", { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
        return `"${tDate}","${t.id}","${t.name}","${t.subject}","${t.scanTime || '-'}","${t.status}","${t.reportSubmitted ? 'Sudah Diisi' : 'Belum Diisi'}","${report?.classRoom || '-'}","${report?.summary?.replace(/"/g, '""') || '-'}"`;
      }).join("\n");
      
      const blob = new Blob([header + rows], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.setAttribute("href", url);
      link.setAttribute("download", `Rekapitulasi_Presensi_Sekolah_${new Date().toISOString().slice(0,10)}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }, 1200);
  };

  // Handler Simulasi Unduh PDF
  const triggerPdfExport = () => {
    setExporting("pdf");
    setTimeout(() => {
      setExporting(null);
      window.print(); // Memicu menu print browser yang rapi!
    }, 1000);
  };

  return (
    <div className="flex-1 space-y-6 text-slate-800 min-w-0">
      
      {/* 1. Header Admin & Tombol Aksi */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <span className="text-xs text-indigo-600 font-mono flex items-center gap-1.5 font-bold uppercase tracking-wider">
            <Activity className="w-3.5 h-3.5 text-indigo-600 animate-pulse" />
            SISTEM ADMINISTRASI SEKOLAH UTAMA
          </span>
          <h2 className="text-2xl font-display font-bold text-slate-950 flex items-center gap-2 mt-1">
            Dasbor Pemantauan Real-time
          </h2>
        </div>

        {/* Kontrol Setup */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={onRefresh}
            className="px-3 py-2 bg-white hover:bg-slate-50 active:scale-95 transition-all rounded-xl border border-slate-200 font-sans text-xs text-slate-700 flex items-center gap-1.5 cursor-pointer shadow-2xs"
            title="Refresh Data Dari Server"
          >
            <RefreshCw className="w-3.5 h-3.5 text-indigo-600" />
            Refresh Data
          </button>

          <button
            onClick={onReset}
            className="px-4 py-2 bg-red-50 hover:bg-red-100 active:scale-95 transition-all text-red-650 border border-red-200 rounded-xl font-sans text-xs flex items-center gap-1.5 cursor-pointer shadow-3xs font-semibold"
            title="Reset Database Sekolah untuk Pengujian Ulang"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Setel Ulang Simulasi
          </button>
        </div>
      </div>

      {/* 2. Statistik Interaktif (Stat Cards) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Rasio Kehadiran */}
        <div className="bg-white border border-slate-200 p-4 rounded-2xl flex items-center gap-3 shadow-md relative overflow-hidden group hover:border-slate-350 transition-all">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-200 flex items-center justify-center text-indigo-600 shrink-0">
            <UserCheck className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[10px] uppercase font-mono tracking-wider text-slate-500">Rasio Presensi</p>
            <h3 className="text-xl font-display font-bold text-slate-900 mt-0.5">{attendancePercentage}%</h3>
            <p className="text-[10px] text-slate-550 mt-0.5">{presentTeachers}/{totalTeachers} Guru hadir</p>
          </div>
          <div className="absolute top-0 right-0 h-1 w-full bg-indigo-600"></div>
        </div>

        {/* Card 2: Hadir Tepat Waktu */}
        <div className="bg-white border border-slate-200 p-4 rounded-2xl flex items-center gap-3 shadow-md relative overflow-hidden group hover:border-slate-350 transition-all">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-250 flex items-center justify-center text-emerald-600 shrink-0">
            <CheckCircle className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[10px] uppercase font-mono tracking-wider text-slate-500">Hadir Normal</p>
            <h3 className="text-xl font-display font-bold text-slate-900 mt-0.5">{presentTeachers - lateTeachers} Guru</h3>
            <p className="text-[10px] text-slate-550 mt-0.5">Tercatat di sistem</p>
          </div>
          <div className="absolute top-0 right-0 h-1 w-full bg-emerald-500"></div>
        </div>

        {/* Card 3: Terlambat */}
        <div className="bg-white border border-slate-200 p-4 rounded-2xl flex items-center gap-3 shadow-md relative overflow-hidden group hover:border-slate-350 transition-all">
          <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600 shrink-0">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[10px] uppercase font-mono tracking-wider text-slate-500">Terlambat</p>
            <h3 className="text-xl font-display font-bold text-slate-900 mt-0.5">{lateTeachers} Guru</h3>
            <p className="text-[10px] text-slate-550 mt-0.5">Menerima dispensasi</p>
          </div>
          <div className="absolute top-0 right-0 h-1 w-full bg-amber-500"></div>
        </div>

        {/* Card 4: Laporan Jurnal */}
        <div className="bg-white border border-slate-200 p-4 rounded-2xl flex items-center gap-3 shadow-md relative overflow-hidden group hover:border-slate-350 transition-all">
          <div className="w-10 h-10 rounded-xl bg-cyan-50 border border-cyan-200 flex items-center justify-center text-cyan-600 shrink-0">
            <FileText className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[10px] uppercase font-mono tracking-wider text-slate-500">Jurnal Masuk</p>
            <h3 className="text-xl font-display font-bold text-slate-900 mt-0.5">{reportsCount} Jurnal</h3>
            <p className="text-[10px] text-slate-550 mt-0.5">Dokumentasi foto aktif</p>
          </div>
          <div className="absolute top-0 right-0 h-1 w-full bg-cyan-500"></div>
        </div>
      </div>

      {/* 3. Panel TV Dynamic QR Code & Scanner Log Live */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* TV Layar QR */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-md flex flex-col">
          <div className="bg-slate-50 p-4 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Tv className="w-4 h-4 text-indigo-600" />
              <span className="font-display font-semibold text-xs text-slate-700 animate-pulse">
                TV MONITOR PINTAR (Di Ruang Guru / Lobby Sekolah)
              </span>
            </div>
            
            {/* Status Rotasi Token */}
            <div className="flex items-center gap-2 text-xs">
              <span className="w-2.5 h-2.5 rounded-full bg-indigo-500 animate-ping"></span>
              <span className="font-mono text-slate-600 text-[11px] bg-indigo-50 border border-indigo-150 rounded-md px-1.5 py-0.5 font-bold">
                Refresh Token: <span className="text-indigo-600 font-bold">{tokenInfo.remainingSeconds}s</span>
              </span>
            </div>
          </div>

          <div className="p-6 flex flex-col md:flex-row items-center justify-center gap-8 bg-transparent flex-1">
            
            {/* Simulasi Bentuk Vector Barcode QR */}
            <div className="flex flex-col items-center space-y-3 shrink-0">
              <div className="p-4 bg-slate-50 rounded-2xl shadow-xs border border-slate-200 flex flex-col items-center justify-center relative overflow-hidden group">
                
                {/* Visual Block Matrix Mock */}
                <div className="w-44 h-44 bg-slate-950 relative overflow-hidden p-1 flex flex-wrap gap-1">
                  
                  {/* Anchor Point 1: Atas Kiri */}
                  <div className="absolute top-2 left-2 w-12 h-12 border-[3px] border-indigo-500 bg-white flex items-center justify-center">
                    <div className="w-6 h-6 bg-indigo-500"></div>
                  </div>
                  {/* Anchor Point 2: Atas Kanan */}
                  <div className="absolute top-2 right-2 w-12 h-12 border-[3px] border-indigo-500 bg-white flex items-center justify-center">
                    <div className="w-6 h-6 bg-indigo-500"></div>
                  </div>
                  {/* Anchor Point 3: Bawah Kiri */}
                  <div className="absolute bottom-2 left-2 w-12 h-12 border-[3px] border-indigo-500 bg-white flex items-center justify-center">
                    <div className="w-6 h-6 bg-indigo-500"></div>
                  </div>

                  {/* Decorative QR Lines & Dots */}
                  <div className="w-full h-full opacity-40 bg-[radial-gradient(#4338ca_2.5px,transparent_4.5px)] [background-size:8px_8px]"></div>

                  {/* Laser Sweeper Effect */}
                  <div className="absolute inset-x-0 h-1 bg-indigo-500 shadow-md shadow-indigo-500 animate-sweep"></div>
                </div>

                <div className="mt-3 text-center bg-white px-3 py-1.5 rounded-lg border border-slate-200 shadow-3xs">
                  <span className="text-[10px] text-slate-500 font-mono uppercase tracking-widest block font-bold">Token Server Aktif:</span>
                  <span className="font-mono text-sm font-bold text-indigo-700">{tokenInfo.currentToken}</span>
                </div>
              </div>
              
              <div className="text-center">
                <span className="text-[10px] text-slate-500 font-sans block max-w-[200px] leading-relaxed">
                  Guru mengarahkan HP ke layar TV ini untuk proses scan otomatis.
                </span>
              </div>
            </div>

            {/* Rekomendasi Fitur Anti-Titip */}
            <div className="space-y-4 text-slate-700 max-w-sm flex-1">
              <div className="space-y-1.5">
                <h4 className="text-xs font-semibold text-slate-900 border-l-2 border-indigo-500 pl-2">Enkripsi Token Server Berotasi</h4>
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  Setiap 12 detik, kode QR dienskripsi ulang di server demi menangkal guru mengambil foto barcode untuk dibagikan di grup WhatsApp (mencegah aksi titip absen).
                </p>
              </div>

              <div className="space-y-1.5 border-t border-slate-150 pt-3">
                <h4 className="text-xs font-semibold text-slate-900 border-l-2 border-indigo-500 pl-2">Logika Validasi Back-end Toleransi</h4>
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  Sistem server memberikan toleransi aman 5 sekon transisi token lama guna meminimalisir kegagalan scan jika ada jeda delay sinyal gawai guru.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Live Logs Console */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col h-[340px] lg:h-auto shadow-md">
          <div className="bg-slate-50 p-4 border-b border-slate-200 flex items-center justify-between">
            <span className="flex items-center gap-1.5 font-display text-xs font-semibold text-slate-700">
              <span className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse"></span>
              AKTIVITAS SCAN & MASUK (REAL-TIME LOGS)
            </span>
            <span className="px-2 py-0.5 bg-indigo-55 border border-indigo-200 text-[9px] text-indigo-700 rounded uppercase font-mono font-bold">
              Live Feed
            </span>
          </div>

          <div className="p-4 overflow-y-auto bg-transparent font-mono text-[10px] leading-relaxed text-slate-600 flex-1 flex flex-col-reverse justify-end gap-2 text-left scrollbar-thin">
            {logs.length === 0 ? (
              <div className="h-full flex items-center justify-center text-center py-12 text-slate-500 font-sans text-xs">
                <span>Belum ada aktivitas presensi hari ini.<br/>Masuk sebagai Guru di gawai kiri untuk mulai memindai.</span>
              </div>
            ) : (
              logs.map((log) => (
                <div key={log.id} className="p-2.5 border-b border-slate-100 flex flex-col gap-1 text-slate-700 hover:bg-slate-50/50 rounded-lg transition-colors">
                  <div className="flex items-center justify-between">
                    <span className="text-indigo-600 font-bold font-mono">[{log.time}]</span>
                    <span className={`px-1.5 py-0.5 rounded text-[8px] font-bold border ${
                      log.status === "Hadir" ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-amber-50 text-amber-700 border-amber-200"
                    }`}>
                      {log.status}
                    </span>
                  </div>
                  <div>
                    Guru <strong className="text-slate-900">{log.teacherName}</strong> ({log.teacherId}) berhasil presensi mata pelajaran <i>{log.subject}</i> menggunakan {log.method}.
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

      </div>

      {/* 4. Rekapitulasi Tabel Kehadiran Guru */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-md">
        <div className="bg-slate-50/80 p-4 border-b border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h4 className="font-display font-semibold text-sm text-slate-900">
              Data Rekapitulasi Kehadiran Guru Harian
            </h4>
            <p className="text-xs text-slate-500 mt-1 font-light font-sans">Status dan validitas jam kedatangan seluruh guru sekolah SMAN Utama.</p>
          </div>

          {/* Export Buttons */}
          <div className="flex items-center gap-1.5 text-xs text-slate-700">
            <button
              onClick={triggerExcelExport}
              disabled={!!exporting}
              className="px-3 py-2 hover:bg-emerald-50 bg-white border border-slate-200 text-emerald-800 hover:text-emerald-950 rounded-xl flex items-center gap-1.5 transition-colors font-semibold cursor-pointer shadow-3xs"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
              {exporting === "excel" ? "Mengekstrak..." : "Sekali Klik Excel"}
            </button>
            <button
              onClick={triggerPdfExport}
              disabled={!!exporting}
              className="px-3 py-2 bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 hover:text-slate-950 rounded-xl flex items-center gap-1.5 transition-colors font-semibold cursor-pointer shadow-3xs"
            >
              <Download className="w-3.5 h-3.5 text-slate-500" />
              {exporting === "pdf" ? "Mempersiapkan..." : "Export PDF/Cetak"}
            </button>
          </div>
        </div>

        {/* Tabel */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-[#f8fafc] border-b border-slate-200 font-mono text-slate-600 tracking-wider">
              <tr>
                <th className="p-4 font-semibold uppercase">ID GURU</th>
                <th className="p-4 font-semibold uppercase">NAMA LENGKAP</th>
                <th className="p-4 font-semibold uppercase">MATA PELAJARAN</th>
                <th className="p-4 font-semibold uppercase">JAM DATANG</th>
                <th className="p-4 font-semibold uppercase text-center">STATUS</th>
                <th className="p-4 font-semibold uppercase text-center">JURNAL harian</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-150">
              {teachers.map((t) => (
                <tr key={t.id} className="hover:bg-slate-50/40 transition-colors">
                  <td className="p-4 font-mono font-medium text-slate-500">{t.id}</td>
                  <td className="p-4 font-semibold text-slate-900">{t.name}</td>
                  <td className="p-4 text-slate-600 font-medium">{t.subject}</td>
                  <td className="p-4 font-mono text-slate-700">{t.scanTime || "-"}</td>
                  <td className="p-4 text-center">
                    <span className={`px-2.5 py-1 rounded text-[10px] font-bold inline-block border ${
                      t.status === "Hadir"
                        ? "bg-emerald-50 text-emerald-700 border-emerald-250"
                        : t.status === "Terlambat"
                          ? "bg-amber-50 text-amber-700 border-amber-250"
                          : "bg-slate-100 text-slate-500 border-slate-200"
                    }`}>
                      {t.status}
                    </span>
                  </td>
                  <td className="p-4 text-center">
                    <span className={`text-[10px] font-bold ${
                      t.reportSubmitted ? "text-indigo-600 font-extrabold font-sans" : "text-slate-400"
                    }`}>
                      {t.reportSubmitted ? "✓ Tersimpan" : "⏳ Menunggu"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 5. Jurnal Pengajaran List */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-md">
        <div className="bg-slate-50 p-4 border-b border-slate-200">
          <h4 className="font-display font-semibold text-sm text-slate-900">
            Jurnal & Foto Laporan Kegiatan Pembelajaran Masuk
          </h4>
          <p className="text-xs text-slate-500 mt-1 font-sans">Ulasan ringkasan materi dan unggahan bukti visual paska mengajar guru.</p>
        </div>

        <div className="p-4">
          {reports.length === 0 ? (
            <div className="py-8 text-center text-slate-500 font-sans text-xs">
              Belum ada jurnal pengajaran yang diserahkan guru hari berjalan.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {reports.map((report) => (
                <div key={report.id} className="p-4 bg-slate-50/50 border border-slate-150 rounded-xl space-y-3 flex flex-col justify-between hover:border-indigo-200 hover:bg-slate-50/85 transition-all shadow-2xs">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-[10px] font-mono border-b border-slate-150 pb-2">
                      <span className="text-indigo-600 font-bold">{report.teacherName} ({report.teacherId})</span>
                      <span className="text-slate-500">{report.submittedAt}</span>
                    </div>

                    <div className="flex justify-between items-center text-xs">
                      <span className="font-semibold text-slate-950">{report.subject}</span>
                      <span className="text-slate-600 text-[11px] bg-white px-2 py-0.5 rounded border border-slate-150 font-mono shadow-2xs">{report.classRoom}</span>
                    </div>

                    <p className="text-[11px] text-slate-700 font-sans leading-relaxed pt-1">
                      {report.summary}
                    </p>
                  </div>

                  {/* Attachment Foto Dokumentasi */}
                  {report.photoUrl && (
                    <div className="pt-2 border-t border-slate-150 mt-2 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        {report.photoUrl.startsWith("data:") ? (
                          <img 
                            src={report.photoUrl} 
                            alt="Bukti" 
                            className="w-12 h-9 object-cover rounded bg-indigo-50 border border-indigo-200 shadow-sm"
                          />
                        ) : (
                          <div className="w-12 h-9 rounded bg-[#101423]/5 border border-indigo-150 flex items-center justify-center">
                            <FileSpreadsheet className="w-4 h-4 text-indigo-600" />
                          </div>
                        )}
                        <div>
                          <p className="text-[10px] text-slate-800 font-medium">Dokumentasi_Kegiatan.jpg</p>
                          <p className="text-[9px] text-emerald-600 font-semibold">Kompresi cloud-friendly sukses</p>
                        </div>
                      </div>
                      <button
                        onClick={() => setSelectedReportPhoto(report.photoUrl)}
                        className="text-xs text-indigo-650 hover:text-indigo-850 bg-indigo-50 px-2.5 py-1 rounded-lg border border-indigo-200 flex items-center gap-1 active:scale-95 transition-all text-left font-semibold cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        Pratinjau
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Modal Pratinjau Foto */}
      {selectedReportPhoto && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white border border-slate-200 p-5 rounded-3xl max-w-sm w-full space-y-4 shadow-xl relative text-center text-slate-850">
            <h4 className="text-sm font-semibold text-slate-900">Pratinjau Foto Dokumentasi</h4>
            
            {selectedReportPhoto.startsWith("data:") ? (
              <div className="w-full h-48 bg-slate-50 rounded-2xl flex items-center justify-center overflow-hidden border border-slate-200 shadow-inner-xs">
                <img src={selectedReportPhoto} alt="Zoomed Bukti" className="w-full h-full object-contain" />
              </div>
            ) : (
              <div className="w-full h-48 bg-slate-100 rounded-2xl flex flex-col items-center justify-center text-slate-500 border border-slate-200">
                <AlertCircle className="w-12 h-12 text-slate-400 mb-1" />
                <span className="text-xs">Foto Bukti Terunggah Aman ke Cloudinary / CDN</span>
              </div>
            )}

            <p className="text-xs text-slate-650 leading-relaxed font-sans">
              Logika kompresi pustaka mengurangi ukuran file mentah di ponsel dari megabyte (MB) menjadi di bawah 150 kilobyte (KB) demi efisiensi query dan menghemat kapasitas database sekolah.
            </p>

            <button
              onClick={() => setSelectedReportPhoto(null)}
              className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-medium text-xs rounded-xl shadow-sm transition-colors cursor-pointer active:scale-95"
            >
              Tutup Pratinjau
            </button>
          </div>
        </div>
      )}

    </div>
  );
}

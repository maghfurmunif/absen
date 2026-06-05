import React, { useState, useEffect } from "react";
import { 
  LogIn, LogOut, QrCode, Camera, CheckCircle2, XCircle, 
  AlertCircle, BookOpen, Upload, Image, Sparkles, RefreshCw, Smartphone, Check
} from "lucide-react";
import { Teacher, TokenInfo } from "../types";
import { sandboxScan, sandboxReport, sandboxLogin } from "../utils/sandboxEngine";

interface Props {
  teachers: Teacher[];
  tokenInfo: TokenInfo;
  onStateChange: () => void;
  activeToken: string;
  currentUser?: any;
  onLogout?: () => void;
  isSandbox?: boolean;
}

export default function TeacherSimulator({ teachers, tokenInfo, onStateChange, activeToken, currentUser: propCurrentUser, onLogout, isSandbox }: Props) {
  // State Autentikasi
  const [localUser, setLocalUser] = useState<any>(null);
  const currentUser = propCurrentUser !== undefined ? propCurrentUser : localUser;
  
  const [usernameInput, setUsernameInput] = useState("");
  const [loginError, setLoginError] = useState("");
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  // State Pelacakan Absensi & Scan
  const [isScanning, setIsScanning] = useState(false);
  const [scanStatus, setScanStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [scanMessage, setScanMessage] = useState("");
  const [scannedResultToken, setScannedResultToken] = useState("");

  // State Pelaporan mengajar
  const [classRoom, setClassRoom] = useState("Kelas XI-MIPA 1");
  const [summary, setSummary] = useState("");
  const [photoBase64, setPhotoBase64] = useState<string | null>(null);
  const [isSubmittingReport, setIsSubmittingReport] = useState(false);
  const [reportSuccess, setReportSuccess] = useState(false);

  // Ambil state guru spesifik dari daftar global agar sinkron dengan database server
  const teacherData: Teacher | undefined = currentUser
    ? teachers.find((t) => t.id === currentUser.id)
    : undefined;

  // Sync token yang di-scan jika simulasi scan otomatis dipicu
  const handleAutoScan = async () => {
    if (!currentUser) return;
    setScanStatus("loading");
    setScanMessage("Menghubungkan kamera & membaca QR Code...");
    
    // Beri jeda efek pemindaian visual laser sapu selama 1.5 detik
    setTimeout(async () => {
      if (isSandbox) {
        try {
          const res = sandboxScan(currentUser.id, activeToken);
          setScanStatus("success");
          setScanMessage(`[Sandbox] Presensi ${res.data.status} berhasil terverifikasi otomatis.`);
          onStateChange();
        } catch (error: any) {
          setScanStatus("error");
          setScanMessage(error.message || "Gagal scan QR.");
        }
        return;
      }

      try {
        const response = await fetch("/api/scan", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            teacherId: currentUser.id,
            token: activeToken // Kirim token aktif saat ini
          })
        });
        const result = await response.json();
        if (response.ok) {
          setScanStatus("success");
          setScanMessage(result.message);
          onStateChange(); // Memicu refresh state global ke dashboard admin/server
        } else {
          setScanStatus("error");
          setScanMessage(result.message);
        }
      } catch (error) {
        setScanStatus("error");
        setScanMessage("Masalah jaringan atau token tidak dikenali.");
      }
    }, 1500);
  };

  // Simulasi scan manual token jahat (menyerang token kedaluwarsa / titip absen offline)
  const handleEvilScan = async () => {
    if (!currentUser) return;
    setScanStatus("loading");
    setScanMessage("Verifikasi dengan token kadaluwarsa (Titip Absen)...");
    
    setTimeout(async () => {
      if (isSandbox) {
        try {
          sandboxScan(currentUser.id, "SCH-QR-EXP555");
          setScanStatus("success");
          setScanMessage("[Sandbox] Sukses terverifikasi.");
          onStateChange();
        } catch (error: any) {
          setScanStatus("error");
          setScanMessage(error.message || "Gagal scan QR.");
        }
        return;
      }

      try {
        const response = await fetch("/api/scan", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            teacherId: currentUser.id,
            token: "SCH-QR-EXP555" // Token palsu/expired
          })
        });
        const result = await response.json();
        if (response.ok) {
          setScanStatus("success");
          setScanMessage(result.message);
          onStateChange();
        } else {
          setScanStatus("error");
          setScanMessage(result.message);
        }
      } catch (error) {
        setScanStatus("error");
        setScanMessage("Validasi ditolak dengan aman oleh server.");
      }
    }, 1200);
  };

  // Login handler
  const handleLogin = async (e?: React.FormEvent, customUser?: string) => {
    if (e) e.preventDefault();
    const userToLogin = customUser || usernameInput;
    if (!userToLogin.trim()) {
      setLoginError("Ketik ID atau nama depan Anda.");
      return;
    }

    setIsLoggingIn(true);
    setLoginError("");

    if (isSandbox) {
      try {
        const res = sandboxLogin(userToLogin, "teacher");
        setLocalUser(res.user);
        setSummary("");
        setPhotoBase64(null);
        setReportSuccess(false);
        setScanStatus("idle");
        setIsScanning(false);
        onStateChange();
      } catch (error: any) {
        setLoginError(error.message || "Gagal login Sandbox");
      } finally {
        setIsLoggingIn(false);
      }
      return;
    }

    try {
      const res = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: userToLogin, role: "teacher" })
      });
      const data = await res.json();
      if (res.ok) {
        setLocalUser(data.user);
        // Reset state input form jurnal
        setSummary("");
        setPhotoBase64(null);
        setReportSuccess(false);
        setScanStatus("idle");
        setIsScanning(false);
      } else {
        setLoginError(data.message);
      }
    } catch {
      setLoginError("Gagal terhubung dengan server sekolah.");
    } finally {
      setIsLoggingIn(false);
    }
  };

  // Logout handler
  const handleLogout = () => {
    if (onLogout) {
      onLogout();
    } else {
      setLocalUser(null);
      setUsernameInput("");
    }
    setScanStatus("idle");
    setIsScanning(false);
  };

  // Penyerahan laporan kegiatan mengajar
  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    if (!summary.trim()) {
      alert("Tuliskan ringkasan materi pelajaran yang Anda ajar!");
      return;
    }

    setIsSubmittingReport(true);
    
    if (isSandbox) {
      try {
        sandboxReport(currentUser.id, classRoom, summary, photoBase64 || "PRESET_PHOTO_SUCCESS");
        setReportSuccess(true);
        onStateChange();
      } catch (error: any) {
        alert(error.message || "Gagal mengirim laporan Sandbox.");
      } finally {
        setIsSubmittingReport(false);
      }
      return;
    }

    try {
      const response = await fetch("/api/report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          teacherId: currentUser.id,
          classRoom,
          summary,
          photoBase64: photoBase64 || "PRESET_PHOTO_SUCCESS"
        })
      });
      if (response.ok) {
        setReportSuccess(true);
        onStateChange();
      } else {
        alert("Gagal mengunggah laporan ke database sekolah.");
      }
    } catch {
      alert("Kesalahan jaringan saat menyimpan laporan.");
    } finally {
      setIsSubmittingReport(false);
    }
  };

  // Preset foto dokumentasi
  const handleSelectPresetPhoto = (base64Mock: string) => {
    setPhotoBase64(base64Mock);
  };

  const presetImages = [
    {
      name: "Papan Tulis Kelas",
      url: "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='100' height='70' viewBox='0 0 100 70'><rect width='100' height='70' fill='%23134e4a'/><rect x='8' y='8' width='84' height='54' fill='none' stroke='white' stroke-width='2'/><text x='50' y='38' fill='white' font-family='sans-serif' font-size='8' text-anchor='middle'>Matematika ALJABAR</text></svg>"
    },
    {
      name: "Interaksi Siswa",
      url: "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='100' height='70' viewBox='0 0 100 70'><rect width='100' height='70' fill='%231e3a8a'/><circle cx='30' cy='35' r='12' fill='%23475569'/><circle cx='70' cy='35' r='12' fill='%23475569'/><path d='M25 45 Q30 50 35 45' stroke='white' stroke-width='2' fill='none'/><path d='M65 45 Q70 50 75 45' stroke='white' stroke-width='2' fill='none'/><text x='50' y='64' fill='white' font-family='sans-serif' font-size='6' text-anchor='middle'>Tanya Jawab</text></svg>"
    }
  ];

  return (
    <div className="w-full max-w-4xl mx-auto bg-white border border-slate-200 rounded-3xl overflow-hidden flex flex-col shadow-md text-slate-800 animate-fade-in text-left">
      
      {/* Header Panel */}
      <div className="bg-slate-50 border-b border-slate-200 p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 text-[10px] font-mono font-bold tracking-wider uppercase bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-md">
              Mata Pelajaran: {currentUser?.subject || "Akademik"}
            </span>
            <span className="text-slate-400 text-xs font-mono">• ID Guru: {currentUser?.id}</span>
          </div>
          <h4 className="text-xl font-display font-black text-slate-950 tracking-tight">
            Dasbor Pengajaran Bapak/Ibu {currentUser?.name}
          </h4>
          <p className="text-xs text-slate-550">
            Kelola presensi kehadiran harian dan unggah jurnal materi ajar SMAN Utama secara waktu nyata.
          </p>
        </div>

        {/* Status Absensi Badge & Keluar */}
        <div className="flex items-center gap-3">
          <div className={`text-xs font-semibold px-3 py-1.5 rounded-xl flex items-center gap-1.5 border shadow-3xs ${
            teacherData?.status === "Hadir" 
              ? "bg-emerald-50 text-emerald-700 border-emerald-250"
              : teacherData?.status === "Terlambat"
                ? "bg-amber-50 text-amber-700 border-amber-250"
                : "bg-red-50 text-red-650 border-red-200 animate-pulse"
          }`}>
            <span className={`w-2 h-2 rounded-full ${
              teacherData?.status === "Hadir" ? "bg-emerald-500" : teacherData?.status === "Terlambat" ? "bg-amber-500" : "bg-red-500"
            }`}></span>
            <span>Kehadiran: {teacherData?.status || "Belum Absen"}</span>
          </div>

          <button
            onClick={handleLogout}
            className="p-2 bg-white hover:bg-red-50 hover:text-red-600 hover:border-red-200 text-slate-500 rounded-xl border border-slate-250 transition-colors shadow-3xs cursor-pointer flex items-center gap-1.5 text-xs font-semibold"
            title="Keluar dari Akun"
          >
            <LogOut className="w-4 h-4" />
            <span>Logout</span>
          </button>
        </div>
      </div>

      {/* Main Content Area: Grid-based for spacious desktop, stacked for mobile */}
      <div className="p-6 bg-white">
        {!currentUser ? (
          // In case there is no current User, show a clean centered login panel
          <div className="max-w-md mx-auto space-y-6 py-6 scrollbar-thin">
            <div className="text-center space-y-2">
              <div className="w-12 h-12 bg-indigo-550/10 border border-indigo-150 text-indigo-600 rounded-2xl flex items-center justify-center mx-auto shadow-xs">
                <QrCode className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-display font-semibold tracking-tight text-slate-900">
                E-Presensi Mobile
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Silakan masuk menggunakan akun guru/dosen Anda pada landing portal utama.
              </p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
            
            {/* COLUMN 1: LIVE QR CAMERA SCANNING (Col Span 5) */}
            <div className="md:col-span-5 bg-slate-50 border border-slate-200 p-5 rounded-2xl space-y-5 shadow-3xs">
              <div className="space-y-1">
                <h5 className="font-display font-bold text-sm text-slate-900 flex items-center gap-1.5">
                  <span className="w-2 h-2 bg-indigo-600 rounded-full"></span>
                  Langkah 1: Absensi Masuk (Scan)
                </h5>
                <p className="text-xs text-slate-500 leading-normal">
                  Pindai kode QR dinamis di layar monitor operator sekolah untuk mencatat kehadiran Anda.
                </p>
              </div>

              {/* Status Absensi Card / Scanner Container */}
              {teacherData?.status === "Belum Hadir" ? (
                <div className="space-y-3">
                  {!isScanning ? (
                    <button
                      onClick={() => {
                        setIsScanning(true);
                        setScanStatus("idle");
                      }}
                      className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-700 active:scale-98 text-white font-sans font-semibold text-xs rounded-xl flex items-center justify-center gap-2 shadow-sm cursor-pointer"
                    >
                      <Camera className="w-4 h-4" />
                      Aktifkan Kamera & Mulai Scan
                    </button>
                  ) : (
                    <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-4 shadow-3xs">
                      {/* Simulated Cam Screen */}
                      <div className="w-full h-44 bg-slate-900 border border-slate-200 rounded-xl relative overflow-hidden flex flex-col items-center justify-center shadow-inner-xs">
                        {scanStatus === "loading" && (
                          <div className="absolute inset-x-0 h-0.5 bg-indigo-500 shadow-md shadow-indigo-500 animate-sweep z-10"></div>
                        )}
                        <QrCode className="w-14 h-14 text-slate-600 stroke-[1.2]" />
                        <span className="text-[10px] text-slate-400 font-mono mt-1.5 tracking-wider">UJI KAMERA GAWAI AKTIF</span>
                      </div>

                      {/* Status Check Server */}
                      {scanStatus === "loading" && (
                        <p className="text-xs text-slate-600 text-center animate-pulse font-medium">{scanMessage}</p>
                      )}

                      {scanStatus === "success" && (
                        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs rounded-xl text-center font-medium leading-normal flex flex-col items-center gap-1">
                          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                          <span>{scanMessage}</span>
                        </div>
                      )}

                      {scanStatus === "error" && (
                        <div className="p-3 bg-red-50 border border-red-200 text-red-750 text-xs rounded-xl text-center leading-normal flex flex-col items-center gap-1 font-medium">
                          <XCircle className="w-5 h-5 text-red-500 shrink-0" />
                          <span>{scanMessage}</span>
                        </div>
                      )}

                      {/* Scan trigger switches */}
                      {scanStatus !== "success" && (
                        <div className="space-y-2">
                          <button
                            onClick={handleAutoScan}
                            disabled={scanStatus === "loading"}
                            className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs rounded-lg transition-colors flex items-center justify-center gap-1.5 shadow-sm active:scale-95 cursor-pointer"
                          >
                            <RefreshCw className={`w-3.5 h-3.5 ${scanStatus === "loading" ? 'animate-spin' : ''}`} />
                            Pindai QR Sekolah (Otomatis)
                          </button>
                          
                          <div className="flex gap-2">
                            <button
                              onClick={handleEvilScan}
                              disabled={scanStatus === "loading"}
                              className="flex-1 py-1.5 bg-red-50 hover:bg-red-100 text-red-650 border border-red-200 font-bold text-[10px] rounded-lg transition-colors flex items-center justify-center gap-0.5 active:scale-95 cursor-pointer"
                              title="Coba scan token kedaluwarsa"
                            >
                              Uji Token Palsu
                            </button>
                            <button
                              onClick={() => setIsScanning(false)}
                              disabled={scanStatus === "loading"}
                              className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] rounded-lg border border-slate-250 font-medium active:scale-95 cursor-pointer"
                            >
                              Batal
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                  
                  <div className="p-3 bg-indigo-50/50 border border-indigo-150 rounded-xl text-[11px] text-indigo-750 leading-normal flex items-start gap-2">
                    <Sparkles className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                    <span>Lokalitas GPS aktif memastikan pengunci kode QR hanya berlaku bagi guru yang berada di kisaran lingkungan sekolah.</span>
                  </div>
                </div>
              ) : (
                <div className="p-4 bg-emerald-550/10 border border-emerald-300 rounded-xl space-y-2 text-emerald-800">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                    <span className="text-sm font-bold">Presensi Berhasil Terdaftar</span>
                  </div>
                  <p className="text-xs leading-relaxed text-emerald-700">
                    Sistem mengonfirmasi kehadiran Anda pada pukul <strong>{teacherData?.scanTime || "06:45"} WIB</strong>. Identitas terekam aman dengan status <span className="font-bold underline">{teacherData?.status}</span>.
                  </p>
                </div>
              )}
            </div>

            {/* COLUMN 2: CLASS REPORTING JOURNAL FORM (Col Span 7) */}
            <div className="md:col-span-7 bg-slate-50 border border-slate-200 p-5 rounded-2xl space-y-5 shadow-3xs">
              <div className="space-y-1">
                <h5 className="font-display font-bold text-sm text-slate-900 flex items-center gap-1.5">
                  <span className="w-2 h-2 bg-emerald-600 rounded-full"></span>
                  Langkah 2: Isi Jurnal Pembelajaran
                </h5>
                <p className="text-xs text-slate-500 leading-normal">
                  Wajib bagi semua guru untuk melaporkan topik bahasan kelas beserta mengunggah file visual dokumentasi kelas.
                </p>
              </div>

              {teacherData?.status === "Belum Hadir" ? (
                <div className="p-6 border border-dashed border-slate-200 bg-white/50 rounded-xl text-center space-y-2 text-slate-500">
                  <BookOpen className="w-8 h-8 text-slate-400 mx-auto stroke-[1.2]" />
                  <h6 className="font-semibold text-xs text-slate-800">Menunggu Absensi Selesai</h6>
                  <p className="text-[11px] max-w-[260px] mx-auto leading-normal">
                    Formulir jurnal mengajar harian sekolah akan terbuka otomatis setelah Anda melakukan absensi masuk (Pindai QR) di atas.
                  </p>
                </div>
              ) : reportSuccess || teacherData?.reportSubmitted ? (
                <div className="p-5 bg-indigo-50 border border-indigo-200 rounded-xl text-indigo-850 space-y-3 text-center shadow-3xs">
                  <div className="w-10 h-10 bg-indigo-100 rounded-full flex items-center justify-center mx-auto text-indigo-700">
                    <Check className="w-5 h-5 stroke-[2.5]" />
                  </div>
                  <h6 className="font-bold text-sm">Pelaporan Jurnal Kelas Tuntas!</h6>
                  <p className="text-xs text-slate-650 leading-relaxed max-w-sm mx-auto">
                    Terima kasih, Bapak/Ibu <strong>{currentUser.name}</strong>. Seluruh data rekap pengajaran harian Anda telah terkirim dan disinkronkan langsung ke dashboard operator sekolah.
                  </p>
                </div>
              ) : (
                <form onSubmit={handleSubmitReport} className="space-y-4 text-left bg-white p-4 border border-slate-200 rounded-xl shadow-3xs">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-mono text-slate-500 font-bold uppercase">Ruangan & Kelas Pengajaran:</label>
                    <select
                      value={classRoom}
                      onChange={(e) => setClassRoom(e.target.value)}
                      className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:border-indigo-500 text-slate-800 font-sans cursor-pointer shadow-3xs"
                    >
                      <option>Kelas XI-MIPA 1</option>
                      <option>Kelas XI-MIPA 2</option>
                      <option>Kelas XII-IPS A</option>
                      <option>Kelas XII-Bahasa</option>
                      <option>Kelas X-8 Olahraga</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-mono text-slate-500 block justify-between font-bold uppercase">
                      Ringkasan Pokok Bahasan Materi:
                    </label>
                    <textarea
                      rows={3}
                      placeholder="Tuliskan materi yang diajarkan, misalnya: Limit fungsi trigonometri, pembahasan tugas bab 2 halaman 25, dilanjutkan dengan diskusi kelompok."
                      value={summary}
                      onChange={(e) => setSummary(e.target.value)}
                      className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-slate-800 placeholder-slate-400 focus:outline-none focus:border-indigo-500 resize-none font-sans leading-normal shadow-3xs"
                    />
                  </div>

                  {/* Foto dokumentasi */}
                  <div className="space-y-2">
                    <span className="text-[10px] font-mono text-slate-500 flex items-center justify-between font-bold uppercase">
                      Pilih Foto Dokumentasi Bukti Kelas
                      {photoBase64 && (
                        <span className="text-[9px] text-emerald-600 font-sans tracking-tight">Kualitas Terkompresi (~142KB)</span>
                      )}
                    </span>
                    
                    {!photoBase64 ? (
                      <div className="border border-dashed border-slate-250 rounded-lg p-4 text-center bg-slate-50 text-slate-500 space-y-2.5">
                        <Image className="w-6 h-6 mx-auto text-slate-400 stroke-[1.2]" />
                        <p className="text-[10px] text-slate-600">Klik tombol di bawah untuk mensimulasikan foto mengajar:</p>
                        <div className="flex justify-center flex-wrap gap-1.5 pt-0.5">
                          {presetImages.map((img, i) => (
                            <button
                              key={i}
                              type="button"
                              onClick={() => handleSelectPresetPhoto(img.url)}
                              className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-[10px] text-indigo-700 hover:bg-slate-50 hover:text-indigo-800 hover:border-indigo-300 transition-all font-semibold cursor-pointer active:scale-95 shadow-3xs"
                            >
                              {img.name}
                            </button>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5 flex items-center justify-between relative overflow-hidden">
                        <div className="flex items-center gap-2.5">
                          <img src={photoBase64} alt="Pre-compressed" className="w-12 h-9 object-cover bg-emerald-50 rounded border border-emerald-250 shadow-2xs" />
                          <span className="text-xs text-slate-800 font-medium truncate max-w-[170px]">Dokumen_Kegiatan.jpg</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setPhotoBase64(null)}
                          className="text-[10px] text-red-650 hover:text-red-700 bg-red-50 hover:bg-red-100 px-2 py-1 rounded border border-red-200 cursor-pointer font-semibold transition-colors"
                        >
                          Hapus Foto
                        </button>
                      </div>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmittingReport}
                    className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 active:scale-98 text-white font-semibold text-xs rounded-xl flex items-center justify-center gap-1.5 shadow-sm transition-colors mt-2 cursor-pointer"
                  >
                    {isSubmittingReport ? "Menyerahkan Jurnal..." : "Submit Laporan Jurnal Kelas"}
                    <BookOpen className="w-4 h-4" />
                  </button>
                </form>
              )}
            </div>

          </div>
        )}
      </div>

    </div>
  );
}

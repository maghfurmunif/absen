import React, { useState, useEffect } from "react";
import { 
  Activity, Smartphone, Laptop, RefreshCw, AlertCircle, 
  Check, Sparkles, School, ArrowRight, LogIn, Lock, User, LogOut, Trash2, Calendar, ShieldAlert
} from "lucide-react";
import { AppStatus } from "./types";
import { getSandboxStatus, sandboxLogin, sandboxReset } from "./utils/sandboxEngine";
import TeacherSimulator from "./components/TeacherSimulator";
import AdminSimulator from "./components/AdminSimulator";

export default function App() {
  // Session Aktif State
  // { id: string, name: string, subject?: string, role: "teacher" | "admin" }
  const [session, setSession] = useState<any>(null);
  
  // Login Page Form States
  const [activeRoleTab, setActiveRoleTab] = useState<"teacher" | "admin">("teacher");
  const [teacherIdInput, setTeacherIdInput] = useState("");
  const [adminUsername, setAdminUsername] = useState("admin");
  const [adminPassword, setAdminPassword] = useState("••••••••");
  const [loginError, setLoginError] = useState("");
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  // Status Database & Live Tracker Polling
  const [status, setStatus] = useState<AppStatus | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isError, setIsError] = useState(false);
  const [isSandbox, setIsSandbox] = useState(false);
  const [lastSynced, setLastSynced] = useState<string>("");

  // Ambil state dari server Express harian / Sandbox jika offline (misalnya sesudah di-deploy ke Cloudflare)
  const fetchStatus = async () => {
    try {
      const response = await fetch("/api/status");
      if (!response.ok) throw new Error("Gagal mengambil status server");
      const data = await response.json();
      setStatus(data);
      setIsSandbox(false);
      setIsError(false);
      setLastSynced(new Date().toLocaleTimeString("id-ID") + " WIB");
    } catch (err) {
      // Menggunakan LocalStorage Sandbox secara otomatis & senyap jika Express offline
      const sandboxData = getSandboxStatus();
      setStatus(sandboxData);
      setIsSandbox(true);
      setIsError(false);
      setLastSynced("Sandbox Local Storage (Cloudflare Offline)");
    } finally {
      setIsLoading(false);
    }
  };

  // Polling berkala setiap 1.5 detik agar perubahan scan sinkron antar-sesi secara instan
  useEffect(() => {
    fetchStatus();
    const interval = setInterval(() => {
      fetchStatus();
    }, 1500);
    return () => clearInterval(interval);
  }, []);

  // Update session data penanda jika database diset ulang
  useEffect(() => {
    if (session && session.role === "teacher" && status) {
      const updatedTeacher = status.teachers.find(t => t.id === session.id);
      if (updatedTeacher) {
        setSession({
          ...session,
          status: updatedTeacher.status,
          reportSubmitted: updatedTeacher.reportSubmitted
        });
      }
    }
  }, [status]);

  // Handler Login API
  const handleLoginSubmit = async (username: string, role: "teacher" | "admin") => {
    if (!username.trim()) {
      setLoginError(role === "teacher" ? "Ketik ID Guru (Contoh: G001)" : "Ketik Username Admin");
      return;
    }

    setIsLoggingIn(true);
    setLoginError("");

    if (isSandbox) {
      try {
        const res = sandboxLogin(username, role);
        setSession(res.user);
        setTeacherIdInput("");
        setLoginError("");
        fetchStatus();
      } catch (err: any) {
        setLoginError(err.message || "Gagal masuk sandbox.");
      } finally {
        setIsLoggingIn(false);
      }
      return;
    }

    try {
      const res = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, role })
      });
      const data = await res.json();
      
      if (res.ok) {
        setSession(data.user);
        setTeacherIdInput("");
        setLoginError("");
      } else {
        setLoginError(data.message);
      }
    } catch (err) {
      setLoginError("Koneksi gagal. Pastikan dev server Express aktif.");
    } finally {
      setIsLoggingIn(false);
    }
  };

  // Handler Keluar (Logout)
  const handleLogout = () => {
    setSession(null);
    setLoginError("");
  };

  // Handler Kembalikan Database harian
  const handleResetDatabase = async () => {
    if (!window.confirm("Apakah Anda yakin ingin menyetel ulang database kehadiran sekolah untuk pengujian baru?")) {
      return;
    }
    
    if (isSandbox) {
      sandboxReset();
      fetchStatus();
      alert("Database SMAN Utama (Sandbox Browser) berhasil dikosongkan dan disinkronisasi ke status awal pagi hari!");
      return;
    }

    try {
      const response = await fetch("/api/reset", { method: "POST" });
      if (response.ok) {
        fetchStatus();
        alert("Database SMAN Utama berhasil dikosongkan dan disinkronisasi ke status awal pagi hari!");
      }
    } catch {
      alert("Gagal menyambung ke server untuk mereset.");
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-800 flex flex-col relative antialiased selection:bg-indigo-100 selection:text-indigo-900">
      
      {/* Dynamic Grid Background Deco */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(15,23,42,0.03)_1px,transparent_1px),linear-gradient(to_bottom,rgba(15,23,42,0.03)_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#fff_70%,transparent_100%)] pointer-events-none z-0"></div>

      {/* GLOBAL HEADER */}
      <header className="relative border-b border-slate-200 bg-white/80 backdrop-blur-md py-4 px-6 z-10 shadow-xs">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          
          {/* Logo & Portal Info */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center text-white shadow-sm">
              <School className="w-5.5 h-5.5 stroke-[1.8]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-display font-black text-slate-900 tracking-tight text-base uppercase">
                  E-Presensi SMAN Utama
                </h1>
                <span className="px-2 py-0.5 text-[9px] font-mono font-bold bg-indigo-50 text-indigo-700 border border-indigo-250 rounded-full">
                  PRODUKSI v4.2
                </span>
              </div>
              <p className="text-xs text-slate-550">
                Sistem Dinamis Auto-Lock & Pelaporan Jurnal Mengajar Instan
              </p>
            </div>
          </div>

          {/* Sesi Status & Reset Simulator */}
          <div className="flex items-center gap-3">
            {isSandbox && (
              <span className="hidden md:inline-flex items-center gap-1 bg-amber-50 border border-amber-200 text-amber-800 text-[10px] font-semibold px-2.5 py-1.5 rounded-xl shadow-3xs animate-fade-in uppercase font-mono tracking-wider">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse"></span>
                Sandbox Mode (Browser DB)
              </span>
            )}
            {/* Live Indicator */}
            <div className="flex items-center gap-2 font-mono text-[11px] text-slate-600 bg-slate-100 border border-slate-200 px-3 py-1.5 rounded-xl shadow-3xs">
              {isLoading && !status ? (
                <span className="flex items-center gap-1"><RefreshCw className="w-3 h-3 animate-spin text-indigo-600" /> Sinkronisasi...</span>
              ) : isError ? (
                <span className="text-red-500 flex items-center gap-1 font-bold"><AlertCircle className="w-3.5 h-3.5" /> Terputus</span>
              ) : isSandbox ? (
                <span className="text-amber-700 font-semibold flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse"></span> Cloudflare Sandbox: Aktif</span>
              ) : (
                <span className="text-emerald-700 font-medium flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span> Terkoneksi: {lastSynced}</span>
              )}
            </div>

            {/* Global Session Logout if logged in */}
            {session && (
              <button
                onClick={handleLogout}
                className="px-3.5 py-1.5 bg-slate-150 hover:bg-red-50 hover:text-red-650 hover:border-red-200 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                Keluar Portal
              </button>
            )}
          </div>

        </div>
      </header>

      {/* MAIN CONTAINER */}
      <main className="relative flex-1 py-10 px-4 sm:px-6 md:px-8 z-10 flex flex-col justify-center">
        <div className="max-w-7xl mx-auto w-full">
          
          {/* FAILED SERVER STATE */}
          {isError && (
            <div className="max-w-md mx-auto bg-white border border-red-200 p-6 rounded-3xl flex flex-col items-center justify-center text-center gap-4 shadow-md mb-8">
              <div className="w-12 h-12 bg-red-50 border border-red-200 text-red-500 rounded-2xl flex items-center justify-center">
                <ShieldAlert className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-display font-bold text-base text-slate-900">Koneksi Server Express Terputus</h3>
                <p className="text-xs text-slate-550 mt-1.5 leading-relaxed">
                  Layanan API server lokal sedang dimuat ulang, pastikan backend dalam keadaan menyala. Tekan segarkan untuk mencoba ulang.
                </p>
              </div>
              <button
                onClick={fetchStatus}
                className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl transition-all shadow-md active:scale-95 cursor-pointer"
              >
                Hubungkan Ulang API
              </button>
            </div>
          )}

          {/* VIEW A: LANDING PAGE & PORTAL LOGIN */}
          {!session && !isError && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
              
              {/* SISI KIRI: PRODUK PROMOSI & ANALITIK FITUR */}
              <div className="lg:col-span-7 space-y-6 text-left">
                <div className="inline-flex items-center gap-2 px-3 py-1 bg-indigo-50/70 border border-indigo-150 rounded-full text-indigo-700 text-[11px] font-bold font-sans tracking-wide">
                  <Sparkles className="w-3.5 h-3.5" />
                  SISTEM INTEGRASI AKADEMIK SMAN UTAMA
                </div>
                
                <h2 className="text-3xl sm:text-4xl md:text-5xl font-display font-black text-slate-950 leading-[1.1] tracking-tight">
                  Manajemen Absensi Guru Terverifikasi Aman.
                </h2>
                
                <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl font-light">
                  Portal kehadiran berbasis teknologi <strong className="font-semibold text-indigo-700">Dynamic QR Code Token</strong>. Mencegah aksi manipulasi titip absen dari luar daerah, mengamankan akurasi operasional, serta mencatat rekapitulasi jurnal harian mengajar kelas instan.
                </p>

                {/* Grid Manfaat */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4">
                  <div className="p-4 bg-white/70 border border-slate-200 rounded-2xl flex items-start gap-3 shadow-2xs">
                    <div className="w-8 h-8 rounded-lg bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 shrink-0">
                      <Smartphone className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="font-semibold text-slate-900 text-xs">Dynamic GPS Token</h4>
                      <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">QR Code berputar otomatis demi membatasi pencatatan hanya di lokasi sekolah.</p>
                    </div>
                  </div>

                  <div className="p-4 bg-white/70 border border-slate-200 rounded-2xl flex items-start gap-3 shadow-2xs">
                    <div className="w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600 shrink-0">
                      <Check className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="font-semibold text-slate-900 text-xs">Jurnal Mengajar Instan</h4>
                      <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">Pengisian materi ajar dan unggahan dokumentasi kelas pasca scan.</p>
                    </div>
                  </div>
                </div>

                {/* Info Tip Tab baru */}
                <div className="p-3.5 bg-yellow-50/40 border border-yellow-200 rounded-xl max-w-md flex items-start gap-2.5 text-[11px] text-amber-800 leading-relaxed shadow-3xs">
                  <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <span>
                    <strong>Tips Demonstrasi:</strong> Anda dapat membuka browser dalam dua tab terpisah (satu login sebagai Guru untuk scan, dan tab lainnya login sebagai Admin) untuk menyaksikan pelacakan monitoring instan waktu nyata.
                  </span>
                </div>
              </div>

              {/* SISI KANAN: CARD LOGIN MULTI-ROLE */}
              <div className="lg:col-span-5 bg-white border border-slate-200 p-6 rounded-[32px] shadow-lg flex flex-col gap-6 relative">
                
                {/* Header Card */}
                <div className="space-y-1">
                  <h3 className="font-display font-bold text-lg text-slate-900">Selamat Datang di Portal</h3>
                  <p className="text-xs text-slate-500">Silakan memilih peran untuk masuk ke dasbor kerja Anda.</p>
                </div>

                {/* Tab Peran Selektor */}
                <div className="flex bg-slate-100 p-1 rounded-2xl border border-slate-200">
                  <button
                    onClick={() => {
                      setActiveRoleTab("teacher");
                      setLoginError("");
                    }}
                    className={`flex-1 py-2.5 text-xs font-semibold rounded-xl flex items-center justify-center gap-1.5 transition-all text-center cursor-pointer ${
                      activeRoleTab === "teacher"
                        ? "bg-white text-indigo-700 font-bold border border-slate-200 shadow-2xs"
                        : "text-slate-650 hover:text-slate-900"
                    }`}
                  >
                    <Smartphone className="w-3.5 h-3.5" />
                    Dosen / Guru
                  </button>
                  <button
                    onClick={() => {
                      setActiveRoleTab("admin");
                      setLoginError("");
                    }}
                    className={`flex-1 py-2.5 text-xs font-semibold rounded-xl flex items-center justify-center gap-1.5 transition-all text-center cursor-pointer ${
                      activeRoleTab === "admin"
                        ? "bg-white text-indigo-700 font-bold border border-slate-200 shadow-2xs"
                        : "text-slate-650 hover:text-slate-900"
                    }`}
                  >
                    <Laptop className="w-3.5 h-3.5" />
                    Operator / Admin
                  </button>
                </div>

                {/* CARD FORMS */}
                <div className="space-y-4">
                  {/* ERROR DISPLAY */}
                  {loginError && (
                    <div className="p-3 bg-red-50 border border-red-200 rounded-2xl flex items-start gap-2.5 text-xs text-red-700 leading-relaxed shadow-3xs">
                      <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                      <span>{loginError}</span>
                    </div>
                  )}

                  {/* FORM 1: TEACHER/DOSEN */}
                  {activeRoleTab === "teacher" && (
                    <div className="space-y-5">
                      <form 
                        onSubmit={(e) => {
                          e.preventDefault();
                          handleLoginSubmit(teacherIdInput, "teacher");
                        }} 
                        className="space-y-3.5"
                      >
                        <div className="space-y-1.5 text-left">
                          <label className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500">
                            Masukkan ID Guru / Dosen
                          </label>
                          <div className="relative">
                            <span className="absolute left-3 top-3.5 text-slate-400">
                              <User className="w-4 h-4" />
                            </span>
                            <input
                              type="text"
                              placeholder="Masukkan Nomor ID (Contoh: G001)"
                              value={teacherIdInput}
                              onChange={(e) => setTeacherIdInput(e.target.value)}
                              className="w-full text-sm bg-slate-50/50 border border-slate-200 rounded-xl px-10 py-3 text-slate-800 placeholder-slate-400 focus:outline-none focus:border-indigo-600 focus:bg-white font-sans transition-all"
                            />
                          </div>
                        </div>

                        <button
                          type="submit"
                          disabled={isLoggingIn}
                          className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 active:scale-98 transition-all font-sans font-semibold text-white text-sm rounded-xl flex items-center justify-center gap-2 shadow-sm cursor-pointer mt-3"
                        >
                          {isLoggingIn ? "Memuat Akun..." : "Masuk Dasbor Kerja"}
                          <LogIn className="w-4 h-4" />
                        </button>
                      </form>

                      {/* QUICK ACCOUNTS (Dosen/Guru Instan) */}
                      <div className="space-y-2 border-t border-slate-150 pt-4">
                        <p className="text-[10px] font-mono text-slate-500 font-bold uppercase tracking-wider text-center">
                          Akses Instan Cepat (Simulasi Kehadiran):
                        </p>
                        <div className="grid grid-cols-1 gap-2">
                          {status?.teachers.slice(0, 3).map((t) => (
                            <button
                              key={t.id}
                              onClick={() => handleLoginSubmit(t.id, "teacher")}
                              className="w-full p-2.5 bg-slate-50 hover:bg-indigo-50/50 hover:border-indigo-200 border border-slate-200 rounded-xl flex items-center justify-between text-xs text-left transition-all active:translate-x-1 cursor-pointer"
                            >
                              <div>
                                <h5 className="font-semibold text-slate-900">{t.name}</h5>
                                <p className="text-[10px] text-slate-500 font-normal mt-0.5">{t.subject} (ID: {t.id})</p>
                              </div>
                              <span className="text-[10px] text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200 font-bold">
                                Pilih
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* FORM 2: ADMIN */}
                  {activeRoleTab === "admin" && (
                    <form 
                      onSubmit={(e) => {
                        e.preventDefault();
                        handleLoginSubmit(adminUsername, "admin");
                      }} 
                      className="space-y-4 text-left"
                    >
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500">
                          Username Operator
                        </label>
                        <div className="relative">
                          <span className="absolute left-3 top-3.5 text-slate-400">
                            <User className="w-4 h-4" />
                          </span>
                          <input
                            type="text"
                            value={adminUsername}
                            onChange={(e) => setAdminUsername(e.target.value)}
                            className="w-full text-sm bg-slate-50/50 border border-slate-200 rounded-xl px-10 py-3 text-slate-800 focus:outline-none focus:border-indigo-600 focus:bg-white font-sans transition-all"
                          />
                        </div>
                      </div>

                      <div className="space-y-1.5 font-sans">
                        <label className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500">
                          Kata Sandi Keamanan
                        </label>
                        <div className="relative">
                          <span className="absolute left-3 top-3.5 text-slate-400">
                            <Lock className="w-4 h-4" />
                          </span>
                          <input
                            type="password"
                            value={adminPassword}
                            onChange={(e) => setAdminPassword(e.target.value)}
                            className="w-full text-sm bg-slate-50/50 border border-slate-200 rounded-xl px-10 py-3 text-slate-800 font-mono focus:outline-none focus:border-indigo-600 focus:bg-white transition-all"
                          />
                        </div>
                      </div>

                      <button
                        type="submit"
                        disabled={isLoggingIn}
                        className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 active:scale-98 transition-all font-sans font-bold text-white text-sm rounded-xl flex items-center justify-center gap-2 shadow-sm cursor-pointer mt-4"
                      >
                        {isLoggingIn ? "Mengakses Panel..." : "Masuk Sistem Operator"}
                        <LogIn className="w-4 h-4" />
                      </button>
                    </form>
                  )}
                </div>

                {/* Footer Card */}
                <div className="text-[10px] text-slate-400 text-center font-sans">
                  © 2026 E-Presensi SMAN Utama. Seluruh koneksi terenkripsi.
                </div>
              </div>

            </div>
          )}

          {/* VIEW B: ACTIVE SESSION - TEACHER DASHBOARD */}
          {session && session.role === "teacher" && status && (
            <div className="w-full max-w-4xl mx-auto py-2 space-y-6 animate-fade-in text-left">
              <div className="relative w-full">
                {/* Visual Glow behind Dashboard */}
                <div className="absolute -inset-4 bg-indigo-500/5 blur-3xl rounded-full opacity-60 pointer-events-none"></div>
                
                <div className="relative z-10">
                  <TeacherSimulator
                    teachers={status.teachers}
                    tokenInfo={status.tokenInfo}
                    onStateChange={fetchStatus}
                    activeToken={status.tokenInfo.currentToken}
                    currentUser={session}
                    onLogout={handleLogout}
                    isSandbox={isSandbox}
                  />
                </div>
              </div>

              {/* Petunjuk Tambahan */}
              <div className="max-w-4xl mx-auto p-4 bg-white border border-slate-200 rounded-2xl text-xs text-slate-600 leading-normal text-left flex items-start gap-3 shadow-xs">
                <Sparkles className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-slate-900">Petunjuk Demonstrasi & Pemantauan:</p>
                  <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                    Anda sedang berada dalam sesi kerja <strong>Guru / Pengajar SMAN Utama</strong>. Ketika Anda melakukan pemindaian presensi harian atau mengunggah data jurnal, perubahan data akan langsung terkirim secara waktu nyata. Anda dapat menekan tombol <strong>Logout</strong> atau <strong>Keluar Portal</strong> di bagian atas untuk kembali ke halaman depan dan beralih mengakses halaman Operator / Admin guna meninjau papan rekap log aktivitas kehadiran keseluruhan secara waktu nyata.
                  </p>
                </div>
              </div>

            </div>
          )}

          {/* VIEW C: ACTIVE SESSION - ADMIN DASHBOARD */}
          {session && session.role === "admin" && status && (
            <div className="bg-white border border-slate-200 p-6 rounded-3xl shadow-md min-h-[500px] text-left space-y-6">
              
              {/* Profile Bar Admin */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between border-b border-indigo-50 pb-4 gap-3 text-slate-600">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
                  <p className="text-xs font-semibold text-slate-800">
                    Masuk sebagai: <strong className="font-bold text-indigo-700">Administrator Utama (Sistem Absensi)</strong>
                  </p>
                </div>
                <div className="text-[11px] font-mono text-slate-500">
                  Tanggal Kerja: {new Date().toLocaleDateString("id-ID", { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                </div>
              </div>

              {/* Render Admin Dashboard component in full width (no simulation tabs around it, real direct panel view) */}
              <div className="pt-2 animate-fade-in">
                <AdminSimulator
                  teachers={status.teachers}
                  logs={status.logs}
                  reports={status.reports}
                  tokenInfo={status.tokenInfo}
                  onRefresh={fetchStatus}
                  onReset={handleResetDatabase}
                />
              </div>

            </div>
          )}

        </div>
      </main>

      {/* FOOTER */}
      <footer className="relative border-t border-slate-200 bg-white/60 backdrop-blur-md py-6 px-6 text-center text-slate-500 text-xs font-light z-10 mt-auto">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="font-sans leading-normal text-slate-500">
            © 2026 E-Presensi SMAN Utama. Diproteksi menggunakan sistem verifikasi token rotasi dynamic anti-fraud.
          </p>
          <div className="flex items-center gap-1.5 text-[11px] font-mono text-slate-600">
            <span>Server Database:</span>
            <span className="text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200 font-bold">PostgreSQL Engine</span>
            <span className="text-slate-400">|</span>
            <span>API Gateway:</span>
            <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 font-bold">Express Live</span>
          </div>
        </div>
      </footer>

    </div>
  );
}

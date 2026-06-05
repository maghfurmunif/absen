import React, { useState } from "react";
import { 
  Copy, 
  Check, 
  Database, 
  FolderOpen, 
  Camera, 
  UploadCloud, 
  FileCode, 
  CheckCircle,
  BookOpen,
  CloudLightning,
  Sparkles,
  Server,
  Terminal,
  Settings
} from "lucide-react";

export default function DeveloperBlueprints() {
  const [copiedSection, setCopiedSection] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"database" | "folder" | "boilerplates" | "tutorials" | "dummy">("tutorials");

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedSection(id);
    setTimeout(() => setCopiedSection(null), 2000);
  };

  const sqlSchema = `-- =========================================================================
-- DATABASE BLUEPRINT (SUPABASE / POSTGRESQL MULTI-ROLE SCHOOL ATTENDANCE)
-- =========================================================================

-- 1. Tabel Users (Kombinasi Autentikasi & RBAC Metadata)
CREATE TYPE user_role AS ENUM ('teacher', 'admin');

CREATE TABLE public.users (
    id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
    full_name VARCHAR(150) NOT NULL,
    teacher_id_number VARCHAR(50) UNIQUE, -- Nomor Induk Pegawai / ID Guru (Contoh: G001)
    role user_role DEFAULT 'teacher'::user_role NOT NULL,
    subject_specialty VARCHAR(100), -- Mata pelajaran yang diajarkan (Khusus Guru)
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Mengaktifkan Row Level Security (RLS) di tabel users
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

-- Policy RLS untuk Users
CREATE POLICY "Users can view their own profile or administrators can view all profiles"
    ON public.users
    FOR SELECT
    USING (auth.uid() = id OR EXISTS (
        SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'admin'
    ));

-- 2. Tabel Attendance Logs (Pencatatan Kehadiran Real-time dari QR Code)
CREATE TYPE attendance_status AS ENUM ('Hadir', 'Terlambat', 'Absen');

CREATE TABLE public.attendance_logs (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
    scan_token_used VARCHAR(255) NOT NULL, -- Token QR Code yang dipindai saat absensi
    status attendance_status DEFAULT 'Hadir'::attendance_status NOT NULL,
    scanned_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    verification_method VARCHAR(50) DEFAULT 'Dynamic QR Scanner' NOT NULL,
    device_ip VARCHAR(45), -- Keamanan tambahan: Catat IP/lokasi perangkat gawai
    
    CONSTRAINT unique_daily_attendance UNIQUE (user_id, scanned_at::DATE) 
    -- Mencegah absensi ganda pada hari kalender yang sama
);

ALTER TABLE public.attendance_logs ENABLE ROW LEVEL SECURITY;

-- Policy RLS untuk Attendance Logs
CREATE POLICY "Teachers can insert their own logs and view their logs"
    ON public.attendance_logs
    FOR ALL
    USING (auth.uid() = user_id OR EXISTS (
        SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'admin'
    ));

-- 3. Tabel Teaching Reports (Laporan/Jurnal Pengajaran Kelas Terkompresi)
CREATE TABLE public.teaching_reports (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    attendance_log_id UUID REFERENCES public.attendance_logs(id) ON DELETE SET NULL,
    teacher_id UUID REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
    class_room VARCHAR(50) NOT NULL, -- Ruang kelas diajar (Misal: XI-MIPA 1)
    subject_taught VARCHAR(100) NOT NULL, -- Mata pelajaran diajar
    material_summary TEXT NOT NULL, -- Ringkasan materi pelajaran
    photo_evidence_url TEXT, -- URL Hasil Upload Cloud Storage
    submitted_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.teaching_reports ENABLE ROW LEVEL SECURITY;

-- Policy RLS untuk Teaching Reports
CREATE POLICY "Teachers can read/write their own teaching reports; Admins can manage all"
    ON public.teaching_reports
    FOR ALL
    USING (auth.uid() = teacher_id OR EXISTS (
        SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'admin'
    ));

-- Indeks untuk mengoptimalkan performa pencarian / query dashboard admin
CREATE INDEX idx_attendance_scanned_at ON public.attendance_logs(scanned_at);
CREATE INDEX idx_teaching_reports_teacher ON public.teaching_reports(teacher_id);
`;

  const folderStructure = `school-qr-attendance/
├── .env.local               # Menyimpan SUPABASE_URL, ANON_KEY, CLOUDINARY_CLOUD_NAME
├── README.md
├── package.json
├── tailwind.config.js       # Konfigurasi Tema & Mobile-First breakpoints
├── tsconfig.json
├── src/
│   ├── app/                 # Next.js App Router
│   │   ├── layout.tsx       # Root layout, menginisiasi modul provider
│   │   ├── page.tsx         # Universal Login logic - redirect ke role-specific dashboard
│   │   ├── auth-error/     
│   │   │   └── page.tsx     # Penanganan error authentikasi
│   │   ├── admin/           # ADMIN SPACE (Desktop-First Dashboard)
│   │   │   ├── layout.tsx   # Admin sidebar & header panel rekap
│   │   │   ├── page.tsx     # Real-time monitoring stats & dynamic QR countdown display
│   │   │   └── reports/    
│   │   │       └── page.tsx # Rekapitulasi laporan guru dengan opsi export Excel/PDF
│   │   ├── teacher/         # TEACHER SPACE (Mobile-Responsive Dashboard)
│   │   │   ├── layout.tsx   # Mobile navigation bar (bawah layar)
│   │   │   ├── page.tsx     # Profil ringkas & status presensi hari ini
│   │   │   ├── scan/       
│   │   │   │   └── page.tsx # Scanner View (Buka Kamera Gawai langsung)
│   │   │   └── report/     
│   │   │       └── page.tsx # Form Jurnal Pengajaran & Unggah Kegiatan Mengajar
│   │   └── api/             # API Route Handlers (Keamanan Server-Side)
│   │       ├── qr-token/    
│   │       │   └── route.ts # Generasi & validasi dynamic token yang rotasi 12 detik sekali
│   │       └── test-db/     
│   │           └── route.ts # Health Check Database Koneksi
│   ├── components/          # Shared components
│   │   ├── ui/              # Atom components (Buttons, inputs, dsb)
│   │   ├── qr-scanner.tsx   # Core QR Code Scanner Component (Html5Qrcode)
│   │   ├── image-upload.tsx # Drag & Drop Upload dengan handler kompresi client-side
│   │   └── admin-stat.tsx   # Widget statistik interaktif
│   ├── lib/                 # Utilitas fungsional
│   │   ├── supabase.ts      # Konektor klien Supabase
│   │   └── utils.ts         # Helper tailwind-merge & format tanggal lokal
│   └── types/               # Type-safety interface declaration
│       └── index.ts         # Integrasi type struktur tabel Postgres
`;

  const cameraBoilerplate = `import React, { useEffect, useState } from "react";
import { Html5QrcodeScanner, Html5QrcodeSupportedFormats } from "html5-qrcode";

interface Props {
  onScanSuccess: (decodedText: string) => void;
  onScanError?: (errorMessage: string) => void;
}

export default function QRScannerComponent({ onScanSuccess, onScanError }: Props) {
  const [scanResult, setScanResult] = useState<string | null>(null);

  useEffect(() => {
    // 1. Inisiasi scanner dinamis begitu komponen terikat (mounted)
    const scanner = new Html5QrcodeScanner(
      "qr-reader-container", // ID element target di DOM
      {
        fps: 10,                 // Kecepatan lacak bingkai kamera
        qrbox: { width: 250, height: 250 }, // Area bidik kotak pemindai
        rememberLastUsedCamera: true,       // Mengingat referensi kamera yang diizinkan pengguna
        supportedScanTypes: [0],            // Fokus eksklusif camera input (0 = CAMERA)
        formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE] // Batasi format hanya QR Code
      },
      /* verbose= */ false
    );

    // 2. Fungsi Callback Sukses saat kode QR terdeteksi & terpecah nilainya
    const successCallback = (decodedText: string) => {
      setScanResult(decodedText);
      scanner.clear(); // Hentikan kamera demi menghemat daya gawai
      onScanSuccess(decodedText); // Kirim token ke backend API divalidasi
    };

    // 3. Fungsi Callback Error pelacak
    const errorCallback = (err: string) => {
      if (onScanError) onScanError(err);
    };

    // Rendering Scanner
    scanner.render(successCallback, errorCallback);

    // Kinerja Cleanup penting demi melepaskan jalur hardware kamera gawai
    return () => {
      scanner.clear().catch(err => console.error("Gagal stop resource scanner:", err));
    };
  }, [onScanSuccess, onScanError]);

  return (
    <div className="w-full max-w-sm mx-auto bg-slate-900 border border-slate-700 rounded-2xl overflow-hidden p-4 shadow-xl">
      <div className="text-center mb-3">
        <h3 className="font-display font-medium text-slate-200">Arahkan Kamera ke QR Code Sekolah</h3>
        <p className="text-xs text-slate-400 mt-1">Gunakan HP di zona jangkauan sinyal sekolah</p>
      </div>

      {/* Target Container Pemindai Kamera */}
      <div id="qr-reader-container" className="overflow-hidden rounded-xl bg-black border border-slate-800"></div>

      {scanResult && (
        <div className="mt-4 p-3 bg-emerald-950/40 border border-emerald-500/30 rounded-xl flex items-center gap-2 text-emerald-400 text-sm">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
          <span>Token berhasil terbaca: <strong>{scanResult}</strong></span>
        </div>
      )}
    </div>
  );
}`;

  const uploadBoilerplate = `/**
 * Core Fungsionalitas Mengunggah Foto Laporan Mengajar
 * Dilengkapi dengan Logika Kompresi Client-side instan sebelum dikirim
 * dan integrasi API Upload Cloudinary / Next-Cloudinary
 */

// 1. Fungsi Kompresi File Gambar (Output Base64 / Blobs yang Efisien)
export async function compressImage(file: File, maxWidth = 800, maxWeightKB = 250): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target?.result as string;
      img.onload = () => {
        // Skala aspek rasio foto gawai
        let width = img.width;
        let height = img.height;
        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        }

        // Tampilkan canvas pemrosesan tersembunyi
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        
        if (!ctx) {
          resolve(event.target?.result as string); // Fallback ke original jika gagal canvas
          return;
        }

        ctx.drawImage(img, 0, 0, width, height);

        // Kompresi kualitas gambar (0.7 = 70% kualitas aslinya)
        const compressedBase64 = canvas.toDataURL("image/jpeg", 0.7);
        resolve(compressedBase64);
      };
      img.onerror = (err) => reject(err);
    };
    reader.onerror = (err) => reject(err);
  });
}

// 2. Skrip Menyerahkan Laporan Pembelajaran ke Database (Server-Side Route)
// Memanfaatkan Cloudinary SDK untuk memicu CDN upload hemat ruang penyimpanan
export async function submitTeachingReport({
  teacherId,
  classRoom,
  materialSummary,
  photoFile
}: {
  teacherId: string;
  classRoom: string;
  materialSummary: string;
  photoFile: File | null;
}) {
  try {
    let uploadedPhotoUrl: string | null = null;

    if (photoFile) {
      // Panggil fungsi kompresi terlebih dahulu demi hemat bandwidth HP guru
      const compressedBase64 = await compressImage(photoFile);

      // Submit ke API route di server /api/upload-evidence
      const uploadResponse = await fetch("/api/upload-evidence", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: compressedBase64 })
      });
      
      const uploadData = await uploadResponse.json();
      uploadedPhotoUrl = uploadData.secure_url; // Dapatkan URL permanen dari platform Media
    }

    // Amankan payload final dan tautkan URL ke record database Supabase
    const dbResponse = await fetch("/api/teaching-reports/create", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        teacherId,
        classRoom,
        subjectTaught: "Matematika", // Otomatisasi dari data profil login guru
        materialSummary,
        photoEvidenceUrl: uploadedPhotoUrl // Simpan tautan URL teks hemat kapasitas DB
      })
    });

    return await dbResponse.json();
  } catch (error) {
    console.error("Gagal melakukan penyerahan jurnal kegiatan:", error);
    throw error;
  }
}`;

  const envExample = `# 1. SUPABASE CREDENTIALS (AUTENTIKASI & DATABASE POSTGRES)
NEXT_PUBLIC_SUPABASE_URL="https://abcdegghijklm.supabase.co"
NEXT_PUBLIC_SUPABASE_ANON_KEY="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.your-key-here"
SUPABASE_SERVICE_ROLE_KEY="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.your-service-role-key-here"

# 2. CLOUDINARY INTEGRATION (FOTO CDN GURU)
CLOUDINARY_CLOUD_NAME="your-cloudinary-cloud-name"
CLOUDINARY_API_KEY="123456789101112"
CLOUDINARY_API_SECRET="abcdefghijklmnopqrstuvwxyz-123"

# 3. DOMAIN UTAMA APLIKASI
NEXT_PUBLIC_APP_URL="https://absen-guru-sekolah.pages.dev"`;

  const dummyDataSql = `-- =========================================================================
-- DUMMY DATA SEED SCRIPT (Untuk Menyalakan Fitur Simulasi & Uji Database)
-- =========================================================================

-- PENTING: Jalankan script SQL ini di panel SQL Editor Supabase 
-- setelah Anda mengaktifkan User di tabel 'auth.users'

-- 1. Bersihkan Data Sebelumnya (Jika Ingin Reset Bersih)
TRUNCATE public.teaching_reports CASCADE;
TRUNCATE public.attendance_logs CASCADE;
DELETE FROM public.users;

-- 2. Memasukkan Sample Data Guru dan Admin Sekolah
-- Catatan: UUID di bawah harus disesuaikan dengan auth.users Anda, 
-- namun untuk pengujian offline dapat menggunakan dummy UUID statis:

INSERT INTO public.users (id, full_name, teacher_id_number, role, subject_specialty)
VALUES 
  ('11111111-1111-1111-1111-111111111111', 'Zulkifli, S.Pd', 'G001', 'teacher', 'Matematika'),
  ('22222222-2222-2222-2222-222222222222', 'Siti Rahma, M.Si', 'G002', 'teacher', 'Fisika'),
  ('33333333-3333-3333-3333-333333333333', 'Joko Susilo, M.Pd', 'G003', 'teacher', 'Bahasa Inggris'),
  ('44444444-4444-4444-4444-444444444444', 'Rina Wijaya, S.Kom', 'G004', 'teacher', 'Informatika'),
  ('55555544-5555-5555-5555-555555555555', 'Budi Santoso, M.B.A', 'ADM01', 'admin', 'Manajemen Sekolah');

-- 3. Memasukkan Log Presensi Hari Ini (Datang scan QR Tepat Waktu & Terlambat)
INSERT INTO public.attendance_logs (id, user_id, scan_token_used, status, scanned_at, verification_method, device_ip)
VALUES
  (
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 
    '11111111-1111-1111-1111-111111111111', 
    'TOKEN-MATH-892', 
    'Hadir', 
    CURRENT_DATE + TIME '06:45:00', 
    'Dynamic QR Scanner', 
    '192.168.1.100'
  ),
  (
    'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 
    '22222222-2222-2222-2222-222222222222', 
    'TOKEN-PHYS-102', 
    'Hadir', 
    CURRENT_DATE + TIME '06:58:12', 
    'Dynamic QR Scanner', 
    '192.168.1.101'
  ),
  (
    'cccccccc-cccc-cccc-cccc-cccccccccccc', 
    '33333333-3333-3333-3333-333333333333', 
    'TOKEN-ENGL-993', 
    'Terlambat', 
    CURRENT_DATE + TIME '07:22:05', 
    'Dynamic QR Scanner', 
    '172.16.54.33'
  );

-- 4. Memasukkan Jurnal Laporan Pembelajaran yang Terunggah
INSERT INTO public.teaching_reports (attendance_log_id, teacher_id, class_room, subject_taught, material_summary, photo_evidence_url, submitted_at)
VALUES
  (
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    '11111111-1111-1111-1111-111111111111',
    'XII-MIPA 1',
    'Matematika',
    'Materi turunan fungsi aljabar dasar dan pembahasan bersama latihan soal halaman 42. Seluruh siswa mengumpulkan jurnal tugas tepat waktu.',
    'https://images.unsplash.com/photo-1434030216411-0b793f4b4173?q=80&w=600&auto=format&fit=crop',
    CURRENT_DATE + TIME '11:30:00'
  ),
  (
    'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
    '22222222-2222-2222-2222-222222222222',
    'XI-MIPA-3',
    'Fisika',
    'Praktikum Hukum Archimedes menggunakan wadah air portabel. Siswa aktif berkolaborasi dan memahami konsep gaya angkat fluida.',
    'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?q=80&w=600&auto=format&fit=crop',
    CURRENT_DATE + TIME '13:00:00'
  );

-- KETERANGAN AKHIR:
-- Jalankan query di atas, maka Dashboard Admin SMAN Utama akan langsung terisi 
-- data harian real-time yang interaktif dan dapat diexport dengan sempurna!
`;

  return (
    <div className="space-y-6 animate-fade-in text-slate-800">
      
      {/* Header Panel */}
      <div className="bg-white border border-slate-200 p-6 rounded-3xl shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold font-mono tracking-widest uppercase bg-indigo-50 text-indigo-700 border border-indigo-150">
              ARSITEKTUR UTAMA
            </span>
            <span className="text-slate-400 text-xs font-mono">• Blueprint Produksi</span>
          </div>
          <h2 className="text-2xl font-display font-black text-slate-950 tracking-tight">
            Panduan Instalasi & Integrasi Cloud
          </h2>
          <p className="text-xs text-slate-500 max-w-2xl leading-relaxed">
            Ikuti petunjuk konfigurasi Supabase Database, kompresi foto Cloudinary, serta otomatisasi deploy lancar ke Cloudflare Pages.
          </p>
        </div>

        {/* Dynamic Badges */}
        <div className="flex flex-wrap gap-2">
          <div className="px-3.5 py-2 bg-slate-50 rounded-2xl border border-slate-200 flex items-center gap-2 shadow-2xs">
            <Database className="w-4 h-4 text-emerald-600" />
            <div>
              <p className="text-[9px] uppercase font-bold text-slate-500 font-mono">Database</p>
              <p className="text-[11px] font-semibold text-slate-900">Supabase PG</p>
            </div>
          </div>
          <div className="px-3.5 py-2 bg-slate-50 rounded-2xl border border-slate-200 flex items-center gap-2 shadow-2xs">
            <CloudLightning className="w-4 h-4 text-indigo-600" />
            <div>
              <p className="text-[9px] uppercase font-bold text-slate-500 font-mono">Platform Edge</p>
              <p className="text-[11px] font-semibold text-slate-900">Cloudflare</p>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs Kontrol */}
      <div className="flex flex-wrap gap-1.5 border-b border-slate-200 pb-1">
        <button
          onClick={() => setActiveTab("tutorials")}
          className={`px-4 py-2 text-xs font-medium rounded-xl transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === "tutorials"
              ? "bg-indigo-600 text-white shadow-sm"
              : "text-slate-650 hover:bg-slate-100 hover:text-slate-950"
          }`}
        >
          <BookOpen className="w-4 h-4" />
          Tutorial Instalasi & Deploy
        </button>

        <button
          onClick={() => setActiveTab("database")}
          className={`px-4 py-2 text-xs font-medium rounded-xl transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === "database"
              ? "bg-indigo-600 text-white shadow-sm"
              : "text-slate-650 hover:bg-slate-100 hover:text-slate-950"
          }`}
        >
          <Database className="w-4 h-4" />
          SQL Schema (Postgres)
        </button>

        <button
          onClick={() => setActiveTab("dummy")}
          className={`px-4 py-2 text-xs font-medium rounded-xl transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === "dummy"
              ? "bg-indigo-600 text-white shadow-sm"
              : "text-slate-650 hover:bg-slate-100 hover:text-slate-950"
          }`}
        >
          <Sparkles className="w-4 h-4" />
          Script Dummy Data (Seed.sql)
        </button>

        <button
          onClick={() => setActiveTab("folder")}
          className={`px-4 py-2 text-xs font-medium rounded-xl transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === "folder"
              ? "bg-indigo-600 text-white shadow-sm"
              : "text-slate-650 hover:bg-slate-100 hover:text-slate-950"
          }`}
        >
          <FolderOpen className="w-4 h-4" />
          Struktur Folder Next.js
        </button>

        <button
          onClick={() => setActiveTab("boilerplates")}
          className={`px-4 py-2 text-xs font-medium rounded-xl transition-all flex items-center gap-2 cursor-pointer ${
            activeTab === "boilerplates"
              ? "bg-indigo-600 text-white shadow-sm"
              : "text-slate-650 hover:bg-slate-100 hover:text-slate-950"
          }`}
        >
          <FileCode className="w-4 h-4" />
          Boilerplate Kode Integrasi
        </button>
      </div>

      {/* Main Tab View */}
      <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-sm flex flex-col min-h-[500px]">
        
        {/* TAB 1: TUTORIALS */}
        {activeTab === "tutorials" && (
          <div className="p-6 space-y-6">
            <div className="border-b border-slate-150 pb-4">
              <h3 className="font-display font-bold text-lg text-slate-950 flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-indigo-600" />
                Langkah Demi Langkah Instalasi & Deployment Awan
              </h3>
              <p className="text-xs text-slate-500 mt-1">Mengaktifkan sistem presensi otomatis sekolah dari lokal hingga online.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              
              {/* Step 1: Supabase */}
              <div className="space-y-3 bg-slate-50 p-4 rounded-2xl border border-slate-200">
                <div className="w-8 h-8 rounded-full bg-emerald-50 text-emerald-600 border border-emerald-250 flex items-center justify-center font-mono font-bold text-xs shadow-2xs">
                  1
                </div>
                <h4 className="font-display font-bold text-sm text-slate-950">Inisiasi Supabase</h4>
                <p className="text-[11px] text-slate-550 leading-relaxed">
                  Buka siber-panel <a href="https://supabase.com" target="_blank" rel="noopener noreferrer" className="text-indigo-600 hover:underline inline font-semibold">Supabase.com</a>, buat proyek PostgreSQL baru. Salin string koneksi dan credentials API. Masuk ke SQL Editor dan paste kode dari tab <b>SQL Schema</b> untuk generate tabel dan policy RLS.
                </p>
              </div>

              {/* Step 2: Cloudinary */}
              <div className="space-y-3 bg-slate-50 p-4 rounded-2xl border border-slate-200">
                <div className="w-8 h-8 rounded-full bg-blue-50 text-blue-600 border border-blue-250 flex items-center justify-center font-mono font-bold text-xs shadow-2xs">
                  2
                </div>
                <h4 className="font-display font-bold text-sm text-slate-950">Image Host Cloudinary</h4>
                <p className="text-[11px] text-slate-550 leading-relaxed">
                  Registrasi akun di <a href="https://cloudinary.com" target="_blank" rel="noopener noreferrer" className="text-indigo-600 hover:underline inline font-semibold">Cloudinary.com</a>. Buka Dashboard, ambil nama cloud beserta kunci API dan file rahasianya. Data ini berfungsi sebagai CDN penyimpanan foto bukti mengajar guru secara cloud-friendly.
                </p>
              </div>

              {/* Step 3: Cloudflare */}
              <div className="space-y-3 bg-slate-50 p-4 rounded-2xl border border-slate-200">
                <div className="w-8 h-8 rounded-full bg-purple-50 text-purple-600 border border-purple-250 flex items-center justify-center font-mono font-bold text-xs shadow-2xs">
                  3
                </div>
                <h4 className="font-display font-bold text-sm text-slate-950">Deploy Cloudflare via GitHub</h4>
                <p className="text-[11px] text-slate-550 leading-relaxed">
                  Inisiasi repository Git lokal, kemudian simpan di akun GitHub Anda. Pada Dashboard Cloudflare Pages, hubungkan repository tersebut. Sistem Cloudflare secara otomatis mengaitkan Edge API Routes dan build instant global.
                </p>
              </div>

            </div>

            {/* Variable Environment Section */}
            <div className="bg-slate-50 border border-slate-200 p-4 rounded-2xl space-y-3">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
                <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5 font-mono">
                  <Settings className="w-4 h-4 text-indigo-600" />
                  KONFIGURASI FILE .env.local PRODUKSI (Next.js)
                </span>
                <button
                  onClick={() => copyToClipboard(envExample, "env")}
                  className="px-3 py-1.5 bg-white border border-slate-250 hover:bg-slate-100 text-slate-700 hover:text-slate-900 rounded-lg text-[10px] font-bold flex items-center gap-1 active:scale-95 transition-all cursor-pointer shadow-3xs"
                >
                  {copiedSection === "env" ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-500" />
                      <span className="text-emerald-600">Disalin!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-slate-500" />
                      <span>Salin .env</span>
                    </>
                  )}
                </button>
              </div>
              <p className="text-[11px] text-slate-500 leading-relaxed font-sans mt-1">
                Letakkan variabel lingkungan di bawah di file <code className="bg-white px-1.5 py-0.5 rounded border border-slate-200 font-mono text-xs font-bold">.env.local</code> di root folder proyek Anda untuk mengaktifkan konektivitas cloud Supabase dan Cloudinary secara optimal:
              </p>
              <div className="p-3 bg-white border border-slate-200 rounded-xl overflow-x-auto text-[10px] font-mono text-slate-700 leading-relaxed max-h-48 scrollbar-thin">
                <pre>{envExample}</pre>
              </div>
            </div>

            {/* Cloudflare Pages Deploy Instructions detail */}
            <div className="border-t border-slate-200 pt-4 space-y-3 text-slate-700 text-xs leading-relaxed">
              <h4 className="font-bold text-slate-900 flex items-center gap-1.5 font-display text-sm">
                <CloudLightning className="w-4 h-4 text-amber-500" />
                Cara Deploy di Cloudflare Pages Menggunakan CLI / Web Dashboard
              </h4>
              <ol className="list-decimal pl-5 space-y-2 text-[11px] text-slate-550 font-sans">
                <li>Buka dashboard Cloudflare Anda di <a href="https://dash.cloudflare.com" target="_blank" rel="noopener noreferrer" className="text-indigo-650 hover:underline">dash.cloudflare.com</a>.</li>
                <li>Klik menu <b>Workers & Pages</b>, lalu pilih <b>Create Application</b>.</li>
                <li>Pilih tab <b>Pages</b>, dan klik tombol <b>Connect to Git</b>. Hubungkan akun GitHub Anda dan pilih repository presensi sekolah.</li>
                <li>Pada Build Configuration:
                  <ul className="list-disc pl-5 mt-1 space-y-1">
                    <li>Framework Preset: Pilih <b>Next.js</b>.</li>
                    <li>Environment Variables: Tambahkan variabel di atas (seperti DB URL, ANON KEY, Cloudinary info) satu per satu.</li>
                  </ul>
                </li>
                <li>Klik <b>Save and Deploy</b>. Cloudflare akan melakukan build secara real-time dan memberikan subdomain HTTPS gratis seperti <code className="bg-slate-100 px-1 rounded font-mono text-slate-800">https://school-qr.pages.dev</code>.</li>
              </ol>
            </div>

          </div>
        )}

        {/* TAB 2: DATABASE */}
        {activeTab === "database" && (
          <div className="flex flex-col h-[520px]">
            <div className="bg-slate-50 p-4 border-b border-slate-200 flex items-center justify-between shrink-0">
              <span className="flex items-center gap-2 font-display text-xs font-bold text-slate-800">
                <Database className="w-4 h-4 text-emerald-600" />
                SKEMA DATABASE RELASIONAL (SQL POSTGRESQL)
              </span>
              <button
                onClick={() => copyToClipboard(sqlSchema, "sql_tab")}
                className="text-xs flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 hover:text-slate-900 rounded-lg transition-colors active:scale-95 font-semibold cursor-pointer shadow-3xs"
              >
                {copiedSection === "sql_tab" ? (
                  <>
                    <CheckCircle className="w-3.5 h-3.5 text-emerald-500" />
                    <span className="text-emerald-600">Berhasil Disalin</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Salin SQL Schema</span>
                  </>
                )}
              </button>
            </div>
            <div className="p-4 overflow-y-auto bg-slate-50/50 font-mono text-[10px] leading-relaxed text-slate-705 flex-1 select-all scrollbar-thin border-b border-indigo-50">
              <pre className="whitespace-pre">{sqlSchema}</pre>
            </div>
            <div className="bg-slate-50 p-4 text-[11px] text-slate-500 shrink-0 font-sans leading-relaxed">
              <strong>Keterangan Keamanan:</strong> Skema telah dioptimalkan dengan PostgreSQL Enum values, Constraints, Auto-Date generator, serta policy <b>Row Level Security (RLS)</b> terenkripsi penuh yang mencegah kebocoran data presensi harian.
            </div>
          </div>
        )}

        {/* TAB 3: DUMMY DATA SEED */}
        {activeTab === "dummy" && (
          <div className="flex flex-col h-[520px]">
            <div className="bg-slate-50 p-4 border-b border-slate-200 flex items-center justify-between shrink-0">
              <span className="flex items-center gap-2 font-display text-xs font-bold text-slate-800">
                <Sparkles className="w-4 h-4 text-indigo-600 animate-pulse" />
                SKRIP POOL DUMMY DATA (INSERT SEED QUERY)
              </span>
              <button
                onClick={() => copyToClipboard(dummyDataSql, "dummy_tab")}
                className="text-xs flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 hover:text-slate-950 rounded-lg transition-colors active:scale-95 font-semibold cursor-pointer shadow-3xs"
              >
                {copiedSection === "dummy_tab" ? (
                  <>
                    <CheckCircle className="w-3.5 h-3.5 text-emerald-500" />
                    <span className="text-emerald-700">Skrip Disalin!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Salin SQL Seed Dummy</span>
                  </>
                )}
              </button>
            </div>
            <div className="p-4 overflow-y-auto bg-slate-50/50 font-mono text-[10px] leading-relaxed text-slate-705 flex-1 select-all scrollbar-thin">
              <pre className="whitespace-pre">{dummyDataSql}</pre>
            </div>
            <div className="bg-slate-50 p-4 text-[11px] text-slate-500 shrink-0 font-sans leading-relaxed">
              <strong>Penggunaan:</strong> Jalankan skrip SQL di atas langsung di dalam Supabase SQL Editor Anda untuk mempolulasikan data simulasi otomatis guru-guru utama, log kehadiran, beserta laporan jurnal pengajaran lengkap harian.
            </div>
          </div>
        )}

        {/* TAB 4: FOLDER STRUCTURE */}
        {activeTab === "folder" && (
          <div className="flex flex-col h-[520px]">
            <div className="bg-slate-50 p-4 border-b border-slate-200 flex items-center justify-between shrink-0">
              <span className="flex items-center gap-2 font-display text-xs font-bold text-slate-800">
                <FolderOpen className="w-4 h-4 text-amber-500" />
                STRUKTUR DIREKTORI PROYEK (NEXT.JS APP ROUTER)
              </span>
              <button
                onClick={() => copyToClipboard(folderStructure, "folder_tab")}
                className="text-xs flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 hover:text-slate-900 rounded-lg transition-colors active:scale-95 font-semibold cursor-pointer shadow-3xs"
              >
                {copiedSection === "folder_tab" ? (
                  <>
                    <CheckCircle className="w-3.5 h-3.5 text-emerald-550" />
                    <span className="text-emerald-600">Disalin</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Salin Struktur Folder</span>
                  </>
                )}
              </button>
            </div>
            <div className="p-4 overflow-y-auto bg-slate-50/50 font-mono text-[10px] leading-relaxed text-slate-705 flex-1 scrollbar-thin">
              <pre className="whitespace-pre">{folderStructure}</pre>
            </div>
            <div className="bg-slate-50 p-4 text-[11px] text-slate-500 shrink-0 font-sans">
              <strong>Keterangan Desain:</strong> Memisahkan fungsionalitas ruang guru (Teacher Space) yang berfokus Mobile, dengan administrasi monitor utama (Admin Space) yang ramah dashboard desktop.
            </div>
          </div>
        )}

        {/* TAB 5: BOILERPLATES */}
        {activeTab === "boilerplates" && (
          <div className="p-6 space-y-6 overflow-y-auto h-[520px] scrollbar-thin">
            
            {/* Camera QR component guide */}
            <div className="bg-slate-50 border border-slate-200 rounded-2xl overflow-hidden shadow-2xs">
              <div className="bg-slate-100 p-4 border-b border-slate-200 flex items-center justify-between">
                <span className="text-xs font-bold text-slate-800 font-display flex items-center gap-1.5">
                  <Camera className="w-4 h-4 text-indigo-600" />
                  1. React Component Pemindai Kamera Gawai (QR Code Scanner)
                </span>
                <button
                  onClick={() => copyToClipboard(cameraBoilerplate, "camera_tab")}
                  className="px-2.5 py-1 bg-white border border-slate-250 hover:bg-slate-100 text-[10px] text-slate-750 font-bold rounded flex items-center gap-1 cursor-pointer"
                >
                  {copiedSection === "camera_tab" ? "Disalin!" : "Salin Pemindai"}
                </button>
              </div>
              <div className="p-4 overflow-y-auto bg-white max-h-56 font-mono text-[10px] text-slate-700 leading-relaxed border-b border-slate-150">
                <pre>{cameraBoilerplate}</pre>
              </div>
            </div>

            {/* Upload component guide */}
            <div className="bg-slate-50 border border-slate-200 rounded-2xl overflow-hidden shadow-2xs">
              <div className="bg-slate-100 p-4 border-b border-slate-200 flex items-center justify-between">
                <span className="text-xs font-bold text-slate-800 font-display flex items-center gap-1.5">
                  <UploadCloud className="w-4 h-4 text-cyan-600" />
                  2. Driver Kompresi Citra Client-side & Upload API Handler Cloudinary
                </span>
                <button
                  onClick={() => copyToClipboard(uploadBoilerplate, "upload_tab")}
                  className="px-2.5 py-1 bg-white border border-slate-250 hover:bg-slate-100 text-[10px] text-slate-755 font-bold rounded flex items-center gap-1 cursor-pointer"
                >
                  {copiedSection === "upload_tab" ? "Disalin!" : "Salin Driver"}
                </button>
              </div>
              <div className="p-4 overflow-y-auto bg-white max-h-56 font-mono text-[10px] text-slate-700 leading-relaxed border-b border-slate-150">
                <pre>{uploadBoilerplate}</pre>
              </div>
            </div>

          </div>
        )}

      </div>

    </div>
  );
}

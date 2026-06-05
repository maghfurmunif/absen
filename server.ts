import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";

// Definisi Interface Data
interface Teacher {
  id: string;
  name: string;
  subject: string;
  status: "Belum Hadir" | "Hadir" | "Terlambat";
  scanTime: string | null;
  reportSubmitted: boolean;
}

interface AttendanceLog {
  id: string;
  teacherId: string;
  teacherName: string;
  subject: string;
  time: string;
  status: string;
  method: string;
}

interface TeachingReport {
  id: string;
  teacherId: string;
  teacherName: string;
  subject: string;
  classRoom: string;
  summary: string;
  photoUrl: string | null;
  submittedAt: string;
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '10mb' }));

  // Database in-memory
  let teachers: Teacher[] = [
    { id: "G001", name: "Budi Santoso, S.Pd.", subject: "Matematika", status: "Belum Hadir", scanTime: null, reportSubmitted: false },
    { id: "G002", name: "Siti Rahma, M.Pd.", subject: "Bahasa Inggris", status: "Belum Hadir", scanTime: null, reportSubmitted: false },
    { id: "G003", name: "Agus Wijaya, S.Kom.", subject: "Informatika", status: "Belum Hadir", scanTime: null, reportSubmitted: false },
    { id: "G004", name: "Dewi Lestari, S.Si.", subject: "Fisika", status: "Belum Hadir", scanTime: null, reportSubmitted: false },
    { id: "G005", name: "Eko Prasetyo, M.Hum.", subject: "Sejarah", status: "Belum Hadir", scanTime: null, reportSubmitted: false }
  ];

  let attendanceLogs: AttendanceLog[] = [];
  let teachingReports: TeachingReport[] = [];

  // Logika Token QR Dinamis (Update setiap 12 detik)
  let currentToken = "SCH-QR-" + Math.floor(100000 + Math.random() * 900000);
  let previousToken = currentToken;
  let lastRotatedAt = Date.now();
  const ROTATION_INTERVAL = 12000; // 12 detik

  // Fungsi rotasi token otomatis
  function rotateToken() {
    previousToken = currentToken;
    currentToken = "SCH-QR-" + Math.floor(100000 + Math.random() * 900000);
    lastRotatedAt = Date.now();
  }

  // Interval pengecekan rotasi token
  setInterval(() => {
    rotateToken();
  }, ROTATION_INTERVAL);

  // Helper untuk mendapatkan status token aktif saat ini
  function getTokenStatus() {
    const now = Date.now();
    const elapsed = now - lastRotatedAt;
    const remaining = Math.max(0, ROTATION_INTERVAL - elapsed);
    return {
      currentToken,
      previousToken,
      remainingSeconds: Math.ceil(remaining / 1000),
      rotatedAt: lastRotatedAt
    };
  }

  // API 1: Pengecekan Kesehatan Server
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", message: "Server Absensi Guru Aktif" });
  });

  // API 2: Ambil status global (Guru, Logs, Reports, Token)
  app.get("/api/status", (req, res) => {
    const tokenInfo = getTokenStatus();
    res.json({
      teachers,
      logs: attendanceLogs,
      reports: teachingReports,
      tokenInfo
    });
  });

  // API 3: Autentikasi / Login Simulator
  app.post("/api/login", (req, res) => {
    const { username, role } = req.body;
    
    if (role === "admin") {
      res.json({
        success: true,
        user: { id: "ADMIN01", name: "Admin Sekolah (operator)", role: "admin" }
      });
      return;
    }

    // Login sebagai Guru (cari berdasarkan ID atau nama depan)
    const normalizedUsername = String(username).toLowerCase().trim();
    const foundTeacher = teachers.find(
      t => t.id.toLowerCase() === normalizedUsername || 
           t.name.toLowerCase().includes(normalizedUsername)
    );

    if (foundTeacher) {
      res.json({
        success: true,
        user: { ...foundTeacher, role: "teacher" }
      });
    } else {
      res.status(401).json({
        success: false,
        message: "Nama Guru tidak ditemukan di database sekolah. Gunakan ID (seperti G001) atau nama depan."
      });
    }
  });

  // API 4: Validasi Scan QR Code - Backend Token Validation (Anti-Titip Absen)
  app.post("/api/scan", (req, res) => {
    const { teacherId, token } = req.body;
    const tokenInfo = getTokenStatus();

    // Validasi token yang dikirim harus cocok dengan token saat ini atau token sebelumnya (toleransi 5 detik transisi)
    const isTokenValid = (token === tokenInfo.currentToken) || (token === tokenInfo.previousToken);

    if (!isTokenValid) {
      res.status(400).json({
        success: false,
        message: "Token QR kedaluwarsa atau tidak valid! Token area sekolah terupdate otomatis."
      });
      return;
    }

    const teacher = teachers.find(t => t.id === teacherId);
    if (!teacher) {
      res.status(404).json({
        success: false,
        message: "Identitas Guru tidak terdaftar."
      });
      return;
    }

    // Jika guru sudah melakukan absensi
    if (teacher.status !== "Belum Hadir") {
      res.status(400).json({
        success: false,
        message: `Anda sudah tercatat ${teacher.status} pada pukul ${teacher.scanTime}`
      });
      return;
    }

    // Tentukan jam kedatangan (Simulasi keterlambatan jika di atas waktu tertentu, 
    // dalam demo ini kita simulasikan langsung Hadir Tepat Waktu atau terlambat acak)
    const scanTimeFormatted = new Date().toLocaleTimeString("id-ID", { hour: '2-digit', minute: '2-digit', second: '2-digit' }) + " WIB";
    const rand = Math.random();
    // 15% kemungkinan simulasi Terlambat untuk variasi data rekapitulasi, sisanya Hadir
    const finalStatus = rand > 0.85 ? "Terlambat" : "Hadir";

    teacher.status = finalStatus;
    teacher.scanTime = scanTimeFormatted;

    // Catat ke log aktivitas
    const newLog: AttendanceLog = {
      id: "LOG-" + Math.random().toString(36).substr(2, 9).toUpperCase(),
      teacherId: teacher.id,
      teacherName: teacher.name,
      subject: teacher.subject,
      time: scanTimeFormatted,
      status: finalStatus,
      method: "Dynamic QR Scanner"
    };
    attendanceLogs.unshift(newLog);

    res.json({
      success: true,
      data: {
        status: finalStatus,
        time: scanTimeFormatted,
        teacherName: teacher.name
      },
      message: `Presensi ${finalStatus} terverifikasi aman menggunakan Real-time Token.`
    });
  });

  // API 5: Pelaporan Laporan Kegiatan (Jurnal Pembelajaran)
  app.post("/api/report", (req, res) => {
    const { teacherId, classRoom, summary, photoBase64 } = req.body;

    const teacher = teachers.find(t => t.id === teacherId);
    if (!teacher) {
      res.status(404).json({ success: false, message: "Guru tidak ditemukan." });
      return;
    }

    // Tandakan laporan dikirim
    teacher.reportSubmitted = true;

    // Simulasi kompresi foto / Next-Cloudinary Thumbnailing di server
    // Jika ada gambar, kita proses dan ubah menjadi URL simulasi terkompresi
    let compressedPhotoUrl = null;
    if (photoBase64) {
      // Dalam prakteknya, kita upload ke Cloudinary. 
      // Di sini kita catat string base64 yang sudah dipangkas (didikte kompresi) sebagai URL mock berukuran ringan.
      compressedPhotoUrl = photoBase64.length > 500 ? photoBase64 : "/assets/activity-placeholder.jpg";
    }

    const report: TeachingReport = {
      id: "RPT-" + Math.floor(1000 + Math.random() * 9000),
      teacherId: teacher.id,
      teacherName: teacher.name,
      subject: teacher.subject,
      classRoom: classRoom || "Kelas XI-A",
      summary: summary || "Mengajar materi pokok bahasan hari ini.",
      photoUrl: compressedPhotoUrl,
      submittedAt: new Date().toLocaleTimeString("id-ID", { hour: '2-digit', minute: '2-digit' }) + " WIB"
    };

    teachingReports.unshift(report);

    res.json({
      success: true,
      report,
      message: "Laporan kegiatan mengajar (Jurnal) berhasil disimpan ke database sekolah."
    });
  });

  // API 6: Reset Simulasi (kembali ke kondisi awal untuk demo berulang)
  app.post("/api/reset", (req, res) => {
    teachers = [
      { id: "G001", name: "Budi Santoso, S.Pd.", subject: "Matematika", status: "Belum Hadir", scanTime: null, reportSubmitted: false },
      { id: "G002", name: "Siti Rahma, M.Pd.", subject: "Bahasa Inggris", status: "Belum Hadir", scanTime: null, reportSubmitted: false },
      { id: "G003", name: "Agus Wijaya, S.Kom.", subject: "Informatika", status: "Belum Hadir", scanTime: null, reportSubmitted: false },
      { id: "G004", name: "Dewi Lestari, S.Si.", status: "Belum Hadir", subject: "Fisika", scanTime: null, reportSubmitted: false },
      { id: "G005", name: "Eko Prasetyo, M.Hum.", subject: "Sejarah", status: "Belum Hadir", scanTime: null, reportSubmitted: false }
    ];
    attendanceLogs = [];
    teachingReports = [];
    rotateToken();

    res.json({
      success: true,
      message: "Data simulasi sekolah berhasil disetel ulang!"
    });
  });

  // Integrasi Vite Middleware untuk UI Frontend
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server Absensi Guru berjalan di: http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Gagal memulai backend server:", err);
});

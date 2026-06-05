import { Teacher, AttendanceLog, TeachingReport, TokenInfo, AppStatus } from "../types";

// Key untuk LocalStorage
const STORAGE_KEY = "SMAN_UTAMA_SANDBOX_DB_v4";

// Dummy Data awal pagi hari
const INITIAL_TEACHERS: Teacher[] = [
  { id: "G001", name: "Budi Santoso, S.Pd.", subject: "Matematika", status: "Belum Hadir", scanTime: null, reportSubmitted: false },
  { id: "G002", name: "Siti Rahma, M.Pd.", subject: "Bahasa Inggris", status: "Belum Hadir", scanTime: null, reportSubmitted: false },
  { id: "G003", name: "Agus Wijaya, S.Kom.", subject: "Informatika", status: "Belum Hadir", scanTime: null, reportSubmitted: false },
  { id: "G004", name: "Dewi Lestari, S.Si.", subject: "Fisika", status: "Belum Hadir", scanTime: null, reportSubmitted: false },
  { id: "G005", name: "Eko Prasetyo, M.Hum.", subject: "Sejarah", status: "Belum Hadir", scanTime: null, reportSubmitted: false }
];

export interface SandboxDB {
  teachers: Teacher[];
  logs: AttendanceLog[];
  reports: TeachingReport[];
  lastToken: string;
  prevToken: string;
  lastRotatedAt: number;
}

// Inisialisasi Database Sandbox di Browser
function loadSandboxDB(): SandboxDB {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw);
    }
  } catch (e) {
    console.error("Gagal membaca LocalStorage:", e);
  }

  // Jika belum ada, buat baru
  const initialToken = "SCH-QR-" + Math.floor(100000 + Math.random() * 900000);
  const db: SandboxDB = {
    teachers: INITIAL_TEACHERS,
    logs: [],
    reports: [],
    lastToken: initialToken,
    prevToken: initialToken,
    lastRotatedAt: Date.now()
  };
  saveSandboxDB(db);
  return db;
}

function saveSandboxDB(db: SandboxDB) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch (e) {
    console.error("Gagal menyimpan ke LocalStorage:", e);
  }
}

// Logika rotasi token sandbox (12 detik sekali)
export function getLiveTokenInfo(db: SandboxDB): TokenInfo {
  const ROTATION_INTERVAL = 12000; // 12 detik
  const now = Date.now();
  const elapsed = now - db.lastRotatedAt;

  if (elapsed >= ROTATION_INTERVAL) {
    // Rotasi token sekarang
    db.prevToken = db.lastToken;
    db.lastToken = "SCH-QR-" + Math.floor(100000 + Math.random() * 900000);
    db.lastRotatedAt = now;
    saveSandboxDB(db);
  }

  const remaining = Math.max(0, ROTATION_INTERVAL - (Date.now() - db.lastRotatedAt));

  return {
    currentToken: db.lastToken,
    previousToken: db.prevToken,
    remainingSeconds: Math.ceil(remaining / 1000),
    rotatedAt: db.lastRotatedAt
  };
}

// Ambil Status Integrasi
export function getSandboxStatus(): AppStatus {
  const db = loadSandboxDB();
  const tokenInfo = getLiveTokenInfo(db);
  return {
    teachers: db.teachers,
    logs: db.logs,
    reports: db.reports,
    tokenInfo
  };
}

// Simulasi login guru/dosen maupun admin
export function sandboxLogin(username: string, role: "teacher" | "admin") {
  if (role === "admin") {
    return {
      success: true,
      user: { id: "ADMIN01", name: "Admin Sekolah (operator)", role: "admin" }
    };
  }

  const db = loadSandboxDB();
  const normalized = username.toLowerCase().trim();
  const teacher = db.teachers.find(
    t => t.id.toLowerCase() === normalized || t.name.toLowerCase().includes(normalized)
  );

  if (teacher) {
    return {
      success: true,
      user: { ...teacher, role: "teacher" }
    };
  }

  throw new Error("Nama Guru tidak ditemukan di database sandbox. Gunakan G001, G002, G003, dsb.");
}

// Pindai / Scan QR Token
export function sandboxScan(teacherId: string, token: string) {
  const db = loadSandboxDB();
  const tokenInfo = getLiveTokenInfo(db);

  // Validasi token dinamis
  const isTokenValid = (token === tokenInfo.currentToken) || (token === tokenInfo.previousToken);
  if (!isTokenValid) {
    throw new Error("Token QR kedaluwarsa atau tidak valid! Silakan arahkan kamera kembali pada QR Code TV yang berotasi harian.");
  }

  const teacherIndex = db.teachers.findIndex(t => t.id === teacherId);
  if (teacherIndex === -1) {
    throw new Error("Identitas Guru tidak terdaftar.");
  }

  const teacher = db.teachers[teacherIndex];
  if (teacher.status !== "Belum Hadir") {
    throw new Error(`Anda sudah tercatat ${teacher.status} pada pukul ${teacher.scanTime}`);
  }

  const scanTimeFormatted = new Date().toLocaleTimeString("id-ID", { hour: '2-digit', minute: '2-digit', second: '2-digit' }) + " WIB";
  // 15% peluang simulasi Terlambat
  const finalStatus = Math.random() > 0.85 ? "Terlambat" : "Hadir";

  // Update dalam DB
  db.teachers[teacherIndex].status = finalStatus;
  db.teachers[teacherIndex].scanTime = scanTimeFormatted;

  // Buat Log Baru
  const newLog: AttendanceLog = {
    id: "LOG-" + Math.random().toString(36).substr(2, 9).toUpperCase(),
    teacherId: teacher.id,
    teacherName: teacher.name,
    subject: teacher.subject,
    time: scanTimeFormatted,
    status: finalStatus,
    method: "Dynamic QR Sandbox"
  };
  db.logs.unshift(newLog);

  saveSandboxDB(db);
  return {
    success: true,
    data: {
      status: finalStatus,
      time: scanTimeFormatted,
      teacherName: teacher.name
    }
  };
}

// Tambah Laporan Jurnal Pengajaran
export function sandboxReport(teacherId: string, classRoom: string, summary: string, photoBase64: string | null) {
  const db = loadSandboxDB();
  
  const teacherIndex = db.teachers.findIndex(t => t.id === teacherId);
  if (teacherIndex === -1) {
    throw new Error("Guru tidak ditemukan.");
  }

  db.teachers[teacherIndex].reportSubmitted = true;

  const compressedPhotoUrl = photoBase64 && photoBase64.length > 500 ? photoBase64 : null;

  const newReport: TeachingReport = {
    id: "RPT-" + Math.floor(1000 + Math.random() * 9000),
    teacherId: db.teachers[teacherIndex].id,
    teacherName: db.teachers[teacherIndex].name,
    subject: db.teachers[teacherIndex].subject,
    classRoom: classRoom || "Kelas XI-MIPA 1",
    summary: summary || "Melakukan presensi dan mengajar materi terkait.",
    photoUrl: compressedPhotoUrl,
    submittedAt: new Date().toLocaleTimeString("id-ID", { hour: '2-digit', minute: '2-digit' }) + " WIB"
  };

  db.reports.unshift(newReport);
  saveSandboxDB(db);

  return {
    success: true,
    report: newReport
  };
}

// Setel Ulang Sandbox
export function sandboxReset() {
  const initialToken = "SCH-QR-" + Math.floor(100000 + Math.random() * 900000);
  const db: SandboxDB = {
    teachers: INITIAL_TEACHERS,
    logs: [],
    reports: [],
    lastToken: initialToken,
    prevToken: initialToken,
    lastRotatedAt: Date.now()
  };
  saveSandboxDB(db);
  return getSandboxStatus();
}

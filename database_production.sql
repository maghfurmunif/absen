-- ====================================================================
-- DATABASE SQL SCHEMA & SCRIPT - SYSTEM E-PRESENSI SMART SMAN UTAMA
-- ====================================================================
-- Target Relational Engine: PostgreSQL (e.g., Supabase, Neon, Cloud SQL)
-- Dioptimalkan: Kecepatan Query, Validasi Token, & Penyimpanan Jurnal
-- ====================================================================

-- 1. ENUMS & TYPE DEFINITIONS
CREATE TYPE attendance_status AS ENUM ('Belum Hadir', 'Hadir', 'Terlambat');

-- 2. TABLE: TEACHERS (Daftar Guru Terdaftar)
CREATE TABLE IF NOT EXISTS teachers (
    id VARCHAR(10) PRIMARY KEY, -- Contoh: G001, G002
    name VARCHAR(100) NOT NULL,
    subject VARCHAR(100) NOT NULL,
    status attendance_status DEFAULT 'Belum Hadir',
    scan_time TIME DEFAULT NULL,
    report_submitted BOOLEAN DEFAULT FALSE,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 3. TABLE: ATTENDANCE_LOGS (Log Pemindaian Live QR Code)
CREATE TABLE IF NOT EXISTS attendance_logs (
    id VARCHAR(20) PRIMARY KEY, -- LOG-XYZ
    teacher_id VARCHAR(10) REFERENCES teachers(id) ON DELETE CASCADE,
    teacher_name VARCHAR(100) NOT NULL,
    subject VARCHAR(100) NOT NULL,
    scan_time VARCHAR(20) NOT NULL,
    status VARCHAR(15) NOT NULL,
    method VARCHAR(30) DEFAULT 'Dynamic QR Scanner',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 4. TABLE: TEACHING_REPORTS (Jurnal Pengajaran Harian)
CREATE TABLE IF NOT EXISTS teaching_reports (
    id VARCHAR(15) PRIMARY KEY, -- RPT-1234
    teacher_id VARCHAR(10) REFERENCES teachers(id) ON DELETE CASCADE,
    teacher_name VARCHAR(100) NOT NULL,
    subject VARCHAR(100) NOT NULL,
    class_room VARCHAR(50) NOT NULL,
    summary TEXT NOT NULL,
    photo_url TEXT DEFAULT NULL, -- Link URL CDN Cloudinary
    submitted_at VARCHAR(20) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ====================================================================
-- INDEKS OPTIMASI QUERY (Untuk Dashboard Real-time Operator)
-- ====================================================================
CREATE INDEX IF NOT EXISTS idx_teachers_status ON teachers(status);
CREATE INDEX IF NOT EXISTS idx_attendance_logs_teacher ON attendance_logs(teacher_id);
CREATE INDEX IF NOT EXISTS idx_teaching_reports_teacher ON teaching_reports(teacher_id);

-- ====================================================================
-- BATCH INSERT INSIALISASI DUMMY DATA GURU (Pagi Hari)
-- ====================================================================
INSERT INTO teachers (id, name, subject, status, scan_time, report_submitted)
VALUES 
('G001', 'Budi Santoso, S.Pd.', 'Matematika', 'Belum Hadir', NULL, FALSE),
('G002', 'Siti Rahma, M.Pd.', 'Bahasa Inggris', 'Belum Hadir', NULL, FALSE),
('G003', 'Agus Wijaya, S.Kom.', 'Informatika', 'Belum Hadir', NULL, FALSE),
('G004', 'Dewi Lestari, S.Si.', 'Fisika', 'Belum Hadir', NULL, FALSE),
('G005', 'Eko Prasetyo, M.Hum.', 'Sejarah', 'Belum Hadir', NULL, FALSE)
ON CONFLICT (id) DO UPDATE 
SET status = 'Belum Hadir', scan_time = NULL, report_submitted = FALSE;

-- ====================================================================
-- CONTOH QUERY BISNIS LOGIK (Aplikasi Server-Side)
-- ====================================================================

-- QUERY A: Mengambil Status Kehadiran Guru Harian (Real-time Tracker)
SELECT 
    id, name, subject, status, 
    COALESCE(TO_CHAR(scan_time, 'HH24:MI:SS'), '-') as jam_datang, 
    report_submitted 
FROM teachers 
ORDER BY id ASC;

-- QUERY B: Menyimpan Log Scan & Memperbarui Menjadi 'Hadir' (Transaction Safe)
-- (Ini dijalankan setelah token QR divalidasi cocok oleh back-end)
BEGIN;
UPDATE teachers 
SET status = 'Hadir', 
    scan_time = CURRENT_TIME
WHERE id = 'G001' AND status = 'Belum Hadir';

INSERT INTO attendance_logs (id, teacher_id, teacher_name, subject, scan_time, status, method)
VALUES ('LOG-MOCK123', 'G001', 'Budi Santoso, S.Pd.', 'Matematika', '06:45:12 WIB', 'Hadir', 'Dynamic QR Scanner');
COMMIT;

-- QUERY C: Menyimpan Jurnal Pengajaran & Mengunggah URL Cloudinary
BEGIN;
UPDATE teachers 
SET report_submitted = TRUE 
WHERE id = 'G001';

INSERT INTO teaching_reports (id, teacher_id, teacher_name, subject, class_room, summary, photo_url, submitted_at)
VALUES (
    'RPT-8051', 
    'G001', 
    'Budi Santoso, S.Pd.', 
    'Matematika', 
    'Kelas XI-MIPA 1', 
    'Membahas materi matriks determinan orde 3x3 dan latihan soal un/utbk.', 
    'https://res.cloudinary.com/demo/image/upload/v1570725123/school-journals/activities_matematika.jpg', 
    '08:15 WIB'
);
COMMIT;

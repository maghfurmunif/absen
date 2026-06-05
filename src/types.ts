export interface Teacher {
  id: string;
  name: string;
  subject: string;
  status: "Belum Hadir" | "Hadir" | "Terlambat";
  scanTime: string | null;
  reportSubmitted: boolean;
}

export interface AttendanceLog {
  id: string;
  teacherId: string;
  teacherName: string;
  subject: string;
  time: string;
  status: string;
  method: string;
}

export interface TeachingReport {
  id: string;
  teacherId: string;
  teacherName: string;
  subject: string;
  classRoom: string;
  summary: string;
  photoUrl: string | null;
  submittedAt: string;
}

export interface TokenInfo {
  currentToken: string;
  previousToken: string;
  remainingSeconds: number;
  rotatedAt: number;
}

export interface AppStatus {
  teachers: Teacher[];
  logs: AttendanceLog[];
  reports: TeachingReport[];
  tokenInfo: TokenInfo;
}

export type ActiveTab = "simulasi" | "database" | "boilerplate";

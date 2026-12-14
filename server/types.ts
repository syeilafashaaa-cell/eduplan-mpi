export type UserRole = 'admin' | 'guru' | 'siswa';
export type ApprovalStatus = 'approved' | 'pending' | 'rejected';

export interface StoredUser {
  id: string;
  email: string;
  displayName: string;
  avatarUrl?: string | null;
  role: UserRole;
  passwordHash: string;
  active: boolean;
  emailVerified: boolean;
  approvalStatus: ApprovalStatus;
  tokenVersion: number;
  createdAt: string;
  updatedAt: string;
}

export interface SafeUser {
  id: string;
  email: string;
  displayName: string;
  avatarUrl?: string | null;
  role: UserRole;
  active: boolean;
  emailVerified: boolean;
  approvalStatus: ApprovalStatus;
  createdAt: string;
}

export interface StoredFileAsset {
  id: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  dataUrl: string;
  uploadedBy: string;
  createdAt: string;
}

export interface SchoolClass {
  id: string;
  name: string;
  grade: string;
  homeroomTeacherId: string | null;
  roomName: string;
  isSimulationData?: boolean;
}

export interface SubjectItem {
  id: string;
  code: string;
  name: string;
  teacherId: string | null;
  classIds: string[];
  isSimulationData?: boolean;
}

export interface TeacherProfile {
  id: string;
  userId: string | null;
  name: string;
  email: string;
  nipSimulasi: string;
  subjectIds: string[];
  classIds: string[];
  status: 'active' | 'inactive';
  isSimulationData?: boolean;
  createdAt: string;
}

export interface StudentProfile {
  id: string;
  userId: string | null;
  name: string;
  email: string;
  nisSimulasi: string;
  classId: string;
  status: 'active' | 'inactive';
  isSimulationData?: boolean;
  createdAt: string;
}

export type DayOfWeek = 'Senin' | 'Selasa' | 'Rabu' | 'Kamis' | 'Jumat' | 'Sabtu';

export interface ScheduleSlot {
  id: string;
  day: DayOfWeek;
  startTime: string;
  endTime: string;
  subjectId: string;
  teacherId: string;
  classId: string;
  room: string;
  isSimulationData?: boolean;
}

export interface LearningMaterial {
  id: string;
  title: string;
  description: string;
  subjectId: string;
  classIds: string[];
  teacherId: string;
  teacherName: string;
  fileId: string | null;
  fileName: string | null;
  fileType: string | null;
  archived: boolean;
  createdAt: string;
  updatedAt: string;
  isSimulationData?: boolean;
}

export interface AssignmentItem {
  id: string;
  title: string;
  description: string;
  subjectId: string;
  classId: string;
  teacherId: string;
  teacherName: string;
  assignedDate: string;
  dueDate: string;
  fileId: string | null;
  fileName: string | null;
  maxScore: number;
  createdAt: string;
  updatedAt: string;
  isSimulationData?: boolean;
}

export interface AssignmentSubmission {
  id: string;
  assignmentId: string;
  studentId: string;
  studentName: string;
  studentEmail: string;
  classId: string;
  answerText: string;
  fileId: string | null;
  fileName: string | null;
  submittedAt: string;
  status: 'submitted' | 'late' | 'graded';
  score: number | null;
  feedback: string;
  teacherComment: string;
  gradedAt: string | null;
  gradedBy: string | null;
  locked: boolean;
  gradeHistory: {
    score: number;
    comment: string;
    gradedAt: string;
    gradedBy: string;
  }[];
  isSimulationData?: boolean;
}

export type AttendanceStatus = 'Hadir' | 'Izin' | 'Sakit' | 'Alpa';

export interface AttendanceRecord {
  id: string;
  date: string;
  classId: string;
  subjectId: string;
  teacherId: string;
  studentId: string;
  status: AttendanceStatus;
  note: string;
  updatedAt: string;
  isSimulationData?: boolean;
}

export type CalendarEventType = 'Kegiatan Sekolah' | 'Ujian' | 'Libur Akademik' | 'Pembelajaran';

export interface CalendarEvent {
  id: string;
  title: string;
  date: string;
  endDate: string;
  type: CalendarEventType;
  description: string;
  createdBy: string;
  isSimulationData?: boolean;
}

export interface AnnouncementItem {
  id: string;
  title: string;
  content: string;
  targetRole: 'all' | 'guru' | 'siswa';
  publishDate?: string;
  authorEmail: string;
  createdAt: string;
  isSimulationData?: boolean;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  category: 'tugas' | 'materi' | 'nilai' | 'jadwal' | 'pengumuman' | 'kalender' | 'akun';
  targetRole: 'all' | 'admin' | 'guru' | 'siswa';
  targetUserId: string | null;
  targetClassId: string | null;
  readByUserIds: string[];
  createdAt: string;
  isSimulationData?: boolean;
}

export interface ActivityLog {
  id: string;
  actorEmail: string;
  actorRole: UserRole | 'system';
  action: string;
  detail: string;
  timestamp: string;
}

export interface GradingCategory {
  id: string;
  name: string;
  weightPercent: number;
}

export interface GradeScaleRange {
  grade: string;
  minScore: number;
  maxScore: number;
  label: string;
}

export interface NotificationPreferences {
  notifyNewRegistration: boolean;
  notifySubmissions: boolean;
  notifyScheduleChanges: boolean;
  notifyAnnouncements: boolean;
}

export interface AppConfig {
  appName: string;
  shortBrand: string;
  tagline: string;
  description: string;
  logoDataUrl: string | null;
  themeAccent: 'blue' | 'pink' | 'purple' | 'teal' | 'orange';
  bannerHeadline: string;
  bannerSubtext: string;
  landingHighlight: string;
  schoolAddress: string;
  contactEmail: string;
  contactPhone: string;
}

export interface AcademicSettings {
  schoolName: string;
  academicYear: string;
  semester: 'Ganjil' | 'Genap';
  passingGradeKkm: number;
  requireAdminApproval: boolean;
  rooms: string[];
  appConfig?: AppConfig;
  gradingCategories?: GradingCategory[];
  gradeScale?: GradeScaleRange[];
  notificationPrefs?: NotificationPreferences;
}

export interface QuizQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface LessonStep {
  id: string;
  title: string;
  summary: string;
  keyConcept: string;
}

export interface MpiModule {
  id: string;
  teacherId: string;
  teacherEmail: string;
  title: string;
  subject: string;
  gradeLevel: string;
  durationMinutes: number;
  learningObjective: string;
  steps: LessonStep[];
  quiz: QuizQuestion[];
  published: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface StudentProgress {
  id: string;
  studentId: string;
  studentEmail: string;
  moduleId: string;
  completedStepIds: string[];
  quizScore: number | null;
  totalQuestions: number;
  answers: number[];
  submittedAt: string | null;
  updatedAt: string;
}

export interface PasswordResetRequest {
  id: string;
  userId: string;
  email: string;
  role: 'guru' | 'siswa';
  status: 'pending' | 'code_issued' | 'completed';
  codeHash: string | null;
  expiresAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface DatabaseSchema {
  users: StoredUser[];
  adminConfig: {
    claimedAdmin: StoredUser | null;
  };
  classes: SchoolClass[];
  subjects: SubjectItem[];
  teachers: TeacherProfile[];
  students: StudentProfile[];
  schedules: ScheduleSlot[];
  materials: LearningMaterial[];
  assignments: AssignmentItem[];
  submissions: AssignmentSubmission[];
  attendance: AttendanceRecord[];
  calendarEvents: CalendarEvent[];
  announcements: AnnouncementItem[];
  notifications: NotificationItem[];
  activityLogs: ActivityLog[];
  settings: AcademicSettings;
  files: StoredFileAsset[];
  modules: MpiModule[];
  progress: StudentProgress[];
  passwordResets: PasswordResetRequest[];
}

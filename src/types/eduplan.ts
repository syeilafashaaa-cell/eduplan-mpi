export type UserRole = 'admin' | 'guru' | 'siswa';
export type ApprovalStatus = 'approved' | 'pending' | 'rejected';
export type DayOfWeek = 'Senin' | 'Selasa' | 'Rabu' | 'Kamis' | 'Jumat' | 'Sabtu';
export type AttendanceStatus = 'Hadir' | 'Izin' | 'Sakit' | 'Alpa';
export type CalendarEventType = 'Kegiatan Sekolah' | 'Ujian' | 'Libur Akademik' | 'Pembelajaran';
export type AccentThemeKey = 'blue' | 'pink' | 'purple' | 'teal' | 'orange';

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

export interface NotificationView {
  id: string;
  title: string;
  message: string;
  category: 'tugas' | 'materi' | 'nilai' | 'jadwal' | 'pengumuman' | 'kalender' | 'akun';
  targetRole: 'all' | 'admin' | 'guru' | 'siswa';
  createdAt: string;
  read: boolean;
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
  themeAccent: AccentThemeKey;
  bannerHeadline: string;
  bannerSubtext: string;
  landingHighlight: string;
  schoolAddress: string;
  contactEmail: string;
  contactPhone: string;
}

export interface PublicAppConfig {
  appConfig: AppConfig;
  schoolName: string;
  academicYear: string;
  semester: 'Ganjil' | 'Genap';
  passingGradeKkm: number;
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

export interface LessonStep {
  id: string;
  title: string;
  summary: string;
  keyConcept: string;
}

export interface QuizQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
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
  submissionCount?: number;
}

export interface StudentQuizQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctIndex?: number;
  explanation?: string;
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

export interface StudentModuleView {
  id: string;
  title: string;
  subject: string;
  gradeLevel: string;
  durationMinutes: number;
  learningObjective: string;
  teacherEmail: string;
  steps: LessonStep[];
  quiz: StudentQuizQuestion[];
  myProgress: StudentProgress | null;
}

export interface AdminWorkspace {
  stats: {
    totalTeachers: number;
    totalStudents: number;
    totalClasses: number;
    totalSubjects: number;
    totalSchedules: number;
    totalAssignments: number;
    totalMaterials: number;
    submittedTasks: number;
    ungradedTasks: number;
    gradedTasks: number;
    pendingApprovals: number;
    pendingResets: number;
  };
  users: SafeUser[];
  classes: SchoolClass[];
  subjects: SubjectItem[];
  teachers: TeacherProfile[];
  students: StudentProfile[];
  schedules: ScheduleSlot[];
  materials: LearningMaterial[];
  modules: {
    id: string;
    title: string;
    subject: string;
    gradeLevel: string;
    teacherEmail: string;
    published: boolean;
    stepCount: number;
    questionCount: number;
    updatedAt: string;
  }[];
  assignments: AssignmentItem[];
  submissions: AssignmentSubmission[];
  attendance: AttendanceRecord[];
  calendarEvents: CalendarEvent[];
  announcements: AnnouncementItem[];
  activityLogs: ActivityLog[];
  settings: AcademicSettings;
  passwordResets: {
    id: string;
    userId: string;
    email: string;
    role: 'guru' | 'siswa';
    status: 'pending' | 'code_issued' | 'completed';
    expiresAt: string | null;
    createdAt: string;
  }[];
}

export interface GuruWorkspace {
  teacher: TeacherProfile;
  stats: {
    classesCount: number;
    subjectsCount: number;
    assignmentsCount: number;
    submittedCount: number;
    ungradedCount: number;
    studentsCount: number;
  };
  allClasses: SchoolClass[];
  allSubjects: SubjectItem[];
  myClasses: SchoolClass[];
  mySubjects: SubjectItem[];
  myStudents: StudentProfile[];
  allTeachers: TeacherProfile[];
  schedules: ScheduleSlot[];
  materials: LearningMaterial[];
  assignments: AssignmentItem[];
  submissions: AssignmentSubmission[];
  attendance: AttendanceRecord[];
  announcements: AnnouncementItem[];
  calendarEvents: CalendarEvent[];
  settings: AcademicSettings;
  appConfig?: AppConfig;
  activityLogs?: ActivityLog[];
}

export interface SiswaWorkspace {
  student: StudentProfile;
  studentClass: SchoolClass | null;
  homeroomTeacher: { id: string; name: string; email: string } | null;
  stats: {
    subjectsCount: number;
    totalTasksCount: number;
    submittedCount: number;
    pendingCount: number;
    gradedCount: number;
    averageScore: number | null;
    attendanceRate: number;
  };
  subjects: SubjectItem[];
  teachers: { id: string; name: string; subjectIds: string[] }[];
  schedules: ScheduleSlot[];
  materials: LearningMaterial[];
  assignments: AssignmentItem[];
  mySubmissions: AssignmentSubmission[];
  myAttendance: AttendanceRecord[];
  calendarEvents: CalendarEvent[];
  announcements: AnnouncementItem[];
  settings: AcademicSettings;
  appConfig?: AppConfig;
  activityLogs?: ActivityLog[];
}

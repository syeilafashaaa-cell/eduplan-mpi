import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {
  createDefaultAppConfig,
  createDefaultGradeScale,
  createDefaultGradingCategories,
  createDefaultNotificationPrefs,
  createInitialSeedDatabase,
} from './seed.ts';
import type { ActivityLog, DatabaseSchema, SafeUser, StoredUser, UserRole } from './types.ts';

const DATA_DIR = path.resolve(process.cwd(), '.data');
const DB_FILE = path.join(DATA_DIR, 'eduplan-db.json');

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export function readDb(): DatabaseSchema {
  ensureDataDir();
  const seed = createInitialSeedDatabase();
  if (!fs.existsSync(DB_FILE)) {
    writeDb(seed);
    return seed;
  }
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<DatabaseSchema>;
    const normalizedUsers = (Array.isArray(parsed.users) ? parsed.users : []).map((u) => ({
      ...u,
      emailVerified: typeof u.emailVerified === 'boolean' ? u.emailVerified : true,
      approvalStatus: u.approvalStatus ?? 'approved',
    }));
    const merged: DatabaseSchema = {
      users: normalizedUsers,
      adminConfig: parsed.adminConfig ?? seed.adminConfig,
      classes: Array.isArray(parsed.classes) && parsed.classes.length > 0 ? parsed.classes : seed.classes,
      subjects: Array.isArray(parsed.subjects) && parsed.subjects.length > 0 ? parsed.subjects : seed.subjects,
      teachers: Array.isArray(parsed.teachers) && parsed.teachers.length > 0 ? parsed.teachers : seed.teachers,
      students: Array.isArray(parsed.students) && parsed.students.length > 0 ? parsed.students : seed.students,
      schedules: Array.isArray(parsed.schedules) && parsed.schedules.length > 0 ? parsed.schedules : seed.schedules,
      materials: Array.isArray(parsed.materials) && parsed.materials.length > 0 ? parsed.materials : seed.materials,
      assignments: Array.isArray(parsed.assignments) && parsed.assignments.length > 0 ? parsed.assignments : seed.assignments,
      submissions: Array.isArray(parsed.submissions) && parsed.submissions.length > 0 ? parsed.submissions : seed.submissions,
      attendance: Array.isArray(parsed.attendance) && parsed.attendance.length > 0 ? parsed.attendance : seed.attendance,
      calendarEvents: Array.isArray(parsed.calendarEvents) && parsed.calendarEvents.length > 0 ? parsed.calendarEvents : seed.calendarEvents,
      announcements: Array.isArray(parsed.announcements) && parsed.announcements.length > 0 ? parsed.announcements : seed.announcements,
      notifications: Array.isArray(parsed.notifications) && parsed.notifications.length > 0 ? parsed.notifications : seed.notifications,
      activityLogs: Array.isArray(parsed.activityLogs) && parsed.activityLogs.length > 0 ? parsed.activityLogs : seed.activityLogs,
      settings: parsed.settings
        ? {
            ...seed.settings,
            ...parsed.settings,
            appConfig: { ...createDefaultAppConfig(), ...(parsed.settings.appConfig ?? {}) },
            gradingCategories:
              Array.isArray(parsed.settings.gradingCategories) && parsed.settings.gradingCategories.length > 0
                ? parsed.settings.gradingCategories
                : createDefaultGradingCategories(),
            gradeScale:
              Array.isArray(parsed.settings.gradeScale) && parsed.settings.gradeScale.length > 0
                ? parsed.settings.gradeScale
                : createDefaultGradeScale(),
            notificationPrefs: {
              ...createDefaultNotificationPrefs(),
              ...(parsed.settings.notificationPrefs ?? {}),
            },
          }
        : seed.settings,
      files: Array.isArray(parsed.files) && parsed.files.length > 0 ? parsed.files : seed.files,
      modules: Array.isArray(parsed.modules) && parsed.modules.length > 0 ? parsed.modules : seed.modules,
      progress: Array.isArray(parsed.progress) ? parsed.progress : [],
      passwordResets: Array.isArray(parsed.passwordResets) ? parsed.passwordResets : [],
    };
    return merged;
  } catch {
    writeDb(seed);
    return seed;
  }
}

export function writeDb(data: DatabaseSchema): void {
  ensureDataDir();
  const tempPath = `${DB_FILE}.${crypto.randomBytes(6).toString('hex')}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(data, null, 2), 'utf-8');
  fs.renameSync(tempPath, DB_FILE);
}

export function toSafeUser(user: StoredUser): SafeUser {
  return {
    id: user.id,
    email: user.email,
    displayName: user.displayName,
    avatarUrl: user.avatarUrl ?? null,
    role: user.role,
    active: user.active,
    emailVerified: user.emailVerified ?? true,
    approvalStatus: user.approvalStatus ?? 'approved',
    createdAt: user.createdAt,
  };
}

export function appendActivityLog(
  db: DatabaseSchema,
  actorEmail: string,
  actorRole: UserRole | 'system',
  action: string,
  detail: string
): void {
  const entry: ActivityLog = {
    id: `log-${crypto.randomUUID().slice(0, 10)}`,
    actorEmail,
    actorRole,
    action,
    detail,
    timestamp: new Date().toISOString(),
  };
  db.activityLogs.unshift(entry);
  if (db.activityLogs.length > 250) {
    db.activityLogs = db.activityLogs.slice(0, 250);
  }
}

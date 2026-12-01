import {
  Department,
  Employee,
  Trainer,
  TrainingProgram,
  TrainingModule,
  TrainingSession,
  Enrollment,
  AttendanceRecord,
  TrainingResult,
  NotificationAlert,
  AuditLog,
  SystemSettings,
} from './types';

export const initialDepartments: Department[] = [];

export const initialEmployees: Employee[] = [];

export const initialTrainers: Trainer[] = [];

const defaultWeights = {
  preTestWeight: 0.2,
  postTestWeight: 0.3,
  assignmentWeight: 0.2,
  practicalWeight: 0.3,
  passingScore: 70,
};

export const initialPrograms: TrainingProgram[] = [];

export const initialModules: TrainingModule[] = [];

export const initialSessions: TrainingSession[] = [];

export const initialEnrollments: Enrollment[] = [];

export const initialAttendance: AttendanceRecord[] = [];

export const initialResults: TrainingResult[] = [];

export const initialNotifications: NotificationAlert[] = [];

export const initialAuditLogs: AuditLog[] = [];

export const initialSettings: SystemSettings = {
  companyName: 'Samsung Welstory Vietnam — Hệ thống Quản lý Đào tạo',
  defaultPassingScore: 70,
  defaultScoringWeights: defaultWeights,
  lowAttendanceThreshold: 80,
  atRiskProgressThreshold: 60,
  emailNotifications: true,
  aiAutoSummary: true,
};

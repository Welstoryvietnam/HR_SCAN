export type UserRole = 
  | 'admin' 
  | 'training_admin' 
  | 'trainer' 
  | 'manager' 
  | 'trainee' 
  | 'management';

export type NavTab =
  | 'dashboard'
  | 'roadmap'
  | 'programs'
  | 'modules'
  | 'trainees'
  | 'trainers'
  | 'schedule'
  | 'attendance'
  | 'results'
  | 'progress'
  | 'reports'
  | 'ai_assistant'
  | 'audit_logs'
  | 'settings';

export type ProgramStatus = 'Planned' | 'In Progress' | 'Completed' | 'Cancelled' | 'On Hold';

export type TrainingCategory =
  | 'Thăng tiến'
  | 'Hội nhập'
  | 'Nguồn kế cận'
  | 'Tuyển ngoài';

export type ProgramType =
  | TrainingCategory
  | 'Leadership'
  | 'Technical'
  | 'Soft Skills'
  | 'Onboarding'
  | 'Compliance'
  | 'Sales & Marketing';

export interface CurriculumTemplateModule {
  code: string;
  title: string;
  content?: string;
  durationHours: number | null; // null = linh hoạt / OJT tại địa điểm
  unit: string;
  owner: string;
  trainingType: ModuleTrainingType;
  location?: string;
  note?: string;
  orderIndex: number;
}

export interface CurriculumTemplate {
  id: string;
  code: string;
  category: TrainingCategory;
  title: string;
  description: string;
  targetAudience: string;
  department: string;
  responsiblePerson: string;
  location: string;
  passingScore: number;
  modules: CurriculumTemplateModule[];
}

export type ModuleTrainingType = 'Offline' | 'Online' | 'Hybrid' | 'E-learning' | 'OJT';

export type ModuleStatus = 'Draft' | 'Scheduled' | 'In Progress' | 'Completed' | 'Delayed';

export type SessionStatus = 'Scheduled' | 'In Progress' | 'Completed' | 'Cancelled';

export type AttendanceStatus = 'Present' | 'Absent' | 'Late' | 'Excused';

export type ResultStatus = 'Pass' | 'Fail' | 'Not Completed';

export type ProgressRiskStatus = 'On Track' | 'At Risk' | 'Delayed' | 'Completed';

export type AlertType = 
  | 'program_delay' 
  | 'module_delay' 
  | 'trainee_at_risk' 
  | 'low_attendance' 
  | 'failed_training' 
  | 'missing_result' 
  | 'upcoming_session'
  | 'system';

export interface Department {
  id: string;
  name: string;
  code: string;
  managerName: string;
  headcount: number;
}

export interface Employee {
  id: string;
  code: string;
  name: string;
  email: string;
  phone: string;
  department: string;
  division: string;
  position: string;
  joinDate: string;
  managerName: string;
  status: 'Active' | 'On Leave' | 'Terminated';
  avatar?: string;
}

export interface Trainer {
  id: string;
  code: string;
  name: string;
  email: string;
  phone: string;
  specialty: string;
  organization: string; // Internal / External vendor
  isInternal: boolean;
  bio: string;
  rating: number; // e.g. 4.8 / 5.0
  avatar?: string;
}

export interface ScoringWeights {
  preTestWeight: number; // e.g. 0.20
  postTestWeight: number; // e.g. 0.30
  assignmentWeight: number; // e.g. 0.20
  practicalWeight: number; // e.g. 0.30
  passingScore: number; // e.g. 70
}

export interface TrainingProgram {
  id: string;
  code: string;
  title: string;
  description: string;
  type: ProgramType;
  targetAudience: string;
  department: string; // "All" or specific department
  responsiblePerson: string;
  leadTrainerId?: string; // Foreign key to Trainer
  startDate: string;
  endDate: string;
  status: ProgramStatus;
  passingScore: number;
  scoringWeights: ScoringWeights;
  budget?: number;
  location?: string;
  documents?: { name: string; size: string; url: string; uploadedAt: string }[];
  createdAt: string;
  updatedAt: string;
}

export interface TrainingModule {
  id: string;
  programId: string; // Foreign key -> TrainingProgram.id
  code: string;
  title: string;
  objective?: string;
  content?: string;
  trainerId?: string; // Foreign key -> Trainer.id
  durationHours: number;
  expectedDate?: string;
  actualDate?: string;
  trainingType?: ModuleTrainingType;
  location?: string;
  passingScore?: number;
  status: ModuleStatus;
  orderIndex: number;
  sessionIds?: string[]; // Optional child relation keys
}

export interface TrainingSession {
  id: string;
  programId: string; // Foreign key -> TrainingProgram.id
  moduleId: string; // Foreign key -> TrainingModule.id
  trainerId: string; // Foreign key -> Trainer.id
  title: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  durationHours: number; // Calculated (endTime - startTime)
  location: string;
  trainingType?: ModuleTrainingType;
  status: SessionStatus;
  notes?: string;
}

export interface Enrollment {
  id: string;
  programId: string; // Foreign key -> TrainingProgram.id
  traineeId: string; // Foreign key -> Employee.id
  enrolledAt: string;
  status: 'Enrolled' | 'In Progress' | 'Completed' | 'Dropped';
  completedAt?: string;
  certificateIssued?: boolean;
  certificateId?: string;
  progressPercent?: number; // Normalized calculated progress
  attendanceRate?: number; // Normalized calculated attendance
  finalScore?: number; // Overall program grade
  finalStatus?: ResultStatus; // Overall program pass/fail
}

export interface AttendanceRecord {
  id: string;
  sessionId: string; // Foreign key -> TrainingSession.id
  traineeId: string; // Foreign key -> Employee.id
  programId?: string; // Optional direct foreign key -> TrainingProgram.id
  moduleId?: string; // Optional direct foreign key -> TrainingModule.id
  status: AttendanceStatus;
  checkInTime?: string;
  notes?: string;
  updatedAt: string;
}

export interface TrainingResult {
  id: string;
  programId: string; // Foreign key -> TrainingProgram.id
  moduleId: string; // Foreign key -> TrainingModule.id
  traineeId: string; // Foreign key -> Employee.id
  enrollmentId?: string; // Foreign key -> Enrollment.id
  preTestScore: number; // 0-100
  postTestScore: number; // 0-100
  assignmentScore: number; // 0-100
  practicalScore: number; // 0-100
  finalScore: number; // Calculated according to program scoringWeights
  passingScore?: number; // Canonical source: Program.scoringWeights.passingScore
  status: ResultStatus; // Pass | Fail | Not Completed
  trainerEvaluation: string;
  gradedAt: string;
  gradedBy: string;
}

// Normalized Relational Aggregation Views
export interface ProgramStats {
  totalModules: number;
  completedModules: number;
  totalSessions: number;
  completedSessions: number;
  totalTrainees: number;
  passedTrainees: number;
  averageScore: number;
  attendanceRate: number;
  progressPercent: number;
  totalDurationHours: number;
}

export interface TraineeProgramSummary {
  trainee: Employee;
  enrollment: Enrollment;
  program: TrainingProgram;
  attendanceRate: number;
  averageScore: number;
  completedModulesCount: number;
  totalModulesCount: number;
  status: 'Pass' | 'Fail' | 'In Progress' | 'Not Started';
}

export interface NotificationAlert {
  id: string;
  type: AlertType;
  title: string;
  description: string;
  severity: 'high' | 'medium' | 'low';
  targetId?: string;
  targetType?: 'program' | 'module' | 'session' | 'trainee' | 'result' | 'system' | 'auth';
  isRead: boolean;
  createdAt: string;
}

export interface AuditLog {
  id: string;
  timestamp: string;
  action: string;
  entityType: string;
  entityId: string;
  details: string;
  performedBy: string;
  role: string;
}

export interface RolePermissions {
  canCreateProgram: boolean;
  canEditProgram: boolean;
  canDeleteProgram: boolean;
  canManageModules: boolean;
  canManageSchedule: boolean;
  canMarkAttendance: boolean;
  canGradeResults: boolean;
  canManageScoringWeights: boolean;
  canManageEmployees: boolean;
  canManageTrainers: boolean;
  canViewAuditLogs: boolean;
  canManageSettings: boolean;
  canResetSystem: boolean;
  canExportReports: boolean;
  canUseAiAssistant: boolean;
  isDepartmentScoped?: boolean;
  isTraineeSelfScoped?: boolean;
}

export interface SystemSettings {
  companyName: string;
  defaultPassingScore: number;
  defaultScoringWeights: ScoringWeights;
  lowAttendanceThreshold: number; // e.g. 80%
  atRiskProgressThreshold: number; // e.g. 50%
  emailNotifications: boolean;
  aiAutoSummary: boolean;
}

export interface CurrentUser {
  id: string;
  employeeCode: string;
  name: string;
  username: string;
  email: string;
  phone?: string;
  directManager?: string;
  role: UserRole;
  customPermissions?: Partial<RolePermissions>;
  department: string;
  position: string;
  avatar: string;
}

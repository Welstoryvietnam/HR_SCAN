import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react';
import type { NhanSuRecord, UserProfile } from '../../types';
import {
  TrainingProgram,
  TrainingModule,
  TrainingSession,
  Employee,
  Trainer,
  Enrollment,
  AttendanceRecord,
  TrainingResult,
  NotificationAlert,
  AuditLog,
  SystemSettings,
  CurrentUser,
  UserRole,
  ScoringWeights,
  ProgramStats,
  TraineeProgramSummary,
  RolePermissions,
  NavTab,
  ProgramStatus,
} from '../types';
import {
  WELSTORY_CURRICULUM_TEMPLATES,
  WELSTORY_DEFAULT_TRAINERS,
} from '../curriculumTemplates';
import {
  initialPrograms,
  initialModules,
  initialSessions,
  initialEmployees,
  initialTrainers,
  initialEnrollments,
  initialAttendance,
  initialResults,
  initialNotifications,
  initialAuditLogs,
  initialSettings,
} from '../mockData';
import {
  calculateDurationHours,
  computeFinalScore,
  calculateProgramStats,
  normalizeAndValidateState,
  getTraineeAttendanceRate,
  getTraineeAverageScore,
} from '../utils/calculations';
import { ROLE_CONFIGS, RoleConfig } from '../utils/rbac';
import { mapHrUserToTrainingUser, mapHrRecordsToTrainingEmployees } from '../utils/userAdapter';

interface TrainingContextType {
  programs: TrainingProgram[];
  modules: TrainingModule[];
  sessions: TrainingSession[];
  employees: Employee[];
  trainers: Trainer[];
  enrollments: Enrollment[];
  attendance: AttendanceRecord[];
  results: TrainingResult[];
  notifications: NotificationAlert[];
  auditLogs: AuditLog[];
  settings: SystemSettings;
  currentUser: CurrentUser;
  roleConfigs: Record<UserRole, RoleConfig>;

  // RBAC Config (role-level only; users are managed in HR_SCAN UserManagement)
  updateRolePermissions: (role: UserRole, permissions: Partial<RolePermissions>, allowedTabs?: NavTab[]) => void;
  resetRolePermissionsToDefault: () => void;

  // Program CRUD
  addProgram: (program: Omit<TrainingProgram, 'id' | 'createdAt' | 'updatedAt'>) => void;
  updateProgram: (id: string, program: Partial<TrainingProgram>) => void;
  deleteProgram: (id: string) => void;
  cloneProgram: (id: string) => void;
  createProgramFromTemplate: (
    templateId: string,
    options?: {
      cohortLabel?: string;
      startDate?: string;
      endDate?: string;
      location?: string;
      status?: ProgramStatus;
    }
  ) => TrainingProgram | null;
  seedAllCurriculumTemplates: () => { programsAdded: number; modulesAdded: number; trainersAdded: number };

  // Module CRUD
  addModule: (module: Omit<TrainingModule, 'id'>) => void;
  updateModule: (id: string, module: Partial<TrainingModule>) => void;
  deleteModule: (id: string) => void;
  reorderModules: (programId: string, orderedModuleIds: string[]) => void;

  // Session CRUD
  addSession: (session: Omit<TrainingSession, 'id' | 'durationHours'>) => void;
  updateSession: (id: string, session: Partial<TrainingSession>) => void;
  deleteSession: (id: string) => void;

  // Trainee / Employee CRUD
  addEmployee: (employee: Omit<Employee, 'id'>) => void;
  updateEmployee: (id: string, employee: Partial<Employee>) => void;
  deleteEmployee: (id: string) => void;
  batchImportEmployees: (employees: Omit<Employee, 'id'>[]) => void;
  syncEmployeesFromHrRecords: (records: NhanSuRecord[]) => number;

  // Trainer CRUD
  addTrainer: (trainer: Omit<Trainer, 'id'>) => void;
  updateTrainer: (id: string, trainer: Partial<Trainer>) => void;
  deleteTrainer: (id: string) => void;

  // Enrollment
  enrollTrainee: (programId: string, traineeId: string) => void;
  removeEnrollment: (enrollmentId: string) => void;
  batchEnrollTrainees: (programId: string, traineeIds: string[]) => void;

  // Attendance
  updateAttendanceRecord: (recordId: string, status: AttendanceRecord['status'], notes?: string) => void;
  batchUpdateAttendance: (sessionId: string, traineeStatusMap: Record<string, AttendanceRecord['status']>) => void;

  // Results & Scoring
  updateTrainingResult: (resultId: string, data: Partial<TrainingResult>) => void;
  batchGradeResults: (
    programId: string,
    moduleId: string,
    gradeItems: { traineeId: string; pre: number; post: number; asg: number; prac: number; eval: string }[]
  ) => void;
  updateProgramScoringWeights: (programId: string, weights: ScoringWeights) => void;
  recalculateProgramResults: (programId: string) => void;

  // Relational Query Helpers
  getProgramStats: (programId: string) => ProgramStats;
  getProgramTrainees: (programId: string) => Employee[];
  getProgramModules: (programId: string) => TrainingModule[];
  getProgramSessions: (programId: string) => TrainingSession[];
  getProgramResults: (programId: string) => TrainingResult[];
  getProgramAttendance: (programId: string) => AttendanceRecord[];
  getTraineeProgramSummary: (traineeId: string, programId: string) => TraineeProgramSummary | null;

  // Database Integrity & Maintenance
  runDatabaseIntegrityCheck: () => void;

  // Notifications
  markNotificationAsRead: (id: string) => void;
  markAllNotificationsAsRead: () => void;
  addNotification: (notification: Omit<NotificationAlert, 'id' | 'createdAt' | 'isRead'>) => void;

  // Settings & Audit
  updateSettings: (newSettings: Partial<SystemSettings>) => void;
  resetAllData: () => void;
  logAction: (action: string, entityType: string, entityId: string, details: string) => void;
}

const TrainingContext = createContext<TrainingContextType | undefined>(undefined);

const STORAGE_KEY = 'TRAINING_MGMT_ASSISTANT_STATE_V2';

const LEGACY_USER_STORAGE_KEYS = [
  `${STORAGE_KEY}_users`,
  `${STORAGE_KEY}_user_accounts`,
  `${STORAGE_KEY}_reg_requests`,
  `${STORAGE_KEY}_registration_requests`,
  `${STORAGE_KEY}_reset_tokens`,
  `${STORAGE_KEY}_reset_emails`,
  `${STORAGE_KEY}_current_user`,
  `${STORAGE_KEY}_session`,
  `${STORAGE_KEY}_user`,
];

export const TrainingProvider: React.FC<{
  hrUser: UserProfile;
  children: React.ReactNode;
}> = ({ hrUser, children }) => {
  // Always derive currentUser strictly from HR_SCAN's authenticated UserProfile
  const currentUser = useMemo<CurrentUser>(() => mapHrUserToTrainingUser(hrUser), [hrUser]);

  // Purge any legacy standalone user/auth keys from localStorage
  useEffect(() => {
    try {
      LEGACY_USER_STORAGE_KEYS.forEach((k) => localStorage.removeItem(k));
    } catch {
      // ignore storage access issues
    }
  }, []);

  const initialNormalized = useMemo(() => {
    try {
      const savedPrograms = localStorage.getItem(`${STORAGE_KEY}_programs`);
      const savedModules = localStorage.getItem(`${STORAGE_KEY}_modules`);
      const savedSessions = localStorage.getItem(`${STORAGE_KEY}_sessions`);
      const savedEmployees = localStorage.getItem(`${STORAGE_KEY}_employees`);
      const savedTrainers = localStorage.getItem(`${STORAGE_KEY}_trainers`);
      const savedEnrollments = localStorage.getItem(`${STORAGE_KEY}_enrollments`);
      const savedAttendance = localStorage.getItem(`${STORAGE_KEY}_attendance`);
      const savedResults = localStorage.getItem(`${STORAGE_KEY}_results`);

      const raw = {
        programs: savedPrograms ? JSON.parse(savedPrograms) : initialPrograms,
        modules: savedModules ? JSON.parse(savedModules) : initialModules,
        sessions: savedSessions ? JSON.parse(savedSessions) : initialSessions,
        employees: savedEmployees ? JSON.parse(savedEmployees) : initialEmployees,
        trainers: savedTrainers ? JSON.parse(savedTrainers) : initialTrainers,
        enrollments: savedEnrollments ? JSON.parse(savedEnrollments) : initialEnrollments,
        attendance: savedAttendance ? JSON.parse(savedAttendance) : initialAttendance,
        results: savedResults ? JSON.parse(savedResults) : initialResults,
      };

      return normalizeAndValidateState(raw);
    } catch (e) {
      console.warn('Error loading and normalizing training state:', e);
      return normalizeAndValidateState({
        programs: initialPrograms,
        modules: initialModules,
        sessions: initialSessions,
        employees: initialEmployees,
        trainers: initialTrainers,
        enrollments: initialEnrollments,
        attendance: initialAttendance,
        results: initialResults,
      });
    }
  }, []);

  const [programs, setPrograms] = useState<TrainingProgram[]>(initialNormalized.programs);
  const [modules, setModules] = useState<TrainingModule[]>(initialNormalized.modules);
  const [sessions, setSessions] = useState<TrainingSession[]>(initialNormalized.sessions);
  const [employees, setEmployees] = useState<Employee[]>(initialNormalized.employees);
  const [trainers, setTrainers] = useState<Trainer[]>(initialNormalized.trainers);
  const [enrollments, setEnrollments] = useState<Enrollment[]>(initialNormalized.enrollments);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>(initialNormalized.attendance);
  const [results, setResults] = useState<TrainingResult[]>(initialNormalized.results);

  const [notifications, setNotifications] = useState<NotificationAlert[]>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_notifications`);
      return saved ? JSON.parse(saved) : initialNotifications;
    } catch {
      return initialNotifications;
    }
  });

  const [auditLogs, setAuditLogs] = useState<AuditLog[]>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_audit`);
      return saved ? JSON.parse(saved) : initialAuditLogs;
    } catch {
      return initialAuditLogs;
    }
  });

  const [settings, setSettings] = useState<SystemSettings>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_settings`);
      return saved ? { ...initialSettings, ...JSON.parse(saved) } : initialSettings;
    } catch {
      return initialSettings;
    }
  });

  const [roleConfigs, setRoleConfigs] = useState<Record<UserRole, RoleConfig>>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_role_configs`);
      if (saved) {
        const parsed = JSON.parse(saved);
        const merged: Record<UserRole, RoleConfig> = { ...ROLE_CONFIGS };
        (Object.keys(ROLE_CONFIGS) as UserRole[]).forEach((r) => {
          if (parsed[r]) {
            merged[r] = {
              ...ROLE_CONFIGS[r],
              ...parsed[r],
              allowedTabs: (parsed[r].allowedTabs || ROLE_CONFIGS[r].allowedTabs).filter(
                (t: string) => t !== 'user_management'
              ),
              permissions: {
                ...ROLE_CONFIGS[r].permissions,
                ...(parsed[r].permissions || {}),
              },
            };
          }
        });
        return merged;
      }
    } catch {
      // fallback
    }
    return ROLE_CONFIGS;
  });

  // Persist training domain data to localStorage (no user/auth data stored)
  useEffect(() => {
    try {
      localStorage.setItem(`${STORAGE_KEY}_programs`, JSON.stringify(programs));
      localStorage.setItem(`${STORAGE_KEY}_modules`, JSON.stringify(modules));
      localStorage.setItem(`${STORAGE_KEY}_sessions`, JSON.stringify(sessions));
      localStorage.setItem(`${STORAGE_KEY}_employees`, JSON.stringify(employees));
      localStorage.setItem(`${STORAGE_KEY}_trainers`, JSON.stringify(trainers));
      localStorage.setItem(`${STORAGE_KEY}_enrollments`, JSON.stringify(enrollments));
      localStorage.setItem(`${STORAGE_KEY}_attendance`, JSON.stringify(attendance));
      localStorage.setItem(`${STORAGE_KEY}_results`, JSON.stringify(results));
      localStorage.setItem(`${STORAGE_KEY}_notifications`, JSON.stringify(notifications));
      localStorage.setItem(`${STORAGE_KEY}_audit`, JSON.stringify(auditLogs));
      localStorage.setItem(`${STORAGE_KEY}_settings`, JSON.stringify(settings));
      localStorage.setItem(`${STORAGE_KEY}_role_configs`, JSON.stringify(roleConfigs));
    } catch {
      // ignore quota errors
    }
  }, [programs, modules, sessions, employees, trainers, enrollments, attendance, results, notifications, auditLogs, settings, roleConfigs]);

  const logAction = useCallback(
    (action: string, entityType: string, entityId: string, details: string) => {
      const newLog: AuditLog = {
        id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: new Date().toLocaleString('vi-VN'),
        action,
        entityType,
        entityId,
        details,
        performedBy: currentUser.name,
        role: currentUser.role.toUpperCase(),
      };
      setAuditLogs((prev) => [newLog, ...prev]);
    },
    [currentUser.name, currentUser.role]
  );

  const addNotification = useCallback((notif: Omit<NotificationAlert, 'id' | 'createdAt' | 'isRead'>) => {
    const newNotif: NotificationAlert = {
      targetId: 'system',
      targetType: 'system',
      ...notif,
      id: `ntf-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      createdAt: new Date().toISOString(),
      isRead: false,
    };
    setNotifications((prev) => [newNotif, ...prev]);
  }, []);

  const updateRolePermissions = (role: UserRole, permissions: Partial<RolePermissions>, allowedTabs?: NavTab[]) => {
    setRoleConfigs((prev) => ({
      ...prev,
      [role]: {
        ...prev[role],
        permissions: { ...prev[role].permissions, ...permissions },
        allowedTabs: allowedTabs ?? prev[role].allowedTabs,
      },
    }));
    logAction('CẬP NHẬT PHÂN QUYỀN ĐÀO TẠO', 'RoleConfig', role, `Cập nhật quyền vai trò ${role}`);
  };

  const resetRolePermissionsToDefault = () => {
    setRoleConfigs(ROLE_CONFIGS);
    logAction('KHÔI PHỤC PHÂN QUYỀN', 'RoleConfig', 'all', 'Khôi phục phân quyền đào tạo về mặc định');
  };

  // PROGRAM OPERATIONS
  const addProgram = (data: Omit<TrainingProgram, 'id' | 'createdAt' | 'updatedAt'>) => {
    const newId = `prg-${Date.now()}`;
    const now = new Date().toISOString();
    const newProgram: TrainingProgram = {
      ...data,
      id: newId,
      passingScore: data.scoringWeights?.passingScore || data.passingScore || 70,
      createdAt: now,
      updatedAt: now,
    };
    setPrograms((prev) => [newProgram, ...prev]);
    logAction('TẠO CHƯƠNG TRÌNH', 'TrainingProgram', newId, `Tạo mới chương trình: ${data.title} (${data.code})`);
  };

  const updateProgram = (id: string, data: Partial<TrainingProgram>) => {
    setPrograms((prev) =>
      prev.map((p) => {
        if (p.id !== id) return p;
        const updatedPassingScore = data.scoringWeights?.passingScore || data.passingScore || p.passingScore;
        const updatedWeights = data.scoringWeights
          ? { ...data.scoringWeights, passingScore: updatedPassingScore }
          : { ...p.scoringWeights, passingScore: updatedPassingScore };
        return {
          ...p,
          ...data,
          passingScore: updatedPassingScore,
          scoringWeights: updatedWeights,
          updatedAt: new Date().toISOString(),
        };
      })
    );
    logAction('CẬP NHẬT CHƯƠNG TRÌNH', 'TrainingProgram', id, `Chỉnh sửa thông tin chương trình ID: ${id}`);
  };

  const deleteProgram = (id: string) => {
    const target = programs.find((p) => p.id === id);
    const sessionIdsToDelete = new Set(sessions.filter((s) => s.programId === id).map((s) => s.id));
    setPrograms((prev) => prev.filter((p) => p.id !== id));
    setModules((prev) => prev.filter((m) => m.programId !== id));
    setSessions((prev) => prev.filter((s) => s.programId !== id));
    setEnrollments((prev) => prev.filter((e) => e.programId !== id));
    setAttendance((prev) => prev.filter((a) => !sessionIdsToDelete.has(a.sessionId) && a.programId !== id));
    setResults((prev) => prev.filter((r) => r.programId !== id));
    logAction('XÓA CHƯƠNG TRÌNH', 'TrainingProgram', id, `Đã xóa chương trình: ${target?.title || id}`);
  };

  const cloneProgram = (id: string) => {
    const original = programs.find((p) => p.id === id);
    if (!original) return;
    const newId = `prg-${Date.now()}`;
    const now = new Date().toISOString();
    const clonedProgram: TrainingProgram = {
      ...original,
      id: newId,
      code: `${original.code}-COPY`,
      title: `${original.title} (Bản sao)`,
      status: 'Planned',
      createdAt: now,
      updatedAt: now,
    };
    setPrograms((prev) => [clonedProgram, ...prev]);

    const origModules = modules.filter((m) => m.programId === id);
    const clonedModules: TrainingModule[] = origModules.map((m, idx) => ({
      ...m,
      id: `mod-${Date.now()}-${idx + 1}`,
      programId: newId,
      status: 'Draft',
    }));
    setModules((prev) => [...prev, ...clonedModules]);
    logAction('SAO CHÉP CHƯƠNG TRÌNH', 'TrainingProgram', newId, `Sao chép từ ${original.title}`);
  };

  const ensureTemplateTrainers = (ownerNames: string[]): { trainerIdByOwner: Map<string, string>; addedTrainers: Trainer[] } => {
    const trainerIdByOwner = new Map<string, string>();
    const existingByName = new Map(trainers.map((t) => [t.name.trim().toLowerCase(), t]));
    const addedTrainers: Trainer[] = [];

    ownerNames.forEach((rawOwner) => {
      const normalized = rawOwner.trim().toLowerCase();
      if (trainerIdByOwner.has(normalized)) return;

      const existing = existingByName.get(normalized);
      if (existing) {
        trainerIdByOwner.set(normalized, existing.id);
        return;
      }

      const defaultDef = WELSTORY_DEFAULT_TRAINERS.find((t) => t.name.trim().toLowerCase() === normalized);
      const newTrainer: Trainer = defaultDef
        ? { ...defaultDef }
        : {
            id: `trn-ws-${Date.now()}-${addedTrainers.length + 1}`,
            code: `GV-WS-${trainers.length + addedTrainers.length + 1}`,
            name: rawOwner.trim(),
            email: '',
            phone: '',
            specialty: rawOwner.trim(),
            organization: 'Samsung Welstory Vietnam (Nội bộ)',
            isInternal: true,
            bio: 'Đơn vị phụ trách đào tạo theo khung chương trình chuẩn.',
            rating: 5.0,
          };
      existingByName.set(normalized, newTrainer);
      addedTrainers.push(newTrainer);
      trainerIdByOwner.set(normalized, newTrainer.id);
    });

    if (addedTrainers.length > 0) {
      setTrainers((prev) => [...prev, ...addedTrainers]);
    }
    return { trainerIdByOwner, addedTrainers };
  };

  const createProgramFromTemplate = (
    templateId: string,
    options?: {
      cohortLabel?: string;
      startDate?: string;
      endDate?: string;
      location?: string;
      status?: ProgramStatus;
    }
  ): TrainingProgram | null => {
    const template = WELSTORY_CURRICULUM_TEMPLATES.find((t) => t.id === templateId);
    if (!template) return null;

    const nowDate = new Date();
    const defaultStart = nowDate.toISOString().split('T')[0];
    const defaultEnd = new Date(nowDate.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    const nowIso = nowDate.toISOString();

    const cohortSuffix = options?.cohortLabel?.trim();
    const existingSameCodeCount = programs.filter((p) => p.code.startsWith(template.code)).length;
    const generatedCode =
      existingSameCodeCount === 0
        ? template.code
        : `${template.code}-${String(existingSameCodeCount + 1).padStart(2, '0')}`;

    const ownerNames = Array.from(new Set(template.modules.map((m) => m.owner)));
    const { trainerIdByOwner } = ensureTemplateTrainers(ownerNames);
    const hrTrainerId = trainerIdByOwner.get('nhân sự');

    const newProgramId = `prg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const newProgram: TrainingProgram = {
      id: newProgramId,
      code: generatedCode,
      title: cohortSuffix ? `${template.title} — ${cohortSuffix}` : template.title,
      description: template.description,
      type: template.category,
      targetAudience: template.targetAudience,
      department: template.department,
      responsiblePerson: template.responsiblePerson,
      leadTrainerId: hrTrainerId,
      startDate: options?.startDate || defaultStart,
      endDate: options?.endDate || defaultEnd,
      status: options?.status || 'Planned',
      passingScore: template.passingScore,
      scoringWeights: {
        ...settings.defaultScoringWeights,
        passingScore: template.passingScore,
      },
      location: options?.location?.trim() || template.location,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    const newModules: TrainingModule[] = template.modules.map((m, idx) => ({
      id: `mod-${Date.now()}-${idx + 1}-${Math.random().toString(36).slice(2, 5)}`,
      programId: newProgramId,
      code: m.code,
      title: m.title,
      objective: m.content ? m.content.replace(/\n/g, ' | ') : `Hoàn thành nội dung: ${m.title}`,
      content: m.content,
      trainerId: trainerIdByOwner.get(m.owner.trim().toLowerCase()),
      durationHours: m.durationHours ?? 0,
      trainingType: m.trainingType,
      location: m.location,
      passingScore: template.passingScore,
      status: 'Scheduled',
      orderIndex: m.orderIndex,
      sessionIds: [],
    }));

    setPrograms((prev) => [newProgram, ...prev]);
    setModules((prev) => [...prev, ...newModules]);
    logAction(
      'TẠO TỪ KHUNG CHUẨN',
      'TrainingProgram',
      newProgramId,
      `Khởi tạo chương trình "${newProgram.title}" (${newProgram.code}) với ${newModules.length} nội dung từ khung chuẩn Welstory`
    );
    return newProgram;
  };

  const seedAllCurriculumTemplates = () => {
    const existingCodes = new Set(programs.map((p) => p.code.trim().toUpperCase()));
    const existingTitles = new Set(programs.map((p) => p.title.trim().toLowerCase()));
    const toCreate = WELSTORY_CURRICULUM_TEMPLATES.filter(
      (t) => !existingCodes.has(t.code.toUpperCase()) && !existingTitles.has(t.title.toLowerCase())
    );

    const allOwners = Array.from(new Set(WELSTORY_DEFAULT_TRAINERS.map((t) => t.name)));
    const { trainerIdByOwner, addedTrainers } = ensureTemplateTrainers(allOwners);

    if (toCreate.length === 0) {
      return { programsAdded: 0, modulesAdded: 0, trainersAdded: addedTrainers.length };
    }

    const nowDate = new Date();
    const defaultStart = nowDate.toISOString().split('T')[0];
    const defaultEnd = new Date(nowDate.getTime() + 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    const nowIso = nowDate.toISOString();
    const hrTrainerId = trainerIdByOwner.get('nhân sự');

    const createdPrograms: TrainingProgram[] = [];
    const createdModules: TrainingModule[] = [];

    toCreate.forEach((template, tIdx) => {
      const prgId = `prg-ws-${template.code.toLowerCase()}-${Date.now()}-${tIdx}`;
      createdPrograms.push({
        id: prgId,
        code: template.code,
        title: template.title,
        description: template.description,
        type: template.category,
        targetAudience: template.targetAudience,
        department: template.department,
        responsiblePerson: template.responsiblePerson,
        leadTrainerId: hrTrainerId,
        startDate: defaultStart,
        endDate: defaultEnd,
        status: 'Planned',
        passingScore: template.passingScore,
        scoringWeights: {
          ...settings.defaultScoringWeights,
          passingScore: template.passingScore,
        },
        location: template.location,
        createdAt: nowIso,
        updatedAt: nowIso,
      });

      template.modules.forEach((m, mIdx) => {
        createdModules.push({
          id: `mod-ws-${template.code.toLowerCase()}-${mIdx + 1}-${Date.now()}`,
          programId: prgId,
          code: m.code,
          title: m.title,
          objective: m.content ? m.content.replace(/\n/g, ' | ') : `Hoàn thành nội dung: ${m.title}`,
          content: m.content,
          trainerId: trainerIdByOwner.get(m.owner.trim().toLowerCase()),
          durationHours: m.durationHours ?? 0,
          trainingType: m.trainingType,
          location: m.location,
          passingScore: template.passingScore,
          status: 'Scheduled',
          orderIndex: m.orderIndex,
          sessionIds: [],
        });
      });
    });

    setPrograms((prev) => [...createdPrograms, ...prev]);
    setModules((prev) => [...prev, ...createdModules]);
    logAction(
      'NẠP KHUNG CHUẨN WELSTORY',
      'TrainingProgram',
      'welstory-templates',
      `Đã nạp ${createdPrograms.length} chương trình, ${createdModules.length} nội dung đào tạo và ${addedTrainers.length} đơn vị phụ trách từ khung chuẩn Welstory`
    );

    return {
      programsAdded: createdPrograms.length,
      modulesAdded: createdModules.length,
      trainersAdded: addedTrainers.length,
    };
  };

  // MODULE OPERATIONS
  const addModule = (data: Omit<TrainingModule, 'id'>) => {
    const newId = `mod-${Date.now()}`;
    const parentProgram = programs.find((p) => p.id === data.programId);
    const newModule: TrainingModule = {
      ...data,
      id: newId,
      passingScore: data.passingScore || parentProgram?.passingScore || 70,
    };
    setModules((prev) => [...prev, newModule]);
    logAction('TẠO MODULE', 'TrainingModule', newId, `Thêm module: ${data.title} (${data.code})`);
  };

  const updateModule = (id: string, data: Partial<TrainingModule>) => {
    setModules((prev) => prev.map((m) => (m.id === id ? { ...m, ...data } : m)));
    logAction('CẬP NHẬT MODULE', 'TrainingModule', id, `Cập nhật module: ${data.title || id}`);
  };

  const deleteModule = (id: string) => {
    const moduleSessions = sessions.filter((s) => s.moduleId === id);
    const sessionIdsToDelete = new Set(moduleSessions.map((s) => s.id));
    setModules((prev) => prev.filter((m) => m.id !== id));
    setSessions((prev) => prev.filter((s) => s.moduleId !== id));
    setAttendance((prev) => prev.filter((a) => !sessionIdsToDelete.has(a.sessionId) && a.moduleId !== id));
    setResults((prev) => prev.filter((r) => r.moduleId !== id));
    logAction('XÓA MODULE', 'TrainingModule', id, `Xóa module ID: ${id}`);
  };

  const reorderModules = (programId: string, orderedModuleIds: string[]) => {
    setModules((prev) => {
      const otherModules = prev.filter((m) => m.programId !== programId);
      const programMods = prev.filter((m) => m.programId === programId);
      const reordered = orderedModuleIds
        .map((id, index) => {
          const mod = programMods.find((m) => m.id === id);
          return mod ? { ...mod, orderIndex: index + 1 } : null;
        })
        .filter(Boolean) as TrainingModule[];
      return [...otherModules, ...reordered];
    });
    logAction('SẮP XẾP MODULE', 'TrainingModule', programId, `Đổi thứ tự module cho chương trình: ${programId}`);
  };

  // SESSION OPERATIONS
  const addSession = (data: Omit<TrainingSession, 'id' | 'durationHours'>) => {
    const newId = `ses-${Date.now()}`;
    const durationHours = calculateDurationHours(data.startTime, data.endTime);
    const parentModule = modules.find((m) => m.id === data.moduleId);
    const resolvedProgramId = parentModule?.programId || data.programId;

    const newSession: TrainingSession = {
      ...data,
      id: newId,
      programId: resolvedProgramId,
      durationHours: durationHours || 4,
    };
    setSessions((prev) => [...prev, newSession]);

    const programEnrollments = enrollments.filter((e) => e.programId === resolvedProgramId);
    const newAttendanceRecords: AttendanceRecord[] = programEnrollments.map((enr) => ({
      id: `att-${Date.now()}-${enr.traineeId}`,
      sessionId: newId,
      traineeId: enr.traineeId,
      programId: resolvedProgramId,
      moduleId: data.moduleId,
      status: 'Present',
      updatedAt: new Date().toISOString(),
    }));
    setAttendance((prev) => [...prev, ...newAttendanceRecords]);
    logAction('TẠO BUỔI ĐÀO TẠO', 'TrainingSession', newId, `Lên lịch buổi: ${data.title} (${data.date})`);
  };

  const updateSession = (id: string, data: Partial<TrainingSession>) => {
    setSessions((prev) =>
      prev.map((s) => {
        if (s.id !== id) return s;
        const startTime = data.startTime || s.startTime;
        const endTime = data.endTime || s.endTime;
        const durationHours = calculateDurationHours(startTime, endTime);
        const targetModuleId = data.moduleId || s.moduleId;
        const parentModule = modules.find((m) => m.id === targetModuleId);
        const programId = parentModule?.programId || data.programId || s.programId;

        return {
          ...s,
          ...data,
          programId,
          moduleId: targetModuleId,
          durationHours: durationHours || s.durationHours,
        };
      })
    );
    logAction('CẬP NHẬT BUỔI ĐÀO TẠO', 'TrainingSession', id, `Chỉnh sửa buổi đào tạo ID: ${id}`);
  };

  const deleteSession = (id: string) => {
    setSessions((prev) => prev.filter((s) => s.id !== id));
    setAttendance((prev) => prev.filter((a) => a.sessionId !== id));
    logAction('XÓA BUỔI ĐÀO TẠO', 'TrainingSession', id, `Đã xóa buổi đào tạo ID: ${id}`);
  };

  // EMPLOYEE / TRAINEE OPERATIONS
  const addEmployee = (data: Omit<Employee, 'id'>) => {
    const newId = `emp-${Date.now()}`;
    const newEmp: Employee = { ...data, id: newId };
    setEmployees((prev) => [newEmp, ...prev]);
    logAction('THÊM HỌC VIÊN', 'Employee', newId, `Thêm nhân viên: ${data.name} (${data.code})`);
  };

  const updateEmployee = (id: string, data: Partial<Employee>) => {
    setEmployees((prev) => prev.map((e) => (e.id === id ? { ...e, ...data } : e)));
    logAction('CẬP NHẬT HỌC VIÊN', 'Employee', id, `Cập nhật nhân viên: ${data.name || id}`);
  };

  const deleteEmployee = (id: string) => {
    setEmployees((prev) => prev.filter((e) => e.id !== id));
    setEnrollments((prev) => prev.filter((en) => en.traineeId !== id));
    setAttendance((prev) => prev.filter((a) => a.traineeId !== id));
    setResults((prev) => prev.filter((r) => r.traineeId !== id));
    logAction('XÓA HỌC VIÊN', 'Employee', id, `Đã xóa nhân viên ID: ${id}`);
  };

  const batchImportEmployees = (imported: Omit<Employee, 'id'>[]) => {
    const newEmps: Employee[] = imported.map((item, idx) => ({
      ...item,
      id: `emp-${Date.now()}-${idx}`,
    }));
    setEmployees((prev) => [...newEmps, ...prev]);
    logAction('IMPORT HỌC VIÊN', 'Employee', 'batch', `Nhập khẩu ${imported.length} học viên`);
  };

  const syncEmployeesFromHrRecords = (records: NhanSuRecord[]): number => {
    const mapped = mapHrRecordsToTrainingEmployees(records);
    const existingCodes = new Set(employees.map((e) => e.code.toLowerCase()));
    const existingNames = new Set(employees.map((e) => e.name.toLowerCase()));
    const toAdd = mapped.filter(
      (item) => !existingCodes.has(item.code.toLowerCase()) && !existingNames.has(item.name.toLowerCase())
    );
    if (toAdd.length === 0) return 0;
    const newEmps: Employee[] = toAdd.map((item, idx) => ({
      ...item,
      id: `emp-hr-${Date.now()}-${idx}`,
    }));
    setEmployees((prev) => [...newEmps, ...prev]);
    logAction('ĐỒNG BỘ NHÂN SỰ HR_SCAN', 'Employee', 'hr-sync', `Đồng bộ thêm ${newEmps.length} nhân sự từ Hồ Sơ Nhân Sự OCR`);
    return newEmps.length;
  };

  // TRAINER OPERATIONS
  const addTrainer = (data: Omit<Trainer, 'id'>) => {
    const newId = `trn-${Date.now()}`;
    const newTrainer: Trainer = { ...data, id: newId };
    setTrainers((prev) => [...prev, newTrainer]);
    logAction('THÊM GIẢNG VIÊN', 'Trainer', newId, `Thêm giảng viên: ${data.name}`);
  };

  const updateTrainer = (id: string, data: Partial<Trainer>) => {
    setTrainers((prev) => prev.map((t) => (t.id === id ? { ...t, ...data } : t)));
    logAction('CẬP NHẬT GIẢNG VIÊN', 'Trainer', id, `Cập nhật giảng viên: ${data.name || id}`);
  };

  const deleteTrainer = (id: string) => {
    setTrainers((prev) => prev.filter((t) => t.id !== id));
    logAction('XÓA GIẢNG VIÊN', 'Trainer', id, `Xóa giảng viên ID: ${id}`);
  };

  // ENROLLMENT OPERATIONS
  const enrollTrainee = (programId: string, traineeId: string) => {
    const exists = enrollments.find((e) => e.programId === programId && e.traineeId === traineeId);
    if (exists) return;
    const newEnrollment: Enrollment = {
      id: `enr-${Date.now()}-${traineeId}`,
      programId,
      traineeId,
      enrolledAt: new Date().toISOString().slice(0, 10),
      status: 'In Progress',
      certificateIssued: false,
    };
    setEnrollments((prev) => [...prev, newEnrollment]);

    const programSessions = sessions.filter((s) => s.programId === programId);
    const newAtt: AttendanceRecord[] = programSessions.map((s) => ({
      id: `att-${Date.now()}-${s.id}-${traineeId}`,
      sessionId: s.id,
      traineeId,
      programId,
      moduleId: s.moduleId,
      status: 'Present',
      updatedAt: new Date().toISOString(),
    }));
    setAttendance((prev) => [...prev, ...newAtt]);
    logAction('GHI DANH HỌC VIÊN', 'Enrollment', newEnrollment.id, `Ghi danh học viên ${traineeId}`);
  };

  const batchEnrollTrainees = (programId: string, traineeIds: string[]) => {
    const newEnrs: Enrollment[] = [];
    const newAtt: AttendanceRecord[] = [];
    const programSessions = sessions.filter((s) => s.programId === programId);

    traineeIds.forEach((traineeId) => {
      const exists = enrollments.find((e) => e.programId === programId && e.traineeId === traineeId);
      if (!exists) {
        newEnrs.push({
          id: `enr-${Date.now()}-${traineeId}`,
          programId,
          traineeId,
          enrolledAt: new Date().toISOString().slice(0, 10),
          status: 'In Progress',
          certificateIssued: false,
        });
        programSessions.forEach((s) => {
          newAtt.push({
            id: `att-${Date.now()}-${s.id}-${traineeId}`,
            sessionId: s.id,
            traineeId,
            programId,
            moduleId: s.moduleId,
            status: 'Present',
            updatedAt: new Date().toISOString(),
          });
        });
      }
    });

    setEnrollments((prev) => [...prev, ...newEnrs]);
    setAttendance((prev) => [...prev, ...newAtt]);
    logAction('GHI DANH HÀNG LOẠT', 'Enrollment', programId, `Ghi danh ${newEnrs.length} học viên`);
  };

  const removeEnrollment = (enrollmentId: string) => {
    const enr = enrollments.find((e) => e.id === enrollmentId);
    setEnrollments((prev) => prev.filter((e) => e.id !== enrollmentId));
    if (enr) {
      const programSessions = new Set(sessions.filter((s) => s.programId === enr.programId).map((s) => s.id));
      setAttendance((prev) => prev.filter((a) => !(a.traineeId === enr.traineeId && programSessions.has(a.sessionId))));
      setResults((prev) => prev.filter((r) => !(r.traineeId === enr.traineeId && r.programId === enr.programId)));
    }
    logAction('HỦY GHI DANH', 'Enrollment', enrollmentId, `Hủy ghi danh ID: ${enrollmentId}`);
  };

  // ATTENDANCE OPERATIONS
  const updateAttendanceRecord = (recordId: string, status: AttendanceRecord['status'], notes?: string) => {
    setAttendance((prev) =>
      prev.map((a) =>
        a.id === recordId
          ? { ...a, status, notes: notes !== undefined ? notes : a.notes, updatedAt: new Date().toISOString() }
          : a
      )
    );
  };

  const batchUpdateAttendance = (sessionId: string, traineeStatusMap: Record<string, AttendanceRecord['status']>) => {
    setAttendance((prev) =>
      prev.map((record) => {
        if (record.sessionId === sessionId && traineeStatusMap[record.traineeId]) {
          return {
            ...record,
            status: traineeStatusMap[record.traineeId],
            updatedAt: new Date().toISOString(),
          };
        }
        return record;
      })
    );
    logAction('ĐIỂM DANH BUỔI HỌC', 'Attendance', sessionId, `Cập nhật điểm danh buổi học ${sessionId}`);
  };

  // RESULTS & SCORING OPERATIONS
  const updateTrainingResult = (resultId: string, data: Partial<TrainingResult>) => {
    setResults((prev) =>
      prev.map((r) => {
        if (r.id !== resultId) return r;
        const targetProgram = programs.find((p) => p.id === r.programId);
        const weights = targetProgram?.scoringWeights || settings.defaultScoringWeights;
        const pre = data.preTestScore !== undefined ? data.preTestScore : r.preTestScore;
        const post = data.postTestScore !== undefined ? data.postTestScore : r.postTestScore;
        const asg = data.assignmentScore !== undefined ? data.assignmentScore : r.assignmentScore;
        const prac = data.practicalScore !== undefined ? data.practicalScore : r.practicalScore;
        const { score, status } = computeFinalScore(pre, post, asg, prac, weights);
        return {
          ...r,
          ...data,
          preTestScore: pre,
          postTestScore: post,
          assignmentScore: asg,
          practicalScore: prac,
          finalScore: score,
          passingScore: weights.passingScore,
          status,
          gradedAt: new Date().toISOString().slice(0, 10),
          gradedBy: currentUser.name,
        };
      })
    );
    logAction('CẬP NHẬT ĐIỂM', 'TrainingResult', resultId, `Chỉnh sửa kết quả đào tạo ID: ${resultId}`);
  };

  const batchGradeResults = (
    programId: string,
    moduleId: string,
    gradeItems: { traineeId: string; pre: number; post: number; asg: number; prac: number; eval: string }[]
  ) => {
    const targetProgram = programs.find((p) => p.id === programId);
    const weights = targetProgram?.scoringWeights || settings.defaultScoringWeights;
    const now = new Date().toISOString().slice(0, 10);

    setResults((prev) => {
      const remaining = prev.filter(
        (r) => !(r.programId === programId && r.moduleId === moduleId && gradeItems.some((g) => g.traineeId === r.traineeId))
      );
      const newOrUpdated = gradeItems.map((item) => {
        const { score, status } = computeFinalScore(item.pre, item.post, item.asg, item.prac, weights);
        const existing = prev.find(
          (r) => r.programId === programId && r.moduleId === moduleId && r.traineeId === item.traineeId
        );
        const matchingEnrollment = enrollments.find((e) => e.programId === programId && e.traineeId === item.traineeId);

        return {
          id: existing?.id || `res-${Date.now()}-${item.traineeId}`,
          programId,
          moduleId,
          traineeId: item.traineeId,
          enrollmentId: matchingEnrollment?.id,
          preTestScore: item.pre,
          postTestScore: item.post,
          assignmentScore: item.asg,
          practicalScore: item.prac,
          finalScore: score,
          passingScore: weights.passingScore,
          status,
          trainerEvaluation: item.eval,
          gradedAt: now,
          gradedBy: currentUser.name,
        };
      });
      return [...remaining, ...newOrUpdated];
    });
    logAction('CHẤM ĐIỂM HÀNG LOẠT', 'TrainingResult', `${programId}-${moduleId}`, `Đã chấm điểm cho ${gradeItems.length} học viên`);
  };

  const updateProgramScoringWeights = (programId: string, newWeights: ScoringWeights) => {
    setPrograms((prev) =>
      prev.map((p) => (p.id === programId ? { ...p, scoringWeights: newWeights, passingScore: newWeights.passingScore } : p))
    );
    setResults((prev) =>
      prev.map((r) => {
        if (r.programId !== programId) return r;
        const { score, status } = computeFinalScore(r.preTestScore, r.postTestScore, r.assignmentScore, r.practicalScore, newWeights);
        return { ...r, finalScore: score, passingScore: newWeights.passingScore, status };
      })
    );
    logAction('CẬP NHẬT CÔNG THỨC ĐIỂM', 'TrainingProgram', programId, `Cập nhật trọng số điểm (Đạt >= ${newWeights.passingScore})`);
  };

  const recalculateProgramResults = (programId: string) => {
    const targetProgram = programs.find((p) => p.id === programId);
    if (!targetProgram) return;
    const weights = targetProgram.scoringWeights;
    setResults((prev) =>
      prev.map((r) => {
        if (r.programId !== programId) return r;
        const { score, status } = computeFinalScore(r.preTestScore, r.postTestScore, r.assignmentScore, r.practicalScore, weights);
        return { ...r, finalScore: score, passingScore: weights.passingScore, status };
      })
    );
    logAction('TÍNH LẠI TOÀN BỘ ĐIỂM', 'TrainingProgram', programId, `Tính lại điểm cho ${targetProgram.title}`);
  };

  // RELATIONAL QUERY HELPERS
  const getProgramStats = useCallback(
    (programId: string): ProgramStats =>
      calculateProgramStats(programId, { programs, modules, sessions, enrollments, attendance, results }),
    [programs, modules, sessions, enrollments, attendance, results]
  );

  const getProgramTrainees = useCallback(
    (programId: string): Employee[] => {
      const traineeIds = new Set(enrollments.filter((e) => e.programId === programId).map((e) => e.traineeId));
      return employees.filter((emp) => traineeIds.has(emp.id));
    },
    [enrollments, employees]
  );

  const getProgramModules = useCallback(
    (programId: string): TrainingModule[] =>
      modules.filter((m) => m.programId === programId).sort((a, b) => a.orderIndex - b.orderIndex),
    [modules]
  );

  const getProgramSessions = useCallback(
    (programId: string): TrainingSession[] =>
      sessions.filter((s) => s.programId === programId).sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()),
    [sessions]
  );

  const getProgramResults = useCallback(
    (programId: string): TrainingResult[] => results.filter((r) => r.programId === programId),
    [results]
  );

  const getProgramAttendance = useCallback(
    (programId: string): AttendanceRecord[] => {
      const sessionIds = new Set(sessions.filter((s) => s.programId === programId).map((s) => s.id));
      return attendance.filter((a) => sessionIds.has(a.sessionId) || a.programId === programId);
    },
    [sessions, attendance]
  );

  const getTraineeProgramSummary = useCallback(
    (traineeId: string, programId: string): TraineeProgramSummary | null => {
      const trainee = employees.find((e) => e.id === traineeId);
      const program = programs.find((p) => p.id === programId);
      const enrollment = enrollments.find((e) => e.programId === programId && e.traineeId === traineeId);
      if (!trainee || !program || !enrollment) return null;

      const progModules = modules.filter((m) => m.programId === programId);
      const progResults = results.filter((r) => r.programId === programId && r.traineeId === traineeId);
      const attRate = getTraineeAttendanceRate(traineeId, attendance, programId, sessions);
      const avgScore = getTraineeAverageScore(traineeId, results, programId);
      const passedCount = progResults.filter((r) => r.status === 'Pass').length;

      let status: 'Pass' | 'Fail' | 'In Progress' | 'Not Started' = 'Not Started';
      if (progResults.length > 0) {
        if (passedCount === progModules.length && progModules.length > 0) status = 'Pass';
        else if (progResults.some((r) => r.status === 'Fail')) status = 'Fail';
        else status = 'In Progress';
      }

      return {
        trainee,
        enrollment,
        program,
        attendanceRate: attRate,
        averageScore: avgScore,
        completedModulesCount: passedCount,
        totalModulesCount: progModules.length,
        status,
      };
    },
    [employees, programs, enrollments, modules, results, attendance, sessions]
  );

  const runDatabaseIntegrityCheck = useCallback(() => {
    const normalized = normalizeAndValidateState({
      programs,
      modules,
      sessions,
      employees,
      trainers,
      enrollments,
      attendance,
      results,
    });
    setModules(normalized.modules);
    setSessions(normalized.sessions);
    setEnrollments(normalized.enrollments);
    setAttendance(normalized.attendance);
    setResults(normalized.results);
    logAction('KIỂM TRA TOÀN VẸN DỮ LIỆU', 'Database', 'all', 'Đã chuẩn hóa quan hệ dữ liệu đào tạo');
  }, [programs, modules, sessions, employees, trainers, enrollments, attendance, results, logAction]);

  const markNotificationAsRead = (id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
  };

  const markAllNotificationsAsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
  };

  const updateSettings = (newSettings: Partial<SystemSettings>) => {
    setSettings((prev) => ({ ...prev, ...newSettings }));
    logAction('CẬP NHẬT CÀI ĐẶT', 'SystemSettings', 'settings', 'Cập nhật cấu hình hệ thống đào tạo');
  };

  const resetAllData = () => {
    const normalized = normalizeAndValidateState({
      programs: initialPrograms,
      modules: initialModules,
      sessions: initialSessions,
      employees: initialEmployees,
      trainers: initialTrainers,
      enrollments: initialEnrollments,
      attendance: initialAttendance,
      results: initialResults,
    });
    setPrograms(normalized.programs);
    setModules(normalized.modules);
    setSessions(normalized.sessions);
    setEmployees(normalized.employees);
    setTrainers(normalized.trainers);
    setEnrollments(normalized.enrollments);
    setAttendance(normalized.attendance);
    setResults(normalized.results);
    setNotifications(initialNotifications);
    setAuditLogs(initialAuditLogs);
    setSettings(initialSettings);
    setRoleConfigs(ROLE_CONFIGS);
    logAction('ĐẶT LẠI DỮ LIỆU ĐÀO TẠO', 'Database', 'reset', 'Đặt lại toàn bộ dữ liệu đào tạo về trạng thái trống');
  };

  return (
    <TrainingContext.Provider
      value={{
        programs,
        modules,
        sessions,
        employees,
        trainers,
        enrollments,
        attendance,
        results,
        notifications,
        auditLogs,
        settings,
        currentUser,
        roleConfigs,
        updateRolePermissions,
        resetRolePermissionsToDefault,
        addProgram,
        updateProgram,
        deleteProgram,
        cloneProgram,
        createProgramFromTemplate,
        seedAllCurriculumTemplates,
        addModule,
        updateModule,
        deleteModule,
        reorderModules,
        addSession,
        updateSession,
        deleteSession,
        addEmployee,
        updateEmployee,
        deleteEmployee,
        batchImportEmployees,
        syncEmployeesFromHrRecords,
        addTrainer,
        updateTrainer,
        deleteTrainer,
        enrollTrainee,
        removeEnrollment,
        batchEnrollTrainees,
        updateAttendanceRecord,
        batchUpdateAttendance,
        updateTrainingResult,
        batchGradeResults,
        updateProgramScoringWeights,
        recalculateProgramResults,
        getProgramStats,
        getProgramTrainees,
        getProgramModules,
        getProgramSessions,
        getProgramResults,
        getProgramAttendance,
        getTraineeProgramSummary,
        runDatabaseIntegrityCheck,
        markNotificationAsRead,
        markAllNotificationsAsRead,
        addNotification,
        updateSettings,
        resetAllData,
        logAction,
      }}
    >
      {children}
    </TrainingContext.Provider>
  );
};

export const useTraining = () => {
  const ctx = useContext(TrainingContext);
  if (!ctx) {
    throw new Error('useTraining must be used within a TrainingProvider');
  }
  return ctx;
};

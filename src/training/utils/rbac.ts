import { UserRole, RolePermissions, Employee, CurrentUser, NavTab } from '../types';

export type { RolePermissions } from '../types';

export interface RoleConfig {
  role: UserRole;
  title: string;
  roleNameVi?: string;
  shortTitle: string;
  description: string;
  descriptionVi?: string;
  allowedTabs: NavTab[];
  permissions: RolePermissions;
  badgeColor: {
    bg: string;
    text: string;
    border: string;
    dot: string;
  };
}

export const ROLE_CONFIGS: Record<UserRole, RoleConfig> = {
  admin: {
    role: 'admin',
    title: 'Quản Trị Viên Hệ Thống',
    roleNameVi: 'Quản Trị Viên Hệ Thống',
    shortTitle: 'Quản trị viên',
    description: 'Toàn quyền cấu hình hệ thống đào tạo, nhật ký bảo mật, thiết lập trọng số và quản trị toàn bộ dữ liệu.',
    descriptionVi: 'Toàn quyền cấu hình hệ thống đào tạo, nhật ký bảo mật, thiết lập trọng số và quản trị toàn bộ dữ liệu.',
    allowedTabs: [
      'dashboard',
      'roadmap',
      'programs',
      'modules',
      'schedule',
      'trainees',
      'trainers',
      'attendance',
      'results',
      'progress',
      'reports',
      'ai_assistant',
      'audit_logs',
      'settings'
    ],
    permissions: {
      canCreateProgram: true,
      canEditProgram: true,
      canDeleteProgram: true,
      canManageModules: true,
      canManageSchedule: true,
      canMarkAttendance: true,
      canGradeResults: true,
      canManageScoringWeights: true,
      canManageEmployees: true,
      canManageTrainers: true,
      canViewAuditLogs: true,
      canManageSettings: true,
      canResetSystem: true,
      canExportReports: true,
      canUseAiAssistant: true
    },
    badgeColor: {
      bg: 'bg-red-50',
      text: 'text-red-700',
      border: 'border-red-200',
      dot: 'bg-red-500'
    }
  },

  training_admin: {
    role: 'training_admin',
    title: 'Nhân Viên Đào Tạo (L&D)',
    roleNameVi: 'Nhân Viên Đào Tạo (L&D)',
    shortTitle: 'Nhân viên đào tạo',
    description: 'Quản lý vận hành đào tạo: Lập kế hoạch chương trình, phân công giảng viên, ghi danh học viên, điểm danh, nhập điểm và báo cáo.',
    descriptionVi: 'Quản lý vận hành đào tạo: Lập kế hoạch chương trình, phân công giảng viên, ghi danh học viên, điểm danh, nhập điểm và báo cáo.',
    allowedTabs: [
      'dashboard',
      'roadmap',
      'programs',
      'modules',
      'schedule',
      'trainees',
      'trainers',
      'attendance',
      'results',
      'progress',
      'reports',
      'ai_assistant'
    ],
    permissions: {
      canCreateProgram: true,
      canEditProgram: true,
      canDeleteProgram: true,
      canManageModules: true,
      canManageSchedule: true,
      canMarkAttendance: true,
      canGradeResults: true,
      canManageScoringWeights: true,
      canManageEmployees: true,
      canManageTrainers: true,
      canViewAuditLogs: false,
      canManageSettings: false,
      canResetSystem: false,
      canExportReports: true,
      canUseAiAssistant: true
    },
    badgeColor: {
      bg: 'bg-blue-50',
      text: 'text-blue-700',
      border: 'border-blue-200',
      dot: 'bg-blue-500'
    }
  },

  manager: {
    role: 'manager',
    title: 'Trưởng Phòng Ban (Quản Lý)',
    roleNameVi: 'Trưởng Phòng Ban (Quản Lý)',
    shortTitle: 'Quản lý',
    description: 'Theo dõi chương trình, danh sách học viên, kết quả đào tạo, tiến độ học tập và báo cáo nhân sự phòng ban.',
    descriptionVi: 'Theo dõi chương trình, danh sách học viên, kết quả đào tạo, tiến độ học tập và báo cáo nhân sự phòng ban.',
    allowedTabs: [
      'dashboard',
      'roadmap',
      'programs',
      'trainees',
      'results',
      'progress',
      'reports',
      'ai_assistant'
    ],
    permissions: {
      canCreateProgram: false,
      canEditProgram: false,
      canDeleteProgram: false,
      canManageModules: false,
      canManageSchedule: false,
      canMarkAttendance: false,
      canGradeResults: false,
      canManageScoringWeights: false,
      canManageEmployees: false,
      canManageTrainers: false,
      canViewAuditLogs: false,
      canManageSettings: false,
      canResetSystem: false,
      canExportReports: true,
      canUseAiAssistant: true,
      isDepartmentScoped: true
    },
    badgeColor: {
      bg: 'bg-purple-50',
      text: 'text-purple-700',
      border: 'border-purple-200',
      dot: 'bg-purple-500'
    }
  },

  trainer: {
    role: 'trainer',
    title: 'Giảng Viên / Chuyên Gia',
    roleNameVi: 'Giảng Viên / Chuyên Gia',
    shortTitle: 'Giảng viên',
    description: 'Quản lý các lớp học được phân công: Điểm danh buổi học, chấm điểm trước/sau đào tạo, đánh giá bài tập và thực hành của học viên.',
    descriptionVi: 'Quản lý các lớp học được phân công: Điểm danh buổi học, chấm điểm trước/sau đào tạo, đánh giá bài tập và thực hành của học viên.',
    allowedTabs: [
      'dashboard',
      'roadmap',
      'programs',
      'schedule',
      'attendance',
      'results',
      'trainees',
      'ai_assistant'
    ],
    permissions: {
      canCreateProgram: false,
      canEditProgram: false,
      canDeleteProgram: false,
      canManageModules: false,
      canManageSchedule: false,
      canMarkAttendance: true,
      canGradeResults: true,
      canManageScoringWeights: false,
      canManageEmployees: false,
      canManageTrainers: false,
      canViewAuditLogs: false,
      canManageSettings: false,
      canResetSystem: false,
      canExportReports: false,
      canUseAiAssistant: true
    },
    badgeColor: {
      bg: 'bg-emerald-50',
      text: 'text-emerald-700',
      border: 'border-emerald-200',
      dot: 'bg-emerald-500'
    }
  },

  trainee: {
    role: 'trainee',
    title: 'Học Viên / Nhân Viên',
    roleNameVi: 'Học Viên / Nhân Viên',
    shortTitle: 'Học viên',
    description: 'Cổng học tập cá nhân: Xem các khóa học đã ghi danh, lịch học sắp tới, tình trạng chuyên cần, bảng điểm và trợ lý gia sư AI.',
    descriptionVi: 'Cổng học tập cá nhân: Xem các khóa học đã ghi danh, lịch học sắp tới, tình trạng chuyên cần, bảng điểm và trợ lý gia sư AI.',
    allowedTabs: [
      'dashboard',
      'roadmap',
      'programs',
      'schedule',
      'progress',
      'results',
      'ai_assistant'
    ],
    permissions: {
      canCreateProgram: false,
      canEditProgram: false,
      canDeleteProgram: false,
      canManageModules: false,
      canManageSchedule: false,
      canMarkAttendance: false,
      canGradeResults: false,
      canManageScoringWeights: false,
      canManageEmployees: false,
      canManageTrainers: false,
      canViewAuditLogs: false,
      canManageSettings: false,
      canResetSystem: false,
      canExportReports: false,
      canUseAiAssistant: true,
      isTraineeSelfScoped: true
    },
    badgeColor: {
      bg: 'bg-amber-50',
      text: 'text-amber-700',
      border: 'border-amber-200',
      dot: 'bg-amber-500'
    }
  },

  management: {
    role: 'management',
    title: 'Ban Giám Đốc',
    roleNameVi: 'Ban Giám Đốc',
    shortTitle: 'Ban Giám Đốc',
    description: 'Theo dõi bức tranh tổng thể: Tỷ lệ hoàn thành đào tạo, phân bổ ngân sách, hiệu quả đầu tư, so sánh các phòng ban và nhật ký tuân thủ.',
    descriptionVi: 'Theo dõi bức tranh tổng thể: Tỷ lệ hoàn thành đào tạo, phân bổ ngân sách, hiệu quả đầu tư, so sánh các phòng ban và nhật ký tuân thủ.',
    allowedTabs: [
      'dashboard',
      'roadmap',
      'programs',
      'progress',
      'reports',
      'audit_logs',
      'ai_assistant'
    ],
    permissions: {
      canCreateProgram: false,
      canEditProgram: false,
      canDeleteProgram: false,
      canManageModules: false,
      canManageSchedule: false,
      canMarkAttendance: false,
      canGradeResults: false,
      canManageScoringWeights: false,
      canManageEmployees: false,
      canManageTrainers: false,
      canViewAuditLogs: true,
      canManageSettings: false,
      canResetSystem: false,
      canExportReports: true,
      canUseAiAssistant: true
    },
    badgeColor: {
      bg: 'bg-indigo-50',
      text: 'text-indigo-700',
      border: 'border-indigo-200',
      dot: 'bg-indigo-500'
    }
  }
};

export interface PermissionDefinition {
  key: keyof RolePermissions;
  label: string;
  labelVi?: string;
  description: string;
  descriptionVi?: string;
  category: 'programs' | 'training_ops' | 'reports_analytics' | 'admin_security' | 'scoping';
}

export const PERMISSION_DEFINITIONS: PermissionDefinition[] = [
  // 1. Quản trị Chương trình & Nội dung
  {
    key: 'canCreateProgram',
    label: 'Tạo chương trình đào tạo',
    description: 'Khởi tạo khóa học, chương trình đào tạo mới trong hệ thống',
    category: 'programs'
  },
  {
    key: 'canEditProgram',
    label: 'Chỉnh sửa chương trình',
    description: 'Cập nhật thông tin, thời lượng, mục tiêu của khóa học',
    category: 'programs'
  },
  {
    key: 'canDeleteProgram',
    label: 'Xóa chương trình đào tạo',
    description: 'Gỡ bỏ khóa học khỏi hệ thống quản lý',
    category: 'programs'
  },
  {
    key: 'canManageModules',
    label: 'Quản lý module & bài giảng',
    description: 'Thêm, sửa, xóa các học phần đào tạo chi tiết',
    category: 'programs'
  },
  {
    key: 'canManageSchedule',
    label: 'Quản lý lịch đào tạo',
    description: 'Xếp lịch buổi học, phân phòng học, gán giảng viên đứng lớp',
    category: 'programs'
  },

  // 2. Vận hành Đào tạo & Đánh giá
  {
    key: 'canMarkAttendance',
    label: 'Điểm danh & Chuyên cần',
    description: 'Ghi nhận hiện diện, đi trễ, vắng học cho từng buổi đào tạo',
    category: 'training_ops'
  },
  {
    key: 'canGradeResults',
    label: 'Chấm điểm & Nhập kết quả',
    description: 'Nhập điểm Pre-test, Post-test, Bài tập và Thực hành cho học viên',
    category: 'training_ops'
  },
  {
    key: 'canManageScoringWeights',
    label: 'Cấu hình công thức điểm',
    description: 'Tùy chỉnh tỷ trọng % tính điểm tổng kết và chuẩn Passing Score',
    category: 'training_ops'
  },
  {
    key: 'canManageEmployees',
    label: 'Quản lý hồ sơ học viên',
    description: 'Thêm, cập nhật thông tin nhân sự và ghi danh khóa học',
    category: 'training_ops'
  },
  {
    key: 'canManageTrainers',
    label: 'Quản lý danh sách giảng viên',
    description: 'Thêm và phân công giảng viên phụ trách chuyên môn',
    category: 'training_ops'
  },

  // 3. Báo cáo & Phân tích
  {
    key: 'canExportReports',
    label: 'Xuất báo cáo & File Excel',
    description: 'Tải về bảng điểm, tiến độ và báo cáo phân tích toàn diện',
    category: 'reports_analytics'
  },
  {
    key: 'canUseAiAssistant',
    label: 'Sử dụng Trợ lý AI',
    description: 'Tương tác trợ lý AI phân tích học viên nguy cơ, tóm tắt khóa học',
    category: 'reports_analytics'
  },

  // 4. Quản trị & Hệ thống
  {
    key: 'canViewAuditLogs',
    label: 'Xem nhật ký kiểm toán (Audit Logs)',
    description: 'Truy vết toàn bộ hoạt động đăng nhập, chỉnh sửa điểm và hệ thống',
    category: 'admin_security'
  },
  {
    key: 'canManageSettings',
    label: 'Cài đặt hệ thống & SMTP',
    description: 'Cấu hình thông số tổ chức, máy chủ gửi thư và sao lưu',
    category: 'admin_security'
  },
  {
    key: 'canResetSystem',
    label: 'Khôi phục dữ liệu gốc',
    description: 'Thiết lập lại dữ liệu mẫu của toàn bộ hệ thống',
    category: 'admin_security'
  },

  // 5. Phạm vi truy cập dữ liệu
  {
    key: 'isDepartmentScoped',
    label: 'Giới hạn theo phòng ban phụ trách',
    description: 'Chỉ xem và quản lý học viên thuộc phòng ban của mình (dành cho Trưởng phòng)',
    category: 'scoping'
  },
  {
    key: 'isTraineeSelfScoped',
    label: 'Giới hạn chỉ xem dữ liệu của bản thân',
    description: 'Chỉ hiển thị bảng điểm, lịch học và điểm danh cá nhân của chính học viên',
    category: 'scoping'
  }
];

export const PERMISSION_CATEGORY_NAMES: Record<string, string> = {
  programs: 'Quản Trị Chương Trình & Nội Dung',
  training_ops: 'Vận Hành Đào Tạo & Đánh Giá',
  reports_analytics: 'Báo Cáo & Phân Tích Thông Minh',
  admin_security: 'Quản Trị Người Dùng & Hệ Thống',
  scoping: 'Phạm Vi Truy Cập Dữ Liệu'
};

/**
 * Identify corresponding Employee record for currently logged-in user
 */
export function findEmployeeForCurrentUser(currentUser?: CurrentUser | null, employees: Employee[] = []): Employee | undefined {
  if (!currentUser) return undefined;

  // 1. Direct ID match
  let emp = employees.find(e => e.id === currentUser.id);
  if (emp) return emp;

  // 2. Employee Code match (case-insensitive)
  if (currentUser.employeeCode) {
    emp = employees.find(e => e.code && e.code.toLowerCase() === currentUser.employeeCode.toLowerCase());
    if (emp) return emp;
  }

  // 3. Email match (case-insensitive)
  if (currentUser.email) {
    emp = employees.find(e => e.email && e.email.toLowerCase() === currentUser.email.toLowerCase());
    if (emp) return emp;
  }

  // 4. Username matching employee code or id
  if (currentUser.username) {
    emp = employees.find(e => 
      (e.code && e.code.toLowerCase() === currentUser.username.toLowerCase()) || 
      (e.id && e.id.toLowerCase() === currentUser.username.toLowerCase())
    );
    if (emp) return emp;
  }

  // 5. Name match (case-insensitive)
  if (currentUser.name) {
    emp = employees.find(e => e.name && e.name.toLowerCase() === currentUser.name.toLowerCase());
    if (emp) return emp;
  }

  return undefined;
}

/**
 * Returns employee record or synthesizes a safe fallback for the logged-in user
 */
export function getOrCreateEmployeeForCurrentUser(currentUser: CurrentUser, employees: Employee[] = []): Employee {
  const found = findEmployeeForCurrentUser(currentUser, employees);
  if (found) return found;

  return {
    id: currentUser.id || `emp-${currentUser.employeeCode || 'self'}`,
    code: currentUser.employeeCode || currentUser.username.toUpperCase(),
    name: currentUser.name || 'Học viên',
    email: currentUser.email || `${currentUser.username || 'trainee'}@company.com`,
    phone: currentUser.phone || '0901234567',
    department: currentUser.department || 'Phòng ban chung',
    division: 'Khối Đào tạo & Vận hành',
    position: currentUser.position || 'Học viên đào tạo',
    managerName: currentUser.directManager || 'Chưa phân công',
    status: 'Active',
    joinDate: new Date().toISOString().split('T')[0]
  };
}

/**
 * Check tab access with support for custom dynamic role configs
 */
export const hasTabAccess = (
  role: UserRole, 
  tab: NavTab, 
  customConfigs?: Record<UserRole, RoleConfig>
): boolean => {
  const configs = customConfigs || ROLE_CONFIGS;
  const config = configs[role] || ROLE_CONFIGS[role];
  if (!config) return false;
  return config.allowedTabs.includes(tab);
};

export const getRoleConfig = (
  role: UserRole, 
  customConfigs?: Record<UserRole, RoleConfig>
): RoleConfig => {
  if (customConfigs && customConfigs[role]) {
    return customConfigs[role];
  }
  return ROLE_CONFIGS[role] || ROLE_CONFIGS.admin;
};

export const hasPermission = (
  role: UserRole,
  permission: keyof RolePermissions,
  customConfigs?: Record<UserRole, RoleConfig>,
  userCustomPermissions?: Partial<RolePermissions>
): boolean => {
  if (userCustomPermissions && userCustomPermissions[permission] !== undefined) {
    return Boolean(userCustomPermissions[permission]);
  }
  const config = getRoleConfig(role, customConfigs);
  return Boolean(config.permissions[permission]);
};

export const getTabNameVi = (tab: NavTab): string => {
  const names: Record<NavTab, string> = {
    dashboard: 'Tổng Quan',
    roadmap: 'Roadmap Kế Hoạch Năm',
    programs: 'Chương Trình Đào Tạo',
    modules: 'Nội Dung Đào Tạo',
    schedule: 'Lịch Đào Tạo',
    trainees: 'Học Viên & Nhân Sự',
    trainers: 'Đội Ngũ Giảng Viên',
    attendance: 'Điểm Danh & Chuyên Cần',
    results: 'Kết Quả & Bảng Điểm',
    progress: 'Tiến Độ Đào Tạo',
    reports: 'Báo Cáo Thống Kê',
    ai_assistant: 'Trợ Lý AI Đào Tạo',
    audit_logs: 'Nhật Ký Hoạt Động',
    settings: 'Cài Đặt Hệ Thống'
  };
  return names[tab] || tab;
};

import type { NhanSuRecord, UserProfile } from '../../types';
import type { CurrentUser, Employee, UserRole } from '../types';

/**
 * Resolve Training RBAC role from an HR_SCAN UserProfile.
 * Priority:
 *  1. Explicit `trainingRole` assigned in HR_SCAN UserManagement
 *  2. Automatic mapping from HR_SCAN `role` / `hrmRole`
 */
export function resolveTrainingRoleFromHrUser(hrUser: UserProfile): UserRole {
  if (hrUser.trainingRole) {
    return hrUser.trainingRole;
  }

  if (hrUser.role === 'admin' || hrUser.hrmRole === 'admin' || hrUser.hrmRole === 'nhan_vien_dao_tao') {
    return 'admin';
  }

  switch (hrUser.hrmRole) {
    case 'quan_ly_nhan_su':
    case 'truong_nhom_tuyen_dung':
    case 'truong_nhom_cnb':
      return 'training_admin';
    case 'nhan_vien_nhan_su':
    case 'nhan_vien_tuyen_dung':
    case 'nhan_vien_quan_ly_ho_so':
      return 'trainer';
    case 'nhan_vien_y_te':
    default:
      return 'trainee';
  }
}

/**
 * Convert the currently logged-in HR_SCAN user into the Training module's CurrentUser.
 * Eliminates all legacy user accounts/auth from the standalone Training app.
 */
export function mapHrUserToTrainingUser(hrUser: UserProfile): CurrentUser {
  const role = resolveTrainingRoleFromHrUser(hrUser);
  const code = hrUser.employeeCode || hrUser.username || hrUser.id || 'HR-USER';

  return {
    id: hrUser.id || `hr-${code}`,
    employeeCode: code,
    name: hrUser.name || hrUser.username || 'Nhân viên HR',
    username: hrUser.username || hrUser.email || code,
    email: hrUser.contactEmail || hrUser.email || '',
    phone: hrUser.phone || '',
    role,
    department: hrUser.department || 'Phòng Nhân sự',
    position: hrUser.displayName || 'Nhân sự HR_SCAN',
    avatar: hrUser.avatar || '',
  };
}

/**
 * Convert HR_SCAN NhanSuRecord items into Training module Employee records
 * for 1-click synchronization (non-destructive merge by code/CCCD/email).
 */
export function mapHrRecordsToTrainingEmployees(records: NhanSuRecord[]): Omit<Employee, 'id'>[] {
  return records
    .filter((rec) => Boolean(rec.hoVaTen?.trim()))
    .map((rec, index) => {
      const customCode = String((rec as unknown as Record<string, unknown>).maNhanVien || '').trim();
      const code =
        customCode ||
        (rec.soCCCD && `CCCD-${rec.soCCCD.slice(-6)}`) ||
        (rec.id && rec.id.trim()) ||
        `HR-${String(index + 1).padStart(4, '0')}`;

      return {
        code,
        name: rec.hoVaTen.trim(),
        email: rec.emailCaNhan?.trim() || `${code.toLowerCase()}@hr-scan.local`,
        phone: rec.soDienThoai?.trim() || '',
        department: rec.phong?.trim() || rec.ban?.trim() || rec.khoi?.trim() || 'Chưa phân bổ',
        division: rec.ban?.trim() || rec.khoi?.trim() || 'Vận hành',
        position: rec.chucVu?.trim() || rec.congViecDuKien?.trim() || 'Nhân viên',
        joinDate: rec.ngayVaoLam?.trim() || new Date().toISOString().split('T')[0],
        managerName: rec.phuTrachTD?.trim() || 'Chưa phân công',
        status: 'Active',
      };
    });
}

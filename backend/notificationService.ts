import {
  DEFAULT_ROLE_MATRIX,
  SYSTEM_MODULES,
  getEffectivePermission,
  normalizeLoadedRoleMatrix,
  type AccountCustomPermissionMap,
  type CrudPermission,
} from '../src/data/rbacMatrix.js';
import type {
  AppNotificationRecord,
  NotificationCategory,
  NotificationLinkTarget,
} from './accountStore.js';

export interface NotificationActor {
  id?: string;
  email?: string;
  name?: string;
  role?: string;
  hrmRole?: string;
}

export interface PermissionMatrixSnapshot {
  roleMatrix?: Record<string, any>;
  accountCustomPerms?: AccountCustomPermissionMap;
}

const MODULE_DEFAULT_META: Record<
  string,
  { category: NotificationCategory; link: NotificationLinkTarget }
> = {
  sop_intake: { category: 'intake', link: { tab: 'upload' } },
  sop_org_assign: { category: 'intake', link: { tab: 'upload' } },
  sop_salary_assign: { category: 'intake', link: { tab: 'upload' } },
  ksk_dang_ky: { category: 'health', link: { tab: 'health', subTab: 'tuyen_dung_theo_doi' } },
  ksk_theo_doi: { category: 'health', link: { tab: 'health', subTab: 'tuyen_dung_ket_qua' } },
  ksk_tiep_nhan_sau_kham: { category: 'health', link: { tab: 'health', subTab: 'tuyen_dung_ket_qua' } },
  ksk_tieu_chuan: { category: 'health', link: { tab: 'health', subTab: 'tuyen_dung_tieu_chuan' } },
  ksk_dashboard: { category: 'health', link: { tab: 'health', subTab: 'tuyen_dung_dashboard' } },
  ho_so_nhan_su: { category: 'records', link: { tab: 'records' } },
  ho_so_luong_cnb: { category: 'cnb', link: { tab: 'records' } },
  quan_tri_tieu_chuan_luong: { category: 'cnb', link: { tab: 'salary' } },
  quan_tri_co_cau_to_chuc: { category: 'cnb', link: { tab: 'org_hierarchy' } },
  quan_tri_he_thong: { category: 'admin', link: { tab: 'users' } },
};

export function getModuleDefaultMeta(moduleId: string): {
  category: NotificationCategory;
  link: NotificationLinkTarget;
} {
  if (MODULE_DEFAULT_META[moduleId]) {
    return MODULE_DEFAULT_META[moduleId];
  }
  const mod = SYSTEM_MODULES.find((m) => m.id === moduleId);
  return {
    category: mod?.category || 'health',
    link: { tab: 'health' },
  };
}

export function canAccountViewModule(
  account: { id?: string; role?: string; hrmRole?: string } | null | undefined,
  moduleId: string,
  permSnapshot?: PermissionMatrixSnapshot | null
): boolean {
  if (!account) return false;
  if (account.role === 'admin' || account.hrmRole === 'admin') return true;
  const roleMatrix = permSnapshot?.roleMatrix
    ? normalizeLoadedRoleMatrix(permSnapshot.roleMatrix)
    : DEFAULT_ROLE_MATRIX;
  const customPerms = permSnapshot?.accountCustomPerms || {};
  const perm = getEffectivePermission(account, moduleId, roleMatrix, customPerms);
  return Boolean(perm.view);
}

export function getAccountModulePermissions(
  account: { id?: string; role?: string; hrmRole?: string } | null | undefined,
  permSnapshot?: PermissionMatrixSnapshot | null
): Record<string, CrudPermission> {
  const result: Record<string, CrudPermission> = {};
  if (!account) return result;
  const isAdmin = account.role === 'admin' || account.hrmRole === 'admin';
  const roleMatrix = permSnapshot?.roleMatrix
    ? normalizeLoadedRoleMatrix(permSnapshot.roleMatrix)
    : DEFAULT_ROLE_MATRIX;
  const customPerms = permSnapshot?.accountCustomPerms || {};
  for (const mod of SYSTEM_MODULES) {
    result[mod.id] = isAdmin
      ? { view: true, create: true, edit: true, delete: true }
      : getEffectivePermission(account, mod.id, roleMatrix, customPerms);
  }
  return result;
}

export function filterNotificationsForAccount(
  notifications: AppNotificationRecord[],
  account: { id?: string; email?: string; role?: string; hrmRole?: string } | null | undefined,
  permSnapshot?: PermissionMatrixSnapshot | null
): AppNotificationRecord[] {
  if (!account || !Array.isArray(notifications)) return [];
  const viewerEmail = String(account.email || '').trim().toLowerCase();

  return notifications.filter((item) => {
    const creatorEmail = String(item.createdByEmail || '').trim().toLowerCase();
    // Người thao tác không nhận thông báo của chính mình
    if (viewerEmail && creatorEmail && viewerEmail === creatorEmail) {
      return false;
    }
    const moduleId = String(item.moduleId || 'ksk_dang_ky');
    return canAccountViewModule(account, moduleId, permSnapshot);
  });
}

export function buildModuleNotification(params: {
  id?: string;
  moduleId: string;
  title: string;
  message: string;
  category?: NotificationCategory;
  link?: NotificationLinkTarget;
  actor?: NotificationActor;
  candidateNames?: string[];
  candidateCount?: number;
  phong?: string;
  nhaCungCap?: string;
  ngayHenKham?: string;
}): AppNotificationRecord {
  const defaults = getModuleDefaultMeta(params.moduleId);
  const actorName =
    String(params.actor?.name || params.actor?.email || 'Hệ thống').trim() || 'Hệ thống';
  const actorEmail = params.actor?.email
    ? String(params.actor.email).trim().toLowerCase()
    : undefined;

  return {
    id:
      params.id ||
      `notif_${params.moduleId}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    moduleId: params.moduleId,
    category: params.category || defaults.category,
    title: String(params.title || 'Thông báo hệ thống').trim(),
    message: String(params.message || '').trim(),
    link: params.link || defaults.link,
    candidateNames: Array.isArray(params.candidateNames) ? params.candidateNames : [],
    candidateCount:
      typeof params.candidateCount === 'number'
        ? params.candidateCount
        : Array.isArray(params.candidateNames)
          ? params.candidateNames.length
          : 0,
    phong: params.phong,
    nhaCungCap: params.nhaCungCap,
    ngayHenKham: params.ngayHenKham,
    createdBy: actorName,
    createdByEmail: actorEmail,
    createdAt: new Date().toISOString(),
    readBy: [],
  };
}

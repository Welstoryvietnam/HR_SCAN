import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildModuleNotification,
  canAccountViewModule,
  filterNotificationsForAccount,
} from '../backend/notificationService.js';

const medicalAccount = {
  id: 'usr_med_1',
  email: 'yte@welstory.com',
  role: 'employee',
  hrmRole: 'nhan_vien_y_te',
};

const cnbLeadAccount = {
  id: 'usr_cnb_1',
  email: 'cnb@welstory.com',
  role: 'employee',
  hrmRole: 'truong_nhom_cnb',
};

const trainingAccount = {
  id: 'usr_ld_1',
  email: 'daotao@welstory.com',
  role: 'employee',
  hrmRole: 'nhan_vien_dao_tao',
};

const adminAccount = {
  id: 'usr_admin_1',
  email: 'admin@welstory.com',
  role: 'admin',
  hrmRole: 'admin',
};

test('RBAC notification filtering: salary standard goes to CnB Lead, not Medical Staff', () => {
  const salaryNotif = buildModuleNotification({
    moduleId: 'quan_tri_tieu_chuan_luong',
    title: 'Cập nhật tiêu chuẩn lương',
    message: 'Admin cập nhật lương Bếp Trưởng',
    actor: adminAccount,
  });

  assert.equal(canAccountViewModule(cnbLeadAccount, 'quan_tri_tieu_chuan_luong'), true);
  assert.equal(canAccountViewModule(medicalAccount, 'quan_tri_tieu_chuan_luong'), false);

  assert.equal(filterNotificationsForAccount([salaryNotif], cnbLeadAccount).length, 1);
  assert.equal(filterNotificationsForAccount([salaryNotif], medicalAccount).length, 0);
});

test('RBAC notification filtering: KSK registration goes to Medical Staff, not Training Staff', () => {
  const kskNotif = buildModuleNotification({
    moduleId: 'ksk_dang_ky',
    title: 'Đăng ký KSK mới',
    message: 'Tuyển dụng vừa đăng ký KSK',
    actor: { id: 'usr_td', email: 'td@welstory.com', role: 'employee', hrmRole: 'nhan_vien_tuyen_dung' },
  });

  assert.equal(filterNotificationsForAccount([kskNotif], medicalAccount).length, 1);
  assert.equal(filterNotificationsForAccount([kskNotif], trainingAccount).length, 0);
});

test('Account custom permissions override default role matrix', () => {
  const hrNotif = buildModuleNotification({
    moduleId: 'ho_so_nhan_su',
    title: 'Hồ sơ nhân sự mới',
    message: 'Lưu hồ sơ Nguyễn Văn B',
    actor: adminAccount,
  });

  // Mặc định: Y tế được xem ho_so_nhan_su, Đào tạo không được xem
  assert.equal(filterNotificationsForAccount([hrNotif], medicalAccount).length, 1);
  assert.equal(filterNotificationsForAccount([hrNotif], trainingAccount).length, 0);

  // Tùy chỉnh: tắt quyền xem của Y tế, bật quyền xem cho Đào tạo
  const customSnapshot = {
    accountCustomPerms: {
      [medicalAccount.id]: {
        ho_so_nhan_su: { view: false, create: false, edit: false, delete: false },
      },
      [trainingAccount.id]: {
        ho_so_nhan_su: { view: true, create: false, edit: false, delete: false },
      },
    },
  };

  assert.equal(filterNotificationsForAccount([hrNotif], medicalAccount, customSnapshot).length, 0);
  assert.equal(filterNotificationsForAccount([hrNotif], trainingAccount, customSnapshot).length, 1);
});

test('Creator does not receive notifications from their own actions', () => {
  const selfNotif = buildModuleNotification({
    moduleId: 'ho_so_nhan_su',
    title: 'Tự tạo hồ sơ',
    message: 'Test self notification suppression',
    actor: adminAccount,
  });

  assert.equal(filterNotificationsForAccount([selfNotif], adminAccount).length, 0);
});

test('Legacy notifications without moduleId default to ksk_dang_ky', () => {
  const legacyNotif: any = {
    id: 'legacy_1',
    title: 'Legacy KSK',
    message: 'Old KSK alert',
    createdBy: 'Tuyển dụng',
    createdByEmail: 'td@welstory.com',
    createdAt: new Date().toISOString(),
    readBy: [],
  };

  assert.equal(filterNotificationsForAccount([legacyNotif], medicalAccount).length, 1);
  assert.equal(filterNotificationsForAccount([legacyNotif], cnbLeadAccount).length, 0);
});

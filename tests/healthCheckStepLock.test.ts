import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyStep2ItemPatch,
  applyStep2PushToStep3,
  canPushToStep3,
  isKskRegVisibleToUser,
  isStep2LockedForUser,
  isStep3Pushed,
  type HealthStepLockableRecord,
} from '../src/utils/healthCheckStepLock';

test('Bước 2 đẩy chọn lọc 2/10 hồ sơ sang Bước 3 và giữ nguyên toàn bộ 10 hồ sơ ở Bước 2', () => {
  const initialList: HealthStepLockableRecord[] = Array.from({ length: 10 }, (_, idx) => ({
    id: `reg-${idx + 1}`,
    hoVaTen: `ỨNG VIÊN ${idx + 1}`,
    ngayHenKham: '2026-12-09',
    trangThai: idx < 4 ? 'Đã khám (Đạt)' : 'Chờ khám',
  }));

  // Chỉ đẩy 2 người đã được nhân viên y tế xác nhận kết quả
  const firstPush = applyStep2PushToStep3(
    initialList,
    ['reg-1', 'reg-2'],
    'yt.nguyen@welstory.com',
    '2026-12-09T09:00:00.000Z'
  );

  assert.equal(firstPush.pushedCount, 2);
  assert.equal(firstPush.skippedAlreadyPushedCount, 0);
  assert.equal(firstPush.skippedIncompleteCount, 0);
  assert.equal(firstPush.nextList.length, 10);

  assert.equal(isStep3Pushed(firstPush.nextList[0]), true);
  assert.equal(isStep3Pushed(firstPush.nextList[1]), true);
  assert.equal(canPushToStep3(firstPush.nextList[0]), false);
  assert.equal(canPushToStep3(firstPush.nextList[2]), true); // reg-3 đã khám nhưng chưa đẩy
  assert.equal(isStep3Pushed(firstPush.nextList[2]), false);

  // Thử đẩy lại reg-1, reg-2 + 1 người chưa khám (reg-5) + 1 người đã khám chưa đẩy (reg-3)
  const secondPush = applyStep2PushToStep3(
    firstPush.nextList,
    ['reg-1', 'reg-2', 'reg-3', 'reg-5'],
    'yt.tran@welstory.com',
    '2026-12-09T10:00:00.000Z'
  );

  assert.equal(secondPush.pushedCount, 1); // chỉ đẩy được reg-3
  assert.equal(secondPush.skippedAlreadyPushedCount, 2); // reg-1 & reg-2 bị chặn đẩy lại
  assert.equal(secondPush.skippedIncompleteCount, 1); // reg-5 đang Chờ khám bị bỏ qua
  assert.equal(secondPush.nextList[0].step3PushedBy, 'yt.nguyen@welstory.com');
  assert.equal(secondPush.nextList[2].step3PushedBy, 'yt.tran@welstory.com');
  assert.equal(isStep3Pushed(secondPush.nextList[4]), false);
});

test('Tương thích ngược với hồ sơ cũ đã có luaChonSauKham hoặc step3Confirmed', () => {
  const legacyRecord: HealthStepLockableRecord = {
    id: 'legacy-1',
    hoVaTen: 'HỒ SƠ CŨ',
    trangThai: 'Đã khám (Đạt)',
    luaChonSauKham: 'chuyen_nhan_vien_moi',
    step3Confirmed: true,
  };

  assert.equal(isStep3Pushed(legacyRecord), true);
  assert.equal(canPushToStep3(legacyRecord), false);
});

test('Sau khi xác nhận & đẩy Bước 3, nhân viên y tế không thể đổi kết quả; Admin vẫn sửa được', () => {
  const initialList: HealthStepLockableRecord[] = [
    {
      id: 'reg-1',
      hoVaTen: 'ĐINH THỊ HƯƠNG',
      ngayHenKham: '2026-12-09',
      ngayKhamSucKhoe: '2026-12-09',
      trangThai: 'Đã khám (Đạt)',
    },
  ];

  const pushed = applyStep2PushToStep3(
    initialList,
    ['reg-1'],
    'yt.nguyen@welstory.com',
    '2026-12-10T02:00:00.000Z'
  );

  // Nhân viên y tế thường bị khóa sửa kết quả và ngày khám
  assert.equal(isStep2LockedForUser(pushed.nextList[0], false), true);
  const staffAttempt = applyStep2ItemPatch(
    pushed.nextList,
    pushed.nextList,
    'reg-1',
    { trangThai: 'Đã khám (không đạt)' },
    false
  );
  assert.equal(staffAttempt.blockedLockedFields, true);
  assert.equal(staffAttempt.nextDrafts[0].trangThai, 'Đã khám (Đạt)');

  // Admin vẫn sửa được
  assert.equal(isStep2LockedForUser(pushed.nextList[0], true), false);
  const adminAttempt = applyStep2ItemPatch(
    pushed.nextList,
    pushed.nextList,
    'reg-1',
    { trangThai: 'Đã khám (không đạt)' },
    true
  );
  assert.equal(adminAttempt.blockedLockedFields, false);
  assert.equal(adminAttempt.nextDrafts[0].trangThai, 'Đã khám (không đạt)');
});

test('Bước 3 chỉ hiển thị ứng viên do chính User đó đăng ký (Admin và Y tế xem được tất cả)', () => {
  const regNam1 = { nguoiDangKy: 'Hà Văn Nam', nguoiDangKyEmail: 'nam.hv@welstory.com' };
  const regNamLegacy = { nguoiDangKy: 'Hà Văn Nam' };
  const regOther = { nguoiDangKy: 'Bùi Văn Nhiệm', nguoiDangKyEmail: 'nhiem.bv@welstory.com' };

  const userNam = { email: 'nam.hv@welstory.com', name: 'Hà Văn Nam', role: 'user', hrmRole: 'nhan_vien_tuyen_dung' };
  const userAdmin = { email: 'admin@welstory.com', name: 'Admin', role: 'admin', hrmRole: 'admin' };
  const userMedical = { email: 'yte@welstory.com', name: 'Nguyễn Thị Luyến', role: 'user', hrmRole: 'nhan_vien_y_te' };

  assert.equal(isKskRegVisibleToUser(regNam1, userNam), true);
  assert.equal(isKskRegVisibleToUser(regNamLegacy, userNam), true);
  assert.equal(isKskRegVisibleToUser(regOther, userNam), false);

  assert.equal(isKskRegVisibleToUser(regNam1, userAdmin), true);
  assert.equal(isKskRegVisibleToUser(regOther, userAdmin), true);

  assert.equal(isKskRegVisibleToUser(regNam1, userMedical), true);
  assert.equal(isKskRegVisibleToUser(regOther, userMedical), true);
});

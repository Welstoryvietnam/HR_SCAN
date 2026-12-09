import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyStep2PushToStep3,
  canPushToStep3,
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

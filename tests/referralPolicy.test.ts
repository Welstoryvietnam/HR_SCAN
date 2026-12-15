import test from 'node:test';
import assert from 'node:assert/strict';
import type { RecruitmentPolicyItem } from '../src/types';
import {
  STANDARD_REFERRAL_POSITION_KEYS,
  calculatePolicyPayoutSchedule,
  evaluateHousingEligibility,
  evaluateReferralEligibility,
  evaluateRehireEligibility,
  isPolicyPositionMatched,
  matchBestEffectivePolicy,
} from '../src/utils/recruitmentPolicyMatcher';

const SAMPLE_POLICY: RecruitmentPolicyItem = {
  id: 'CS_GT_01',
  maChinhSach: 'CS-GT-01',
  tenChinhSach: 'Chính sách thưởng giới thiệu nhân viên mới (2026)',
  loaiChinhSach: 'thuong_gioi_thieu',
  doiTuong: 'Nhân sự khối trực tiếp và gián tiếp (trừ bộ phận Tuyển dụng)',
  viTriApDung: [...STANDARD_REFERRAL_POSITION_KEYS],
  chinhSachHoTro: 'Sau 30 ngày 500,000đ + Sau 60 ngày 500,000đ mỗi bên',
  thoiHan: '2 giai đoạn: 30 ngày & 60 ngày',
  thoiGianApDung: '01/01/2026 – 31/12/2026',
  trangThai: 'dang_ap_dung',
};

test('isPolicyPositionMatched khớp đúng 7 nhóm vị trí Thưởng giới thiệu chuẩn', () => {
  assert.equal(isPolicyPositionMatched(SAMPLE_POLICY, 'Bếp Phụ', 'Bếp Phụ'), true);
  assert.equal(isPolicyPositionMatched(SAMPLE_POLICY, 'Đầu Bếp', 'Bếp Chính'), true);
  assert.equal(isPolicyPositionMatched(SAMPLE_POLICY, 'Đầu Bếp', 'Bếp Chính Hàn'), true);
  assert.equal(isPolicyPositionMatched(SAMPLE_POLICY, 'Đầu Bếp', 'Bếp Chính Trung'), true);
  assert.equal(isPolicyPositionMatched(SAMPLE_POLICY, 'Bán Hàng', 'Nhân Viên'), true);
  assert.equal(isPolicyPositionMatched(SAMPLE_POLICY, 'Bán Hàng', 'Cửa Hàng Trưởng'), true);
  assert.equal(isPolicyPositionMatched(SAMPLE_POLICY, 'Coffee Shop', 'Nhân Viên'), true);
  assert.equal(isPolicyPositionMatched(SAMPLE_POLICY, 'Coffee Shop', 'Cửa Hàng Trưởng'), true);
  assert.equal(isPolicyPositionMatched(SAMPLE_POLICY, 'Dinh Dưỡng Viên', 'DDV I'), true);
  assert.equal(isPolicyPositionMatched(SAMPLE_POLICY, 'Giám Sát Bếp', 'GS II'), true);

  assert.equal(isPolicyPositionMatched(SAMPLE_POLICY, 'Quản Lý & Điều Hành', 'Giám đốc'), false);
  assert.equal(isPolicyPositionMatched(SAMPLE_POLICY, 'Đầu Bếp', 'Phó Bếp Trưởng'), false);
});

test('evaluateReferralEligibility cảnh báo bộ phận Tuyển dụng, vị trí ngoài danh mục, ngày ngoài 2026 và lý do loại trừ', () => {
  const valid = evaluateReferralEligibility({
    phongNguoiGioiThieu: 'SJ TECH',
    congViec: 'Đầu Bếp',
    chucVu: 'Bếp Chính Hàn',
    ngayVaoLam: '2026-06-15',
    policy: SAMPLE_POLICY,
  });
  assert.equal(valid.eligible, true);
  assert.equal(valid.warnings.length, 0);

  const recDept = evaluateReferralEligibility({
    phongNguoiGioiThieu: 'Phòng Tuyển dụng',
    congViec: 'Bếp Phụ',
    chucVu: 'Bếp Phụ',
    ngayVaoLam: '2026-06-15',
    policy: SAMPLE_POLICY,
  });
  assert.equal(recDept.eligible, false);
  assert.ok(recDept.warnings.some((w) => w.includes('Tuyển dụng')));

  const badPosAndDate = evaluateReferralEligibility({
    phongNguoiGioiThieu: 'OPTRONTEC VINA',
    congViec: 'Quản Lý & Điều Hành',
    chucVu: 'Giám đốc',
    ngayVaoLam: '2025-12-20',
    lyDoKhongApDung: 'Sa thải',
    policy: SAMPLE_POLICY,
  });
  assert.equal(badPosAndDate.eligible, false);
  assert.equal(badPosAndDate.warnings.length, 3);
});

test('matchBestEffectivePolicy ưu tiên chính sách có viTriApDung khớp Công việc & Chức vụ', () => {
  const otherPolicy: RecruitmentPolicyItem = {
    ...SAMPLE_POLICY,
    id: 'CS_OTHER',
    maChinhSach: 'CS-OTHER',
    tenChinhSach: 'Chính sách khác',
    viTriApDung: ['Quản Lý & Điều Hành::Trưởng phòng'],
  };
  const matched = matchBestEffectivePolicy(
    [otherPolicy, SAMPLE_POLICY],
    'thuong_gioi_thieu',
    { congViec: 'Coffee Shop', chucVu: 'Cửa Hàng Trưởng', phong: 'AEON' }
  );
  assert.equal(matched?.id, 'CS_GT_01');
});

test('Hỗ trợ nhà trọ: phân tách đúng CS-NT-01 (500k) và CS-NT-02 (1tr) theo khuVucBepApDung', () => {
  const nt500: RecruitmentPolicyItem = {
    id: 'CS_NT_01',
    maChinhSach: 'CS-NT-01',
    tenChinhSach: 'Hỗ trợ nhà trọ chuẩn 500k',
    loaiChinhSach: 'ho_tro_nha_tro',
    doiTuong: '7 nhóm vị trí',
    viTriApDung: [...STANDARD_REFERRAL_POSITION_KEYS],
    khuVucBepApDung: [],
    mucHoTroThangMacDinh: 500000,
    chinhSachHoTro: '500,000 VNĐ/tháng × 12 tháng',
    thoiHan: '12 tháng',
    thoiGianApDung: '01/01/2026 – 31/12/2026',
    trangThai: 'dang_ap_dung',
  };
  const nt1000: RecruitmentPolicyItem = {
    ...nt500,
    id: 'CS_NT_02',
    maChinhSach: 'CS-NT-02',
    tenChinhSach: 'Hỗ trợ nhà trọ ưu tiên 1tr',
    khuVucBepApDung: ['FPT DUYTAN', 'FPT TOWER'],
    mucHoTroThangMacDinh: 1000000,
    chinhSachHoTro: '1,000,000 VNĐ/tháng × 12 tháng',
  };

  const matchFpt = matchBestEffectivePolicy([nt500, nt1000], 'ho_tro_nha_tro', {
    phong: 'FPT DUYTAN',
    congViec: 'Bếp Phụ',
    chucVu: 'Bếp Phụ',
  });
  assert.equal(matchFpt?.id, 'CS_NT_02');

  const matchOther = matchBestEffectivePolicy([nt500, nt1000], 'ho_tro_nha_tro', {
    phong: 'SJ TECH',
    congViec: 'Bếp Phụ',
    chucVu: 'Bếp Phụ',
  });
  assert.equal(matchOther?.id, 'CS_NT_01');
});

test('evaluateHousingEligibility kiểm tra >= 30km, thuê trọ, ngày 2026 và lý do loại trừ', () => {
  const ok = evaluateHousingEligibility({
    phong: 'FPT TOWER',
    congViec: 'Đầu Bếp',
    chucVu: 'Bếp Chính',
    ngayVaoLam: '2026-04-10',
    khoangCachKm: 35,
    dangThueTro: true,
  });
  assert.equal(ok.eligible, true);

  const invalid = evaluateHousingEligibility({
    phong: 'FPT TOWER',
    congViec: 'Đầu Bếp',
    chucVu: 'Bếp Chính',
    ngayVaoLam: '2026-04-10',
    khoangCachKm: 18,
    dangThueTro: false,
    lyDoKhongApDung: 'Số công dưới 15 công/tháng',
  });
  assert.equal(invalid.eligible, false);
  assert.equal(invalid.warnings.length, 3);
});

test('evaluateRehireEligibility kiểm tra 7 vị trí, ngày quay lại 2026, tự ý nghỉ/vi phạm báo trước và lý do loại trừ', () => {
  const ok = evaluateRehireEligibility({
    congViec: 'Coffee Shop',
    chucVu: 'Nhân Viên',
    ngayQuayLai: '2026-05-01',
    lyDoNghiCu: 'Việc gia đình, hết hợp đồng',
  });
  assert.equal(ok.eligible, true);

  const bad = evaluateRehireEligibility({
    congViec: 'Quản Lý & Điều Hành',
    chucVu: 'Trưởng phòng',
    ngayQuayLai: '2025-11-01',
    lyDoNghiCu: 'Tự ý nghỉ việc và vi phạm thời gian báo trước',
    lyDoKhongApDung: 'Sa thải',
  });
  assert.equal(bad.eligible, false);
  assert.equal(bad.warnings.length, 5);
});

test('calculatePolicyPayoutSchedule tính mốc 30/60 ngày chốt đến ngày 25 và chi trả ngày 05 tháng sau', () => {
  // 2026-01-10 + 30 ngày = 2026-02-09 (<= 25/02) -> Chốt 25/02/2026 -> Chi trả 05/03/2026
  const s1 = calculatePolicyPayoutSchedule('2026-01-10', 30);
  assert.equal(s1.milestoneDate, '2026-02-09');
  assert.equal(s1.cutoffDate, '2026-02-25');
  assert.equal(s1.payoutDate, '2026-03-05');

  // 2026-01-28 + 30 ngày = 2026-02-27 (> 25/02) -> Chốt 25/03/2026 -> Chi trả 05/04/2026
  const s2 = calculatePolicyPayoutSchedule('2026-01-28', 30);
  assert.equal(s2.milestoneDate, '2026-02-27');
  assert.equal(s2.cutoffDate, '2026-03-25');
  assert.equal(s2.payoutDate, '2026-04-05');

  // Chuyển năm: 2026-11-15 + 30 ngày = 2026-12-15 (<= 25/12) -> Chốt 25/12/2026 -> Chi trả 05/01/2027
  const s3 = calculatePolicyPayoutSchedule('2026-11-15', 30);
  assert.equal(s3.cutoffDate, '2026-12-25');
  assert.equal(s3.payoutDate, '2027-01-05');
});

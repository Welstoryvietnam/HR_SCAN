import test from 'node:test';
import assert from 'node:assert/strict';
import {
  syncOnboardingEmployeesToBenefits,
  type BenefitsStoreShape,
} from '../backend/benefitsSync.js';
import type { RecruitmentPolicyItem } from '../src/types.js';

const SAMPLE_POLICIES: RecruitmentPolicyItem[] = [
  {
    id: 'CS_GT_01',
    maChinhSach: 'CS-GT-01',
    tenChinhSach: 'Chính sách thưởng giới thiệu nhân viên mới',
    loaiChinhSach: 'thuong_gioi_thieu',
    doiTuong: 'Vị trí Bếp phụ, Phục vụ, Tạp vụ',
    chinhSachHoTro: '500,000 đ / người',
    thoiHan: 'Đủ 30 ngày công',
    thoiGianApDung: '2026',
    trangThai: 'dang_ap_dung',
  },
  {
    id: 'CS_GT_02',
    maChinhSach: 'CS-GT-02',
    tenChinhSach: 'Chính sách thưởng nóng vị trí Trọng yếu / Khó tuyển',
    loaiChinhSach: 'thuong_gioi_thieu',
    doiTuong: 'Bếp trưởng, Giám sát bếp, DDV, Quản lý điểm',
    chinhSachHoTro: '1,500,000 đ / vị trí',
    thoiHan: 'Tối thiểu 60 ngày',
    thoiGianApDung: '2026',
    trangThai: 'dang_ap_dung',
  },
  {
    id: 'CS_GT_EXPIRED',
    maChinhSach: 'CS-GT-OLD',
    tenChinhSach: 'Chính sách cũ hết hiệu lực cho Bếp Yên Phong',
    loaiChinhSach: 'thuong_gioi_thieu',
    doiTuong: 'Bếp Yên Phong - Bếp phụ',
    chinhSachHoTro: '2,000,000 đ',
    thoiHan: '30 ngày',
    thoiGianApDung: '2025',
    trangThai: 'het_hieu_luc',
  },
  {
    id: 'CS_GT_YP',
    maChinhSach: 'CS-GT-YP',
    tenChinhSach: 'Chính sách đặc thù Bếp Yên Phong',
    loaiChinhSach: 'thuong_gioi_thieu',
    doiTuong: 'Áp dụng riêng cho Bếp Yên Phong',
    chinhSachHoTro: '1,000,000 đ / người',
    thoiHan: '30 ngày',
    thoiGianApDung: '2026',
    trangThai: 'dang_ap_dung',
  },
  {
    id: 'CS_QL_01',
    maChinhSach: 'CS-QL-01',
    tenChinhSach: 'Chính sách thu hút người cũ quay lại',
    loaiChinhSach: 'nguoi_cu_quay_lai',
    doiTuong: 'Cựu nhân viên',
    chinhSachHoTro: '800,000 đ',
    thoiHan: '01 tháng',
    thoiGianApDung: '2026',
    trangThai: 'dang_ap_dung',
  },
  {
    id: 'CS_NT_01',
    maChinhSach: 'CS-NT-01',
    tenChinhSach: 'Chính sách hỗ trợ nhà trọ',
    loaiChinhSach: 'ho_tro_nha_tro',
    doiTuong: 'Nhân viên ngoại tỉnh',
    chinhSachHoTro: '500,000 đ/tháng',
    thoiHan: '03 tháng',
    thoiGianApDung: '2026',
    trangThai: 'dang_ap_dung',
  },
];

function createEmptyStore(): BenefitsStoreShape {
  return {
    danh_muc_chinh_sach: [...SAMPLE_POLICIES],
    thuong_gioi_thieu: [],
    nguoi_cu_quay_lai: [],
    ho_tro_nha_tro: [],
  };
}

test('rejects mutually exclusive referral + rehire selection on the same employee', () => {
  const store = createEmptyStore();
  const res = syncOnboardingEmployeesToBenefits(
    store,
    [
      {
        id: 'emp_1',
        hoVaTen: 'NGUYEN VAN A',
        soCCCD: '001099000001',
        chinhSachTuyenDung: {
          thuongGioiThieu: true,
          referralInfo: {
            maNVNguoiGioiThieu: '2006013886',
            tenNguoiGioiThieu: 'Nguyễn Công Sơn',
            phongNguoiGioiThieu: 'Tuyển Dụng',
            ngayGioiThieu: '2026-12-02',
          },
          nguoiCuQuayLai: true,
          rehireInfo: {
            maNVCu: '1905082730',
            bepDaLamViec: 'Bếp Bắc Ninh',
            ngayNghiViec: '2025-10-01',
          },
          hoTroNhaTro: false,
        },
      },
    ],
    'HR Test'
  );

  assert.equal(res.referralsSynced, 0);
  assert.equal(res.rehiresSynced, 0);
  assert.equal(res.errors.length, 1);
  assert.equal(store.thuong_gioi_thieu.length, 0);
});

test('enforces 1 new employee = 1 referrer AND allows 1 referrer to refer multiple new employees', () => {
  const store = createEmptyStore();

  // Referrer 2006013886 refers 2 distinct new employees (different CCCDs)
  const res1 = syncOnboardingEmployeesToBenefits(
    store,
    [
      {
        id: 'emp_1',
        hoVaTen: 'NGUYEN VAN MOT',
        soCCCD: '001099000111',
        phong: 'Bếp Bắc Ninh',
        congViecDuKien: 'Bếp Phụ',
        chucVu: 'Bếp Phụ',
        ngayVaoLam: '2026-12-01',
        chinhSachTuyenDung: {
          thuongGioiThieu: true,
          referralInfo: {
            maNVNguoiGioiThieu: '2006013886',
            tenNguoiGioiThieu: 'Nguyễn Công Sơn',
            phongNguoiGioiThieu: 'Tuyển Dụng',
            ngayGioiThieu: '2026-11-28',
          },
          nguoiCuQuayLai: false,
          hoTroNhaTro: false,
        },
      },
      {
        id: 'emp_2',
        hoVaTen: 'NGUYEN VAN HAI',
        soCCCD: '001099000222',
        phong: 'Bếp Bắc Ninh',
        congViecDuKien: 'Đầu Bếp',
        chucVu: 'Bếp Trưởng',
        ngayVaoLam: '2026-12-01',
        chinhSachTuyenDung: {
          thuongGioiThieu: true,
          referralInfo: {
            maNVNguoiGioiThieu: '2006013886',
            tenNguoiGioiThieu: 'Nguyễn Công Sơn',
            phongNguoiGioiThieu: 'Tuyển Dụng',
            ngayGioiThieu: '2026-11-29',
          },
          nguoiCuQuayLai: false,
          hoTroNhaTro: false,
        },
      },
    ],
    'HR Test'
  );

  assert.equal(res1.referralsSynced, 2);
  assert.equal(store.thuong_gioi_thieu.length, 2);

  // Verify smart active policy matching: Bếp Phụ -> CS-GT-01 (500k), Bếp Trưởng -> CS-GT-02 (1.5M)
  const rec1 = store.thuong_gioi_thieu.find((r) => r.soCCCD === '001099000111')!;
  const rec2 = store.thuong_gioi_thieu.find((r) => r.soCCCD === '001099000222')!;
  assert.equal(rec1.maChinhSach, 'CS-GT-01');
  assert.equal(rec1.mucThuong, 500000);
  assert.equal(rec2.maChinhSach, 'CS-GT-02');
  assert.equal(rec2.mucThuong, 1500000);

  // Re-syncing the same CCCD updates in place (never creates a 2nd referrer for the same new employee)
  syncOnboardingEmployeesToBenefits(
    store,
    [
      {
        id: 'emp_1_resync',
        hoVaTen: 'NGUYEN VAN MOT',
        soCCCD: '001099000111',
        phong: 'Bếp Yên Phong',
        congViecDuKien: 'Bếp Phụ',
        chucVu: 'Bếp Phụ',
        ngayVaoLam: '2026-12-01',
        chinhSachTuyenDung: {
          thuongGioiThieu: true,
          referralInfo: {
            maNVNguoiGioiThieu: '2012144601',
            tenNguoiGioiThieu: 'Nguyễn Văn Dựng',
            phongNguoiGioiThieu: 'Tuyển Dụng',
            ngayGioiThieu: '2026-12-01',
          },
          nguoiCuQuayLai: false,
          hoTroNhaTro: false,
        },
      },
    ],
    'HR Test'
  );

  assert.equal(store.thuong_gioi_thieu.length, 2);
  const updatedRec1 = store.thuong_gioi_thieu.find((r) => r.soCCCD === '001099000111')!;
  assert.equal(updatedRec1.maNVNguoiGioiThieu, '2012144601');
  // Matches active site-specific policy CS-GT-YP and ignores expired CS-GT-OLD
  assert.equal(updatedRec1.maChinhSach, 'CS-GT-YP');
});

test('syncs rehire + housing support together and attaches active policies', () => {
  const store = createEmptyStore();
  const res = syncOnboardingEmployeesToBenefits(
    store,
    [
      {
        id: 'emp_rehire_1',
        hoVaTen: 'TRAN THI QUAY LAI',
        soCCCD: '001099000333',
        phong: 'Bếp Thái Nguyên',
        congViecDuKien: 'Đầu Bếp',
        chucVu: 'Bếp Chính',
        ngayVaoLam: '2026-12-05',
        queQuan: 'Nghệ An',
        diaChiTamTru: 'Khu trọ Phổ Yên',
        chinhSachTuyenDung: {
          thuongGioiThieu: false,
          nguoiCuQuayLai: true,
          rehireInfo: {
            maNVCu: '1905089999',
            bepDaLamViec: 'Bếp Bắc Ninh',
            ngayNghiViec: '2025-08-15',
          },
          hoTroNhaTro: true,
        },
      },
    ],
    'HR Test'
  );

  assert.equal(res.rehiresSynced, 1);
  assert.equal(res.housingSynced, 1);
  assert.equal(store.nguoi_cu_quay_lai[0].maNVCu, '1905089999');
  assert.equal(store.nguoi_cu_quay_lai[0].phongCu, 'Bếp Bắc Ninh');
  assert.equal(store.nguoi_cu_quay_lai[0].ngayNghiViecCu, '2025-08-15');
  assert.equal(store.nguoi_cu_quay_lai[0].maChinhSach, 'CS-QL-01');
  assert.equal(store.ho_tro_nha_tro[0].maChinhSach, 'CS-NT-01');
  assert.equal(store.ho_tro_nha_tro[0].diaChiNhaTro, 'Khu trọ Phổ Yên');
});

import type {
  EmployeeRecruitmentPolicies,
  HousingSupportRecord,
  RecruitmentPolicyItem,
  ReferralBonusRecord,
  RehireEmployeeRecord,
} from '../src/types.js';
import {
  addDaysToIsoDate,
  matchBestEffectivePolicy,
  parseDefaultAmountFromPolicy,
  parseEligibilityDaysFromPolicy,
} from '../src/utils/recruitmentPolicyMatcher.js';

export interface BenefitsStoreShape {
  danh_muc_chinh_sach: RecruitmentPolicyItem[];
  thuong_gioi_thieu: ReferralBonusRecord[];
  nguoi_cu_quay_lai: RehireEmployeeRecord[];
  ho_tro_nha_tro: HousingSupportRecord[];
}

export interface OnboardingSyncEmployee {
  id?: string;
  hoVaTen?: string;
  hoTen?: string;
  soCCCD?: string;
  soDienThoai?: string;
  khoi?: string;
  ban?: string;
  phong?: string;
  congViecDuKien?: string;
  congViec?: string;
  chucVu?: string;
  ngayVaoLam?: string;
  queQuan?: string;
  diaChiTamTru?: string;
  diaChiThuongTru?: string;
  chinhSachTuyenDung?: EmployeeRecruitmentPolicies;
}

export interface OnboardingSyncResult {
  referralsSynced: number;
  rehiresSynced: number;
  housingSynced: number;
  errors: string[];
}

function normKey(v?: string): string {
  return String(v || '').trim().toLowerCase();
}

export function syncOnboardingEmployeesToBenefits(
  store: BenefitsStoreShape,
  employees: OnboardingSyncEmployee[],
  createdBy: string
): OnboardingSyncResult {
  const now = new Date().toISOString();
  const today = now.split('T')[0];
  let referralsSynced = 0;
  let rehiresSynced = 0;
  let housingSynced = 0;
  const errors: string[] = [];

  for (const emp of employees || []) {
    const pol = emp.chinhSachTuyenDung;
    if (!pol) continue;

    const fullName = String(emp.hoVaTen || emp.hoTen || '').trim();
    const cccd = String(emp.soCCCD || '').trim();
    const phone = String(emp.soDienThoai || '').trim();
    const khoi = String(emp.khoi || '').trim();
    const ban = String(emp.ban || '').trim();
    const phong = String(emp.phong || '').trim();
    const congViec = String(emp.congViecDuKien || emp.congViec || '').trim();
    const chucVu = String(emp.chucVu || '').trim();
    const ngayVaoLam = String(emp.ngayVaoLam || today).trim();

    // Ràng buộc loại trừ lẫn nhau
    if (pol.thuongGioiThieu && pol.nguoiCuQuayLai) {
      errors.push(
        `Nhân viên ${fullName || cccd}: không thể đồng thời hưởng Thưởng giới thiệu và Thưởng người cũ quay lại.`
      );
      continue;
    }

    const matchCtx = { chucVu, congViec, phong, ban, khoi };

    // 1. Thưởng người được giới thiệu (1 NV mới = tối đa 1 người giới thiệu; 1 người có thể giới thiệu nhiều NV mới)
    if (pol.thuongGioiThieu && pol.referralInfo) {
      const ref = pol.referralInfo;
      const matchedPolicy = matchBestEffectivePolicy(
        store.danh_muc_chinh_sach,
        'thuong_gioi_thieu',
        matchCtx,
        ref.chinhSachId
      );
      const eligDays = parseEligibilityDaysFromPolicy(matchedPolicy, 30);
      const defaultAmount = parseDefaultAmountFromPolicy(matchedPolicy, 500000);
      const ngayDuDieuKien = addDaysToIsoDate(ngayVaoLam, eligDays);
      const kyChiTra = ngayDuDieuKien ? ngayDuDieuKien.slice(0, 7) : today.slice(0, 7);

      // Tìm theo CCCD hoặc sourceRecordId để đảm bảo 01 nhân viên mới chỉ có 01 người giới thiệu
      const existingIdx = store.thuong_gioi_thieu.findIndex(
        (item) =>
          (cccd && normKey(item.soCCCD) === normKey(cccd)) ||
          (emp.id && item.sourceRecordId && item.sourceRecordId === emp.id)
      );

      const record: ReferralBonusRecord = {
        id:
          existingIdx >= 0
            ? store.thuong_gioi_thieu[existingIdx].id
            : `thuong_gioi_thieu_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        maNVNguoiGioiThieu: ref.maNVNguoiGioiThieu.trim(),
        tenNguoiGioiThieu: ref.tenNguoiGioiThieu.trim(),
        phongNguoiGioiThieu: ref.phongNguoiGioiThieu.trim(),
        sdtNguoiGioiThieu: existingIdx >= 0 ? store.thuong_gioi_thieu[existingIdx].sdtNguoiGioiThieu : '',
        ngayGioiThieu: ref.ngayGioiThieu || today,
        hoVaTenUngVien: fullName,
        soCCCD: cccd,
        soDienThoai: phone,
        khoi,
        ban,
        phong,
        congViec,
        chucVu,
        ngayVaoLam,
        ngayDuDieuKien,
        mucThuong:
          existingIdx >= 0 && store.thuong_gioi_thieu[existingIdx].mucThuong > 0
            ? store.thuong_gioi_thieu[existingIdx].mucThuong
            : defaultAmount,
        kyChiTra,
        trangThai: existingIdx >= 0 ? store.thuong_gioi_thieu[existingIdx].trangThai : 'cho_duyet',
        ghiChu:
          existingIdx >= 0 && store.thuong_gioi_thieu[existingIdx].ghiChu
            ? store.thuong_gioi_thieu[existingIdx].ghiChu
            : `Chuyển tự động từ SOP Bước 2 (Ngày GT: ${ref.ngayGioiThieu || today})`,
        nguoiTao: existingIdx >= 0 ? store.thuong_gioi_thieu[existingIdx].nguoiTao : createdBy,
        capNhatLuc: now,
        chinhSachId: matchedPolicy?.id,
        maChinhSach: matchedPolicy?.maChinhSach,
        tenChinhSach: matchedPolicy?.tenChinhSach,
        chinhSachHoTroSnapshot: matchedPolicy?.chinhSachHoTro,
        thoiHanSnapshot: matchedPolicy?.thoiHan,
        sourceRecordId: emp.id,
      };

      if (existingIdx >= 0) {
        store.thuong_gioi_thieu[existingIdx] = record;
      } else {
        store.thuong_gioi_thieu.unshift(record);
      }
      referralsSynced++;
    }

    // 2. Thưởng người cũ quay lại
    if (pol.nguoiCuQuayLai && pol.rehireInfo) {
      const reh = pol.rehireInfo;
      const matchedPolicy = matchBestEffectivePolicy(
        store.danh_muc_chinh_sach,
        'nguoi_cu_quay_lai',
        matchCtx,
        reh.chinhSachId
      );
      const defaultAmount = parseDefaultAmountFromPolicy(matchedPolicy, 500000);

      const existingIdx = store.nguoi_cu_quay_lai.findIndex(
        (item) =>
          (cccd && normKey(item.soCCCD) === normKey(cccd)) ||
          (emp.id && item.sourceRecordId && item.sourceRecordId === emp.id)
      );

      const record: RehireEmployeeRecord = {
        id:
          existingIdx >= 0
            ? store.nguoi_cu_quay_lai[existingIdx].id
            : `nguoi_cu_quay_lai_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        maNVCu: reh.maNVCu.trim(),
        hoVaTen: fullName,
        soCCCD: cccd,
        soDienThoai: phone,
        khoi,
        ban,
        phongCu: reh.bepDaLamViec.trim(),
        ngayNghiViecCu: reh.ngayNghiViec,
        lyDoNghiCu: existingIdx >= 0 ? store.nguoi_cu_quay_lai[existingIdx].lyDoNghiCu : '',
        phongMoi: phong,
        congViec,
        chucVu,
        ngayQuayLai: ngayVaoLam,
        mucHoTro:
          existingIdx >= 0 && store.nguoi_cu_quay_lai[existingIdx].mucHoTro > 0
            ? store.nguoi_cu_quay_lai[existingIdx].mucHoTro
            : defaultAmount,
        danhGiaTruocDay:
          existingIdx >= 0 ? store.nguoi_cu_quay_lai[existingIdx].danhGiaTruocDay : 'tot',
        trangThai: existingIdx >= 0 ? store.nguoi_cu_quay_lai[existingIdx].trangThai : 'cho_duyet',
        ghiChu:
          existingIdx >= 0 && store.nguoi_cu_quay_lai[existingIdx].ghiChu
            ? store.nguoi_cu_quay_lai[existingIdx].ghiChu
            : 'Chuyển tự động từ SOP Bước 2',
        nguoiTao: existingIdx >= 0 ? store.nguoi_cu_quay_lai[existingIdx].nguoiTao : createdBy,
        capNhatLuc: now,
        chinhSachId: matchedPolicy?.id,
        maChinhSach: matchedPolicy?.maChinhSach,
        tenChinhSach: matchedPolicy?.tenChinhSach,
        chinhSachHoTroSnapshot: matchedPolicy?.chinhSachHoTro,
        thoiHanSnapshot: matchedPolicy?.thoiHan,
        sourceRecordId: emp.id,
      };

      if (existingIdx >= 0) {
        store.nguoi_cu_quay_lai[existingIdx] = record;
      } else {
        store.nguoi_cu_quay_lai.unshift(record);
      }
      rehiresSynced++;
    }

    // 3. Hỗ trợ nhà trọ
    if (pol.hoTroNhaTro) {
      const matchedPolicy = matchBestEffectivePolicy(
        store.danh_muc_chinh_sach,
        'ho_tro_nha_tro',
        matchCtx,
        pol.housingPolicyId
      );
      const mucHoTroThang = parseDefaultAmountFromPolicy(matchedPolicy, 500000);
      const soThangHoTro = 3;
      const denNgay = addDaysToIsoDate(ngayVaoLam, soThangHoTro * 30);

      const existingIdx = store.ho_tro_nha_tro.findIndex(
        (item) =>
          (cccd && normKey(item.soCCCD) === normKey(cccd)) ||
          (emp.id && item.sourceRecordId && item.sourceRecordId === emp.id)
      );

      const record: HousingSupportRecord = {
        id:
          existingIdx >= 0
            ? store.ho_tro_nha_tro[existingIdx].id
            : `ho_tro_nha_tro_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        maNV: existingIdx >= 0 ? store.ho_tro_nha_tro[existingIdx].maNV : '',
        hoVaTen: fullName,
        soCCCD: cccd,
        soDienThoai: phone,
        khoi,
        ban,
        phong,
        congViec,
        chucVu,
        ngayVaoLam,
        queQuan: String(emp.queQuan || '').trim(),
        diaChiNhaTro: String(emp.diaChiTamTru || emp.diaChiThuongTru || '').trim(),
        loaiHoTro: existingIdx >= 0 ? store.ho_tro_nha_tro[existingIdx].loaiHoTro : 'tien_mat',
        mucHoTroThang:
          existingIdx >= 0 && store.ho_tro_nha_tro[existingIdx].mucHoTroThang > 0
            ? store.ho_tro_nha_tro[existingIdx].mucHoTroThang
            : mucHoTroThang,
        soThangHoTro:
          existingIdx >= 0 && store.ho_tro_nha_tro[existingIdx].soThangHoTro > 0
            ? store.ho_tro_nha_tro[existingIdx].soThangHoTro
            : soThangHoTro,
        tongHoTro:
          existingIdx >= 0 && store.ho_tro_nha_tro[existingIdx].tongHoTro > 0
            ? store.ho_tro_nha_tro[existingIdx].tongHoTro
            : mucHoTroThang * soThangHoTro,
        tuNgay: ngayVaoLam,
        denNgay,
        trangThai: existingIdx >= 0 ? store.ho_tro_nha_tro[existingIdx].trangThai : 'cho_duyet',
        ghiChu:
          existingIdx >= 0 && store.ho_tro_nha_tro[existingIdx].ghiChu
            ? store.ho_tro_nha_tro[existingIdx].ghiChu
            : 'Chuyển tự động từ SOP Bước 2',
        nguoiTao: existingIdx >= 0 ? store.ho_tro_nha_tro[existingIdx].nguoiTao : createdBy,
        capNhatLuc: now,
        chinhSachId: matchedPolicy?.id,
        maChinhSach: matchedPolicy?.maChinhSach,
        tenChinhSach: matchedPolicy?.tenChinhSach,
        chinhSachHoTroSnapshot: matchedPolicy?.chinhSachHoTro,
        thoiHanSnapshot: matchedPolicy?.thoiHan,
        sourceRecordId: emp.id,
      };

      if (existingIdx >= 0) {
        store.ho_tro_nha_tro[existingIdx] = record;
      } else {
        store.ho_tro_nha_tro.unshift(record);
      }
      housingSynced++;
    }
  }

  return { referralsSynced, rehiresSynced, housingSynced, errors };
}

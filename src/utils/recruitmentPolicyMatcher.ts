import type { RecruitmentPolicyItem } from '../types';

export type BenefitPolicyCategory = 'thuong_gioi_thieu' | 'nguoi_cu_quay_lai' | 'ho_tro_nha_tro';

export interface PolicyMatchContext {
  chucVu?: string;
  congViec?: string;
  phong?: string;
  ban?: string;
  khoi?: string;
}

function normalizeVi(text?: string): string {
  return String(text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

const KEY_POSITION_KEYWORDS = [
  'bep truong',
  'pho bep truong',
  'giam sat',
  'gs ii',
  'gs iii',
  'gs iv',
  'ddv',
  'dinh duong',
  'quan ly diem',
  'truong dia diem',
  'cua hang truong',
];

export function getActivePoliciesByCategory(
  policies: RecruitmentPolicyItem[],
  category: BenefitPolicyCategory
): RecruitmentPolicyItem[] {
  return (policies || []).filter(
    (p) => p.loaiChinhSach === category && p.trangThai === 'dang_ap_dung'
  );
}

/**
 * Tự động chọn chính sách ĐANG CÓ HIỆU LỰC phù hợp nhất theo:
 * Phòng (ưu tiên cao nhất) -> Chức vụ -> Công việc -> Nhóm vị trí trọng yếu/khó tuyển -> Mặc định.
 */
export function matchBestEffectivePolicy(
  policies: RecruitmentPolicyItem[],
  category: BenefitPolicyCategory,
  context: PolicyMatchContext,
  explicitPolicyId?: string
): RecruitmentPolicyItem | undefined {
  const activeList = getActivePoliciesByCategory(policies, category);
  if (activeList.length === 0) return undefined;

  if (explicitPolicyId) {
    const explicit = activeList.find((p) => p.id === explicitPolicyId);
    if (explicit) return explicit;
  }

  const normPhong = normalizeVi(context.phong);
  const normChucVu = normalizeVi(context.chucVu);
  const normCongViec = normalizeVi(context.congViec);
  const isKeyPosition = KEY_POSITION_KEYWORDS.some(
    (kw) => normChucVu.includes(kw) || normCongViec.includes(kw)
  );

  let bestPolicy = activeList[0];
  let bestScore = -1;

  for (const policy of activeList) {
    const haystack = normalizeVi(
      `${policy.maChinhSach} ${policy.tenChinhSach} ${policy.doiTuong} ${policy.dieuKienChiTiet || ''} ${policy.ghiChu || ''}`
    );

    let score = 0;

    // Ưu tiên cao nhất: khớp đúng Phòng / Địa điểm cụ thể
    if (normPhong && normPhong.length >= 2 && haystack.includes(normPhong)) {
      score += 60;
    }

    // Ưu tiên tiếp theo: khớp Chức vụ
    if (normChucVu && normChucVu.length >= 2 && haystack.includes(normChucVu)) {
      score += 30;
    }

    // Ưu tiên tiếp theo: khớp Công việc (tránh cộng trùng nếu công việc giống hệt chức vụ)
    if (
      normCongViec &&
      normCongViec.length >= 2 &&
      normCongViec !== normChucVu &&
      haystack.includes(normCongViec)
    ) {
      score += 20;
    }

    // Quy tắc thưởng giới thiệu vị trí trọng yếu / khó tuyển
    if (category === 'thuong_gioi_thieu') {
      const isKeyPolicy =
        haystack.includes('trong yeu') ||
        haystack.includes('kho tuyen') ||
        normalizeVi(policy.maChinhSach) === 'cs-gt-02';
      if (isKeyPosition && isKeyPolicy) {
        score += 40;
      } else if (!isKeyPosition && !isKeyPolicy) {
        score += 10;
      }
    }

    if (score > bestScore) {
      bestScore = score;
      bestPolicy = policy;
    }
  }

  return bestPolicy;
}

/**
 * Trích xuất mức thưởng/hỗ trợ VND mặc định từ chuỗi mô tả chính sách (VD: "500,000 đ – 1,000,000 đ" -> 500000).
 */
export function parseDefaultAmountFromPolicy(policy?: RecruitmentPolicyItem, fallback = 500000): number {
  if (!policy?.chinhSachHoTro) return fallback;
  const match = policy.chinhSachHoTro.match(/(\d{1,3}(?:[.,]\d{3})+)/);
  if (!match) return fallback;
  const numeric = parseInt(match[1].replace(/[.,]/g, ''), 10);
  return Number.isFinite(numeric) && numeric > 0 ? numeric : fallback;
}

/**
 * Trích xuất số ngày đủ điều kiện từ trường thoiHan (VD: "60 ngày" -> 60, "30 ngày" / "01 tháng" -> 30).
 */
export function parseEligibilityDaysFromPolicy(policy?: RecruitmentPolicyItem, fallbackDays = 30): number {
  if (!policy?.thoiHan) return fallbackDays;
  const dayMatch = policy.thoiHan.match(/(\d+)\s*ng[àa]y/i);
  if (dayMatch) {
    const days = parseInt(dayMatch[1], 10);
    if (Number.isFinite(days) && days > 0) return days;
  }
  const monthMatch = policy.thoiHan.match(/(\d+)\s*th[áa]ng/i);
  if (monthMatch) {
    const months = parseInt(monthMatch[1], 10);
    if (Number.isFinite(months) && months > 0) return months * 30;
  }
  return fallbackDays;
}

export function addDaysToIsoDate(dateStr?: string, days = 30): string {
  const base = dateStr && /^\d{4}-\d{2}-\d{2}$/.test(dateStr) ? new Date(`${dateStr}T00:00:00`) : new Date();
  if (Number.isNaN(base.getTime())) return '';
  base.setDate(base.getDate() + days);
  return base.toISOString().split('T')[0];
}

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

export const STANDARD_REFERRAL_POSITION_KEYS: string[] = [
  'Bếp Phụ::Bếp Phụ',
  'Đầu Bếp::Bếp Chính',
  'Đầu Bếp::Bếp Chính Hàn',
  'Đầu Bếp::Bếp Chính Trung',
  'Bán Hàng::Nhân Viên',
  'Bán Hàng::Cửa Hàng Trưởng',
  'Coffee Shop::Nhân Viên',
  'Coffee Shop::Cửa Hàng Trưởng',
  'Dinh Dưỡng Viên::DDV I',
  'Dinh Dưỡng Viên::DDV II',
  'Dinh Dưỡng Viên::DDV III',
  'Dinh Dưỡng Viên::DDV IV',
  'Giám Sát Bếp::GS II',
  'Giám Sát Bếp::GS III',
  'Giám Sát Bếp::GS IV',
];

export function makePositionKey(congViec: string, chucVu: string): string {
  return `${(congViec || '').trim()}::${(chucVu || '').trim()}`;
}

export function parsePositionKey(key: string): { congViec: string; chucVu: string } {
  const idx = key.indexOf('::');
  if (idx === -1) return { congViec: key.trim(), chucVu: '' };
  return {
    congViec: key.slice(0, idx).trim(),
    chucVu: key.slice(idx + 2).trim(),
  };
}

export function isPolicyPositionMatched(
  policy: RecruitmentPolicyItem | undefined,
  congViec?: string,
  chucVu?: string
): boolean {
  const list = policy?.viTriApDung;
  if (!list || list.length === 0) return true;
  const normJob = normalizeVi(congViec);
  const normPos = normalizeVi(chucVu);
  if (!normJob && !normPos) return true;

  return list.some((item) => {
    const parsed = parsePositionKey(item);
    const pJob = normalizeVi(parsed.congViec);
    const pPos = normalizeVi(parsed.chucVu);
    if (pJob && pPos) {
      if (normJob && normPos) return normJob === pJob && normPos === pPos;
      if (normPos) return normPos === pPos;
      return normJob === pJob;
    }
    return (pJob && normJob === pJob) || (pJob && normPos === pJob);
  });
}

export function evaluateReferralEligibility(params: {
  phongNguoiGioiThieu?: string;
  congViec?: string;
  chucVu?: string;
  ngayVaoLam?: string;
  lyDoKhongApDung?: string;
  policy?: RecruitmentPolicyItem;
}): { eligible: boolean; warnings: string[] } {
  const warnings: string[] = [];
  const normDept = normalizeVi(params.phongNguoiGioiThieu);
  if (normDept && (normDept.includes('tuyen dung') || normDept === 'recruitment')) {
    warnings.push('Không áp dụng đối với nhân sự thuộc bộ phận Tuyển dụng.');
  }

  if (params.congViec || params.chucVu) {
    const allowedList =
      params.policy?.viTriApDung && params.policy.viTriApDung.length > 0
        ? params.policy.viTriApDung
        : STANDARD_REFERRAL_POSITION_KEYS;
    const matched = isPolicyPositionMatched(
      { ...(params.policy || ({} as RecruitmentPolicyItem)), viTriApDung: allowedList },
      params.congViec,
      params.chucVu
    );
    if (!matched) {
      warnings.push(
        `Vị trí "${[params.congViec, params.chucVu].filter(Boolean).join(' - ')}" chưa nằm trong danh sách vị trí áp dụng của chính sách.`
      );
    }
  }

  if (params.ngayVaoLam && /^\d{4}-\d{2}-\d{2}$/.test(params.ngayVaoLam)) {
    if (params.ngayVaoLam < '2026-01-01' || params.ngayVaoLam > '2026-12-31') {
      warnings.push('Ngày vào làm nằm ngoài thời gian áp dụng (01/01/2026 – 31/12/2026).');
    }
  }

  if (params.lyDoKhongApDung && params.lyDoKhongApDung.trim()) {
    warnings.push(`Không đủ điều kiện hưởng: ${params.lyDoKhongApDung.trim()}.`);
  }

  return {
    eligible: warnings.length === 0,
    warnings,
  };
}

export function evaluateHousingEligibility(params: {
  phong?: string;
  congViec?: string;
  chucVu?: string;
  ngayVaoLam?: string;
  khoangCachKm?: number;
  dangThueTro?: boolean;
  lyDoKhongApDung?: string;
  policy?: RecruitmentPolicyItem;
}): { eligible: boolean; warnings: string[] } {
  const warnings: string[] = [];

  if (params.congViec || params.chucVu) {
    const allowedList =
      params.policy?.viTriApDung && params.policy.viTriApDung.length > 0
        ? params.policy.viTriApDung
        : STANDARD_REFERRAL_POSITION_KEYS;
    const matched = isPolicyPositionMatched(
      { ...(params.policy || ({} as RecruitmentPolicyItem)), viTriApDung: allowedList },
      params.congViec,
      params.chucVu
    );
    if (!matched) {
      warnings.push(
        `Vị trí "${[params.congViec, params.chucVu].filter(Boolean).join(' - ')}" chưa nằm trong danh sách vị trí được hỗ trợ nhà trọ.`
      );
    }
  }

  if (params.ngayVaoLam && /^\d{4}-\d{2}-\d{2}$/.test(params.ngayVaoLam)) {
    if (params.ngayVaoLam < '2026-01-01' || params.ngayVaoLam > '2026-12-31') {
      warnings.push('Ngày vào làm nằm ngoài thời gian áp dụng (01/01/2026 – 31/12/2026).');
    }
  }

  if (params.khoangCachKm !== undefined && Number.isFinite(params.khoangCachKm) && params.khoangCachKm < 30) {
    warnings.push(`Khoảng cách ${params.khoangCachKm} km chưa đạt điều kiện tối thiểu ≥ 30 km.`);
  }

  if (params.dangThueTro === false) {
    warnings.push('Nhân sự không ở trạng thái đang thuê trọ.');
  }

  if (params.lyDoKhongApDung && params.lyDoKhongApDung.trim()) {
    warnings.push(`Không áp dụng hỗ trợ: ${params.lyDoKhongApDung.trim()}.`);
  }

  return {
    eligible: warnings.length === 0,
    warnings,
  };
}

export function evaluateRehireEligibility(params: {
  congViec?: string;
  chucVu?: string;
  ngayQuayLai?: string;
  lyDoNghiCu?: string;
  lyDoKhongApDung?: string;
  policy?: RecruitmentPolicyItem;
}): { eligible: boolean; warnings: string[] } {
  const warnings: string[] = [];

  if (params.congViec || params.chucVu) {
    const allowedList =
      params.policy?.viTriApDung && params.policy.viTriApDung.length > 0
        ? params.policy.viTriApDung
        : STANDARD_REFERRAL_POSITION_KEYS;
    const matched = isPolicyPositionMatched(
      { ...(params.policy || ({} as RecruitmentPolicyItem)), viTriApDung: allowedList },
      params.congViec,
      params.chucVu
    );
    if (!matched) {
      warnings.push(
        `Vị trí "${[params.congViec, params.chucVu].filter(Boolean).join(' - ')}" chưa nằm trong danh sách vị trí áp dụng của chính sách.`
      );
    }
  }

  if (params.ngayQuayLai && /^\d{4}-\d{2}-\d{2}$/.test(params.ngayQuayLai)) {
    if (params.ngayQuayLai < '2026-01-01' || params.ngayQuayLai > '2026-12-31') {
      warnings.push('Ngày quay lại làm việc nằm ngoài thời gian áp dụng (01/01/2026 – 31/12/2026).');
    }
  }

  const normOldReason = normalizeVi(params.lyDoNghiCu);
  if (normOldReason) {
    if (normOldReason.includes('tu y nghi') || normOldReason.includes('bo viec')) {
      warnings.push('Không áp dụng thưởng cho trường hợp trước đây tự ý nghỉ việc.');
    }
    if (normOldReason.includes('bao truoc')) {
      warnings.push('Không áp dụng thưởng cho trường hợp vi phạm thời gian báo trước.');
    }
    if (normOldReason.includes('sa thai')) {
      warnings.push('Không áp dụng thưởng cho trường hợp trước đây bị sa thải.');
    }
  }

  if (params.lyDoKhongApDung && params.lyDoKhongApDung.trim()) {
    warnings.push(`Không áp dụng thưởng: ${params.lyDoKhongApDung.trim()}.`);
  }

  return {
    eligible: warnings.length === 0,
    warnings,
  };
}

/**
 * Tự động chọn chính sách ĐANG CÓ HIỆU LỰC phù hợp nhất theo:
 * Khu vực/Bếp tích chọn (khuVucBepApDung) -> Phòng (trong mô tả) -> Vị trí tích chọn (viTriApDung) -> Chức vụ -> Công việc -> Mặc định.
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

    // Ưu tiên cao nhất: khớp chính xác Bếp/Phòng trong danh sách khuVucBepApDung
    if (policy.khuVucBepApDung && policy.khuVucBepApDung.length > 0) {
      const matchedKitchen = policy.khuVucBepApDung.some((bep) => {
        const nb = normalizeVi(bep);
        return nb && normPhong && (normPhong === nb || normPhong.includes(nb) || nb.includes(normPhong));
      });
      if (matchedKitchen) {
        score += 80;
      } else {
        // Chính sách giới hạn theo danh sách bếp cụ thể nhưng không khớp bếp hiện tại
        score -= 40;
      }
    } else if (normPhong && normPhong.length >= 2 && haystack.includes(normPhong)) {
      score += 60;
    }

    // Ưu tiên tiếp theo: khớp danh sách Công việc / Chức vụ được tích chọn trong chính sách
    if (
      policy.viTriApDung &&
      policy.viTriApDung.length > 0 &&
      isPolicyPositionMatched(policy, context.congViec, context.chucVu)
    ) {
      score += 50;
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

export interface BenefitPayoutSchedule {
  milestoneDate: string; // YYYY-MM-DD (ngày đạt mốc +30/+60/+90/+120 ngày)
  cutoffDate: string;    // YYYY-MM-DD (ngày 25 hàng tháng để chốt xét)
  payoutDate: string;    // YYYY-MM-DD (ngày 05 của tháng tiếp theo)
  kyChiTraLabel: string; // VD: "05/03/2026 (Chốt 25/02)"
}

/**
 * Quy tắc chốt xét & chi trả chính sách:
 * - Tính mốc N ngày (30/60/90/120 ngày) từ ngày vào làm.
 * - Chốt xét đến ngày 25 hàng tháng (nếu mốc rơi sau ngày 25 thì chuyển sang kỳ chốt 25 tháng kế tiếp).
 * - Ngày chi trả: ngày 05 của tháng tiếp theo sau tháng chốt.
 */
export function calculatePolicyPayoutSchedule(
  startDateIso?: string,
  milestoneDays = 30
): BenefitPayoutSchedule {
  const cleanStart =
    startDateIso && /^\d{4}-\d{2}-\d{2}$/.test(startDateIso)
      ? startDateIso
      : new Date().toISOString().split('T')[0];
  const [y, m, d] = cleanStart.split('-').map(Number);
  const milestoneUtc = new Date(Date.UTC(y, m - 1, d + milestoneDays));
  const my = milestoneUtc.getUTCFullYear();
  const mm = milestoneUtc.getUTCMonth(); // 0-11
  const md = milestoneUtc.getUTCDate();

  const cutoffMonthOffset = md <= 25 ? 0 : 1;
  const cutoffUtc = new Date(Date.UTC(my, mm + cutoffMonthOffset, 25));
  const payoutUtc = new Date(Date.UTC(cutoffUtc.getUTCFullYear(), cutoffUtc.getUTCMonth() + 1, 5));

  const fmtIso = (dt: Date) => dt.toISOString().slice(0, 10);
  const fmtDmy = (dt: Date) =>
    `${String(dt.getUTCDate()).padStart(2, '0')}/${String(dt.getUTCMonth() + 1).padStart(2, '0')}/${dt.getUTCFullYear()}`;
  const cutoffShort = `${String(cutoffUtc.getUTCDate()).padStart(2, '0')}/${String(cutoffUtc.getUTCMonth() + 1).padStart(2, '0')}`;

  return {
    milestoneDate: fmtIso(milestoneUtc),
    cutoffDate: fmtIso(cutoffUtc),
    payoutDate: fmtIso(payoutUtc),
    kyChiTraLabel: `${fmtDmy(payoutUtc)} (Chốt ${cutoffShort})`,
  };
}

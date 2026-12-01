import type { KhoiNode } from '../types';

export interface TaxonomyItem {
  id: number;
  hm1: string;
  hm2: string;
  key: string;
  hm3: string;
}

export interface Hm2Item {
  hm1: string;
  hm2: string;
  key: string;
}

export interface TenureBucket {
  id: string;
  label: string;
  minMonths: number;
  maxMonths: number;
}

export interface ExitInterviewClarificationOption {
  hm1: string;
  hm2: string;
  hmKey: string;
  hm3: string;
  hint?: string;
}

export interface ExitInterviewClarificationHistoryItem {
  question: string;
  answer: string;
  at: string;
}

export type ExitInterviewStatus = 'PENDING' | 'NEED_CLARIFICATION' | 'CLASSIFIED' | 'CONFIRMED';

export interface ExitInterviewRecord {
  id: string;
  tt: string;
  khoi: string;
  ban: string;
  phong: string;
  employeeId: string;
  fullName: string;
  birthDate?: string;
  hireDate: string;
  jobFunction: string;
  position: string;
  employeeType?: string;
  exitDate: string;
  reasonByForm: string;
  reasonByInterview: string;
  hm1: string;
  hm2: string;
  hm3: string;
  hmKey: string;
  q1Plan: string;
  q2Equipment: string;
  q3Satisfaction: string;
  q4Suggestion: string;
  q5Other: string;
  interviewer?: string;
  interviewDate?: string;
  // Derived tenure
  tenureDays: number | null;
  tenureMonths: number | null;
  tenureDisplay: string;
  tenureBucket: string;
  tenureBucketId: string;
  hireDateIso: string;
  exitDateIso: string;
  // AI & Workflow
  status: ExitInterviewStatus;
  confidence: number;
  classifierEngine: string;
  aiRationale: string;
  clarificationQuestion: string;
  suggestedOptions: ExitInterviewClarificationOption[];
  clarificationHistory: ExitInterviewClarificationHistoryItem[];
  source: string;
  updatedAt: string;
}

export interface ExitFilters {
  fromDate?: string;
  toDate?: string;
  khoi?: string;
  ban?: string;
  phong?: string;
  position?: string;
  employeeType?: string;
  interviewer?: string;
  tenureBucket?: string;
  status?: string;
  search?: string;
}

export interface ExitDashboardData {
  kpi: {
    total: number;
    confirmedCount: number;
    needClarificationCount: number;
    pendingCount: number;
    byHm1: Array<{ hm1: string; count: number; pct: number }>;
  };
  byHm1: Array<{ hm1: string; count: number; pct: number }>;
  byHm2: Array<Hm2Item & { count: number; pct: number }>;
  byHm3: Array<TaxonomyItem & { count: number; pct: number }>;
  byPosition: Array<{
    position: string;
    total: number;
    pct: number;
    hm1Counts: Record<string, number>;
    unclassified: number;
  }>;
  byJobFunction: Array<{
    jobFunction: string;
    total: number;
    pct: number;
    hm1Counts: Record<string, number>;
    unclassified: number;
  }>;
  byTenure: Array<{
    bucketId: string;
    tenureBucket: string;
    total: number;
    pct: number;
    hm1Counts: Record<string, number>;
    unclassified: number;
  }>;
  filterOptions: {
    khoi: string[];
    ban: string[];
    phong: string[];
    position: string[];
    employeeType: string[];
    interviewer: string[];
    tenureBucket: string[];
  };
  filteredCount: number;
}

export const HM1_ORDER = [
  'Vấn đề cá nhân',
  'Vấn đề công ty',
  'Vi phạm nội quy'
] as const;

export const HM2_LIST: Hm2Item[] = [
  { hm1: 'Vấn đề cá nhân', hm2: 'Gia đình', key: 'Vấn đề cá nhân|Gia đình' },
  { hm1: 'Vấn đề cá nhân', hm2: 'Bản thân', key: 'Vấn đề cá nhân|Bản thân' },
  { hm1: 'Vấn đề cá nhân', hm2: 'Công việc', key: 'Vấn đề cá nhân|Công việc' },
  { hm1: 'Vấn đề cá nhân', hm2: 'Đồng nghiệp', key: 'Vấn đề cá nhân|Đồng nghiệp' },
  { hm1: 'Vấn đề công ty', hm2: 'Công ty không ký tiếp hợp đồng', key: 'Vấn đề công ty|Công ty không ký tiếp hợp đồng' },
  { hm1: 'Vấn đề công ty', hm2: 'Đóng bếp', key: 'Vấn đề công ty|Đóng bếp' },
  { hm1: 'Vi phạm nội quy', hm2: 'Xử lý kỷ luật', key: 'Vi phạm nội quy|Xử lý kỷ luật' },
  { hm1: 'Vi phạm nội quy', hm2: 'Không xử lý kỷ luật', key: 'Vi phạm nội quy|Không xử lý kỷ luật' }
];

export const TAXONOMY_28_ITEMS: TaxonomyItem[] = [
  // 1. Vấn đề cá nhân > Gia đình (5 items)
  { id: 1, hm1: 'Vấn đề cá nhân', hm2: 'Gia đình', key: 'Vấn đề cá nhân|Gia đình', hm3: 'Chăm con' },
  { id: 2, hm1: 'Vấn đề cá nhân', hm2: 'Gia đình', key: 'Vấn đề cá nhân|Gia đình', hm3: 'Chăm cháu' },
  { id: 3, hm1: 'Vấn đề cá nhân', hm2: 'Gia đình', key: 'Vấn đề cá nhân|Gia đình', hm3: 'Chăm trồng' },
  { id: 4, hm1: 'Vấn đề cá nhân', hm2: 'Gia đình', key: 'Vấn đề cá nhân|Gia đình', hm3: 'Chăm người thân khác' },
  { id: 5, hm1: 'Vấn đề cá nhân', hm2: 'Gia đình', key: 'Vấn đề cá nhân|Gia đình', hm3: 'Vấn đề gia đình khác' },

  // 2. Vấn đề cá nhân > Bản thân (5 items)
  { id: 6, hm1: 'Vấn đề cá nhân', hm2: 'Bản thân', key: 'Vấn đề cá nhân|Bản thân', hm3: 'Sức khỏe không tốt' },
  { id: 7, hm1: 'Vấn đề cá nhân', hm2: 'Bản thân', key: 'Vấn đề cá nhân|Bản thân', hm3: 'Tìm công việc khác' },
  { id: 8, hm1: 'Vấn đề cá nhân', hm2: 'Bản thân', key: 'Vấn đề cá nhân|Bản thân', hm3: 'Đi học' },
  { id: 9, hm1: 'Vấn đề cá nhân', hm2: 'Bản thân', key: 'Vấn đề cá nhân|Bản thân', hm3: 'Về quê' },
  { id: 10, hm1: 'Vấn đề cá nhân', hm2: 'Bản thân', key: 'Vấn đề cá nhân|Bản thân', hm3: 'Khác' },

  // 3. Vấn đề cá nhân > Công việc (4 items)
  { id: 11, hm1: 'Vấn đề cá nhân', hm2: 'Công việc', key: 'Vấn đề cá nhân|Công việc', hm3: 'Công việc không phù hợp' },
  { id: 12, hm1: 'Vấn đề cá nhân', hm2: 'Công việc', key: 'Vấn đề cá nhân|Công việc', hm3: 'Lương và phúc lợi' },
  { id: 13, hm1: 'Vấn đề cá nhân', hm2: 'Công việc', key: 'Vấn đề cá nhân|Công việc', hm3: 'Môi trường làm việc' },
  { id: 14, hm1: 'Vấn đề cá nhân', hm2: 'Công việc', key: 'Vấn đề cá nhân|Công việc', hm3: 'Không được đào tạo' },

  // 4. Vấn đề cá nhân > Đồng nghiệp (2 items)
  { id: 15, hm1: 'Vấn đề cá nhân', hm2: 'Đồng nghiệp', key: 'Vấn đề cá nhân|Đồng nghiệp', hm3: 'Mâu thuẫn Quản lý (Cấp trên)' },
  { id: 16, hm1: 'Vấn đề cá nhân', hm2: 'Đồng nghiệp', key: 'Vấn đề cá nhân|Đồng nghiệp', hm3: 'Mâu thuẫn Đồng nghiệp' },

  // 5. Vấn đề công ty > Công ty không ký tiếp hợp đồng (3 items)
  { id: 17, hm1: 'Vấn đề công ty', hm2: 'Công ty không ký tiếp hợp đồng', key: 'Vấn đề công ty|Công ty không ký tiếp hợp đồng', hm3: 'Giảm suất ăn' },
  { id: 18, hm1: 'Vấn đề công ty', hm2: 'Công ty không ký tiếp hợp đồng', key: 'Vấn đề công ty|Công ty không ký tiếp hợp đồng', hm3: 'Năng lực' },
  { id: 19, hm1: 'Vấn đề công ty', hm2: 'Công ty không ký tiếp hợp đồng', key: 'Vấn đề công ty|Công ty không ký tiếp hợp đồng', hm3: 'Thái độ' },

  // 6. Vấn đề công ty > Đóng bếp (2 items)
  { id: 20, hm1: 'Vấn đề công ty', hm2: 'Đóng bếp', key: 'Vấn đề công ty|Đóng bếp', hm3: 'Không có địa điểm điều chuyển' },
  { id: 21, hm1: 'Vấn đề công ty', hm2: 'Đóng bếp', key: 'Vấn đề công ty|Đóng bếp', hm3: 'Sang nhà thầu mới' },

  // 7. Vi phạm nội quy > Xử lý kỷ luật (2 items)
  { id: 22, hm1: 'Vi phạm nội quy', hm2: 'Xử lý kỷ luật', key: 'Vi phạm nội quy|Xử lý kỷ luật', hm3: 'Sa thải' },
  { id: 23, hm1: 'Vi phạm nội quy', hm2: 'Xử lý kỷ luật', key: 'Vi phạm nội quy|Xử lý kỷ luật', hm3: 'Hồ sơ giả' },

  // 8. Vi phạm nội quy > Không xử lý kỷ luật (5 items)
  { id: 24, hm1: 'Vi phạm nội quy', hm2: 'Không xử lý kỷ luật', key: 'Vi phạm nội quy|Không xử lý kỷ luật', hm3: 'Lấy cắp tài sản' },
  { id: 25, hm1: 'Vi phạm nội quy', hm2: 'Không xử lý kỷ luật', key: 'Vi phạm nội quy|Không xử lý kỷ luật', hm3: 'Xung đột với nhân viên khác' },
  { id: 26, hm1: 'Vi phạm nội quy', hm2: 'Không xử lý kỷ luật', key: 'Vi phạm nội quy|Không xử lý kỷ luật', hm3: 'Không tuân thủ mệnh lệnh' },
  { id: 27, hm1: 'Vi phạm nội quy', hm2: 'Không xử lý kỷ luật', key: 'Vi phạm nội quy|Không xử lý kỷ luật', hm3: 'Hồ sơ giả' },
  { id: 28, hm1: 'Vi phạm nội quy', hm2: 'Không xử lý kỷ luật', key: 'Vi phạm nội quy|Không xử lý kỷ luật', hm3: 'Khác' }
];

export const TENURE_BUCKETS: TenureBucket[] = [
  { id: 'lt_1m', label: '< 1 tháng', minMonths: 0, maxMonths: 1 },
  { id: '1_3m', label: '1 – 3 tháng', minMonths: 1, maxMonths: 3 },
  { id: '3_6m', label: '3 – 6 tháng', minMonths: 3, maxMonths: 6 },
  { id: '6_12m', label: '6 – 12 tháng', minMonths: 6, maxMonths: 12 },
  { id: '1_3y', label: '1 – 3 năm', minMonths: 12, maxMonths: 36 },
  { id: 'gt_3y', label: '> 3 năm', minMonths: 36, maxMonths: 9999 },
  { id: 'unknown', label: 'Chưa xác định', minMonths: -1, maxMonths: -1 }
];

export const SHEET_24_COLUMNS = [
  'STT',
  'Khối',
  'Ban',
  'Phòng',
  'Mã NV',
  'Họ và tên',
  'Ngày sinh',
  'Ngày vào',
  'Công việc',
  'Chức vụ',
  'Loại nhân viên',
  'Ngày nghỉ việc',
  'Lý do nghỉ việc',
  'Lý do nghỉ việc theo phỏng vấn',
  'Theo phỏng vấn - Hạng mục 1',
  'Theo phỏng vấn - Hạng mục 2',
  'Theo phỏng vấn - Hạng mục 3',
  '1. Kế hoạch của anh/chị sau khi nghỉ việc?',
  '2. Công ty có trang bị đủ điều kiện để anh/chị làm việc tốt nhất khả năng không?',
  '3. Ở công ty, anh/chị cảm thấy hài lòng về điều gì? (cơ sở hạ tầng, đồng nghiệp, cấp trên, chính sách chế độ, văn hóa tổ chức,...)',
  '4. Anh/chị có đề xuất nào giúp công ty phát triển hơn?',
  '5. Ý kiến khác',
  'Nhân viên phụ trách',
  'Ngày phỏng vấn'
] as const;

export const SHEET_20_COLUMNS = SHEET_24_COLUMNS;

export function getTaxonomyItems(normalizeChamChong = false): TaxonomyItem[] {
  if (!normalizeChamChong) return TAXONOMY_28_ITEMS;
  return TAXONOMY_28_ITEMS.map((item) =>
    item.hm3 === 'Chăm trồng' ? { ...item, hm3: 'Chăm chồng' } : item
  );
}

export function parseFlexibleDate(raw: any): { year: number; month: number; day: number; iso: string; timestamp: number } | null {
  if (raw === null || raw === undefined) return null;
  const str = String(raw).trim();
  if (!str) return null;

  // Excel serial number (e.g. 45210)
  if (/^\d{5}(\.\d+)?$/.test(str)) {
    const serial = Number(str);
    if (serial > 20000 && serial < 70000) {
      const utcMs = Math.round((serial - 25569) * 86400 * 1000);
      const d = new Date(utcMs);
      return buildDateObj(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
    }
  }

  // ISO YYYY-MM-DD
  const isoMatch = str.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (isoMatch) {
    return buildDateObj(Number(isoMatch[1]), Number(isoMatch[2]), Number(isoMatch[3]));
  }

  // Vietnamese DD/MM/YYYY
  const vnMatch = str.match(/^(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{2,4})/);
  if (vnMatch) {
    let day = Number(vnMatch[1]);
    let month = Number(vnMatch[2]);
    let year = Number(vnMatch[3]);
    if (year < 100) year += year >= 50 ? 1900 : 2000;
    if (month > 12 && day <= 12) {
      const tmp = day;
      day = month;
      month = tmp;
    }
    return buildDateObj(year, month, day);
  }

  return null;
}

function buildDateObj(year: number, month: number, day: number) {
  if (year < 1970 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }
  const ts = Date.UTC(year, month - 1, day);
  const d = new Date(ts);
  if (d.getUTCFullYear() !== year || d.getUTCMonth() + 1 !== month || d.getUTCDate() !== day) {
    return null;
  }
  const iso = `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  return { year, month, day, iso, timestamp: ts };
}

export function calculateTenure(hireDateRaw: any, exitDateRaw: any) {
  const start = parseFlexibleDate(hireDateRaw);
  const end = parseFlexibleDate(exitDateRaw);
  if (!start || !end || end.timestamp < start.timestamp) {
    return {
      tenureDays: null,
      tenureMonths: null,
      tenureDisplay: 'Chưa xác định',
      tenureBucket: 'Chưa xác định',
      tenureBucketId: 'unknown',
      hireDateIso: start?.iso || '',
      exitDateIso: end?.iso || ''
    };
  }

  const days = Math.round((end.timestamp - start.timestamp) / 86400000);
  const monthsExact = days / 30.4375;
  const monthsRounded = Math.round(monthsExact * 10) / 10;

  let bucket = TENURE_BUCKETS[TENURE_BUCKETS.length - 1];
  if (days < 30) {
    bucket = TENURE_BUCKETS[0]; // < 1 tháng
  } else if (days < 90) {
    bucket = TENURE_BUCKETS[1]; // 1 – 3 tháng
  } else if (days < 180) {
    bucket = TENURE_BUCKETS[2]; // 3 – 6 tháng
  } else if (days < 365) {
    bucket = TENURE_BUCKETS[3]; // 6 – 12 tháng
  } else if (days < 365 * 3) {
    bucket = TENURE_BUCKETS[4]; // 1 – 3 năm
  } else {
    bucket = TENURE_BUCKETS[5]; // > 3 năm
  }

  let display: string;
  if (days < 30) {
    display = `${days} ngày`;
  } else if (monthsExact < 12) {
    display = `${monthsRounded} tháng`;
  } else {
    const yrs = Math.floor(days / 365);
    const remMonths = Math.round((days % 365) / 30.4375);
    display = remMonths > 0 ? `${yrs} năm ${remMonths} tháng` : `${yrs} năm`;
  }

  return {
    tenureDays: days,
    tenureMonths: monthsRounded,
    tenureDisplay: display,
    tenureBucket: bucket.label,
    tenureBucketId: bucket.id,
    hireDateIso: start.iso,
    exitDateIso: end.iso
  };
}

/**
 * Suggest or lookup Khối and Ban from the Organization Hierarchy when HR selects or enters Phòng.
 */
export function suggestHierarchyForPhong(
  hierarchy: KhoiNode[] | undefined,
  phongInput: string
): { khoi: string; ban: string; phong: string } | null {
  if (!hierarchy || !phongInput) return null;
  const query = phongInput.trim().toLowerCase();
  if (!query) return null;

  for (const khoi of hierarchy) {
    for (const ban of khoi.bans) {
      for (const p of ban.phongs) {
        if (
          p.name.toLowerCase() === query ||
          p.name.toLowerCase().includes(query) ||
          query.includes(p.name.toLowerCase())
        ) {
          return {
            khoi: khoi.name,
            ban: ban.name,
            phong: p.name
          };
        }
      }
    }
  }
  return null;
}

/**
 * Flatten all available Phòng options from the Organization Hierarchy.
 */
export function getAllRoomsFromHierarchy(
  hierarchy: KhoiNode[] | undefined
): Array<{ khoi: string; ban: string; phong: string }> {
  if (!hierarchy) return [];
  const results: Array<{ khoi: string; ban: string; phong: string }> = [];
  for (const khoi of hierarchy) {
    for (const ban of khoi.bans) {
      for (const p of ban.phongs) {
        results.push({
          khoi: khoi.name,
          ban: ban.name,
          phong: p.name
        });
      }
    }
  }
  return results;
}

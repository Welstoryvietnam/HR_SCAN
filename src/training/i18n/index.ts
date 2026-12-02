import vi from '../locales/vi.json';
import en from '../locales/en.json';

export type Language = 'vi-VN' | 'en-US';

export const dictionaries = {
  'vi-VN': vi,
  'en-US': en
};

let currentLanguage: Language = 'vi-VN';

export const setLanguage = (lang: Language) => {
  currentLanguage = lang;
  if (typeof window !== 'undefined') {
    localStorage.setItem('TMA_APP_LANGUAGE', lang);
  }
};

export const getLanguage = (): Language => {
  if (typeof window !== 'undefined') {
    const saved = localStorage.getItem('TMA_APP_LANGUAGE') as Language;
    if (saved && (saved === 'vi-VN' || saved === 'en-US')) {
      return saved;
    }
  }
  return 'vi-VN';
};

/**
 * Get nested key from translation dictionary
 */
export const t = (path: string, lang: Language = getLanguage()): string => {
  const dict = dictionaries[lang] || dictionaries['vi-VN'];
  const keys = path.split('.');
  let current: any = dict;

  for (const k of keys) {
    if (current && typeof current === 'object' && k in current) {
      current = current[k];
    } else {
      // Fallback to vi-VN dictionary if key missing in en
      let fallback: any = dictionaries['vi-VN'];
      for (const fbKey of keys) {
        if (fallback && typeof fallback === 'object' && fbKey in fallback) {
          fallback = fallback[fbKey];
        } else {
          return path;
        }
      }
      return typeof fallback === 'string' ? fallback : path;
    }
  }

  return typeof current === 'string' ? current : path;
};

/**
 * Format Date to Vietnamese standard (DD/MM/YYYY)
 */
export const formatDateVN = (dateInput?: string | Date | null): string => {
  if (!dateInput) return '-';
  try {
    const d = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
    if (isNaN(d.getTime())) return String(dateInput);
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    return `${day}/${month}/${year}`;
  } catch {
    return String(dateInput);
  }
};

/**
 * Format DateTime to Vietnamese standard (DD/MM/YYYY HH:mm)
 */
export const formatDateTimeVN = (dateInput?: string | Date | null): string => {
  if (!dateInput) return '-';
  try {
    const d = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
    if (isNaN(d.getTime())) return String(dateInput);
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    const hours = String(d.getHours()).padStart(2, '0');
    const minutes = String(d.getMinutes()).padStart(2, '0');
    return `${day}/${month}/${year} ${hours}:${minutes}`;
  } catch {
    return String(dateInput);
  }
};

/**
 * Format Time (HH:mm)
 */
export const formatTimeVN = (timeStr?: string): string => {
  if (!timeStr) return '-';
  if (/^\d{1,2}:\d{2}$/.test(timeStr)) {
    const [h, m] = timeStr.split(':');
    return `${h.padStart(2, '0')}:${m}`;
  }
  return timeStr;
};

/**
 * Format Currency in Vietnamese Dong (e.g. 15.000.000 VNĐ)
 */
export const formatCurrencyVN = (amount?: number | null): string => {
  if (amount === undefined || amount === null || isNaN(amount)) return '0 VNĐ';
  return `${new Intl.NumberFormat('vi-VN').format(Math.round(amount))} VNĐ`;
};

/**
 * Format Number (e.g. 1.250)
 */
export const formatNumberVN = (val?: number | null, decimals: number = 0): string => {
  if (val === undefined || val === null || isNaN(val)) return '0';
  return new Intl.NumberFormat('vi-VN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  }).format(val);
};

/**
 * Format Percentage (e.g. 85.5% or 85%)
 */
export const formatPercentVN = (val?: number | null, decimals: number = 0): string => {
  if (val === undefined || val === null || isNaN(val)) return '0%';
  const formatted = decimals > 0 ? Number(val).toFixed(decimals) : Math.round(Number(val));
  return `${formatted}%`;
};

// ======================= TRANSLATION MAPS =======================

export const STATUS_MAP_VI: Record<string, string> = {
  'Planned': 'Đã lập kế hoạch',
  'In Progress': 'Đang triển khai',
  'Completed': 'Đã hoàn thành',
  'On Hold': 'Tạm dừng',
  'Cancelled': 'Đã hủy',
  'Delayed': 'Chậm tiến độ',
  'At Risk': 'Có nguy cơ chậm',
  'On Track': 'Đúng tiến độ',
  'Active': 'Đang hoạt động',
  'Inactive': 'Không hoạt động',
  'Locked': 'Đã khóa'
};

export const TRAINING_TYPE_MAP_VI: Record<string, string> = {
  'Thăng tiến': 'Thăng tiến',
  'Hội nhập': 'Hội nhập',
  'Nguồn kế cận': 'Nguồn kế cận',
  'Tuyển ngoài': 'Tuyển ngoài',
  'Classroom': 'Đào tạo trực tiếp',
  'Offline': 'Đào tạo trực tiếp',
  'Online': 'Đào tạo trực tuyến',
  'Hybrid': 'Đào tạo kết hợp',
  'E-learning': 'Đào tạo trực tuyến tự học',
  'OJT': 'Đào tạo thực hành tại địa điểm (OJT)',
  'Leadership': 'Lãnh đạo & Quản lý',
  'Technical': 'Kỹ thuật chuyên môn',
  'Soft Skills': 'Kỹ năng mềm',
  'Onboarding': 'Đào tạo hội nhập',
  'Compliance': 'Tuân thủ & Quy định',
  'Sales & Marketing': 'Kinh doanh & Tiếp thị'
};

export const ATTENDANCE_MAP_VI: Record<string, string> = {
  'Present': 'Có mặt',
  'Absent': 'Vắng mặt',
  'Late': 'Đi muộn',
  'Excused': 'Có phép'
};

export const RESULT_STATUS_MAP_VI: Record<string, string> = {
  'Pass': 'ĐẠT',
  'Fail': 'KHÔNG ĐẠT'
};

export const ROLE_MAP_VI: Record<string, string> = {
  'admin': 'Quản trị viên',
  'training_admin': 'Nhân viên đào tạo (L&D)',
  'manager': 'Trưởng phòng ban',
  'trainer': 'Giảng viên',
  'trainee': 'Học viên',
  'management': 'Ban Giám Đốc'
};

export const GRADE_MAP_VI: Record<string, string> = {
  'Excellent': 'Xuất sắc',
  'Good': 'Giỏi',
  'Fair': 'Khá',
  'Average': 'Trung bình',
  'Fail': 'Không đạt'
};

export const translateStatus = (status?: string): string => {
  if (!status) return '-';
  return STATUS_MAP_VI[status] || status;
};

export const translateTrainingType = (type?: string): string => {
  if (!type) return '-';
  return TRAINING_TYPE_MAP_VI[type] || type;
};

export const translateAttendanceStatus = (status?: string): string => {
  if (!status) return '-';
  return ATTENDANCE_MAP_VI[status] || status;
};

export const translateResultStatus = (status?: string): string => {
  if (!status) return '-';
  return RESULT_STATUS_MAP_VI[status] || status;
};

export const translateRole = (role?: string): string => {
  if (!role) return '-';
  return ROLE_MAP_VI[role] || role;
};

export const translateGrade = (grade?: string): string => {
  if (!grade) return '-';
  return GRADE_MAP_VI[grade] || grade;
};

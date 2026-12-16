export function formatDateDDMMYYYY(val?: string): string {
  if (!val) return '';
  const trimmed = String(val).trim();
  if (!trimmed) return '';
  if (/^không\s*thời\s*hạn$/i.test(trimmed)) return 'Không thời hạn';

  // YYYY-MM-DD or YYYY/MM/DD or YYYY.MM.DD
  const ymd = trimmed.match(/^(\d{4})[/-](\d{1,2})[/-](\d{1,2})$/);
  if (ymd) {
    return `${ymd[3].padStart(2, '0')}/${ymd[2].padStart(2, '0')}/${ymd[1]}`;
  }

  // DD/MM/YYYY or DD-MM-YYYY
  const dmy = trimmed.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (dmy) {
    return `${dmy[1].padStart(2, '0')}/${dmy[2].padStart(2, '0')}/${dmy[3]}`;
  }

  // Only year YYYY
  if (/^\d{4}$/.test(trimmed)) return trimmed;
  return trimmed;
}

export function normalizeDateForInput(val?: string): string {
  if (!val) return '';
  const trimmed = String(val).trim();
  if (!trimmed) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
  const ymdSlash = trimmed.match(/^(\d{4})\/(\d{1,2})\/(\d{1,2})$/);
  if (ymdSlash) {
    return `${ymdSlash[1]}-${ymdSlash[2].padStart(2, '0')}-${ymdSlash[3].padStart(2, '0')}`;
  }
  const dmy = trimmed.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (dmy) {
    return `${dmy[3]}-${dmy[2].padStart(2, '0')}-${dmy[1].padStart(2, '0')}`;
  }
  return '';
}

export function normalizeNoiCap(val?: string): string {
  return String(val || '')
    .replace(/^\s*(?:CỤC\s+TRƯỞNG|Cục\s+trưởng)\s+/iu, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function stripVneidTrailingLabels(val?: string): string {
  return String(val || '')
    .replace(/\s*(?:Trạng thái công dân|Trang thai cong dan)\s*[:：-]?\s*(?:Còn sống|Con song)?.*$/iu, '')
    .replace(/\s*(?:Nhóm máu|Nhom mau)\s*[:：-]?\s*[A-Z0-9+-]*.*$/iu, '')
    .replace(/[,\s;:.-]+$/g, '')
    .trim();
}

export function formatPermanentAddressExport(val?: string): string {
  const cleaned = stripVneidTrailingLabels(val);
  if (!cleaned) return '';
  return cleaned
    .replace(/(^|,\s*)Thành\s+phố\s+/giu, '$1TP. ')
    .replace(/(^|,\s*)Phường\s+/giu, '$1P. ')
    .replace(/(^|,\s*)Xã\s+/giu, '$1X. ')
    .replace(/(^|,\s*)Tỉnh\s+/giu, '$1T. ')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

/**
 * Chuẩn hóa họ tên tiếng Việt từ IN HOA (trên CCCD/VNeID) sang viết hoa chữ cái đầu mỗi từ.
 * VD: "TRẦN VĂN THẮNG" -> "Trần Văn Thắng", "ĐẶNG THỊ ĐÀO" -> "Đặng Thị Đào".
 */
export function formatVietnameseNameTitleCase(val?: string | null): string {
  const cleaned = String(val || '').replace(/\s+/g, ' ').trim();
  if (!cleaned) return '';
  return cleaned
    .split(' ')
    .map((word) => {
      const lower = word.toLocaleLowerCase('vi-VN');
      const chars = Array.from(lower);
      if (chars.length === 0) return '';
      return chars[0].toLocaleUpperCase('vi-VN') + chars.slice(1).join('');
    })
    .join(' ');
}

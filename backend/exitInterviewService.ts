import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import {
  HM1_ORDER,
  HM2_LIST,
  TAXONOMY_28_ITEMS,
  TENURE_BUCKETS,
  SHEET_20_COLUMNS,
  SHEET_24_COLUMNS,
  calculateTenure,
  type ExitInterviewRecord,
  type TaxonomyItem,
  type ExitFilters,
  type ExitDashboardData,
  type ExitInterviewClarificationOption
} from '../src/data/exitInterviewTaxonomy.js';
import { RAW_SAMPLE_EXIT_INTERVIEWS } from '../src/data/sampleExitInterviews.js';
import { DEFAULT_JOB_POSITIONS, findJobByPosition } from '../src/data/jobPositionHierarchy.js';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const INTERVIEWS_FILE = path.join(DATA_DIR, 'exit-interviews.json');
const SETTINGS_FILE = path.join(DATA_DIR, 'exit-interview-settings.json');

export interface ExitInterviewSettings {
  geminiApiKey: string;
  normalizeChamChong: boolean;
  lastSheetUrl: string;
}

let memInterviews: ExitInterviewRecord[] | null = null;
let memSettings: ExitInterviewSettings | null = null;

export function readExitSettings(): ExitInterviewSettings {
  if (memSettings) return { ...memSettings };
  try {
    if (fs.existsSync(SETTINGS_FILE)) {
      memSettings = JSON.parse(fs.readFileSync(SETTINGS_FILE, 'utf8'));
      return { ...memSettings! };
    }
  } catch {
    // fallback
  }
  return {
    geminiApiKey: '',
    normalizeChamChong: false,
    lastSheetUrl: 'https://docs.google.com/spreadsheets/d/10clhN-xifT33dS3GlW2WTVtuWIHYxD9rVHC1RHDiz8w/edit?gid=112654175#gid=112654175'
  };
}

export function writeExitSettings(s: Partial<ExitInterviewSettings>): ExitInterviewSettings {
  const current = readExitSettings();
  memSettings = { ...current, ...s };
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(SETTINGS_FILE, JSON.stringify(memSettings, null, 2), 'utf8');
  } catch (err: any) {
    if (err.code !== 'EROFS' && err.code !== 'EACCES') throw err;
  }
  return { ...memSettings };
}

export function hydrateExitRecord(raw: any, idx = 0): ExitInterviewRecord {
  const tenure = calculateTenure(raw.hireDate, raw.exitDate);
  const existingHm1 = raw.hm1 || '';
  const existingHm2 = raw.hm2 || '';
  const existingHm3 = raw.hm3 || '';
  const hasExisting = Boolean(existingHm1 && existingHm2 && existingHm3);

  let jobFunction = raw.jobFunction?.trim() || '';
  let position = raw.position?.trim() || '';
  if (!jobFunction && position) {
    const deduced = findJobByPosition(position);
    if (deduced) jobFunction = deduced;
  }
  if (!position && jobFunction) {
    const jObj = DEFAULT_JOB_POSITIONS.find((j) => j.name === jobFunction);
    if (jObj && jObj.chucVus.length > 0) position = jObj.chucVus[0];
  }

  return {
    id: raw.id || `EX-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
    tt: String(raw.tt || idx + 1),
    khoi: raw.khoi || 'Chưa phân Khối',
    ban: raw.ban || 'Chưa phân Ban',
    phong: raw.phong || 'Chưa phân Phòng',
    employeeId: raw.employeeId || `NV${String(idx + 1).padStart(4, '0')}`,
    fullName: raw.fullName || '(Chưa ghi tên)',
    birthDate: raw.birthDate || '',
    jobFunction: jobFunction || 'Chưa xác định',
    position: position || 'Chưa xác định',
    employeeType: raw.employeeType || '',
    hireDate: raw.hireDate || '',
    exitDate: raw.exitDate || '',
    ...tenure,
    reasonByForm: raw.reasonByForm || '',
    reasonByInterview: raw.reasonByInterview || '',
    q1Plan: raw.q1Plan || '',
    q2Equipment: raw.q2Equipment || '',
    q3Satisfaction: raw.q3Satisfaction || '',
    q4Suggestion: raw.q4Suggestion || '',
    q5Other: raw.q5Other || '',
    interviewer: raw.interviewer || '',
    interviewDate: raw.interviewDate || '',
    hm1: existingHm1,
    hm2: existingHm2,
    hm3: existingHm3,
    hmKey: raw.hmKey || (hasExisting ? `${existingHm1}|${existingHm2}` : ''),
    status: raw.status || (hasExisting ? 'CONFIRMED' : 'PENDING'),
    confidence: Number(raw.confidence || (hasExisting ? 1 : 0)),
    classifierEngine: raw.classifierEngine || (hasExisting ? 'pre-filled' : ''),
    aiRationale: raw.aiRationale || '',
    clarificationQuestion: raw.clarificationQuestion || '',
    suggestedOptions: Array.isArray(raw.suggestedOptions) ? raw.suggestedOptions : [],
    clarificationHistory: Array.isArray(raw.clarificationHistory) ? raw.clarificationHistory : [],
    source: raw.source || 'manual',
    updatedAt: raw.updatedAt || new Date().toISOString()
  };
}

export function loadSampleExitInterviews(): ExitInterviewRecord[] {
  return RAW_SAMPLE_EXIT_INTERVIEWS.map((r, i) => hydrateExitRecord({ ...r, source: 'sample' }, i));
}

export function readExitInterviews(): ExitInterviewRecord[] {
  if (memInterviews) return memInterviews.map((r, i) => hydrateExitRecord(r, i));
  try {
    if (fs.existsSync(INTERVIEWS_FILE)) {
      const raw = JSON.parse(fs.readFileSync(INTERVIEWS_FILE, 'utf8'));
      if (Array.isArray(raw) && raw.length > 0) {
        memInterviews = raw.map((r, i) => hydrateExitRecord(r, i));
        return memInterviews;
      }
    }
  } catch {
    // fallback
  }
  const seeded = loadSampleExitInterviews();
  writeExitInterviews(seeded);
  return seeded;
}

export function writeExitInterviews(list: ExitInterviewRecord[]): ExitInterviewRecord[] {
  memInterviews = list.map((r, i) => hydrateExitRecord(r, i));
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(INTERVIEWS_FILE, JSON.stringify(memInterviews, null, 2), 'utf8');
  } catch (err: any) {
    if (err.code !== 'EROFS' && err.code !== 'EACCES') throw err;
  }
  return memInterviews;
}

/* ==================== TAXONOMY & CLASSIFIER ==================== */

function norm(s: any): string {
  return String(s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/\s+/g, ' ')
    .trim();
}

export function findTaxonomyItem(
  items: TaxonomyItem[],
  hm1: string,
  hm2: string,
  hm3: string
): TaxonomyItem | null {
  const n1 = norm(hm1);
  const n2 = norm(hm2);
  const n3 = norm(hm3);
  return (
    items.find(
      (it) =>
        norm(it.hm1) === n1 &&
        norm(it.hm2) === n2 &&
        (norm(it.hm3) === n3 ||
          (n3 === 'cham chong' && norm(it.hm3) === 'cham trong') ||
          (n3 === 'cham trong' && norm(it.hm3) === 'cham chong'))
    ) || null
  );
}

function makeOption(
  items: TaxonomyItem[],
  id: number,
  hint = ''
): ExitInterviewClarificationOption | null {
  const it = items.find((x) => x.id === id);
  if (!it) return null;
  return {
    hm1: it.hm1,
    hm2: it.hm2,
    hmKey: it.key,
    hm3: it.hm3,
    hint
  };
}

export function classifyWithRules(
  record: ExitInterviewRecord,
  items: TaxonomyItem[]
): {
  status: 'CLASSIFIED' | 'NEED_CLARIFICATION';
  hm1: string;
  hm2: string;
  hmKey: string;
  hm3: string;
  confidence: number;
  aiRationale: string;
  clarificationQuestion: string;
  suggestedOptions: ExitInterviewClarificationOption[];
  classifierEngine: string;
} {
  const extraAnswers = (record.clarificationHistory || [])
    .map((h) => h.answer || '')
    .filter(Boolean)
    .join('. ');

  const primaryRaw = [record.reasonByInterview, extraAnswers].filter(Boolean).join('. ');
  const supportRaw = [
    record.reasonByForm,
    record.q1Plan,
    record.q2Equipment,
    record.q3Satisfaction,
    record.q4Suggestion,
    record.q5Other
  ]
    .filter(Boolean)
    .join('. ');

  const primary = norm(primaryRaw);
  const full = norm([primaryRaw, supportRaw].filter(Boolean).join('. '));

  const pick = (id: number, confidence: number, rationale: string) => {
    const it = items.find((x) => x.id === id)!;
    return {
      status: 'CLASSIFIED' as const,
      hm1: it.hm1,
      hm2: it.hm2,
      hmKey: it.key,
      hm3: it.hm3,
      confidence,
      aiRationale: rationale,
      clarificationQuestion: '',
      suggestedOptions: [],
      classifierEngine: 'rule-engine'
    };
  };

  const ask = (
    question: string,
    optionIds: Array<number | { id: number; hint: string }>,
    rationale: string
  ) => ({
    status: 'NEED_CLARIFICATION' as const,
    hm1: '',
    hm2: '',
    hmKey: '',
    hm3: '',
    confidence: 0.45,
    aiRationale: rationale,
    clarificationQuestion: question,
    suggestedOptions: optionIds
      .map((entry) =>
        typeof entry === 'number'
          ? makeOption(items, entry)
          : makeOption(items, entry.id, entry.hint)
      )
      .filter((opt): opt is ExitInterviewClarificationOption => opt !== null),
    classifierEngine: 'rule-engine'
  });

  if (!primary && !full) {
    return ask(
      "Chưa có nội dung 'Lý do nghỉ việc theo phỏng vấn'. HR vui lòng nhập lý do phỏng vấn hoặc chọn trực tiếp nhánh phân loại bên dưới.",
      [7, 5, 11, 12],
      'Thiếu nội dung lý do phỏng vấn.'
    );
  }

  // 1. Duplicate / ambiguous branch: "Hồ sơ giả" (id 23 Xử lý kỷ luật vs id 27 Không xử lý kỷ luật)
  if (/(ho so gia|giay to gia|bang cap gia|cccd gia|khai gian ho so|gia mao)/.test(full)) {
    if (/(khong xu ly ky luat|chua xu ly ky luat|cho tu nghi|khong ky luat|thoa thuan nghi)/.test(full)) {
      return pick(27, 0.95, 'Xác định Vi phạm nội quy > Không xử lý kỷ luật > Hồ sơ giả.');
    }
    if (/(xu ly ky luat|ky luat|bien ban ky luat|quyet dinh ky luat|sa thai)/.test(full)) {
      return pick(23, 0.95, 'Xác định Vi phạm nội quy > Xử lý kỷ luật > Hồ sơ giả.');
    }
    return ask(
      'Lý do có đề cập "Hồ sơ giả", nhưng trong tiêu chuẩn có 2 nhánh: (1) Xử lý kỷ luật và (2) Không xử lý kỷ luật. Trường hợp này công ty có ra quyết định xử lý kỷ luật không?',
      [
        { id: 23, hint: 'Có biên bản / quyết định xử lý kỷ luật' },
        { id: 27, hint: 'Không ra quyết định kỷ luật (cho tự nghỉ/thỏa thuận)' }
      ],
      "Trùng Hạng mục 3 'Hồ sơ giả' giữa 2 nhánh Hạng mục 2."
    );
  }

  // 2. Vi phạm nội quy
  if (/(sa thai|buoc thoi viec|ky luat sa thai)/.test(primary)) {
    return pick(22, 0.94, 'Nhân viên bị sa thải do xử lý kỷ luật.');
  }
  if (/(lay cap|trom cap|an cap|bien thu|lay do cua cong ty|trom do)/.test(primary)) {
    return pick(24, 0.94, 'Vi phạm nội quy: lấy cắp tài sản.');
  }
  if (/(khong tuan thu menh lenh|chong doi menh lenh|khong chap hanh chi dao|bat tuan)/.test(primary)) {
    return pick(26, 0.92, 'Vi phạm nội quy: không tuân thủ mệnh lệnh.');
  }
  if (/(danh nhau|au da|xung dot.*vi pham|gay go.*bi cho nghi)/.test(primary)) {
    return pick(25, 0.9, 'Vi phạm nội quy: xung đột với nhân viên khác.');
  }

  // 3. Đóng bếp (id 20 vs 21)
  if (/(dong bep|ngung hoat dong bep|het hop dong thau|mat thau|cham dut thau)/.test(primary)) {
    if (/(nha thau moi|sang thau moi|chuyen sang don vi moi|o lai bep theo thau)/.test(full)) {
      return pick(21, 0.95, 'Đóng bếp và nhân viên chuyển sang nhà thầu mới.');
    }
    if (/(khong co dia diem|khong dieu chuyen|xa qua khong chuyen|khong bo tri duoc bep)/.test(full)) {
      return pick(20, 0.95, 'Đóng bếp và không có địa điểm điều chuyển phù hợp.');
    }
    return ask(
      'Trường hợp "Đóng bếp" này nhân viên nghỉ do "Không có địa điểm điều chuyển" hay do "Sang nhà thầu mới"?',
      [
        { id: 20, hint: 'Công ty không bố trí được bếp/địa điểm phù hợp' },
        { id: 21, hint: 'Nhân viên chuyển sang làm cho nhà thầu mới' }
      ],
      'Lý do nêu đóng bếp nhưng chưa rõ nhánh Hạng mục 3.'
    );
  }
  if (/(sang nha thau moi|theo nha thau moi)/.test(primary)) {
    return pick(21, 0.93, 'Chuyển sang nhà thầu mới khi đóng bếp.');
  }

  // 4. Công ty không ký tiếp hợp đồng (id 17, 18, 19)
  if (/(khong ky tiep|khong gia han|het han hop dong.*cong ty|cong ty khong ky|cham dut hdld)/.test(primary)) {
    if (/(giam suat an|cat giam suat|it khach|giam san luong|thu hep quy mo)/.test(full)) {
      return pick(17, 0.94, 'Công ty không ký tiếp hợp đồng do giảm suất ăn.');
    }
    if (/(nang luc|khong dat yeu cau|tay nghe yeu|chuyen mon yeu|khong dap ung cong viec|thu viec khong dat)/.test(full)) {
      return pick(18, 0.93, 'Công ty không ký tiếp hợp đồng do năng lực.');
    }
    if (/(thai do|y thuc kem|di muon ve som|vo ky luat|thai do lam viec)/.test(full)) {
      return pick(19, 0.93, 'Công ty không ký tiếp hợp đồng do thái độ.');
    }
    return ask(
      'Lý do nêu "Công ty không ký tiếp hợp đồng" nhưng chưa rõ nguyên nhân cụ thể. Nguyên nhân chính là do Giảm suất ăn, Năng lực, hay Thái độ?',
      [
        { id: 17, hint: 'Do giảm suất ăn / cắt giảm quy mô bếp' },
        { id: 18, hint: 'Do năng lực chuyên môn chưa đạt' },
        { id: 19, hint: 'Do thái độ / ý thức làm việc' }
      ],
      "Thiếu nguyên nhân cụ thể dưới nhánh 'Công ty không ký tiếp hợp đồng'."
    );
  }

  // 5. Đồng nghiệp vs Xung đột vi phạm (id 15, 16, 25)
  if (/(mau thuan.*(quan ly|cap tren|bep truong|truong nhom|giam sat|sep)|khong hoa hop.*(quan ly|cap tren|bep truong)|bi quan ly)/.test(primary)) {
    return pick(15, 0.93, 'Mâu thuẫn với Quản lý / Cấp trên.');
  }
  if (/(mau thuan.*dong nghiep|khong hoa hop.*dong nghiep|bat dong.*dong nghiep)/.test(primary)) {
    return pick(16, 0.92, 'Mâu thuẫn với Đồng nghiệp.');
  }
  if (/(cai nhau|xung dot|bat hoa|khong hop tinh|to tieng)/.test(primary)) {
    return ask(
      'Lý do có đề cập mâu thuẫn/cãi nhau, nhưng chưa rõ đối tượng và tính chất. Đây là nhân viên tự nghỉ vì mâu thuẫn Quản lý/Đồng nghiệp, hay vi phạm nội quy (Xung đột với nhân viên khác)?',
      [
        { id: 15, hint: 'Tự nghỉ do mâu thuẫn Quản lý (Cấp trên)' },
        { id: 16, hint: 'Tự nghỉ do mâu thuẫn Đồng nghiệp' },
        { id: 25, hint: 'Vi phạm nội quy: Xung đột với nhân viên khác' }
      ],
      'Chưa rõ ranh giới giữa mâu thuẫn cá nhân và vi phạm nội quy.'
    );
  }

  // 6. Vấn đề cá nhân > Gia đình (id 1..5)
  if (/(cham con|trong con|nuoi con|sinh con|con nho|dua don con|con om)/.test(primary)) {
    return pick(1, 0.95, 'Lý do gia đình: chăm con.');
  }
  if (/(cham chau|trong chau|giu chau|don chau)/.test(primary)) {
    return pick(2, 0.95, 'Lý do gia đình: chăm cháu.');
  }
  if (/(cham chong|cham trong|chong om|lo cho chong)/.test(primary)) {
    return pick(3, 0.95, 'Lý do gia đình: chăm chồng/trồng.');
  }
  if (/(cham (bo|me|ba|ong|cha|nguoi than|gia dinh om|bo me)|bo me om|me om|bo om|cham soc nguoi than|phu giup gia dinh)/.test(primary)) {
    return pick(4, 0.93, 'Lý do gia đình: chăm người thân khác.');
  }
  if (/(ket hon|lay chong|lay vo|cuoi|chuyen nha|theo chong|theo vo|xay nha|viec nha cu the)/.test(primary)) {
    return pick(5, 0.9, 'Vấn đề gia đình khác.');
  }
  if (/(viec gia dinh|gia dinh co viec|ly do gia dinh|ban viec nha|hoan canh gia dinh)/.test(primary)) {
    if (/(cham con|con nho)/.test(full)) {
      return ask(
        'Lý do phỏng vấn ghi chung về gia đình, nhưng phần kế hoạch/đơn có nhắc đến con nhỏ. Xác nhận phân loại vào "Chăm con" hay "Vấn đề gia đình khác"?',
        [
          { id: 1, hint: 'Chăm con (gợi ý từ thông tin bổ trợ)' },
          { id: 5, hint: 'Vấn đề gia đình khác' },
          { id: 4, hint: 'Chăm người thân khác' }
        ],
        'Lý do phỏng vấn chung chung, cần HR xác nhận theo thông tin bổ trợ.'
      );
    }
    return ask(
      'Lý do phỏng vấn chỉ ghi chung là "việc gia đình". HR vui lòng làm rõ cụ thể hơn là Chăm con, Chăm cháu, Chăm chồng, Chăm người thân khác, hay Vấn đề gia đình khác?',
      [1, 2, 3, 4, 5],
      'Lý do gia đình chưa đủ chi tiết để chọn Hạng mục 3.'
    );
  }

  // 7. Vấn đề cá nhân > Công việc (id 11..14)
  if (/(luong|thu nhap|phuc loi|che do dai ngo|tang ca it|khong du song|luong thap|thuong)/.test(primary)) {
    return pick(12, 0.93, 'Lý do công việc: lương và phúc lợi.');
  }
  if (/(khong duoc dao tao|chua duoc huong dan|thieu dao tao|khong ai chi viec)/.test(primary)) {
    return pick(14, 0.93, 'Lý do công việc: không được đào tạo.');
  }
  if (/(moi truong|nong buc|bep nong|ca kip|gio giac|di lam xa|khoang cach|ap luc moi truong|van hoa)/.test(primary)) {
    return pick(13, 0.9, 'Lý do công việc: môi trường làm việc.');
  }
  if (/(cong viec khong phu hop|khong phu hop voi cong viec|khong hop nghe|viec nang|khong quen viec|trai nganh)/.test(primary)) {
    return pick(11, 0.91, 'Lý do công việc: công việc không phù hợp.');
  }
  if (/(ap luc|met moi voi cong viec|khong hop|chan viec)/.test(primary)) {
    return ask(
      'Lý do nêu "áp lực / không hợp" chưa rõ nguyên nhân cốt lõi. Đây là do "Công việc không phù hợp", "Môi trường làm việc", hay "Lương và phúc lợi"?',
      [
        { id: 11, hint: 'Tính chất công việc không phù hợp' },
        { id: 13, hint: 'Môi trường / ca kíp / điều kiện làm việc' },
        { id: 12, hint: 'Lương và phúc lợi chưa tương xứng' },
        { id: 15, hint: 'Mâu thuẫn với Quản lý (Cấp trên)' }
      ],
      "Cụm từ 'áp lực / không hợp' có thể thuộc nhiều nhánh dưới Công việc hoặc Đồng nghiệp."
    );
  }

  // 8. Vấn đề cá nhân > Bản thân (id 6..10)
  if (/(suc khoe|benh|dau lung|dau chan|om yeu|mang thai.*suc khoe|khong du suc|phau thuat|tai nan|di kham)/.test(primary)) {
    return pick(6, 0.95, 'Lý do bản thân: sức khỏe không tốt.');
  }
  if (/(di hoc|hoc tiep|hoc nghe|hoc dai hoc|hoc cao dang|on thi|du hoc|hoc lai xe)/.test(primary)) {
    return pick(8, 0.95, 'Lý do bản thân: đi học.');
  }
  if (/(ve que|chuyen ve que|sinh song o que|lam o que)/.test(primary)) {
    return pick(9, 0.94, 'Lý do bản thân: về quê.');
  }
  if (/(tim cong viec khac|co viec moi|chuyen viec|mo quan|tu kinh doanh|buon ban|doi nghe|cong viec moi|di lam cong ty khac|xin viec gan nha)/.test(primary)) {
    return pick(7, 0.92, 'Lý do bản thân: tìm công việc khác / tự kinh doanh.');
  }

  // 9. Too generic ("lý do cá nhân", "bận việc riêng", "xin nghỉ")
  return ask(
    `Lý do phỏng vấn "${record.reasonByInterview || '(trống)'}" chưa đủ rõ để chốt 1 trong 28 Hạng mục 3. HR vui lòng bổ sung thêm chi tiết hoặc chọn trực tiếp nhánh đúng bên dưới:`,
    [
      { id: 7, hint: 'Tìm công việc khác' },
      { id: 9, hint: 'Về quê' },
      { id: 6, hint: 'Sức khỏe không tốt' },
      { id: 10, hint: 'Vấn đề cá nhân > Bản thân > Khác' }
    ],
    'Nội dung ngắn hoặc chưa khớp rõ ràng với tiêu chuẩn 28 nhánh.'
  );
}

export async function classifyWithGemini(
  record: ExitInterviewRecord,
  items: TaxonomyItem[],
  apiKey: string
) {
  const taxonomyLines = items
    .map((it) => `${it.id}. HM1="${it.hm1}" | HM2="${it.hm2}" | HM3="${it.hm3}"`)
    .join('\n');

  const historyText = (record.clarificationHistory || [])
    .map((h, i) => `Lần hỏi ${i + 1}: AI hỏi "${h.question}" -> HR trả lời: "${h.answer}"`)
    .join('\n');

  const prompt = `Bạn là Chuyên viên phân tích Nhân sự (HR Exit Interview Analyst).
Hãy phân loại lý do nghỉ việc theo phỏng vấn vào ĐÚNG 1 trong 28 nhánh chuẩn sau đây (tuyệt đối không tự tạo tên mới):

${taxonomyLines}

QUY TẮC BẮT BUỘC:
1. Nguồn phân loại chính là "Lý do nghỉ việc theo phỏng vấn" (và câu trả lời làm rõ của HR nếu có). Các cột "Lý do theo đơn" và câu hỏi 1-5 chỉ là ngữ cảnh tham chiếu.
2. NẾU lý do chưa rõ ràng, quá chung chung (ví dụ: "việc gia đình", "lý do cá nhân", "áp lực công việc", "công ty không ký tiếp HĐ" nhưng không rõ giảm suất ăn/năng lực/thái độ) HOẶC rơi vào mục trùng nhánh (ví dụ: "Hồ sơ giả" mà không rõ có Xử lý kỷ luật hay Không xử lý kỷ luật), BẮT BUỘC trả về status = "NEED_CLARIFICATION", viết 1 câu hỏi ngắn gọn bằng tiếng Việt để hỏi lại HR, và gợi ý 2 đến 4 nhánh hợp lệ trong suggestedOptions.
3. CHỈ trả về status = "CLASSIFIED" khi lý do rõ ràng (confidence >= 0.78).

DỮ LIỆU CA PHỎNG VẤN:
- Chức vụ / Công việc: ${record.position} / ${record.jobFunction}
- Thâm niên: ${record.tenureDisplay} (${record.tenureBucket})
- Lý do nghỉ việc theo đơn: ${record.reasonByForm || '(trống)'}
- Lý do nghỉ việc theo phỏng vấn: ${record.reasonByInterview || '(trống)'}
- Câu 1 (Kế hoạch sau nghỉ): ${record.q1Plan || '(trống)'}
- Câu 2 (Điều kiện làm việc): ${record.q2Equipment || '(trống)'}
- Câu 3 (Điều hài lòng): ${record.q3Satisfaction || '(trống)'}
- Câu 4 (Đề xuất): ${record.q4Suggestion || '(trống)'}
- Câu 5 (Ý kiến khác): ${record.q5Other || '(trống)'}
${historyText ? `- Lịch sử làm rõ:\n${historyText}` : ''}

Trả về JSON theo đúng schema:
{
  "status": "CLASSIFIED" | "NEED_CLARIFICATION",
  "hm1": "string (rỗng nếu NEED_CLARIFICATION)",
  "hm2": "string (rỗng nếu NEED_CLARIFICATION)",
  "hm3": "string (rỗng nếu NEED_CLARIFICATION)",
  "confidence": 0.0 đến 1.0,
  "rationale": "Giải thích ngắn gọn 1 câu bằng tiếng Việt",
  "clarificationQuestion": "Câu hỏi hỏi lại HR nếu NEED_CLARIFICATION, ngược lại để rỗng",
  "suggestedOptions": [
    { "hm1": "...", "hm2": "...", "hm3": "...", "hint": "Mô tả ngắn" }
  ]
}`;

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.1,
        responseMimeType: 'application/json'
      }
    })
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini API HTTP ${res.status}: ${errText.slice(0, 200)}`);
  }

  const data = await res.json();
  const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
  const parsed = JSON.parse(rawText);

  if (parsed.status === 'CLASSIFIED') {
    const valid = findTaxonomyItem(items, parsed.hm1, parsed.hm2, parsed.hm3);
    if (valid) {
      return {
        status: 'CLASSIFIED' as const,
        hm1: valid.hm1,
        hm2: valid.hm2,
        hmKey: valid.key,
        hm3: valid.hm3,
        confidence: Number(parsed.confidence) || 0.9,
        aiRationale: parsed.rationale || 'Phân loại bởi Gemini AI.',
        clarificationQuestion: '',
        suggestedOptions: [],
        classifierEngine: 'gemini-2.5-flash'
      };
    }
  }

  const validSuggestions = (parsed.suggestedOptions || [])
    .map((opt: any) => {
      const m = findTaxonomyItem(items, opt.hm1, opt.hm2, opt.hm3);
      return m ? { hm1: m.hm1, hm2: m.hm2, hmKey: m.key, hm3: m.hm3, hint: opt.hint || '' } : null;
    })
    .filter(Boolean);

  return {
    status: 'NEED_CLARIFICATION' as const,
    hm1: '',
    hm2: '',
    hmKey: '',
    hm3: '',
    confidence: Number(parsed.confidence) || 0.45,
    aiRationale: parsed.rationale || 'Cần HR xác nhận thêm thông tin.',
    clarificationQuestion:
      parsed.clarificationQuestion ||
      'Lý do phỏng vấn chưa đủ rõ ràng. HR vui lòng bổ sung chi tiết hoặc chọn nhánh phân loại bên dưới.',
    suggestedOptions:
      validSuggestions.length > 0
        ? validSuggestions
        : [makeOption(items, 7), makeOption(items, 11), makeOption(items, 10)].filter((o): o is ExitInterviewClarificationOption => o !== null),
    classifierEngine: 'gemini-2.5-flash'
  };
}

export async function classifyInterview(
  record: ExitInterviewRecord,
  options: { apiKey?: string; forceRules?: boolean; normalizeChamChong?: boolean } = {}
) {
  const items = TAXONOMY_28_ITEMS.map((item) =>
    options.normalizeChamChong && item.hm3 === 'Chăm trồng'
      ? { ...item, hm3: 'Chăm chồng' }
      : item
  );
  const apiKey = options.apiKey || process.env.GEMINI_API_KEY || '';

  // 1. Chạy nhanh bộ luật ngữ nghĩa offline (tốc độ < 1ms, độ chính xác cao cho các lý do rõ ràng)
  const ruleResult = classifyWithRules(record, items);
  if (ruleResult.status === 'CLASSIFIED' && ruleResult.confidence >= 0.88) {
    return ruleResult;
  }

  // 2. Với các ca mơ hồ hoặc có từ khóa đa nghĩa, nếu có API key thì gọi Gemini phân tích sâu
  if (apiKey && !options.forceRules) {
    try {
      return await classifyWithGemini(record, items, apiKey);
    } catch (err: any) {
      ruleResult.aiRationale = `${ruleResult.aiRationale} (Dự phòng offline: ${err.message})`;
      return ruleResult;
    }
  }
  return ruleResult;
}

/* ==================== DASHBOARD AGGREGATOR ==================== */

export function aggregateExitDashboard(
  interviews: ExitInterviewRecord[],
  filters: ExitFilters = {},
  options: { normalizeChamChong?: boolean } = {}
): ExitDashboardData {
  const items = TAXONOMY_28_ITEMS.map((item) =>
    options.normalizeChamChong && item.hm3 === 'Chăm trồng'
      ? { ...item, hm3: 'Chăm chồng' }
      : item
  );

  const filtered = interviews.filter((r) => {
    if (filters.fromDate && r.exitDateIso && r.exitDateIso < filters.fromDate) return false;
    if (filters.toDate && r.exitDateIso && r.exitDateIso > filters.toDate) return false;
    if (filters.khoi && filters.khoi !== 'ALL' && r.khoi !== filters.khoi) return false;
    if (filters.ban && filters.ban !== 'ALL' && r.ban !== filters.ban) return false;
    if (filters.phong && filters.phong !== 'ALL' && r.phong !== filters.phong) return false;
    if (filters.position && filters.position !== 'ALL' && r.position !== filters.position) return false;
    if (filters.employeeType && filters.employeeType !== 'ALL' && r.employeeType !== filters.employeeType) return false;
    if (filters.interviewer && filters.interviewer !== 'ALL' && r.interviewer !== filters.interviewer) return false;
    if (filters.tenureBucket && filters.tenureBucket !== 'ALL' && r.tenureBucket !== filters.tenureBucket) return false;
    if (filters.status && filters.status !== 'ALL' && r.status !== filters.status) return false;
    if (filters.search) {
      const q = filters.search.toLowerCase().trim();
      const match =
        r.employeeId.toLowerCase().includes(q) ||
        r.fullName.toLowerCase().includes(q) ||
        r.reasonByInterview.toLowerCase().includes(q) ||
        r.hm3.toLowerCase().includes(q) ||
        r.phong.toLowerCase().includes(q);
      if (!match) return false;
    }
    return true;
  });

  const total = filtered.length;
  const classifiedRows = filtered.filter((r) => r.hm1 && r.hm2 && r.hm3);
  const needClarificationCount = filtered.filter((r) => r.status === 'NEED_CLARIFICATION').length;
  const pendingCount = filtered.filter((r) => r.status === 'PENDING').length;
  const confirmedCount = classifiedRows.length;

  // 1. By HM1
  const byHm1 = HM1_ORDER.map((hm1) => {
    const count = classifiedRows.filter((r) => r.hm1 === hm1).length;
    return {
      hm1,
      count,
      pct: confirmedCount > 0 ? Math.round((count / confirmedCount) * 1000) / 10 : 0
    };
  });

  // 2. By HM2
  const byHm2 = HM2_LIST.map((entry) => {
    const count = classifiedRows.filter((r) => r.hm1 === entry.hm1 && r.hm2 === entry.hm2).length;
    return {
      ...entry,
      count,
      pct: confirmedCount > 0 ? Math.round((count / confirmedCount) * 1000) / 10 : 0
    };
  });

  // 3. By HM3
  const byHm3 = items
    .map((item) => {
      const count = classifiedRows.filter(
        (r) => r.hm1 === item.hm1 && r.hm2 === item.hm2 && r.hm3 === item.hm3
      ).length;
      return {
        ...item,
        count,
        pct: confirmedCount > 0 ? Math.round((count / confirmedCount) * 1000) / 10 : 0
      };
    })
    .sort((a, b) => b.count - a.count || a.id - b.id);

  // 4. By Position × HM1
  const posMap = new Map<string, { position: string; total: number; hm1Counts: Record<string, number>; unclassified: number }>();
  for (const r of filtered) {
    const pos = r.position || 'Chưa xác định';
    if (!posMap.has(pos)) {
      posMap.set(pos, {
        position: pos,
        total: 0,
        hm1Counts: Object.fromEntries(HM1_ORDER.map((k) => [k, 0])),
        unclassified: 0
      });
    }
    const entry = posMap.get(pos)!;
    entry.total++;
    if (r.hm1 && entry.hm1Counts[r.hm1] !== undefined) entry.hm1Counts[r.hm1]++;
    else entry.unclassified++;
  }
  const byPosition = Array.from(posMap.values())
    .map((x) => ({
      ...x,
      pct: total > 0 ? Math.round((x.total / total) * 1000) / 10 : 0
    }))
    .sort((a, b) => b.total - a.total || a.position.localeCompare(b.position, 'vi'));

  // 5. By Job Function × HM1
  const jobMap = new Map<string, { jobFunction: string; total: number; hm1Counts: Record<string, number>; unclassified: number }>();
  for (const r of filtered) {
    const jf = r.jobFunction || 'Chưa xác định';
    if (!jobMap.has(jf)) {
      jobMap.set(jf, {
        jobFunction: jf,
        total: 0,
        hm1Counts: Object.fromEntries(HM1_ORDER.map((k) => [k, 0])),
        unclassified: 0
      });
    }
    const entry = jobMap.get(jf)!;
    entry.total++;
    if (r.hm1 && entry.hm1Counts[r.hm1] !== undefined) entry.hm1Counts[r.hm1]++;
    else entry.unclassified++;
  }
  const byJobFunction = Array.from(jobMap.values())
    .map((x) => ({
      ...x,
      pct: total > 0 ? Math.round((x.total / total) * 1000) / 10 : 0
    }))
    .sort((a, b) => b.total - a.total || a.jobFunction.localeCompare(b.jobFunction, 'vi'));

  // 6. By Tenure × HM1
  const byTenure = TENURE_BUCKETS.map((bucket) => {
    const rows = filtered.filter((r) => (r.tenureBucket || 'Chưa xác định') === bucket.label);
    const hm1Counts = Object.fromEntries(HM1_ORDER.map((k) => [k, 0]));
    let unclassified = 0;
    for (const r of rows) {
      if (r.hm1 && hm1Counts[r.hm1] !== undefined) hm1Counts[r.hm1]++;
      else unclassified++;
    }
    return {
      bucketId: bucket.id,
      tenureBucket: bucket.label,
      total: rows.length,
      pct: total > 0 ? Math.round((rows.length / total) * 1000) / 10 : 0,
      hm1Counts,
      unclassified
    };
  });

  const uniqueSorted = (arr: (string | undefined)[]) =>
    Array.from(new Set(arr.filter((x): x is string => Boolean(x)))).sort((a, b) =>
      a.localeCompare(b, 'vi')
    );

  return {
    kpi: {
      total,
      confirmedCount,
      needClarificationCount,
      pendingCount,
      byHm1
    },
    byHm1,
    byHm2,
    byHm3,
    byPosition,
    byJobFunction,
    byTenure,
    filterOptions: {
      khoi: uniqueSorted(interviews.map((r) => r.khoi)),
      ban: uniqueSorted(interviews.map((r) => r.ban)),
      phong: uniqueSorted(interviews.map((r) => r.phong)),
      position: uniqueSorted(interviews.map((r) => r.position)),
      employeeType: uniqueSorted(interviews.map((r) => r.employeeType || '').filter(Boolean)),
      interviewer: uniqueSorted(interviews.map((r) => r.interviewer || '').filter(Boolean)),
      tenureBucket: TENURE_BUCKETS.map((b) => b.label)
    },
    filteredCount: total
  };
}

/* ==================== GOOGLE SHEET & CSV PARSER ==================== */

export function toGoogleSheetCsvUrl(inputUrl: string): string {
  const url = String(inputUrl || '').trim();
  if (!url) throw new Error('Vui lòng nhập đường dẫn Google Sheets.');

  if (url.includes('output=csv') || url.includes('format=csv')) {
    return url;
  }

  const idMatch = url.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (!idMatch) {
    throw new Error('Đường dẫn Google Sheets không hợp lệ. Vui lòng dán link dạng https://docs.google.com/spreadsheets/d/...');
  }
  const sheetId = idMatch[1];
  const gidMatch = url.match(/[?&#]gid=(\d+)/);
  if (gidMatch) {
    return `https://docs.google.com/spreadsheets/d/${sheetId}/export?format=csv&gid=${gidMatch[1]}`;
  }
  // No gid in URL -> use /export?format=csv without &gid=0 to prevent HTTP 400 with Excel imported files
  return `https://docs.google.com/spreadsheets/d/${sheetId}/export?format=csv`;
}

export function parseDelimitedText(text: string, forceDelimiter: string | null = null): string[][] {
  const clean = String(text || '').replace(/^\uFEFF/, '');
  if (!clean.trim()) return [];

  let delimiter = forceDelimiter;
  if (!delimiter) {
    const firstLine = clean.split(/\r?\n/).find((l) => l.trim().length > 0) || '';
    const tabCount = (firstLine.match(/\t/g) || []).length;
    const commaCount = (firstLine.match(/,/g) || []).length;
    const semiCount = (firstLine.match(/;/g) || []).length;
    if (tabCount >= 3 && tabCount >= commaCount) delimiter = '\t';
    else if (semiCount > commaCount && commaCount === 0) delimiter = ';';
    else delimiter = ',';
  }

  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    const next = clean[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === delimiter) {
        row.push(field.trim());
        field = '';
      } else if (ch === '\r' && next === '\n') {
        row.push(field.trim());
        rows.push(row);
        row = [];
        field = '';
        i++;
      } else if (ch === '\n' || ch === '\r') {
        row.push(field.trim());
        rows.push(row);
        row = [];
        field = '';
      } else {
        field += ch;
      }
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field.trim());
    rows.push(row);
  }

  return rows.filter((r) => r.some((cell) => cell !== ''));
}

function normHeader(s: any): string {
  return String(s || '')
    .replace(/^\uFEFF/, '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/\s+/g, ' ');
}

const FIELD_MATCHERS = [
  { key: 'tt', test: (h: string) => h === 'tt' || h === 'stt' || h === 'so thu tu' },
  { key: 'khoi', test: (h: string) => h === 'khoi' || h.includes('khoi') },
  { key: 'ban', test: (h: string) => h === 'ban' || h === 'bo phan' },
  { key: 'phong', test: (h: string) => h === 'phong' || h === 'phong ban' || h.includes('bep') || h.includes('dia diem') },
  { key: 'employeeId', test: (h: string) => h.includes('ma nhan vien') || h === 'ma nv' || h === 'mnv' || h === 'emp id' },
  { key: 'fullName', test: (h: string) => h.includes('ho va ten') || h === 'ho ten' || h === 'ten nhan vien' },
  { key: 'birthDate', test: (h: string) => h.includes('ngay sinh') || h === 'dob' || h === 'nam sinh' },
  { key: 'hireDate', test: (h: string) => h.includes('ngay vao') || h.includes('ngay nhan viec') },
  { key: 'jobFunction', test: (h: string) => h === 'cong viec' || h.includes('vi tri cong viec') },
  { key: 'position', test: (h: string) => h === 'chuc vu' || h.includes('chuc danh') },
  { key: 'employeeType', test: (h: string) => h.includes('loai nhan vien') || h.includes('phan loai') || h === 'loai nv' },
  { key: 'exitDate', test: (h: string) => h.includes('ngay nghi') || h.includes('ngay thoi viec') },
  { key: 'reasonByForm', test: (h: string) => h.includes('theo don') || (h.includes('ly do') && !h.includes('phong van')) },
  { key: 'reasonByInterview', test: (h: string) => h.includes('ly do') && h.includes('phong van') && !h.includes('hang muc') },
  { key: 'hm1', test: (h: string) => h.includes('hang muc 1') || h === 'hm1' },
  { key: 'hm2', test: (h: string) => h.includes('hang muc 2') || h === 'hm2' },
  { key: 'hm3', test: (h: string) => h.includes('hang muc 3') || h === 'hm3' },
  { key: 'q1Plan', test: (h: string) => h.startsWith('1.') || h.includes('ke hoach') },
  { key: 'q2Equipment', test: (h: string) => h.startsWith('2.') || h.includes('trang bi du dieu kien') },
  { key: 'q3Satisfaction', test: (h: string) => h.startsWith('3.') || h.includes('hai long') },
  { key: 'q4Suggestion', test: (h: string) => h.startsWith('4.') || h.includes('de xuat') },
  { key: 'q5Other', test: (h: string) => h.startsWith('5.') || h.includes('y kien khac') },
  { key: 'interviewer', test: (h: string) => h.includes('nguoi phu trach') || h.includes('nhan vien phu trach') || h === 'phu trach' },
  { key: 'interviewDate', test: (h: string) => h.includes('ngay phong van') || h === 'ngay pv' }
];

export function detectColumnMap(headerRow: string[]): Record<string, number> {
  const map: Record<string, number> = {};
  headerRow.forEach((col, idx) => {
    const h = normHeader(col);
    for (const matcher of FIELD_MATCHERS) {
      if (map[matcher.key] === undefined && matcher.test(h)) {
        map[matcher.key] = idx;
        break;
      }
    }
  });
  return map;
}

export function mapRowsToInterviews(rows: string[][], sourceLabel = 'import'): ExitInterviewRecord[] {
  if (!rows || rows.length < 2) return [];

  let headerIdx = 0;
  let colMap = detectColumnMap(rows[0]);
  for (let i = 0; i < Math.min(5, rows.length); i++) {
    const m = detectColumnMap(rows[i]);
    if (Object.keys(m).length >= Object.keys(colMap).length) {
      headerIdx = i;
      colMap = m;
    }
  }

  const get = (row: string[], key: string) => {
    const idx = colMap[key];
    return idx !== undefined && row[idx] !== undefined ? String(row[idx]).trim() : '';
  };

  const results: ExitInterviewRecord[] = [];
  for (let i = headerIdx + 1; i < rows.length; i++) {
    const row = rows[i];
    const empId = get(row, 'employeeId');
    const fullName = get(row, 'fullName');
    const position = get(row, 'position');
    const exitDate = get(row, 'exitDate');
    const reasonByInterview = get(row, 'reasonByInterview');
    const reasonByForm = get(row, 'reasonByForm');

    // Skip empty rows or template rows that ONLY have Mã nhân viên pre-filled
    if (!fullName && !position && !exitDate && !reasonByInterview && !reasonByForm) continue;

    const hireDate = get(row, 'hireDate');
    const birthDate = get(row, 'birthDate');
    const employeeType = get(row, 'employeeType');
    const interviewer = get(row, 'interviewer');
    const interviewDate = get(row, 'interviewDate');
    const tenure = calculateTenure(hireDate, exitDate);

    let jf = get(row, 'jobFunction');
    let pos = get(row, 'position');
    if (!jf && pos) {
      const deduced = findJobByPosition(pos);
      if (deduced) jf = deduced;
    }
    if (!pos && jf) {
      const jObj = DEFAULT_JOB_POSITIONS.find((j) => j.name === jf);
      if (jObj && jObj.chucVus.length > 0) pos = jObj.chucVus[0];
    }

    const existingHm1 = get(row, 'hm1');
    const existingHm2 = get(row, 'hm2');
    const existingHm3 = get(row, 'hm3');
    const hasExisting = Boolean(existingHm1 && existingHm2 && existingHm3);

    results.push({
      id: `EX-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
      tt: get(row, 'tt') || String(results.length + 1),
      khoi: get(row, 'khoi') || 'Chưa phân Khối',
      ban: get(row, 'ban') || 'Chưa phân Ban',
      phong: get(row, 'phong') || 'Chưa phân Phòng',
      employeeId: empId || `NV${String(results.length + 1).padStart(4, '0')}`,
      fullName: fullName || '(Chưa ghi tên)',
      birthDate,
      jobFunction: jf || 'Chưa xác định',
      position: pos || 'Chưa xác định',
      employeeType,
      hireDate,
      exitDate,
      ...tenure,
      reasonByForm,
      reasonByInterview,
      q1Plan: get(row, 'q1Plan'),
      q2Equipment: get(row, 'q2Equipment'),
      q3Satisfaction: get(row, 'q3Satisfaction'),
      q4Suggestion: get(row, 'q4Suggestion'),
      q5Other: get(row, 'q5Other'),
      interviewer,
      interviewDate,
      hm1: existingHm1,
      hm2: existingHm2,
      hm3: existingHm3,
      hmKey: hasExisting ? `${existingHm1}|${existingHm2}` : '',
      status: hasExisting ? 'CONFIRMED' : 'PENDING',
      confidence: hasExisting ? 1 : 0,
      classifierEngine: hasExisting ? 'pre-filled' : '',
      aiRationale: '',
      clarificationQuestion: '',
      suggestedOptions: [],
      clarificationHistory: [],
      source: sourceLabel,
      updatedAt: new Date().toISOString()
    });
  }

  return results;
}

export async function fetchGoogleSheetInterviews(sheetUrl: string) {
  const csvUrl = toGoogleSheetCsvUrl(sheetUrl);
  const res = await fetch(csvUrl, {
    headers: { 'User-Agent': 'ExitInterviewAgent/1.0' },
    redirect: 'follow'
  });
  if (!res.ok) {
    throw new Error(
      `Không thể đọc Google Sheet (HTTP ${res.status}). Hãy đảm bảo Sheet đang bật chia sẻ "Bất kỳ ai có đường liên kết đều có thể xem" hoặc xuất bản lên web (CSV).`
    );
  }
  const text = await res.text();
  if (text.trim().startsWith('<!DOCTYPE html') || text.includes('accounts.google.com')) {
    throw new Error(
      'Google Sheet đang ở chế độ riêng tư (yêu cầu đăng nhập). Vui lòng bật quyền xem công khai hoặc tải xuống file CSV / Copy-Paste trực tiếp vào ứng dụng.'
    );
  }
  const rows = parseDelimitedText(text, ',');
  const interviews = mapRowsToInterviews(rows, 'google-sheet');
  const rawDataRows = Math.max(0, rows.length - 1);
  return { csvUrl, rawDataRows, totalRows: interviews.length, interviews };
}

/* ==================== OOXML (.XLSX) EXPORTER ==================== */

const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  CRC_TABLE[n] = c >>> 0;
}
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function buildZip(entries: Array<{ name: string; data: Buffer | string }>): Buffer {
  const localParts: Buffer[] = [];
  const centralParts: Buffer[] = [];
  let offset = 0;

  for (const { name, data } of entries) {
    const nameBuf = Buffer.from(name, 'utf8');
    const rawBuf = Buffer.isBuffer(data) ? data : Buffer.from(data, 'utf8');
    const compBuf = zlib.deflateRawSync(rawBuf);
    const crc = crc32(rawBuf);

    const local = Buffer.alloc(30 + nameBuf.length);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0, 6);
    local.writeUInt16LE(8, 8);
    local.writeUInt16LE(0, 10);
    local.writeUInt16LE(0, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(compBuf.length, 18);
    local.writeUInt32LE(rawBuf.length, 22);
    local.writeUInt16LE(nameBuf.length, 26);
    local.writeUInt16LE(0, 28);
    nameBuf.copy(local, 30);
    localParts.push(local, compBuf);

    const central = Buffer.alloc(46 + nameBuf.length);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0, 8);
    central.writeUInt16LE(8, 10);
    central.writeUInt16LE(0, 12);
    central.writeUInt16LE(0, 14);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(compBuf.length, 20);
    central.writeUInt32LE(rawBuf.length, 24);
    central.writeUInt16LE(nameBuf.length, 28);
    central.writeUInt16LE(0, 30);
    central.writeUInt16LE(0, 32);
    central.writeUInt16LE(0, 34);
    central.writeUInt16LE(0, 36);
    central.writeUInt32LE(0, 38);
    central.writeUInt32LE(offset, 42);
    nameBuf.copy(central, 46);
    centralParts.push(central);

    offset += local.length + compBuf.length;
  }

  const centralSize = centralParts.reduce((s, b) => s + b.length, 0);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralSize, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, ...centralParts, eocd]);
}

function esc(v: any): string {
  return String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function colLetter(idx: number): string {
  let s = '';
  let n = idx + 1;
  while (n > 0) {
    const r = (n - 1) % 26;
    s = String.fromCharCode(65 + r) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}

function cellXml(r: number, c: number, value: any, style = 0): string {
  const ref = `${colLetter(c)}${r}`;
  if (value === null || value === undefined || value === '') {
    return `<c r="${ref}" s="${style}"/>`;
  }
  if (typeof value === 'number' && Number.isFinite(value)) {
    return `<c r="${ref}" s="${style}"><v>${value}</v></c>`;
  }
  return `<c r="${ref}" t="inlineStr" s="${style}"><is><t>${esc(value)}</t></is></c>`;
}

function buildSheetXml(
  rows: Array<{ r: number; ht?: number; cells: Array<{ c: number; v: any; s?: number }> }>,
  colWidths: number[],
  merges: string[] = []
): string {
  const colsXml = colWidths
    .map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`)
    .join('');
  const rowsXml = rows
    .map((rowObj) => {
      const cells = rowObj.cells.map((cell) => cellXml(rowObj.r, cell.c, cell.v, cell.s ?? 0)).join('');
      const ht = rowObj.ht ? ` ht="${rowObj.ht}" customHeight="1"` : '';
      return `<row r="${rowObj.r}"${ht}>${cells}</row>`;
    })
    .join('');
  const mergeXml = merges.length
    ? `<mergeCells count="${merges.length}">${merges.map((m) => `<mergeCell ref="${m}"/>`).join('')}</mergeCells>`
    : '';

  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <sheetViews><sheetView workbookViewId="0"/></sheetViews>
  <sheetFormatPr defaultRowHeight="20"/>
  <cols>${colsXml}</cols>
  <sheetData>${rowsXml}</sheetData>
  ${mergeXml}
  <pageSetup orientation="landscape" fitToWidth="1" fitToHeight="0"/>
</worksheet>`;
}

const STYLES_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <numFmts count="1">
    <numFmt numFmtId="164" formatCode="0.0&quot;%&quot;"/>
  </numFmts>
  <fonts count="5">
    <font><sz val="10"/><name val="Calibri"/></font>
    <font><b/><sz val="14"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>
    <font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>
    <font><b/><sz val="10"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>
    <font><b/><sz val="10"/><color rgb="FF0F172A"/><name val="Calibri"/></font>
  </fonts>
  <fills count="7">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF1E3A5F"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF2563EB"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFEFF6FF"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFFEF3C7"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFDCFCE7"/></patternFill></fill>
  </fills>
  <borders count="2">
    <border><left/><right/><top/><bottom/><diagonal/></border>
    <border>
      <left style="thin"><color rgb="FFCBD5E1"/></left>
      <right style="thin"><color rgb="FFCBD5E1"/></right>
      <top style="thin"><color rgb="FFCBD5E1"/></top>
      <bottom style="thin"><color rgb="FFCBD5E1"/></bottom>
      <diagonal/>
    </border>
  </borders>
  <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
  <cellXfs count="11">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0"/>
    <xf numFmtId="0" fontId="1" fillId="2" borderId="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf>
    <xf numFmtId="0" fontId="2" fillId="3" borderId="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf>
    <xf numFmtId="0" fontId="3" fillId="2" borderId="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="0" fillId="0" borderId="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="0" fillId="0" borderId="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
    <xf numFmtId="164" fontId="0" fillId="0" borderId="1" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
    <xf numFmtId="0" fontId="4" fillId="4" borderId="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf>
    <xf numFmtId="0" fontId="4" fillId="4" borderId="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
    <xf numFmtId="0" fontId="4" fillId="5" borderId="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <xf numFmtId="0" fontId="4" fillId="6" borderId="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
  </cellXfs>
</styleSheet>`;

export function generateExitReportXlsx(
  interviews: ExitInterviewRecord[],
  filters: ExitFilters = {},
  options: { normalizeChamChong?: boolean; hidePii?: boolean } = {}
): Buffer {
  const items = TAXONOMY_28_ITEMS.map((item) =>
    options.normalizeChamChong && item.hm3 === 'Chăm trồng'
      ? { ...item, hm3: 'Chăm chồng' }
      : item
  );
  const dash = aggregateExitDashboard(interviews, filters, options);
  const filteredRows = interviews.filter((r) => {
    if (filters.fromDate && r.exitDateIso && r.exitDateIso < filters.fromDate) return false;
    if (filters.toDate && r.exitDateIso && r.exitDateIso > filters.toDate) return false;
    if (filters.khoi && filters.khoi !== 'ALL' && r.khoi !== filters.khoi) return false;
    if (filters.ban && filters.ban !== 'ALL' && r.ban !== filters.ban) return false;
    if (filters.phong && filters.phong !== 'ALL' && r.phong !== filters.phong) return false;
    if (filters.position && filters.position !== 'ALL' && r.position !== filters.position) return false;
    if (filters.employeeType && filters.employeeType !== 'ALL' && r.employeeType !== filters.employeeType) return false;
    if (filters.interviewer && filters.interviewer !== 'ALL' && r.interviewer !== filters.interviewer) return false;
    if (filters.tenureBucket && filters.tenureBucket !== 'ALL' && r.tenureBucket !== filters.tenureBucket) return false;
    return true;
  });

  // Sheet 1: Dashboard_Tong_hop
  const s1Rows: Array<{ r: number; ht?: number; cells: Array<{ c: number; v: any; s?: number }> }> = [];
  const s1Merges: string[] = [];
  let r = 1;

  s1Rows.push({
    r,
    ht: 30,
    cells: [{ c: 0, v: 'BÁO CÁO PHÂN LOẠI PHỎNG VẤN NGHỈ VIỆC (EXIT INTERVIEW DASHBOARD)', s: 1 }]
  });
  s1Merges.push(`A${r}:G${r}`);
  r++;

  const nowStr = new Date().toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });
  s1Rows.push({
    r,
    cells: [
      { c: 0, v: `Ngày xuất: ${nowStr}`, s: 4 },
      { c: 2, v: `Tổng số ca: ${dash.kpi.total}`, s: 7 },
      { c: 4, v: `Đã phân loại: ${dash.kpi.confirmedCount}`, s: 10 },
      { c: 6, v: `Cần làm rõ: ${dash.kpi.needClarificationCount}`, s: 9 }
    ]
  });
  s1Merges.push(`A${r}:B${r}`, `C${r}:D${r}`, `E${r}:F${r}`);
  r += 2;

  // 1. Phân loại theo Hạng mục 1
  s1Rows.push({ r, ht: 24, cells: [{ c: 0, v: '1. PHÂN LOẠI THEO LÝ DO NGHỈ VIỆC (HẠNG MỤC 1)', s: 2 }] });
  s1Merges.push(`A${r}:D${r}`);
  r++;
  s1Rows.push({
    r,
    ht: 22,
    cells: [
      { c: 0, v: 'Hạng mục 1', s: 3 },
      { c: 1, v: 'Số lượng', s: 3 },
      { c: 2, v: 'Tỷ lệ (%)', s: 3 }
    ]
  });
  r++;
  for (const item of dash.byHm1) {
    s1Rows.push({
      r,
      cells: [
        { c: 0, v: item.hm1, s: 4 },
        { c: 1, v: item.count, s: 5 },
        { c: 2, v: item.pct, s: 6 }
      ]
    });
    r++;
  }
  s1Rows.push({
    r,
    cells: [
      { c: 0, v: 'Tổng đã phân loại', s: 7 },
      { c: 1, v: dash.kpi.confirmedCount, s: 8 },
      { c: 2, v: dash.kpi.confirmedCount > 0 ? 100 : 0, s: 6 }
    ]
  });
  r += 2;

  // 1B. Chi tiết 28 nhánh HM1 -> HM2 -> HM3
  s1Rows.push({ r, ht: 24, cells: [{ c: 0, v: '1B. CHI TIẾT LÝ DO NGHỈ VIỆC (HẠNG MỤC 1 → 2 → 3)', s: 2 }] });
  s1Merges.push(`A${r}:E${r}`);
  r++;
  s1Rows.push({
    r,
    ht: 22,
    cells: [
      { c: 0, v: 'Hạng mục 1', s: 3 },
      { c: 1, v: 'Hạng mục 2', s: 3 },
      { c: 2, v: 'Hạng mục 3', s: 3 },
      { c: 3, v: 'Số lượng', s: 3 },
      { c: 4, v: 'Tỷ lệ (%)', s: 3 }
    ]
  });
  r++;
  for (const item of dash.byHm3) {
    if (item.count === 0) continue;
    s1Rows.push({
      r,
      cells: [
        { c: 0, v: item.hm1, s: 4 },
        { c: 1, v: item.hm2, s: 4 },
        { c: 2, v: item.hm3, s: 4 },
        { c: 3, v: item.count, s: 5 },
        { c: 4, v: item.pct, s: 6 }
      ]
    });
    r++;
  }
  r++;

  // 2. Chức vụ
  s1Rows.push({ r, ht: 24, cells: [{ c: 0, v: '2. PHÂN LOẠI THEO CHỨC VỤ CÔNG VIỆC', s: 2 }] });
  s1Merges.push(`A${r}:G${r}`);
  r++;
  s1Rows.push({
    r,
    ht: 24,
    cells: [
      { c: 0, v: 'Chức vụ', s: 3 },
      { c: 1, v: 'Vấn đề cá nhân', s: 3 },
      { c: 2, v: 'Vấn đề công ty', s: 3 },
      { c: 3, v: 'Vi phạm nội quy', s: 3 },
      { c: 4, v: 'Chưa phân loại', s: 3 },
      { c: 5, v: 'Tổng cộng', s: 3 },
      { c: 6, v: 'Tỷ trọng (%)', s: 3 }
    ]
  });
  r++;
  for (const row of dash.byPosition) {
    s1Rows.push({
      r,
      cells: [
        { c: 0, v: row.position, s: 4 },
        { c: 1, v: row.hm1Counts['Vấn đề cá nhân'] || 0, s: 5 },
        { c: 2, v: row.hm1Counts['Vấn đề công ty'] || 0, s: 5 },
        { c: 3, v: row.hm1Counts['Vi phạm nội quy'] || 0, s: 5 },
        { c: 4, v: row.unclassified, s: 5 },
        { c: 5, v: row.total, s: 8 },
        { c: 6, v: row.pct, s: 6 }
      ]
    });
    r++;
  }
  r++;

  // 3. Thâm niên
  s1Rows.push({ r, ht: 24, cells: [{ c: 0, v: '3. PHÂN LOẠI THEO THÂM NIÊN LÀM VIỆC', s: 2 }] });
  s1Merges.push(`A${r}:G${r}`);
  r++;
  s1Rows.push({
    r,
    ht: 24,
    cells: [
      { c: 0, v: 'Nhóm thâm niên', s: 3 },
      { c: 1, v: 'Vấn đề cá nhân', s: 3 },
      { c: 2, v: 'Vấn đề công ty', s: 3 },
      { c: 3, v: 'Vi phạm nội quy', s: 3 },
      { c: 4, v: 'Chưa phân loại', s: 3 },
      { c: 5, v: 'Tổng cộng', s: 3 },
      { c: 6, v: 'Tỷ trọng (%)', s: 3 }
    ]
  });
  r++;
  for (const row of dash.byTenure) {
    s1Rows.push({
      r,
      cells: [
        { c: 0, v: row.tenureBucket, s: 4 },
        { c: 1, v: row.hm1Counts['Vấn đề cá nhân'] || 0, s: 5 },
        { c: 2, v: row.hm1Counts['Vấn đề công ty'] || 0, s: 5 },
        { c: 3, v: row.hm1Counts['Vi phạm nội quy'] || 0, s: 5 },
        { c: 4, v: row.unclassified, s: 5 },
        { c: 5, v: row.total, s: 8 },
        { c: 6, v: row.pct, s: 6 }
      ]
    });
    r++;
  }

  const sheet1Xml = buildSheetXml(s1Rows, [28, 28, 30, 16, 16, 14, 15], s1Merges);

  // Sheet 2: Du_lieu_phan_loai
  const s2Headers = [
    ...SHEET_24_COLUMNS,
    'Khóa (HM1|HM2)',
    'Thâm niên',
    'Nhóm thâm niên',
    'Trạng thái phân loại'
  ];
  const s2Rows: Array<{ r: number; ht?: number; cells: Array<{ c: number; v: string | number; s: number }> }> = [
    {
      r: 1,
      ht: 30,
      cells: s2Headers.map((h, i) => ({ c: i, v: h, s: 3 }))
    }
  ];
  filteredRows.forEach((rec, idx) => {
    const vals = [
      rec.tt || idx + 1,
      rec.khoi,
      rec.ban,
      rec.phong,
      rec.employeeId,
      options.hidePii ? '***' : rec.fullName,
      rec.birthDate || '',
      rec.hireDate,
      rec.jobFunction,
      rec.position,
      rec.employeeType || '',
      rec.exitDate,
      rec.reasonByForm,
      rec.reasonByInterview,
      rec.hm1,
      rec.hm2,
      rec.hm3,
      rec.q1Plan,
      rec.q2Equipment,
      rec.q3Satisfaction,
      rec.q4Suggestion,
      rec.q5Other,
      rec.interviewer || '',
      rec.interviewDate || '',
      rec.hmKey,
      rec.tenureDisplay,
      rec.tenureBucket,
      rec.status === 'CONFIRMED'
        ? 'Đã xác nhận'
        : rec.status === 'CLASSIFIED'
        ? 'AI đã phân loại'
        : rec.status === 'NEED_CLARIFICATION'
        ? 'Cần làm rõ'
        : 'Chờ phân loại'
    ];
    s2Rows.push({
      r: idx + 2,
      cells: vals.map((v, c) => ({
        c,
        v,
        s: c === 27 ? (rec.status === 'NEED_CLARIFICATION' ? 9 : rec.hm1 ? 10 : 4) : 4
      }))
    });
  });

  const sheet2Xml = buildSheetXml(
    s2Rows,
    [6, 14, 16, 18, 14, 22, 14, 14, 18, 16, 14, 14, 28, 36, 20, 26, 26, 24, 24, 24, 24, 20, 18, 14, 30, 15, 15, 18]
  );

  // Sheet 3: Tieu_chuan_3_cap
  const s3Rows = [
    {
      r: 1,
      ht: 26,
      cells: [
        { c: 0, v: 'STT', s: 3 },
        { c: 1, v: 'Hạng mục 1', s: 3 },
        { c: 2, v: 'Hạng mục 2', s: 3 },
        { c: 3, v: 'Khóa (HM1|HM2)', s: 3 },
        { c: 4, v: 'Hạng mục 3', s: 3 }
      ]
    },
    ...items.map((it, idx) => ({
      r: idx + 2,
      cells: [
        { c: 0, v: it.id, s: 5 },
        { c: 1, v: it.hm1, s: 4 },
        { c: 2, v: it.hm2, s: 4 },
        { c: 3, v: it.key, s: 4 },
        { c: 4, v: it.hm3, s: 4 }
      ]
    }))
  ];
  const sheet3Xml = buildSheetXml(s3Rows, [8, 22, 32, 46, 32]);

  const contentTypes = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
  <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
  <Override PartName="/xl/worksheets/sheet2.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
  <Override PartName="/xl/worksheets/sheet3.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
</Types>`;

  const rootRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`;

  const workbook = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>
    <sheet name="Dashboard_Tong_hop" sheetId="1" r:id="rId1"/>
    <sheet name="Du_lieu_phan_loai" sheetId="2" r:id="rId2"/>
    <sheet name="Tieu_chuan_3_cap" sheetId="3" r:id="rId3"/>
  </sheets>
</workbook>`;

  const wbRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet2.xml"/>
  <Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet3.xml"/>
  <Relationship Id="rId4" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`;

  return buildZip([
    { name: '[Content_Types].xml', data: contentTypes },
    { name: '_rels/.rels', data: rootRels },
    { name: 'xl/workbook.xml', data: workbook },
    { name: 'xl/_rels/workbook.xml.rels', data: wbRels },
    { name: 'xl/styles.xml', data: STYLES_XML },
    { name: 'xl/worksheets/sheet1.xml', data: sheet1Xml },
    { name: 'xl/worksheets/sheet2.xml', data: sheet2Xml },
    { name: 'xl/worksheets/sheet3.xml', data: sheet3Xml }
  ]);
}

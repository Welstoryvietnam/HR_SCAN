import type { CurriculumTemplate, CurriculumTemplateModule, Trainer, TrainingCategory } from './types';

export const WELSTORY_TRAINING_CATEGORIES: {
  id: TrainingCategory;
  label: string;
  description: string;
  badgeClass: string;
}[] = [
  {
    id: 'Thăng tiến',
    label: 'Thăng tiến',
    description: 'Đào tạo chuẩn hóa năng lực cho lộ trình thăng tiến chức danh bếp và DDV/GS',
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
  },
  {
    id: 'Hội nhập',
    label: 'Hội nhập',
    description: 'Đào tạo hội nhập bắt buộc dành cho nhân viên mới gia nhập công ty',
    badgeClass: 'bg-teal-50 text-teal-700 border-teal-200',
  },
  {
    id: 'Nguồn kế cận',
    label: 'Nguồn kế cận',
    description: 'Đào tạo phát triển đội ngũ quản lý nguồn Trưởng địa điểm và AM',
    badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  },
  {
    id: 'Tuyển ngoài',
    label: 'Tuyển ngoài',
    description: 'Đào tạo chuẩn hóa chuyên môn cho nhân sự tuyển dụng bên ngoài',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
  },
];

const OWNER_NAMES = [
  'Nhân sự',
  'Bếp trưởng, AM',
  'CA',
  'ATVS',
  'CX',
  'Địa điểm',
  'Operation Support',
  'Business Planning',
  'GA',
  'Audit',
  'Trưởng địa điểm',
  'CS',
  'AI Leader',
  'AM, SM người Việt',
  'Samsung Vietnam L&D',
  'AM',
] as const;

export const WELSTORY_DEFAULT_TRAINERS: Trainer[] = OWNER_NAMES.map((owner, idx) => {
  const isExternal = owner.toLowerCase().includes('samsung vietnam l&d');
  return {
    id: `trn-ws-${String(idx + 1).padStart(2, '0')}`,
    code: `GV-WS-${String(idx + 1).padStart(2, '0')}`,
    name: owner,
    email: '',
    phone: '',
    specialty: owner,
    organization: isExternal ? 'Samsung Vietnam L&D' : 'Samsung Welstory Vietnam (Nội bộ)',
    isInternal: !isExternal,
    bio: 'Đơn vị / đầu mối phụ trách đào tạo theo khung chương trình chuẩn Samsung Welstory Vietnam.',
    rating: 5.0,
  };
});

type RawModuleTuple = [title: string, durationHours: number | null, owner: string, content?: string];

interface RawProgramTemplate {
  id: string;
  code: string;
  category: TrainingCategory;
  title: string;
  description: string;
  targetAudience: string;
  department: string;
  responsiblePerson: string;
  location: string;
  passingScore: number;
  rawModules: RawModuleTuple[];
}

const RAW_TEMPLATES: RawProgramTemplate[] = [
  {
    id: 'tpl-tt-bc',
    code: 'TT-BC',
    category: 'Thăng tiến',
    title: 'Thăng tiến Bếp phụ lên Bếp chính',
    description:
      'Khung chương trình đào tạo thăng tiến từ Bếp phụ lên Bếp chính (SOP chế biến, ATVS, ATLĐ, CSKH, thực hành Học viện Ẩm thực & OJT tại địa điểm).',
    targetAudience: 'Bếp phụ đủ điều kiện thăng tiến lên Bếp chính',
    department: 'Vận hành Bếp / Địa điểm',
    responsiblePerson: 'Nhân sự',
    location: 'Văn phòng / Học viện Ẩm thực / Địa điểm',
    passingScore: 70,
    rawModules: [
      ['Chính sách nhân sự và vai trò của Bếp chính', 2, 'Nhân sự'],
      ['Chia sẻ kinh nghiệm thực tế của Bếp chính', 1, 'Bếp trưởng, AM'],
      ['Lý thuyết chế biến món ăn, SOP', 18, 'CA'],
      ['Tiêu chuẩn ATVS thăng tiến Bếp chính', 6, 'ATVS'],
      ['An toàn lao động', 2.5, 'ATVS'],
      ['Kỹ năng chăm sóc khách hàng', 3, 'CX'],
      ['Đánh giá và thực hành tập trung tại Học viện Ẩm thực', 12, 'CA'],
      ['Đào tạo thực hành tại địa điểm', null, 'Địa điểm'],
      ['Thi kết thúc', 3, 'Nhân sự'],
    ],
  },
  {
    id: 'tpl-tt-pbt',
    code: 'TT-PBT',
    category: 'Thăng tiến',
    title: 'Thăng tiến Bếp chính lên Phó Bếp Trưởng',
    description:
      'Khung chương trình đào tạo thăng tiến từ Bếp chính lên Phó Bếp Trưởng (quản lý thực đơn, chi phí, chế biến, ATVS, ATLĐ, CSKH, tin học văn phòng & OJT).',
    targetAudience: 'Bếp chính đủ điều kiện thăng tiến lên Phó Bếp Trưởng',
    department: 'Vận hành Bếp / Địa điểm',
    responsiblePerson: 'Nhân sự',
    location: 'Văn phòng / Địa điểm',
    passingScore: 70,
    rawModules: [
      ['Vai trò, nhiệm vụ của PBT', 1, 'Nhân sự', '- Hệ giá trị Welstory\n- Vai trò, trách nhiệm của PBT'],
      ['Chia sẻ kinh nghiệm thực tế của PBT', 1, 'Bếp trưởng, AM'],
      ['Kiến thức nhân sự', 3, 'Nhân sự'],
      ['Tiêu chuẩn ATVS thăng tiến PBT', 3, 'ATVS'],
      ['An toàn lao động', 3, 'ATVS'],
      ['Quản lý thực đơn', 3, 'Operation Support'],
      ['Quản lý chi phí', 3, 'Business Planning'],
      ['Quản lý công tác chế biến món ăn', 3, 'CA'],
      ['Kỹ năng chăm sóc khách hàng', 3, 'CX'],
      ['Tin học văn phòng', 12, 'Nhân sự'],
      ['Đào tạo thực hành tại địa điểm', null, 'Địa điểm'],
      ['Thi kết thúc', 3, 'Nhân sự'],
    ],
  },
  {
    id: 'tpl-tt-bt',
    code: 'TT-BT',
    category: 'Thăng tiến',
    title: 'Thăng tiến Phó Bếp Trưởng lên Bếp Trưởng',
    description:
      'Khung chương trình đào tạo thăng tiến từ Phó Bếp Trưởng lên Bếp Trưởng (quản lý vận hành bếp, ATVS, chi phí, thực đơn & lập kế hoạch).',
    targetAudience: 'Phó Bếp Trưởng đủ điều kiện thăng tiến lên Bếp Trưởng',
    department: 'Vận hành Bếp / Địa điểm',
    responsiblePerson: 'Nhân sự',
    location: 'Văn phòng / Địa điểm',
    passingScore: 75,
    rawModules: [
      ['Vai trò, nhiệm vụ của Bếp Trưởng', 1, 'Nhân sự', '- Hệ giá trị Welstory\n- Vai trò, trách nhiệm của Bếp Trưởng'],
      ['Chia sẻ kinh nghiệm thực tế của Bếp Trưởng', 1, 'Bếp trưởng, AM'],
      ['Kiến thức nhân sự', 3, 'Nhân sự'],
      ['Tiêu chuẩn ATVS thăng tiến Bếp trưởng', 6, 'ATVS'],
      ['An toàn lao động', 3, 'ATVS'],
      ['Quản lý thực đơn', 3, 'Operation Support'],
      ['Quản lý chi phí', 3, 'Business Planning'],
      ['Kỹ năng chăm sóc khách hàng', 3, 'CX'],
      ['Tin học văn phòng', 6, 'Nhân sự'],
      ['Kỹ năng lập kế hoạch, giao tiếp và làm việc nhóm', 2.5, 'Nhân sự'],
    ],
  },
  {
    id: 'tpl-tt-gs3',
    code: 'TT-GS3',
    category: 'Thăng tiến',
    title: 'Thăng tiến DDV/ GS II lên DDV/ GS III',
    description:
      'Khung chương trình đào tạo thăng tiến DDV/ GS II lên DDV/ GS III (ATVS, ATLĐ, nhân sự, CSKH, SAP dành riêng cho DDV & tin học văn phòng).',
    targetAudience: 'DDV / Giám sát bậc II thăng tiến lên bậc III',
    department: 'Vận hành / Dinh dưỡng & Giám sát',
    responsiblePerson: 'Nhân sự',
    location: 'Văn phòng / Phòng đào tạo',
    passingScore: 70,
    rawModules: [
      ['Vai trò, nhiệm vụ của DDV/ GS III', 1, 'Nhân sự', '- Hệ giá trị Welstory\n- Vai trò, trách nhiệm của DDV/ GS III'],
      ['An toàn lao động', 2.5, 'ATVS'],
      ['Tiêu chuẩn ATVS thăng tiến DDV/ GS III', 6, 'ATVS'],
      ['Kiến thức nhân sự', 3, 'Nhân sự'],
      ['Kỹ năng chăm sóc khách hàng', 3, 'CX'],
      ['Kỹ năng sử dụng SAP (chỉ DDV học)', 12, 'Operation Support'],
      ['Tin học văn phòng', 6, 'Nhân sự'],
    ],
  },
  {
    id: 'tpl-tt-gs4',
    code: 'TT-GS4',
    category: 'Thăng tiến',
    title: 'Thăng tiến DDV/ GS III lên DDV/ GS IV',
    description:
      'Khung chương trình đào tạo thăng tiến DDV/ GS III lên DDV/ GS IV (ATVS, ATLĐ, nhân sự, CSKH, quản lý thực đơn & kỹ năng lập kế hoạch, giao tiếp, làm việc nhóm).',
    targetAudience: 'DDV / Giám sát bậc III thăng tiến lên bậc IV',
    department: 'Vận hành / Dinh dưỡng & Giám sát',
    responsiblePerson: 'Nhân sự',
    location: 'Văn phòng / Phòng đào tạo',
    passingScore: 75,
    rawModules: [
      ['Vai trò, nhiệm vụ của DDV/ GS IV', 1, 'Nhân sự', '- Hệ giá trị Welstory\n- Vai trò, trách nhiệm của DDV/ GS IV'],
      ['An toàn lao động', 2.5, 'ATVS'],
      ['Tiêu chuẩn ATVS thăng tiến DDV/ GS IV', 6, 'ATVS'],
      ['Kiến thức nhân sự', 3, 'Nhân sự'],
      ['Kỹ năng chăm sóc khách hàng', 3, 'CX'],
      ['Quản lý thực đơn', 2, 'Operation Support'],
      ['Kỹ năng lập kế hoạch, giao tiếp và làm việc nhóm', null, 'Nhân sự'],
    ],
  },
  {
    id: 'tpl-hn-nvm',
    code: 'HN-NVM',
    category: 'Hội nhập',
    title: 'Đào tạo hội nhập nhân viên mới',
    description:
      'Khung chương trình đào tạo hội nhập bắt buộc cho nhân viên mới (PCCC & CNCH, ATVS, Đạo đức kinh doanh & bảo mật thông tin, Chính sách nhân sự, ATLĐ).',
    targetAudience: 'Toàn bộ nhân viên mới gia nhập Samsung Welstory Vietnam',
    department: 'Toàn công ty',
    responsiblePerson: 'Nhân sự',
    location: 'Văn phòng / Phòng đào tạo',
    passingScore: 70,
    rawModules: [
      ['Phòng cháy chữa cháy và CNCH', 1, 'GA'],
      ['Kiến thức An toàn vệ sinh', 2, 'ATVS'],
      ['Đạo đức kinh doanh và bảo mật thông tin', 0.5, 'Audit'],
      ['Chính sách nhân sự', 2, 'Nhân sự'],
      ['Kiến thức An toàn lao động', 0.75, 'ATVS'],
    ],
  },
  {
    id: 'tpl-nkc-tdd',
    code: 'NKC-TDD',
    category: 'Nguồn kế cận',
    title: 'Nguồn trưởng địa điểm',
    description:
      'Khung chương trình đào tạo nguồn kế cận Trưởng địa điểm (Quản lý VOC, ATVSTP, ATLĐ, SAP, P/L & KPI, giải quyết vấn đề, ứng dụng AI, OJT & báo cáo cuối khóa).',
    targetAudience: 'Nhân sự nguồn quy hoạch chức danh Trưởng địa điểm',
    department: 'Vận hành Địa điểm',
    responsiblePerson: 'Nhân sự',
    location: 'Văn phòng / Địa điểm',
    passingScore: 75,
    rawModules: [
      [
        'Vai trò, trách nhiệm của Trưởng địa điểm',
        1,
        'Nhân sự',
        '- Hệ giá trị Welstory\n- Vai trò, trách nhiệm của trưởng địa điểm',
      ],
      ['Chia sẻ kinh nghiệm, Chân dung trưởng địa điểm', 1, 'Trưởng địa điểm'],
      ['Kiến thức nhân sự (Quan hệ lao động, Chi phí nhân sự)', 3, 'Nhân sự'],
      ['Chăm sóc khách hàng: Quản lý VOC', 3, 'CS'],
      ['Quản lý an toàn vệ sinh thực phẩm', 4, 'ATVS'],
      ['Quản lý an toàn lao động', 2, 'ATVS'],
      ['Quản lý thực đơn', 2, 'Operation Support'],
      ['Sử dụng hệ thống: Module liên quan đến quản lý thực đơn chi phí trên SAP', 2, 'Operation Support'],
      ['Quản lý P/L (Lỗ lãi)', 3, 'Business Planning', 'Phổ biến phương thức quản lý chỉ số KPI'],
      ['Kỹ năng giải quyết vấn đề trong suất ăn công nghiệp', 4, 'Nhân sự'],
      ['Tin học văn phòng', 3, 'Nhân sự'],
      [
        'Hướng dẫn sử dụng một số công cụ AI trong công việc',
        1.5,
        'AI Leader',
        '- Tra cứu thông tin\n- Lên ý tưởng, kế hoạch công việc',
      ],
      ['Đào tạo thực hành tại địa điểm', null, 'Trưởng địa điểm'],
      ['Báo cáo cuối khóa', 3, 'Nhân sự'],
    ],
  },
  {
    id: 'tpl-nkc-am',
    code: 'NKC-AM',
    category: 'Nguồn kế cận',
    title: 'Nguồn AM',
    description:
      'Khung chương trình đào tạo nguồn kế cận AM (Tư duy quản lý, Đạo đức KD, ATLĐ/ATVS/CSKH cấp quản lý, thực đơn, chi phí, kỹ năng Samsung Vietnam L&D, OJT & báo cáo cuối khóa).',
    targetAudience: 'Nhân sự nguồn quy hoạch chức danh Area Manager (AM)',
    department: 'Quản lý Vận hành (AM)',
    responsiblePerson: 'Nhân sự',
    location: 'Văn phòng / Samsung Vietnam L&D / Địa điểm',
    passingScore: 80,
    rawModules: [
      [
        'Vai trò, trách nhiệm của AM',
        2,
        'Nhân sự',
        '- Hệ giá trị Welstory\n- Khái niệm và vai trò của người quản lý.\n- Tư duy của người quản lý hiện đại.\n- Kiến thức và kỹ năng cần có để trở thành một người quản lý thành công.\n- Vai trò và nhiệm vụ đối với người QUẢN LÝ tại Công ty.',
      ],
      ['Đạo đức kinh doanh và bảo mật thông tin', 0.5, 'Audit'],
      ['Chia sẻ kinh nghiệm thực tế của Quản lý tại Welstory', 1, 'AM, SM người Việt'],
      ['Kiến thức nhân sự thực tế', 3, 'Nhân sự'],
      ['Vai trò của quản lý trong công tác quản lý ATLĐ', 3, 'ATVS'],
      ['Vai trò của quản lý trong công tác quản lý ATVS', 3, 'ATVS'],
      ['Vai trò của quản lý trong công tác CSKH', 3, 'CX'],
      ['Quản lý thực đơn', 3, 'Operation Support'],
      ['Quản lý chi phí', 3, 'Business Planning'],
      ['Tin học văn phòng', 12, 'Nhân sự'],
      [
        'Đào tạo kỹ năng',
        6,
        'Samsung Vietnam L&D',
        '- Kỹ năng quan hệ, đối ứng với khách hàng\n- Kỹ năng báo cáo\n- Kỹ năng quản lý xung đột',
      ],
      ['Đào tạo thực hành tại địa điểm', null, 'AM'],
      ['Báo cáo cuối khóa', 3, 'Nhân sự'],
    ],
  },
  {
    id: 'tpl-tn-bc',
    code: 'TN-BC',
    category: 'Tuyển ngoài',
    title: 'Tuyển ngoài bếp chính',
    description:
      'Khung chương trình đào tạo chuẩn hóa đầu vào cho Bếp chính tuyển ngoài (chính sách NS, lý thuyết chế biến SOP, ATVS, ATLĐ, CSKH, thực hành Học viện Ẩm thực, OJT & thi kết thúc).',
    targetAudience: 'Ứng viên Bếp chính tuyển dụng bên ngoài',
    department: 'Vận hành Bếp / Địa điểm',
    responsiblePerson: 'Nhân sự',
    location: 'Văn phòng / Học viện Ẩm thực / Địa điểm',
    passingScore: 70,
    rawModules: [
      ['Chính sách nhân sự và vai trò của Bếp chính', 2, 'Nhân sự'],
      ['Chia sẻ kinh nghiệm thực tế của Bếp chính', 1, 'Bếp trưởng, AM'],
      ['Lý thuyết chế biến món ăn, SOP', 18, 'CA'],
      ['Tiêu chuẩn ATVS thăng tiến Bếp chính', 6, 'ATVS'],
      ['An toàn lao động', 2.5, 'ATVS'],
      ['Kỹ năng chăm sóc khách hàng', 3, 'CX'],
      ['Đánh giá và thực hành tập trung tại Học viện Ẩm thực', 12, 'CA'],
      ['Đào tạo thực hành tại địa điểm', null, 'Địa điểm'],
      ['Thi kết thúc', 3, 'Nhân sự'],
    ],
  },
];

function buildTemplateModules(programCode: string, rawModules: RawModuleTuple[]): CurriculumTemplateModule[] {
  return rawModules.map(([title, durationHours, owner, content], index) => {
    const lower = title.toLowerCase();
    const isOjt = lower.includes('thực hành tại địa điểm');
    const isCulinary = lower.includes('học viện ẩm thực');
    return {
      code: `${programCode}-M${String(index + 1).padStart(2, '0')}`,
      title,
      ...(content ? { content } : {}),
      durationHours,
      unit: 'giờ',
      owner,
      trainingType: isOjt ? 'OJT' : 'Offline',
      location: isOjt ? 'Tại địa điểm' : isCulinary ? 'Học viện Ẩm thực' : 'Phòng đào tạo Welstory',
      orderIndex: index + 1,
    };
  });
}

export const WELSTORY_CURRICULUM_TEMPLATES: CurriculumTemplate[] = RAW_TEMPLATES.map(
  ({ rawModules, ...meta }) => ({
    ...meta,
    modules: buildTemplateModules(meta.code, rawModules),
  })
);

export function getTemplateTotalHours(template: CurriculumTemplate): number {
  return template.modules.reduce((sum, m) => sum + (m.durationHours ?? 0), 0);
}

export function getTemplateOjtCount(template: CurriculumTemplate): number {
  return template.modules.filter((m) => m.trainingType === 'OJT' || m.durationHours === null).length;
}

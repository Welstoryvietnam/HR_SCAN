export interface CrudPermission {
  view: boolean;   // Đọc (Xem)
  create: boolean; // Thêm (Tạo mới)
  edit: boolean;   // Sửa (Cập nhật)
  delete: boolean; // Xóa
}

export type RoleMatrixKey =
  | 'nhan_vien_tuyen_dung'
  | 'nhan_vien_y_te'
  | 'nhan_vien_quan_ly_ho_so'
  | 'nhan_vien_dao_tao'
  | 'nhan_vien_cham_cong'
  | 'truong_nhom_cnb'
  | 'truong_nhom_tuyen_dung'
  | 'admin';

export interface RoleColumnDefinition {
  key: RoleMatrixKey;
  index: number;
  label: string;
  shortLabel: string;
  description: string;
  accent: 'sky' | 'teal' | 'amber' | 'emerald' | 'indigo' | 'purple';
  headerBg: string;
  cellBg: string;
  badgeCls: string;
  activeTabCls: string;
}

export const ROLE_DEFINITIONS: RoleColumnDefinition[] = [
  {
    key: 'nhan_vien_tuyen_dung',
    index: 1,
    label: '1. Nhân viên tuyển dụng',
    shortLabel: 'Tuyển dụng',
    description: 'Tiếp nhận ứng viên, quét CCCD, đăng ký KSK tuyển dụng',
    accent: 'sky',
    headerBg: 'bg-sky-50/70',
    cellBg: 'bg-sky-50/15',
    badgeCls: 'bg-sky-100 text-sky-800 border-sky-200',
    activeTabCls: 'bg-sky-600 text-white border-sky-600 shadow-sm',
  },
  {
    key: 'nhan_vien_y_te',
    index: 2,
    label: '2. Nhân viên y tế',
    shortLabel: 'Y tế',
    description: 'Theo dõi lịch khám, cập nhật kết quả KSK & thống kê Y tế',
    accent: 'teal',
    headerBg: 'bg-teal-50/70',
    cellBg: 'bg-teal-50/15',
    badgeCls: 'bg-teal-100 text-teal-800 border-teal-200',
    activeTabCls: 'bg-teal-600 text-white border-teal-600 shadow-sm',
  },
  {
    key: 'nhan_vien_quan_ly_ho_so',
    index: 3,
    label: '3. Nhân viên quản lý hồ sơ',
    shortLabel: 'Quản lý hồ sơ',
    description: 'Rà soát, lưu trữ, cập nhật hồ sơ nhân sự & thông tin hộ gia đình',
    accent: 'amber',
    headerBg: 'bg-amber-50/70',
    cellBg: 'bg-amber-50/15',
    badgeCls: 'bg-amber-100 text-amber-800 border-amber-200',
    activeTabCls: 'bg-amber-600 text-white border-amber-600 shadow-sm',
  },
  {
    key: 'truong_nhom_cnb',
    index: 4,
    label: '4. Trưởng nhóm C&B',
    shortLabel: 'Trưởng nhóm C&B',
    description: 'Quản lý tiêu chuẩn lương, phụ cấp, BHXH & phê duyệt chế độ',
    accent: 'emerald',
    headerBg: 'bg-emerald-50/70',
    cellBg: 'bg-emerald-50/15',
    badgeCls: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    activeTabCls: 'bg-emerald-600 text-white border-emerald-600 shadow-sm',
  },
  {
    key: 'truong_nhom_tuyen_dung',
    index: 5,
    label: '5. Trưởng nhóm tuyển dụng',
    shortLabel: 'Tuyển dụng nhóm',
    description: 'Giám sát toàn bộ quy trình tuyển dụng, KSK, điều phối phòng ban',
    accent: 'indigo',
    headerBg: 'bg-indigo-50/70',
    cellBg: 'bg-indigo-50/15',
    badgeCls: 'bg-indigo-100 text-indigo-800 border-indigo-200',
    activeTabCls: 'bg-indigo-600 text-white border-indigo-600 shadow-sm',
  },
  {
    key: 'nhan_vien_dao_tao',
    index: 6,
    label: '6. Nhân viên đào tạo',
    shortLabel: 'Đào tạo (L&D)',
    description: 'Full quyền module Đào tạo (L&D); xem Luật LĐ, Nội quy LĐ; tra cứu & đăng ký SOP',
    accent: 'indigo',
    headerBg: 'bg-blue-50/70',
    cellBg: 'bg-blue-50/15',
    badgeCls: 'bg-blue-100 text-blue-800 border-blue-200',
    activeTabCls: 'bg-blue-600 text-white border-blue-600 shadow-sm',
  },
  {
    key: 'nhan_vien_cham_cong',
    index: 7,
    label: '7. Nhân viên chấm công',
    shortLabel: 'Chấm công',
    description: 'Xem & chỉnh sửa Hồ sơ nhân sự (không xóa); Phỏng vấn nghỉ việc; Luật LĐ/Nội quy; Tra cứu & Đăng ký SOP',
    accent: 'emerald',
    headerBg: 'bg-emerald-50/70',
    cellBg: 'bg-emerald-50/15',
    badgeCls: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    activeTabCls: 'bg-emerald-600 text-white border-emerald-600 shadow-sm',
  },
  {
    key: 'admin',
    index: 8,
    label: '8. Admin (Full quyền)',
    shortLabel: 'Admin',
    description: 'Toàn quyền quản trị hệ thống, cấu hình & cấp phát tài khoản',
    accent: 'purple',
    headerBg: 'bg-purple-50/70',
    cellBg: 'bg-purple-50/15',
    badgeCls: 'bg-purple-100 text-purple-800 border-purple-200',
    activeTabCls: 'bg-purple-600 text-white border-purple-600 shadow-sm',
  },
];

export interface ModulePermissionItem {
  id: string;
  code: string;
  stt: number;
  groupName: string;
  name: string;
  description: string;
  category: 'intake' | 'health' | 'records' | 'cnb' | 'admin';
}

export type RolePermissionMatrix = Record<
  string,
  Record<RoleMatrixKey, CrudPermission>
>;

export type AccountCustomPermissionMap = Record<string, Record<string, CrudPermission>>;

export const SYSTEM_MODULES: ModulePermissionItem[] = [
  {
    id: 'sop_intake',
    code: 'A1',
    stt: 1,
    groupName: 'Nhóm A — Tiếp nhận Nhân viên mới (SOP 4 bước)',
    name: 'Bước 1 & 2: Quét CCCD/VNeID bằng AI OCR & Đối chiếu thông tin cá nhân',
    description: 'Tải ảnh CCCD/VNeID, trích xuất AI OCR, kiểm tra nhân thân và lưu bản nháp tiếp nhận.',
    category: 'intake',
  },
  {
    id: 'sop_org_assign',
    code: 'A2',
    stt: 2,
    groupName: 'Nhóm A — Tiếp nhận Nhân viên mới (SOP 4 bước)',
    name: 'Bước 3: Phân bổ Khối / Ban / Phòng, Điểm làm việc & Loại hợp đồng',
    description: 'Gán cơ cấu tổ chức (Khối > Ban > Phòng), vị trí công việc và chức vụ cho nhân viên mới.',
    category: 'intake',
  },
  {
    id: 'sop_salary_assign',
    code: 'A3',
    stt: 3,
    groupName: 'Nhóm A — Tiếp nhận Nhân viên mới (SOP 4 bước)',
    name: 'Bước 4: Áp khung Lương cơ bản, Phụ cấp, BHXH & Hoàn tất lưu hồ sơ',
    description: 'Tự động áp tiêu chuẩn lương hoặc nhập lương/phụ cấp thủ công trước khi ghi vào hệ thống.',
    category: 'intake',
  },
  {
    id: 'ksk_dang_ky',
    code: 'B1',
    stt: 4,
    groupName: 'Nhóm B — Quản lý Khám sức khỏe (KSK) Tuyển dụng',
    name: '1. Đăng ký KSK tuyển dụng & Gửi thông báo đẩy cho Y tế',
    description: 'Quét CCCD hàng loạt ứng viên, lập danh sách hẹn khám và bắn thông báo đẩy sang bộ phận Y tế.',
    category: 'health',
  },
  {
    id: 'ksk_theo_doi',
    code: 'B2',
    stt: 5,
    groupName: 'Nhóm B — Quản lý Khám sức khỏe (KSK) Tuyển dụng',
    name: '2. Theo dõi KSK tuyển dụng, Ngày khám & Ghi chú (Hạng mục khám không đạt)',
    description: 'Cập nhật ngày khám sức khỏe, trạng thái Đạt / Không đạt / Hoãn và ghi chú hạng mục khám không đạt.',
    category: 'health',
  },
  {
    id: 'ksk_tiep_nhan_sau_kham',
    code: 'B3',
    stt: 6,
    groupName: 'Nhóm B — Quản lý Khám sức khỏe (KSK) Tuyển dụng',
    name: '3. Tiếp nhận sau KSK (Chuyển nhân viên mới / Không nhận việc / Chuyển địa điểm)',
    description: 'Danh sách ứng viên đã thực hiện KSK (Đạt & Không đạt) từ Bước 2 chuyển sang để tích chọn phương án tiếp nhận.',
    category: 'health',
  },
  {
    id: 'ksk_tieu_chuan',
    code: 'B4',
    stt: 7,
    groupName: 'Nhóm B — Quản lý Khám sức khỏe (KSK) Tuyển dụng',
    name: '4. Tiêu chuẩn KSK tuyển dụng & Danh mục Phòng khám / Nhà cung cấp',
    description: 'Tra cứu và thiết lập ma trận 15 hạng mục khám theo từng Phòng/Bếp và quản lý đơn vị khám.',
    category: 'health',
  },
  {
    id: 'ksk_dashboard',
    code: 'B5',
    stt: 8,
    groupName: 'Nhóm B — Quản lý Khám sức khỏe (KSK) Tuyển dụng',
    name: '7. Dashboard thống kê KSK tuyển dụng & Xuất báo cáo Excel KSK',
    description: 'Xem biểu đồ tỷ lệ Đạt/Không đạt theo Phòng/Ban và xuất file Excel báo cáo KSK nhiều sheet.',
    category: 'health',
  },
  {
    id: 'ho_so_nhan_su',
    code: 'C1',
    stt: 9,
    groupName: 'Nhóm C — Quản lý Hồ sơ Nhân sự & Dữ liệu C&B',
    name: 'Bảng Hồ sơ Nhân sự — Thông tin hành chính, Liên hệ & Hộ gia đình',
    description: 'Xem, thêm mới, chỉnh sửa (user thường sửa hồ sơ do mình đăng ký; Admin sửa tất cả), xóa và xuất Excel danh sách nhân sự.',
    category: 'records',
  },
  {
    id: 'ho_so_luong_cnb',
    code: 'C2',
    stt: 10,
    groupName: 'Nhóm C — Quản lý Hồ sơ Nhân sự & Dữ liệu C&B',
    name: 'Bảng Hồ sơ Nhân sự — Cột dữ liệu nhạy cảm (Lương, Phụ cấp, Thưởng, BHXH)',
    description: 'Quyền đọc, thêm, sửa, xóa các cột thu nhập, lương cơ bản, phụ cấp cố định/phát sinh trong bảng nhân sự.',
    category: 'cnb',
  },
  {
    id: 'quan_tri_tieu_chuan_luong',
    code: 'D1',
    stt: 11,
    groupName: 'Nhóm D — Danh mục Hệ thống, Khung Lương & Quản trị Tài khoản',
    name: 'Quản lý Bảng tiêu chuẩn lương (Sheet TieuChuanLuong)',
    description: 'Thiết lập định mức lương cơ bản, bậc lương và phụ cấp theo chức vụ trên Sheet TieuChuanLuong.',
    category: 'cnb',
  },
  {
    id: 'quan_tri_co_cau_to_chuc',
    code: 'D2',
    stt: 12,
    groupName: 'Nhóm D — Danh mục Hệ thống, Khung Lương & Quản trị Tài khoản',
    name: 'Quản lý cơ cấu tổ chức',
    description: 'Thiết lập và cập nhật sơ đồ cơ cấu tổ chức Khối > Ban > Phòng toàn công ty.',
    category: 'cnb',
  },
  {
    id: 'quan_tri_he_thong',
    code: 'D3',
    stt: 13,
    groupName: 'Nhóm D — Danh mục Hệ thống, Khung Lương & Quản trị Tài khoản',
    name: 'Quản lý Tài khoản người dùng & Cấu hình Ma trận Phân quyền (RBAC)',
    description: 'Tạo/sửa/xóa tài khoản, đặt lại mật khẩu và phân quyền Đọc/Thêm/Sửa/Xóa cho các vai trò.',
    category: 'admin',
  },
];

export const DEFAULT_ROLE_MATRIX: RolePermissionMatrix = {
  sop_intake: {
    nhan_vien_tuyen_dung: { view: true, create: true, edit: true, delete: false },
    nhan_vien_y_te: { view: false, create: false, edit: false, delete: false },
    nhan_vien_quan_ly_ho_so: { view: true, create: true, edit: true, delete: false },
    nhan_vien_dao_tao: { view: false, create: false, edit: false, delete: false },
    nhan_vien_cham_cong: { view: false, create: false, edit: false, delete: false },
    truong_nhom_cnb: { view: true, create: false, edit: false, delete: false },
    truong_nhom_tuyen_dung: { view: true, create: true, edit: true, delete: true },
    admin: { view: true, create: true, edit: true, delete: true },
  },
  sop_org_assign: {
    nhan_vien_tuyen_dung: { view: true, create: true, edit: true, delete: false },
    nhan_vien_y_te: { view: false, create: false, edit: false, delete: false },
    nhan_vien_quan_ly_ho_so: { view: true, create: true, edit: true, delete: false },
    nhan_vien_dao_tao: { view: false, create: false, edit: false, delete: false },
    nhan_vien_cham_cong: { view: false, create: false, edit: false, delete: false },
    truong_nhom_cnb: { view: true, create: false, edit: true, delete: false },
    truong_nhom_tuyen_dung: { view: true, create: true, edit: true, delete: true },
    admin: { view: true, create: true, edit: true, delete: true },
  },
  sop_salary_assign: {
    nhan_vien_tuyen_dung: { view: true, create: true, edit: true, delete: false },
    nhan_vien_y_te: { view: false, create: false, edit: false, delete: false },
    nhan_vien_quan_ly_ho_so: { view: true, create: false, edit: false, delete: false },
    nhan_vien_dao_tao: { view: false, create: false, edit: false, delete: false },
    nhan_vien_cham_cong: { view: false, create: false, edit: false, delete: false },
    truong_nhom_cnb: { view: true, create: true, edit: true, delete: true },
    truong_nhom_tuyen_dung: { view: true, create: true, edit: true, delete: false },
    admin: { view: true, create: true, edit: true, delete: true },
  },
  ksk_dang_ky: {
    nhan_vien_tuyen_dung: { view: true, create: true, edit: true, delete: false },
    nhan_vien_y_te: { view: true, create: false, edit: false, delete: false },
    nhan_vien_quan_ly_ho_so: { view: true, create: false, edit: false, delete: false },
    nhan_vien_dao_tao: { view: false, create: false, edit: false, delete: false },
    nhan_vien_cham_cong: { view: false, create: false, edit: false, delete: false },
    truong_nhom_cnb: { view: false, create: false, edit: false, delete: false },
    truong_nhom_tuyen_dung: { view: true, create: true, edit: true, delete: true },
    admin: { view: true, create: true, edit: true, delete: true },
  },
  ksk_theo_doi: {
    nhan_vien_tuyen_dung: { view: true, create: false, edit: false, delete: false },
    nhan_vien_y_te: { view: true, create: true, edit: true, delete: false },
    nhan_vien_quan_ly_ho_so: { view: true, create: false, edit: false, delete: false },
    nhan_vien_dao_tao: { view: false, create: false, edit: false, delete: false },
    nhan_vien_cham_cong: { view: false, create: false, edit: false, delete: false },
    truong_nhom_cnb: { view: false, create: false, edit: false, delete: false },
    truong_nhom_tuyen_dung: { view: true, create: true, edit: true, delete: true },
    admin: { view: true, create: true, edit: true, delete: true },
  },
  ksk_tiep_nhan_sau_kham: {
    nhan_vien_tuyen_dung: { view: true, create: true, edit: true, delete: false },
    nhan_vien_y_te: { view: true, create: false, edit: false, delete: false },
    nhan_vien_quan_ly_ho_so: { view: true, create: true, edit: true, delete: false },
    nhan_vien_dao_tao: { view: false, create: false, edit: false, delete: false },
    nhan_vien_cham_cong: { view: false, create: false, edit: false, delete: false },
    truong_nhom_cnb: { view: false, create: false, edit: false, delete: false },
    truong_nhom_tuyen_dung: { view: true, create: true, edit: true, delete: true },
    admin: { view: true, create: true, edit: true, delete: true },
  },
  ksk_tieu_chuan: {
    nhan_vien_tuyen_dung: { view: true, create: false, edit: false, delete: false },
    nhan_vien_y_te: { view: true, create: true, edit: true, delete: false },
    nhan_vien_quan_ly_ho_so: { view: true, create: false, edit: false, delete: false },
    nhan_vien_dao_tao: { view: false, create: false, edit: false, delete: false },
    nhan_vien_cham_cong: { view: false, create: false, edit: false, delete: false },
    truong_nhom_cnb: { view: true, create: false, edit: false, delete: false },
    truong_nhom_tuyen_dung: { view: true, create: false, edit: true, delete: false },
    admin: { view: true, create: true, edit: true, delete: true },
  },
  ksk_dashboard: {
    nhan_vien_tuyen_dung: { view: true, create: false, edit: false, delete: false },
    nhan_vien_y_te: { view: true, create: true, edit: true, delete: false },
    nhan_vien_quan_ly_ho_so: { view: true, create: false, edit: false, delete: false },
    nhan_vien_dao_tao: { view: false, create: false, edit: false, delete: false },
    nhan_vien_cham_cong: { view: false, create: false, edit: false, delete: false },
    truong_nhom_cnb: { view: true, create: false, edit: false, delete: false },
    truong_nhom_tuyen_dung: { view: true, create: true, edit: true, delete: false },
    admin: { view: true, create: true, edit: true, delete: true },
  },
  ho_so_nhan_su: {
    nhan_vien_tuyen_dung: { view: true, create: false, edit: false, delete: false },
    nhan_vien_y_te: { view: true, create: false, edit: false, delete: false },
    nhan_vien_quan_ly_ho_so: { view: true, create: true, edit: true, delete: true },
    nhan_vien_dao_tao: { view: false, create: false, edit: false, delete: false },
    nhan_vien_cham_cong: { view: true, create: false, edit: true, delete: false },
    truong_nhom_cnb: { view: true, create: false, edit: true, delete: false },
    truong_nhom_tuyen_dung: { view: true, create: true, edit: true, delete: false },
    admin: { view: true, create: true, edit: true, delete: true },
  },
  ho_so_luong_cnb: {
    nhan_vien_tuyen_dung: { view: false, create: false, edit: false, delete: false },
    nhan_vien_y_te: { view: false, create: false, edit: false, delete: false },
    nhan_vien_quan_ly_ho_so: { view: true, create: false, edit: false, delete: false },
    nhan_vien_dao_tao: { view: false, create: false, edit: false, delete: false },
    nhan_vien_cham_cong: { view: false, create: false, edit: false, delete: false },
    truong_nhom_cnb: { view: true, create: true, edit: true, delete: true },
    truong_nhom_tuyen_dung: { view: true, create: false, edit: false, delete: false },
    admin: { view: true, create: true, edit: true, delete: true },
  },
  quan_tri_tieu_chuan_luong: {
    nhan_vien_tuyen_dung: { view: false, create: false, edit: false, delete: false },
    nhan_vien_y_te: { view: false, create: false, edit: false, delete: false },
    nhan_vien_quan_ly_ho_so: { view: true, create: false, edit: false, delete: false },
    nhan_vien_dao_tao: { view: false, create: false, edit: false, delete: false },
    nhan_vien_cham_cong: { view: false, create: false, edit: false, delete: false },
    truong_nhom_cnb: { view: true, create: true, edit: true, delete: true },
    truong_nhom_tuyen_dung: { view: true, create: false, edit: false, delete: false },
    admin: { view: true, create: true, edit: true, delete: true },
  },
  quan_tri_co_cau_to_chuc: {
    nhan_vien_tuyen_dung: { view: true, create: false, edit: false, delete: false },
    nhan_vien_y_te: { view: false, create: false, edit: false, delete: false },
    nhan_vien_quan_ly_ho_so: { view: true, create: false, edit: false, delete: false },
    nhan_vien_dao_tao: { view: false, create: false, edit: false, delete: false },
    nhan_vien_cham_cong: { view: false, create: false, edit: false, delete: false },
    truong_nhom_cnb: { view: true, create: true, edit: true, delete: true },
    truong_nhom_tuyen_dung: { view: true, create: false, edit: false, delete: false },
    admin: { view: true, create: true, edit: true, delete: true },
  },
  quan_tri_he_thong: {
    nhan_vien_tuyen_dung: { view: false, create: false, edit: false, delete: false },
    nhan_vien_y_te: { view: false, create: false, edit: false, delete: false },
    nhan_vien_quan_ly_ho_so: { view: false, create: false, edit: false, delete: false },
    nhan_vien_dao_tao: { view: false, create: false, edit: false, delete: false },
    nhan_vien_cham_cong: { view: false, create: false, edit: false, delete: false },
    truong_nhom_cnb: { view: false, create: false, edit: false, delete: false },
    truong_nhom_tuyen_dung: { view: false, create: false, edit: false, delete: false },
    admin: { view: true, create: true, edit: true, delete: true },
  },
};

export function normalizeCrudPerm(raw: any, fallback: CrudPermission): CrudPermission {
  if (!raw || typeof raw !== 'object') return { ...fallback };
  const view = raw.view !== undefined ? Boolean(raw.view) : fallback.view;
  const edit = raw.edit !== undefined ? Boolean(raw.edit) : fallback.edit;
  const create = raw.create !== undefined ? Boolean(raw.create) : edit;
  const del = raw.delete !== undefined ? Boolean(raw.delete) : fallback.delete;
  return {
    view: view || create || edit || del,
    create,
    edit,
    delete: del,
  };
}

export function normalizeLoadedRoleMatrix(raw?: Record<string, any>): RolePermissionMatrix {
  const result: RolePermissionMatrix = { ...DEFAULT_ROLE_MATRIX };
  for (const mod of SYSTEM_MODULES) {
    const defRow = DEFAULT_ROLE_MATRIX[mod.id];
    const fallbackLegacyRow =
      mod.id === 'quan_tri_tieu_chuan_luong' || mod.id === 'quan_tri_co_cau_to_chuc'
        ? raw?.quan_tri_cnb_org
        : undefined;
    const rawRow = raw?.[mod.id] || fallbackLegacyRow || {};
    result[mod.id] = {
      nhan_vien_tuyen_dung: normalizeCrudPerm(rawRow.nhan_vien_tuyen_dung, defRow.nhan_vien_tuyen_dung),
      nhan_vien_y_te: normalizeCrudPerm(rawRow.nhan_vien_y_te, defRow.nhan_vien_y_te),
      nhan_vien_quan_ly_ho_so: normalizeCrudPerm(rawRow.nhan_vien_quan_ly_ho_so, defRow.nhan_vien_quan_ly_ho_so),
      nhan_vien_dao_tao: normalizeCrudPerm(rawRow.nhan_vien_dao_tao, defRow.nhan_vien_dao_tao),
      nhan_vien_cham_cong: normalizeCrudPerm(rawRow.nhan_vien_cham_cong, defRow.nhan_vien_cham_cong),
      truong_nhom_cnb: normalizeCrudPerm(rawRow.truong_nhom_cnb, defRow.truong_nhom_cnb),
      truong_nhom_tuyen_dung: normalizeCrudPerm(rawRow.truong_nhom_tuyen_dung, defRow.truong_nhom_tuyen_dung),
      admin: normalizeCrudPerm(rawRow.admin, defRow.admin),
    };
  }
  return result;
}

export function resolveRoleKey(acc: { role?: string; hrmRole?: string }): RoleMatrixKey {
  if (acc.role === 'admin' || acc.hrmRole === 'admin') return 'admin';
  if (acc.hrmRole === 'nhan_vien_y_te') return 'nhan_vien_y_te';
  if (acc.hrmRole === 'nhan_vien_dao_tao') return 'nhan_vien_dao_tao';
  if (acc.hrmRole === 'nhan_vien_cham_cong') return 'nhan_vien_cham_cong';
  if (acc.hrmRole === 'nhan_vien_quan_ly_ho_so' || acc.hrmRole === 'nhan_vien_nhan_su') {
    return 'nhan_vien_quan_ly_ho_so';
  }
  if (acc.hrmRole === 'truong_nhom_cnb' || acc.hrmRole === 'quan_ly_nhan_su') {
    return 'truong_nhom_cnb';
  }
  if (acc.hrmRole === 'truong_nhom_tuyen_dung') return 'truong_nhom_tuyen_dung';
  return 'nhan_vien_tuyen_dung';
}

export function getEffectivePermission(
  acc: { id?: string; role?: string; hrmRole?: string },
  moduleId: string,
  roleMatrix: RolePermissionMatrix = DEFAULT_ROLE_MATRIX,
  accountCustomPerms: AccountCustomPermissionMap = {}
): CrudPermission {
  const roleKey = resolveRoleKey(acc);
  const fallback = roleMatrix[moduleId]?.[roleKey] ||
    DEFAULT_ROLE_MATRIX[moduleId]?.[roleKey] || {
      view: false,
      create: false,
      edit: false,
      delete: false,
    };
  const customForAcc = acc.id ? accountCustomPerms[acc.id]?.[moduleId] : undefined;
  if (customForAcc) return normalizeCrudPerm(customForAcc, fallback);
  return fallback;
}

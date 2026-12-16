import React, { useState, useEffect, useMemo } from 'react';
import { UserProfile, OptimizedImageFile, EmployeeDocumentGroup, KhoiNode, NhanSuRecord } from '../types';
import {
  HEALTH_CHECK_ITEMS,
  HEALTH_CHECK_GROUP_LABELS,
  HEALTH_PRESET_TEMPLATES,
  DEFAULT_HEALTH_CHECK_STANDARDS,
  getRecruitmentItems,
  getRecruitmentMucDichKham,
  getRecruitmentGhiChu,
  HEALTH_STANDARD_GAS_CODE_GS,
  createHealthItemsMap,
  lookupOrgHierarchyForRoom,
  type HealthCheckStandardItem,
  type HealthCheckItemKey,
  type HealthCheckColumnDef,
} from '../data/healthCheckStandards';
import { safeFetchJson } from '../utils/apiHelper';
import {
  notifyNewHealthCheckRegistrations,
  publishAppNotification,
  syncHealthRegistrationsToCloud,
  fetchHealthRegistrationsFromCloud,
  fetchStep1HealthDraftsFromCloud,
  syncStep1HealthDraftsToCloud,
  HEALTH_REGISTRATIONS_CLOUD_EVENT,
} from '../utils/healthNotificationService';
import { OrgRoomAutocomplete } from './OrgRoomAutocomplete';
import { optimizeImageFile } from '../utils/imageOptimizer';
import { extractOCRGroup } from '../utils/ocrClient';
import { DEFAULT_JOB_POSITIONS } from '../data/jobPositionHierarchy';
import { DEFAULT_ORGANIZATION_HIERARCHY as DEFAULT_ORGANIZATION_HIERARCHY_FALLBACK } from '../data/organizationHierarchy';
import { RecruitmentHealthDashboard } from './RecruitmentHealthDashboard';
import { DateInputDDMMYYYY } from './DateInputDDMMYYYY';
import { formatDateDDMMYYYY, formatVietnameseNameTitleCase } from '../utils/dateFormat';
import {
  exportRecruitmentHealthExcel,
  exportRecruitmentSummaryMultiSheet,
  filterRecruitmentRecordsForExport,
  type RecruitmentExportKind,
} from '../utils/recruitmentHealthExport';
import {
  isCompletedKskStatus,
  isStep3Pushed,
  canPushToStep3,
  isStep3ConfirmedLocked,
  isStep2LockedForUser,
  getStep3ChoiceShortLabel,
  applyStep2ItemPatch,
  applyStep2SaveResults,
  applyStep2PushToStep3,
  applyStep3ToggleChoice,
  applyStep3ConfirmSave,
  isKskRegVisibleToUser,
} from '../utils/healthCheckStepLock';
import {
  Stethoscope,
  Search,
  Filter,
  Plus,
  Download,
  Copy,
  Check,
  Edit3,
  Upload,
  Trash2,
  X,
  Building2,
  MapPin,
  Clock,
  Hospital,
  FileSpreadsheet,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  Code2,
  LayoutGrid,
  Table as TableIcon,
  RotateCcw,
  ClipboardList,
  Info,
  ShieldAlert,
  UserPlus,
  FileText,
  CalendarCheck,
  Phone,
  Mail,
  Camera,
  Send,
  BarChart3,
  UserCheck,
  Lock,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';

export interface HealthcareProviderItem {
  id: string;
  tenVietTat?: string;
  tenNhaCungCap: string;
  khuVuc?: string;
  thoiGianThanhToan?: string;
  ngayBatDauHD?: string;
  ngayKetThucHD?: string;
  thoiHanHopDong?: string;
  nguoiPhuTrach?: string;
  soDienThoai?: string;
  phuTrachCongNo?: string;
  email: string;
  ghiChu: string;
  diaChi?: string;
}

export interface RecruitmentHealthRegItem {
  id: string;
  hoVaTen: string;
  soCCCD: string;
  ngaySinh: string;
  ngayCap?: string;
  ngayHetHanCCCD?: string;
  nguyenQuan?: string;
  gioiTinh: string;
  khoi: string;
  ban: string;
  phong: string;
  congViec: string;
  chucVu: string;
  nhaCungCap: string;
  ngayDangKyKham: string;
  ngayHenKham: string;
  ngayKhamSucKhoe?: string;
  nguoiDangKy: string;
  nguoiDangKyEmail?: string;
  ghiChu: string;
  ghiChuHangMucKhongDat?: string;
  soDienThoai?: string;
  phongBanKhoi?: string;
  viTriViecLam?: string;
  trangThai?: string;
  trangThaiNhanViec?: 'Chưa xử lý' | 'Đã nhận việc' | 'Không nhận việc';
  lyDoKhongNhanViec?: string;
  luaChonSauKham?: 'chuyen_nhan_vien_moi' | 'khong_nhan_viec' | 'chuyen_dia_diem' | '';
  diaDiemChuyenDen?: string;
  step3Confirmed?: boolean;
  step3ConfirmedAt?: string;
  step3ConfirmedBy?: string;
  step3Pushed?: boolean;
  step3PushedAt?: string;
  step3PushedBy?: string;
}

export { isStep3ConfirmedLocked, isStep2LockedForUser };

export interface RecruitmentStandardItem {
  id: string;
  nhomDoiTuong: string;
  chiTieuKhamBatBuoc: string[];
  luuYdacBiet: string;
}

export type HealthSubTab =
  | 'tuyen_dung_dang_ky'
  | 'tuyen_dung_theo_doi'
  | 'tuyen_dung_ket_qua'
  | 'tuyen_dung_tieu_chuan'
  | 'dinh_ky'
  | 'nha_cung_cap'
  | 'tuyen_dung_dashboard';

interface HealthCheckStandardsManagerProps {
  currentUser: UserProfile;
  onTransferToNewEmployee?: (reg: RecruitmentHealthRegItem) => void;
  activeSubTab?: HealthSubTab;
  onSubTabChange?: (tab: HealthSubTab) => void;
  onCountsChange?: (counts: {
    regs: number;
    completedRegs?: number;
    standards: number;
    providers: number;
  }) => void;
  organizationHierarchy?: KhoiNode[];
  existingRecords?: NhanSuRecord[];
}

const PHAN_LOAI_OPTIONS = ['Bếp Samsung', 'Bếp ngoài', 'OFFICE'];
const THOI_HAN_OPTIONS = [
  '6 tháng',
  '12 tháng',
  '6 tháng (bếp chính)-12 tháng (bếp phụ)',
];
const MUC_DICH_OPTIONS = ['ĐK', 'ĐK VP', 'ĐK 4C', 'ĐK & GPLĐ', 'TD & GPLĐ'];
const KHU_VUC_OPTIONS = [
  'Bắc Ninh',
  'Thái Nguyên',
  'Hà Nội',
  'Ninh Bình',
  'Phú Thọ',
  'Hải Phòng',
  'Nghệ An',
  'TP.HCM',
];
export const DEFAULT_HEALTHCARE_PROVIDERS: HealthcareProviderItem[] = [
  {
    id: 'prov-1',
    tenVietTat: 'Hữu Phúc',
    tenNhaCungCap: 'CÔNG TY TNHH Y DƯỢC HỮU PHÚC - PHÒNG KHÁM ĐA KHOA HỮU PHÚC',
    khuVuc: 'Tam Đa- Bắc Ninh',
    thoiGianThanhToan: 'Hàng tháng',
    ngayBatDauHD: '',
    ngayKetThucHD: '',
    nguoiPhuTrach: 'Ms Nguyên',
    soDienThoai: '0336.172.192',
    phuTrachCongNo: 'Ms Nguyên: 0336.172.192',
    email: 'suckhoe6666@gmail.com',
    ghiChu: '',
  },
  {
    id: 'prov-2',
    tenVietTat: 'Nhân Đức',
    tenNhaCungCap: 'CÔNG TY CỔ PHẦN BỆNH VIỆN QUỐC TẾ NHÂN ĐỨC',
    khuVuc: 'Lãm Làng, Vân Dương, TP Bắc Ninh',
    thoiGianThanhToan: 'Hàng tháng',
    ngayBatDauHD: '',
    ngayKetThucHD: '',
    nguoiPhuTrach: 'Ms Hằng',
    soDienThoai: '0962.612.119',
    phuTrachCongNo: 'Ms Hằng: 0962.612.119',
    email: 'benhvienquoctenhanduc@gmail.com',
    ghiChu: '',
  },
  {
    id: 'prov-3',
    tenVietTat: 'Ngôi Sao',
    tenNhaCungCap: 'CÔNG TY TNHH BỆNH VIỆN NGÔI SAO',
    khuVuc: 'Vạn Xuân - Thái Nguyên',
    thoiGianThanhToan: 'Hàng tháng',
    ngayBatDauHD: '',
    ngayKetThucHD: '',
    nguoiPhuTrach: 'Ms Huyền',
    soDienThoai: '0366.040.805',
    phuTrachCongNo: 'Ms Huyền: 0366.040.805',
    email: 'phongkhamngoisao@gmail.com',
    ghiChu: '',
  },
  {
    id: 'prov-4',
    tenVietTat: 'Nam Lương Sơn',
    tenNhaCungCap: 'CHI NHÁNH CÔNG TY TNHH KHÁM CHỮA BỆNH HÀ NỘI HIGHT QUALITY - BỆNH VIỆN NAM LƯƠNG SƠN',
    khuVuc: 'Hoà bình',
    thoiGianThanhToan: 'Hàng tháng',
    ngayBatDauHD: '',
    ngayKetThucHD: '',
    nguoiPhuTrach: 'Mr Trường',
    soDienThoai: '0976.321.688',
    phuTrachCongNo: 'Mr Trường: 0976.321.688',
    email: 'Truongpl0976321688@gmail.com',
    ghiChu: '',
  },
  {
    id: 'prov-5',
    tenVietTat: 'Thanh Bình',
    tenNhaCungCap: 'CÔNG TY CP ĐẠI ĐỒNG ĐƯỜNG - PK THANH BÌNH',
    khuVuc: 'Hải Dương',
    thoiGianThanhToan: 'Hàng tháng',
    ngayBatDauHD: '',
    ngayKetThucHD: '',
    nguoiPhuTrach: 'Ms Giang',
    soDienThoai: '0975.670.799',
    phuTrachCongNo: 'Ms Giang: 0975.670.799',
    email: 'giangpktb2016@gmail.com',
    ghiChu: '',
  },
  {
    id: 'prov-6',
    tenVietTat: 'Huệ Linh - Hoa Hồng',
    tenNhaCungCap: 'CÔNG TY TNHH DỊCH VỤ Y TẾ VÀ THƯƠNG MẠI HUỆ LINH - PHÒNG KHÁM ĐA KHOA Y CAO HOA HỒNG',
    khuVuc: 'Ninh Bình',
    thoiGianThanhToan: 'Hàng tháng',
    ngayBatDauHD: '',
    ngayKetThucHD: '',
    nguoiPhuTrach: 'Ms Duyên',
    soDienThoai: '0982.746.928',
    phuTrachCongNo: 'Ms Duyên: 0982.746.928',
    email: 'nueunn.ncatnservice@gmail.com, phongkhamhoahong2023@gmail.com',
    ghiChu: '',
  },
  {
    id: 'prov-7',
    tenVietTat: 'Hồng Hà - Đức Kiên',
    tenNhaCungCap: 'BỆNH VIỆN ĐA KHOA TƯ NHÂN HỒNG HÀ - ĐỨC KIÊN',
    khuVuc: 'Đống Đa, Hà Nội',
    thoiGianThanhToan: 'Hàng tháng',
    ngayBatDauHD: '',
    ngayKetThucHD: '',
    nguoiPhuTrach: 'Mr Huy',
    soDienThoai: '0941.955.567',
    phuTrachCongNo: 'Mr Huy: 0941.955.567',
    email: 'huytq@benhvienhongha.com.vn',
    ghiChu: '',
  },
  {
    id: 'prov-8',
    tenVietTat: 'Âu Cơ',
    tenNhaCungCap: 'CÔNG TY TNHH PHÁT TRIỂN Y HỌC ÂU CƠ - PHÒNG KHÁM ÂU CƠ - PHÚ HÀ',
    khuVuc: 'TX Phú Thọ',
    thoiGianThanhToan: 'Hàng tháng',
    ngayBatDauHD: '',
    ngayKetThucHD: '',
    nguoiPhuTrach: 'Ms Ngân',
    soDienThoai: '0961 166 384',
    phuTrachCongNo: 'Ms Ngân: 0961 166 384',
    email: 'phongkhamaurophuha2019@gmail.com',
    ghiChu: '',
  },
  {
    id: 'prov-9',
    tenVietTat: 'Y dược Sài Gòn',
    tenNhaCungCap: 'CÔNG TY CỔ PHẦN BỆNH VIỆN Y DƯỢC SÀI GÒN',
    khuVuc: 'Thủ Đức - HCM',
    thoiGianThanhToan: 'Hàng tháng',
    ngayBatDauHD: '',
    ngayKetThucHD: '',
    nguoiPhuTrach: 'Ms Diễm Ngọc / Mr Tường Văn',
    soDienThoai: '0354 558 010 / 0909.818.204',
    phuTrachCongNo: 'Ms Diễm Ngọc: 0354 558 010 / Mr Tường Văn: 0909.818.204',
    email: 'doanlongphu@gmail.com',
    ghiChu: '0',
  },
  {
    id: 'prov-10',
    tenVietTat: 'Long Bình',
    tenNhaCungCap: 'CÔNG TY CỔ PHẦN PHÒNG KHÁM QUỐC TẾ LONG BÌNH',
    khuVuc: 'Biên Hoà - Đồng Nai',
    thoiGianThanhToan: 'Hàng tháng',
    ngayBatDauHD: '',
    ngayKetThucHD: '',
    nguoiPhuTrach: 'Phạm Phước Tài',
    soDienThoai: '0976.769.920',
    phuTrachCongNo: 'Phạm Phước Tài: 0976.769.920',
    email: 'benhvienlongbinh@gmail.com',
    ghiChu: '',
  },
  {
    id: 'prov-11',
    tenVietTat: 'Nhân Nghĩa',
    tenNhaCungCap: 'CÔNG TY CỔ PHẦN THƯƠNG MẠI DỊCH VỤ Y TẾ NHÂN NGHĨA',
    khuVuc: 'Bình Dương',
    thoiGianThanhToan: 'Hàng tháng',
    ngayBatDauHD: '',
    ngayKetThucHD: '',
    nguoiPhuTrach: 'Mr Quang Huy',
    soDienThoai: '0378.518.568',
    phuTrachCongNo: 'Mr Quang Huy: 0378.518.568',
    email: 'pkdknn@gmail.com, hanhnongcong@gmail.com',
    ghiChu: '',
  },
  {
    id: 'prov-12',
    tenVietTat: 'Hoàn Mỹ',
    tenNhaCungCap: 'CÔNG TY CỔ PHẦN BỆNH VIỆN QUỐC TẾ HOÀN MỸ',
    khuVuc: 'Võ Cường - TP Bắc Ninh',
    thoiGianThanhToan: 'Theo quý 3 tháng/lần',
    ngayBatDauHD: '',
    ngayKetThucHD: '',
    nguoiPhuTrach: 'Ms Đặng Nga',
    soDienThoai: '0979.541.689',
    phuTrachCongNo: 'Ms Đặng Nga: 0979.541.689',
    email: 'suckhoehoanmy2020@gmail.com, dangnga281089@gmail.com',
    ghiChu: 'Lịch thanh toán có thể thay đổi theo số lượng khám hàng tháng',
  },
  {
    id: 'prov-13',
    tenVietTat: 'Đô Lương',
    tenNhaCungCap: 'BỆNH VIỆN ĐA KHOA ĐÔ LƯƠNG',
    khuVuc: 'Đô Lương - Nghệ an',
    thoiGianThanhToan: 'Theo quý 3 tháng/lần',
    ngayBatDauHD: '',
    ngayKetThucHD: '',
    nguoiPhuTrach: 'Nguyễn Đình Việt',
    soDienThoai: '0979.289.976',
    phuTrachCongNo: 'Nguyễn Đình Việt: 0979.289.976',
    email: 'Nguyendinhviet2010@gmail.com',
    ghiChu: '',
  },
  {
    id: 'prov-14',
    tenVietTat: 'An Nhiên',
    tenNhaCungCap: 'CÔNG TY TNHH DỊCH VỤ Y DƯỢC AN NHIÊN',
    khuVuc: 'Mỹ Lộc - Nam Định',
    thoiGianThanhToan: 'Theo quý 3 tháng/lần',
    ngayBatDauHD: '',
    ngayKetThucHD: '',
    nguoiPhuTrach: 'Trần Ngọc Anh',
    soDienThoai: '0843.090.097',
    phuTrachCongNo: 'Trần Ngọc Anh: 0843.090.097',
    email: 'anhngoctran2112@gmail.com',
    ghiChu: '',
  },
  {
    id: 'prov-15',
    tenVietTat: 'Đông Âu',
    tenNhaCungCap: 'CHI NHÁNH CÔNG TY CP DƯỢC PHẨM VÀ TB Y TẾ ĐÔNG ÂU - BỆNH VIỆN ĐA KHOA ĐÔNG ÂU',
    khuVuc: 'TPVinh - Nghệ an',
    thoiGianThanhToan: 'Theo quý 3 tháng/lần',
    ngayBatDauHD: '',
    ngayKetThucHD: '',
    nguoiPhuTrach: 'Mr Việt Hoàng',
    soDienThoai: '0945.353.638',
    phuTrachCongNo: 'Mr Việt Hoàng: 0945.353.638',
    email: 'viethoang46kdtvt@gmail.com',
    ghiChu: '',
  },
  {
    id: 'prov-16',
    tenVietTat: 'Hải Tiến',
    tenNhaCungCap: 'CÔNG TY CỔ PHẦN BỆNH VIỆN ĐA KHOA MEDIC HẢI TIẾN - BỆNH VIỆN ĐA KHOA HẢI TIẾN',
    khuVuc: 'Thanh hoá',
    thoiGianThanhToan: 'Theo quý 3 tháng/lần',
    ngayBatDauHD: '',
    ngayKetThucHD: '',
    nguoiPhuTrach: 'Ms Nguyệt',
    soDienThoai: '0967.770.924',
    phuTrachCongNo: 'Ms Nguyệt: 0967.770.924',
    email: 'nguyettieuthu2505@gmail.com',
    ghiChu: '',
  },
  {
    id: 'prov-17',
    tenVietTat: 'Bạch Mai',
    tenNhaCungCap: 'CÔNG TY CỔ PHẦN Y DƯỢC VĨNH PHÚC - PHÒNG KHÁM ĐA KHOA TƯ NHÂN BẠCH MAI',
    khuVuc: 'Phú Thọ',
    thoiGianThanhToan: 'Hàng tháng',
    ngayBatDauHD: '',
    ngayKetThucHD: '',
    nguoiPhuTrach: 'Ms. Mai',
    soDienThoai: '0987.038.473',
    phuTrachCongNo: 'Ms. Mai: 0987.038.473',
    email: 'yduocvinhphuc@gmail.com',
    ghiChu: 'Đang chờ hoàn thiện...',
  },
];

const NHA_CUNG_CAP_SUGGESTIONS = [
  'Hữu Phúc',
  'Nhân Đức',
  'Ngôi Sao',
  'Nam Lương Sơn',
  'Thanh Bình',
  'Huệ Linh - Hoa Hồng',
  'Hồng Hà - Đức Kiên',
  'Âu Cơ',
  'Y dược Sài Gòn',
  'Long Bình',
  'Nhân Nghĩa',
  'Hoàn Mỹ',
  'Đô Lương',
  'An Nhiên',
  'Đông Âu',
  'Hải Tiến',
  'Bạch Mai',
];

export const RECRUITMENT_CHECK_ITEMS = HEALTH_CHECK_ITEMS.filter(
  (col) =>
    ![
      'khamPhuKhoa',
      'tamSoatTuyenVu',
      'tamSoatUngThuCoTuCung',
      'sieuAmOBung',
      'nhomMauRh',
      'nhomMauABO',
    ].includes(col.key)
);

export const HealthCheckStandardsManager: React.FC<HealthCheckStandardsManagerProps> = ({
  currentUser,
  onTransferToNewEmployee,
  activeSubTab,
  onSubTabChange,
  onCountsChange,
  organizationHierarchy,
  existingRecords = [],
}) => {
  const DEFAULT_ORGANIZATION_HIERARCHY = organizationHierarchy && organizationHierarchy.length > 0 ? organizationHierarchy : DEFAULT_ORGANIZATION_HIERARCHY_FALLBACK;
  const isAdmin = currentUser.role === 'admin';
  const isMedicalStaff = !isAdmin && currentUser.hrmRole === 'nhan_vien_y_te';
  const isRecruiter = !isAdmin && !isMedicalStaff;

  const [standards, setStandards] = useState<HealthCheckStandardItem[]>(() => {
    try {
      const cached = localStorage.getItem('hr_health_check_standards_v2');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.filter((item) => {
            const p = (item.phong || '').toLowerCase();
            return (
              !p.startsWith('lưu ý') &&
              !p.includes('giấy phép lao động') &&
              !p.includes('hp dạ dày') &&
              p !== 'ngoại khoa' &&
              p !== 'ure' &&
              !p.includes('thương hàn') &&
              p !== 'morphin' &&
              p !== 'lách'
            );
          }).map((item, idx) => ({ ...item, stt: idx + 1 }));
        }
      }
    } catch {
      // ignore
    }
    return DEFAULT_HEALTH_CHECK_STANDARDS;
  });

  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Main Tabs & Participants state
  const [activeMainTab, setActiveMainTab] = useState<'standards' | 'participants'>('standards');
  const [participants, setParticipants] = useState<any[]>([]);
  const [participantSearch, setParticipantSearch] = useState('');
  const [filterCompany, setFilterCompany] = useState('ALL');
  const [filterActivity, setFilterActivity] = useState<'ALL' | 'ksk' | 'blood'>('ALL');

  // Sub-tabs state for Tiêu chuẩn KSK (controlled from Sidebar when provided)
  const [internalHealthSubTab, setInternalHealthSubTab] = useState<HealthSubTab>(
    () => (isMedicalStaff ? 'tuyen_dung_theo_doi' : 'tuyen_dung_dang_ky')
  );

  const healthSubTab = activeSubTab ?? internalHealthSubTab;
  const setHealthSubTab = (tab: HealthSubTab) => {
    if (onSubTabChange) {
      onSubTabChange(tab);
    } else {
      setInternalHealthSubTab(tab);
    }
  };

  // Enforce role permissions on active sub-tab
  useEffect(() => {
    if (isMedicalStaff && healthSubTab === 'tuyen_dung_dang_ky') {
      setHealthSubTab('tuyen_dung_theo_doi');
    } else if (
      isRecruiter &&
      (healthSubTab === 'tuyen_dung_theo_doi' ||
        healthSubTab === 'dinh_ky' ||
        healthSubTab === 'nha_cung_cap' ||
        healthSubTab === 'tuyen_dung_dashboard')
    ) {
      setHealthSubTab('tuyen_dung_dang_ky');
    }
  }, [isMedicalStaff, isRecruiter, healthSubTab]);

  // 1. Nhà cung cấp KSK (Providers)
  const [providers, setProviders] = useState<HealthcareProviderItem[]>(() => {
    try {
      const cached = localStorage.getItem('hr_healthcare_providers_v4');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {}
    return DEFAULT_HEALTHCARE_PROVIDERS;
  });

  useEffect(() => {
    try {
      localStorage.setItem('hr_healthcare_providers_v4', JSON.stringify(providers));
    } catch {}
  }, [providers]);

  const persistProvidersToServer = async (items: HealthcareProviderItem[]) => {
    try {
      await safeFetchJson('/api/health-check/providers', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items }),
      });
    } catch {
      // keep localStorage copy if offline
    }
  };

  useEffect(() => {
    let mounted = true;
    void safeFetchJson<{
      success: boolean;
      persisted?: boolean;
      data?: HealthcareProviderItem[] | null;
    }>('/api/health-check/providers').then((res) => {
      if (mounted && res.ok && res.data?.success && res.data.persisted && Array.isArray(res.data.data)) {
        setProviders(res.data.data);
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  const [providerSearchTerm, setProviderSearchTerm] = useState('');
  const [recStandardSearch, setRecStandardSearch] = useState('');
  const [recFilterKhoi, setRecFilterKhoi] = useState('ALL');
  const [recFilterBan, setRecFilterBan] = useState('ALL');
  const [recFilterPhanLoai, setRecFilterPhanLoai] = useState<string>('ALL');
  const [recFilterKhuVuc, setRecFilterKhuVuc] = useState<string>('ALL');
  const [recFilterTestItem, setRecFilterTestItem] = useState<HealthCheckItemKey | 'ALL'>('ALL');
  const [isProviderModalOpen, setIsProviderModalOpen] = useState(false);
  const [editingProvider, setEditingProvider] = useState<HealthcareProviderItem | null>(null);
  const [provTenVietTat, setProvTenVietTat] = useState('');
  const [provTen, setProvTen] = useState('');
  const [provKhuVuc, setProvKhuVuc] = useState('');
  const [provThoiGianThanhToan, setProvThoiGianThanhToan] = useState('');
  const [provNgayBatDauHD, setProvNgayBatDauHD] = useState('');
  const [provNgayKetThucHD, setProvNgayKetThucHD] = useState('');
  const [provNguoiPhuTrach, setProvNguoiPhuTrach] = useState('');
  const [provSoDienThoai, setProvSoDienThoai] = useState('');
  const [provEmail, setProvEmail] = useState('');
  const [provGhiChu, setProvGhiChu] = useState('');

  const handleOpenProviderModal = (prov?: HealthcareProviderItem) => {
    if (prov) {
      setEditingProvider(prov);
      setProvTenVietTat(prov.tenVietTat || '');
      setProvTen(prov.tenNhaCungCap || '');
      setProvKhuVuc(prov.khuVuc || prov.diaChi || '');
      setProvThoiGianThanhToan(prov.thoiGianThanhToan || 'Hàng tháng');
      setProvNgayBatDauHD(prov.ngayBatDauHD || '');
      setProvNgayKetThucHD(prov.ngayKetThucHD || '');
      setProvNguoiPhuTrach(prov.nguoiPhuTrach || '');
      setProvSoDienThoai(prov.soDienThoai || '');
      setProvEmail(prov.email || '');
      setProvGhiChu(prov.ghiChu || '');
    } else {
      setEditingProvider(null);
      setProvTenVietTat('');
      setProvTen('');
      setProvKhuVuc('');
      setProvThoiGianThanhToan('Hàng tháng');
      setProvNgayBatDauHD('');
      setProvNgayKetThucHD('');
      setProvNguoiPhuTrach('');
      setProvSoDienThoai('');
      setProvEmail('');
      setProvGhiChu('');
    }
    setIsProviderModalOpen(true);
  };

  const handleSaveProvider = (e: React.FormEvent) => {
    e.preventDefault();
    if (!provTen.trim()) {
      showToast('error', 'Vui lòng nhập tên nhà cung cấp!');
      return;
    }
    const newItem: HealthcareProviderItem = {
      id: editingProvider ? editingProvider.id : 'prov-' + Date.now(),
      tenVietTat: provTenVietTat.trim() || provTen.trim().substring(0, 20),
      tenNhaCungCap: provTen.trim(),
      khuVuc: provKhuVuc.trim(),
      thoiGianThanhToan: provThoiGianThanhToan.trim(),
      ngayBatDauHD: provNgayBatDauHD.trim(),
      ngayKetThucHD: provNgayKetThucHD.trim(),
      thoiHanHopDong: provNgayBatDauHD.trim() && provNgayKetThucHD.trim()
        ? `${provNgayBatDauHD.trim()} - ${provNgayKetThucHD.trim()}`
        : (provNgayBatDauHD.trim() || provNgayKetThucHD.trim() || ''),
      nguoiPhuTrach: provNguoiPhuTrach.trim(),
      soDienThoai: provSoDienThoai.trim(),
      phuTrachCongNo: provNguoiPhuTrach.trim() && provSoDienThoai.trim() ? `${provNguoiPhuTrach.trim()}: ${provSoDienThoai.trim()}` : (provNguoiPhuTrach.trim() || provSoDienThoai.trim()),
      email: provEmail.trim(),
      ghiChu: provGhiChu.trim(),
    };
    const updated = editingProvider
      ? providers.map((p) => (p.id === editingProvider.id ? newItem : p))
      : [newItem, ...providers];
    setProviders(updated);
    void persistProvidersToServer(updated);
    setIsProviderModalOpen(false);
    showToast('success', editingProvider ? 'Đã cập nhật nhà cung cấp thành công!' : 'Đã thêm nhà cung cấp mới thành công!');
  };

  const handleDeleteProvider = (id: string) => {
    if (!window.confirm('Bạn chắc chắn muốn xóa nhà cung cấp này không?')) return;
    const updated = providers.filter((p) => p.id !== id);
    setProviders(updated);
    void persistProvidersToServer(updated);
    showToast('success', 'Đã xóa nhà cung cấp thành công!');
  };

  const handleResetDefaultProviders = () => {
    if (!window.confirm('Bạn có chắc chắn muốn nạp lại danh sách 17 Nhà cung cấp KSK chuẩn theo danh mục không?')) return;
    setProviders(DEFAULT_HEALTHCARE_PROVIDERS);
    void persistProvidersToServer(DEFAULT_HEALTHCARE_PROVIDERS);
    showToast('success', 'Đã nạp lại 17 Nhà cung cấp khám sức khỏe chuẩn!');
  };

  // 2. Đăng ký KSK Tuyển dụng
  const lookupNhaCungCap = (phongName: string) => {
    const found = standards.find(s => s.phong.toLowerCase() === phongName.toLowerCase() || s.phong.toLowerCase().includes(phongName.toLowerCase()));
    if (found && found.nhaCungCap) return found.nhaCungCap;
    return providers[0]?.tenNhaCungCap || 'Phòng khám Đa khoa Hữu Phúc';
  };

  const isLegacySampleHealthReg = (item: any): boolean => {
    const id = String(item?.id || '').trim();
    const cccd = String(item?.soCCCD || '').trim();
    return (
      (id === 'reg-1' && cccd === '001098002345') ||
      (id === 'reg-2' && cccd === '038195004123')
    );
  };

  const [recruitmentRegs, setRecruitmentRegs] = useState<RecruitmentHealthRegItem[]>(() => {
    try {
      const cached = localStorage.getItem('hr_recruitment_health_regs');
      if (cached !== null) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed)) {
          return parsed.filter((item) => !isLegacySampleHealthReg(item));
        }
      }
    } catch {}
    return [];
  });

  useEffect(() => {
    try {
      localStorage.setItem('hr_recruitment_health_regs', JSON.stringify(recruitmentRegs));
    } catch {}
  }, [recruitmentRegs]);

  // Đồng bộ danh sách đăng ký KSK từ Cloud Firestore khi mở màn hình hoặc khi nhận sự kiện thông báo đẩy
  useEffect(() => {
    let mounted = true;
    void fetchHealthRegistrationsFromCloud().then((remote) => {
      if (mounted && Array.isArray(remote)) {
        const cleaned = remote.filter((item) => !isLegacySampleHealthReg(item));
        setRecruitmentRegs(cleaned);
        if (cleaned.length !== remote.length) {
          void syncHealthRegistrationsToCloud(cleaned);
        }
      }
    });

    const handleCloudSynced = (e: Event) => {
      const detail = (e as CustomEvent<RecruitmentHealthRegItem[]>).detail;
      if (Array.isArray(detail)) {
        setRecruitmentRegs(detail.filter((item) => !isLegacySampleHealthReg(item)));
      }
    };

    window.addEventListener(HEALTH_REGISTRATIONS_CLOUD_EVENT, handleCloudSynced);
    return () => {
      mounted = false;
      window.removeEventListener(HEALTH_REGISTRATIONS_CLOUD_EVENT, handleCloudSynced);
    };
  }, []);

  const [isClearingHealthData, setIsClearingHealthData] = useState(false);

  const handleClearAllHealthRegistrations = async () => {
    if (!isAdmin) return;
    if (
      !window.confirm(
        'Bạn có chắc chắn muốn XÓA TOÀN BỘ dữ liệu đăng ký KSK, danh sách nháp, hàng chờ Zalo và thông báo KSK?\n\n(Danh mục Tiêu chuẩn KSK theo bếp và 17 Nhà cung cấp khám vẫn được GIỮ NGUYÊN)'
      )
    ) {
      return;
    }
    setIsClearingHealthData(true);
    try {
      const res = await safeFetchJson<{ success: boolean; error?: string }>('/api/admin/clear-demo-data', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ scope: 'health' }),
      });
      if (!res.ok || !res.data?.success) {
        showToast('error', res.data?.error || res.error || 'Không thể xóa dữ liệu đăng ký KSK trên máy chủ.');
        return;
      }
      setRecruitmentRegs([]);
      setDraftRecruitmentRegs([]);
      setStep1DraftSavedAt('');
      void syncStep1HealthDraftsToCloud([]);
      setZaloInboxItems([]);
      try {
        localStorage.setItem('hr_recruitment_health_regs', JSON.stringify([]));
        localStorage.setItem('hr_recruitment_health_drafts', JSON.stringify([]));
        localStorage.removeItem('hr_health_check_notifications');
        localStorage.removeItem('hr_health_pushed_notif_ids');
        localStorage.removeItem('hr_transfer_recruitment_candidate');
      } catch {}
      window.dispatchEvent(new CustomEvent(HEALTH_REGISTRATIONS_CLOUD_EVENT, { detail: [] }));
      window.dispatchEvent(new CustomEvent('hr-health-notifications-updated', { detail: [] }));
      showToast('success', 'Đã xóa trắng toàn bộ dữ liệu đăng ký KSK (giữ nguyên Tiêu chuẩn KSK & Nhà cung cấp).');
    } catch (err) {
      showToast('error', `Lỗi khi xóa dữ liệu KSK: ${(err as Error).message}`);
    } finally {
      setIsClearingHealthData(false);
    }
  };

  const isCompletedHealthCheck = isCompletedKskStatus;

  const savedEmployeeKeys = useMemo(() => {
    const cccdSet = new Set<string>();
    const nameDobSet = new Set<string>();
    for (const rec of existingRecords) {
      const cccd = String(rec?.soCCCD || '').replace(/\D/g, '');
      if (cccd) cccdSet.add(cccd);
      const name = String(rec?.hoVaTen || rec?.hoTen || '').trim().toLowerCase();
      const dob = String(rec?.ngaySinh || '').trim();
      if (name) nameDobSet.add(`${name}__${dob}`);
    }
    return { cccdSet, nameDobSet };
  }, [existingRecords]);

  const isAlreadySavedInHrRecords = (reg: RecruitmentHealthRegItem): boolean => {
    const cccd = String(reg?.soCCCD || '').replace(/\D/g, '');
    if (cccd && savedEmployeeKeys.cccdSet.has(cccd)) return true;
    const name = String(reg?.hoVaTen || '').trim().toLowerCase();
    const dob = String(reg?.ngaySinh || '').trim();
    if (name && savedEmployeeKeys.nameDobSet.has(`${name}__${dob}`)) return true;
    return false;
  };

  const step3AllPushedRegs = useMemo(() => {
    return recruitmentRegs.filter(
      (r) =>
        isCompletedHealthCheck(r.trangThai) &&
        isStep3Pushed(r) &&
        isKskRegVisibleToUser(r, currentUser)
    );
  }, [recruitmentRegs, currentUser]);

  const completedHealthCheckRegs = useMemo(() => {
    return step3AllPushedRegs.filter((r) => !isAlreadySavedInHrRecords(r));
  }, [step3AllPushedRegs, savedEmployeeKeys]);

  useEffect(() => {
    onCountsChange?.({
      regs: recruitmentRegs.length,
      completedRegs: completedHealthCheckRegs.length,
      standards: standards.length,
      providers: providers.length,
    });
  }, [recruitmentRegs.length, completedHealthCheckRegs.length, standards.length, providers.length]);

  // Bước 1: Danh sách đăng ký nháp tại Bảng 2 (chỉ đẩy sang Bước 2 sau khi nhấn "Gửi đăng ký")
  const step1DraftStorageKey = `hr_recruitment_health_drafts_${(currentUser.email || 'default').toLowerCase()}`;
  const [draftRecruitmentRegs, setDraftRecruitmentRegs] = useState<RecruitmentHealthRegItem[]>(() => {
    try {
      const cached =
        localStorage.getItem(step1DraftStorageKey) ??
        localStorage.getItem('hr_recruitment_health_drafts');
      if (cached !== null) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    return [];
  });
  const [step1DraftSavedAt, setStep1DraftSavedAt] = useState<string>('');
  const [isSavingStep1Draft, setIsSavingStep1Draft] = useState(false);
  const step1CloudLoadedRef = React.useRef(false);

  useEffect(() => {
    let active = true;
    step1CloudLoadedRef.current = false;
    void fetchStep1HealthDraftsFromCloud().then((res) => {
      if (!active) return;
      if (res && Array.isArray(res.drafts)) {
        if (res.drafts.length > 0) {
          setDraftRecruitmentRegs(res.drafts);
          try {
            localStorage.setItem(step1DraftStorageKey, JSON.stringify(res.drafts));
          } catch {}
        }
        if (res.updatedAt) setStep1DraftSavedAt(res.updatedAt);
      }
      step1CloudLoadedRef.current = true;
    });
    return () => {
      active = false;
    };
  }, [step1DraftStorageKey]);

  useEffect(() => {
    try {
      localStorage.setItem(step1DraftStorageKey, JSON.stringify(draftRecruitmentRegs));
      localStorage.setItem('hr_recruitment_health_drafts', JSON.stringify(draftRecruitmentRegs));
    } catch {}

    if (!step1CloudLoadedRef.current) return;
    const timer = window.setTimeout(() => {
      void syncStep1HealthDraftsToCloud(draftRecruitmentRegs).then((res) => {
        if (res.ok && res.updatedAt) {
          setStep1DraftSavedAt(res.updatedAt);
        }
      });
    }, 800);
    return () => window.clearTimeout(timer);
  }, [draftRecruitmentRegs, step1DraftStorageKey]);

  const handleSaveStep1Draft = async () => {
    setIsSavingStep1Draft(true);
    try {
      localStorage.setItem(step1DraftStorageKey, JSON.stringify(draftRecruitmentRegs));
      localStorage.setItem('hr_recruitment_health_drafts', JSON.stringify(draftRecruitmentRegs));
      const res = await syncStep1HealthDraftsToCloud(draftRecruitmentRegs);
      if (res.ok) {
        if (res.updatedAt) setStep1DraftSavedAt(res.updatedAt);
        showToast(
          'success',
          `Đã lưu tạm ${draftRecruitmentRegs.length} hồ sơ Bước 1 lên Cloud! Bạn có thể đăng nhập trên thiết bị khác để tiếp tục.`
        );
      } else {
        showToast('error', 'Không thể đồng bộ lưu tạm lên Cloud lúc này, đã lưu cục bộ trên trình duyệt.');
      }
    } finally {
      setIsSavingStep1Draft(false);
    }
  };

  // 2 lựa chọn đầu vào Bước 1: (1) Lấy kết quả từ nhóm Zalo | (2) Upload ảnh CCCD trực tiếp
  interface ZaloKskInboxItem {
    id: string;
    hoVaTen: string;
    soCCCD: string;
    ngaySinh: string;
    ngayCap?: string;
    ngayCapCCCD?: string;
    ngayHetHanCCCD?: string;
    nguyenQuan?: string;
    queQuan?: string;
    gioiTinh: string;
    khoi?: string;
    ban?: string;
    phong?: string;
    ngayDangKyKham?: string;
    ngayHenKham?: string;
    nguoiDangKy?: string;
    ghiChu?: string;
    createdAt?: string;
  }

  const [registrationInputMode, setRegistrationInputMode] = useState<'zalo' | 'upload'>('upload');
  const [zaloInboxItems, setZaloInboxItems] = useState<ZaloKskInboxItem[]>([]);
  const [zaloInboxLoading, setZaloInboxLoading] = useState(false);
  const [selectedZaloIds, setSelectedZaloIds] = useState<string[]>([]);

  const toIsoDateFromDmy = (raw?: string): string => {
    const val = String(raw || '').trim();
    if (!val) return '';
    if (/^\d{4}-\d{2}-\d{2}$/.test(val)) return val;
    const m = val.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{2,4})$/);
    if (!m) return val;
    const dd = m[1].padStart(2, '0');
    const mm = m[2].padStart(2, '0');
    const yyyy = m[3].length === 2 ? `20${m[3]}` : m[3];
    return `${yyyy}-${mm}-${dd}`;
  };

  const fetchZaloInbox = async (silent = false) => {
    setZaloInboxLoading(true);
    try {
      const res = await safeFetchJson<{
        success?: boolean;
        items?: ZaloKskInboxItem[];
      }>('/api/health-check/zalo-inbox', { method: 'GET' });
      const items = Array.isArray(res?.data?.items) ? res.data.items : [];
      setZaloInboxItems(items);
      setSelectedZaloIds(items.map((it) => it.id));
      if (!silent) {
        showToast(
          'success',
          items.length > 0
            ? `Đã tải ${items.length} hồ sơ KSK mới từ nhóm Zalo.`
            : 'Hiện chưa có hồ sơ KSK mới nào từ nhóm Zalo.'
        );
      }
    } catch (err) {
      if (!silent) {
        showToast('error', `Không tải được hàng chờ Zalo: ${(err as Error).message}`);
      }
    } finally {
      setZaloInboxLoading(false);
    }
  };

  useEffect(() => {
    if (healthSubTab === 'tuyen_dung_dang_ky' && (isAdmin || isRecruiter)) {
      void fetchZaloInbox(true);
    }
  }, [healthSubTab, isAdmin, isRecruiter]);

  const handleDismissZaloInboxItem = async (id: string) => {
    try {
      await safeFetchJson('/api/health-check/zalo-inbox/consume', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: [id] }),
      });
      setZaloInboxItems((prev) => prev.filter((x) => x.id !== id));
      setSelectedZaloIds((prev) => prev.filter((x) => x !== id));
    } catch (err) {
      showToast('error', `Không xóa được mục Zalo: ${(err as Error).message}`);
    }
  };

  const handleImportZaloInboxToDrafts = async () => {
    const chosen = zaloInboxItems.filter((it) => selectedZaloIds.includes(it.id));
    if (chosen.length === 0) {
      showToast('error', 'Vui lòng chọn ít nhất 1 hồ sơ từ Zalo để đưa vào bảng!');
      return;
    }
    const todayIso = new Date().toISOString().slice(0, 10);
    const defaultProvider = providers[0]?.tenNhaCungCap || 'Phòng khám Đa khoa Hữu Phúc';
    const orgTree = organizationHierarchy && organizationHierarchy.length > 0
      ? organizationHierarchy
      : DEFAULT_ORGANIZATION_HIERARCHY_FALLBACK;
    const mapped: RecruitmentHealthRegItem[] = chosen.map((it, idx) => {
      const room = String(it.phong || '').trim();
      const org = room ? lookupOrgHierarchyForRoom(room, orgTree) : null;
      const rawCap = String(it.ngayCap || it.ngayCapCCCD || '').trim();
      const rawHetHan = String(it.ngayHetHanCCCD || '').trim();
      const rawNguyenQuan = String(it.nguyenQuan || it.queQuan || '').trim();
      return {
        id: `reg-zalo-${Date.now()}-${idx}`,
        hoVaTen: formatVietnameseNameTitleCase(it.hoVaTen),
        soCCCD: String(it.soCCCD || '').trim(),
        ngaySinh: toIsoDateFromDmy(it.ngaySinh),
        ngayCap: rawCap ? formatDateDDMMYYYY(rawCap) : '',
        ngayHetHanCCCD: !rawHetHan
          ? ''
          : /^không\s*thời\s*hạn$/i.test(rawHetHan)
          ? 'Không thời hạn'
          : formatDateDDMMYYYY(rawHetHan),
        nguyenQuan: rawNguyenQuan,
        gioiTinh: String(it.gioiTinh || 'Nam').trim() || 'Nam',
        khoi: String(it.khoi || org?.khoi || '').trim(),
        ban: String(it.ban || org?.ban || '').trim(),
        phong: room,
        congViec: '',
        chucVu: '',
        nhaCungCap: defaultProvider,
        ngayDangKyKham: toIsoDateFromDmy(it.ngayDangKyKham) || todayIso,
        ngayHenKham: toIsoDateFromDmy(it.ngayHenKham) || todayIso,
        nguoiDangKy: String(it.nguoiDangKy || currentUser?.name || currentUser?.email || 'Zalo Bot').trim(),
        nguoiDangKyEmail: currentUser?.email,
        ghiChu: String(it.ghiChu || 'Lấy từ nhóm Zalo Bot').trim(),
      };
    });

    setDraftRecruitmentRegs((prev) => [...mapped, ...prev]);

    try {
      const consumedIds = chosen.map((c) => c.id);
      await safeFetchJson('/api/health-check/zalo-inbox/consume', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: consumedIds }),
      });
      setZaloInboxItems((prev) => prev.filter((x) => !consumedIds.includes(x.id)));
      setSelectedZaloIds((prev) => prev.filter((x) => !consumedIds.includes(x)));
    } catch {
      // Non-fatal: drafts are already in the table
    }

    showToast(
      'success',
      `Đã đưa ${mapped.length} hồ sơ từ nhóm Zalo vào bảng đăng ký bên dưới!`
    );
  };

  const [isRegModalOpen, setIsRegModalOpen] = useState(false);
  const [editingReg, setEditingReg] = useState<RecruitmentHealthRegItem | null>(null);
  const [regHoVaTen, setRegHoVaTen] = useState('');
  const [regCCCD, setRegCCCD] = useState('');
  const [regNgaySinh, setRegNgaySinh] = useState('2000-01-01');
  const [regNgayCap, setRegNgayCap] = useState('');
  const [regNgayHetHanCCCD, setRegNgayHetHanCCCD] = useState('');
  const [regNguyenQuan, setRegNguyenQuan] = useState('');
  const [regGioiTinh, setRegGioiTinh] = useState('Nam');
  const [regKhoi, setRegKhoi] = useState(DEFAULT_ORGANIZATION_HIERARCHY[0]?.name || '');
  const [regBan, setRegBan] = useState(DEFAULT_ORGANIZATION_HIERARCHY[0]?.bans[0]?.name || '');
  const [regPhong, setRegPhong] = useState(DEFAULT_ORGANIZATION_HIERARCHY[0]?.bans[0]?.phongs[0]?.name || '');
  const [regCongViec, setRegCongViec] = useState(DEFAULT_JOB_POSITIONS[0]?.name || '');
  const [regChucVu, setRegChucVu] = useState(DEFAULT_JOB_POSITIONS[0]?.chucVus[0] || '');
  const [regNhaCungCap, setRegNhaCungCap] = useState(lookupNhaCungCap(DEFAULT_ORGANIZATION_HIERARCHY[0]?.bans[0]?.phongs[0]?.name || ''));
  const [regNgayDangKyKham, setRegNgayDangKyKham] = useState(new Date().toISOString().slice(0, 10));
  const [regNgayHenKham, setRegNgayHenKham] = useState(new Date().toISOString().slice(0, 10));
  const [regNguoiDangKy, setRegNguoiDangKy] = useState(currentUser.name || currentUser.email);
  const [regGhiChu, setRegGhiChu] = useState('');
  const [isOcrScanning, setIsOcrScanning] = useState(false);
  const [duplicateWarningModal, setDuplicateWarningModal] = useState<{
    message: string;
    onContinue: () => void;
  } | null>(null);

  const getDuplicateCccds = (cccdList: string[], excludeId?: string): string[] => {
    const existingCccds = new Set<string>();
    for (const reg of recruitmentRegs) {
      if (reg.soCCCD && reg.soCCCD.trim() && (!excludeId || reg.id !== excludeId)) {
        existingCccds.add(reg.soCCCD.trim());
      }
    }
    try {
      const empCached = localStorage.getItem('hr_employee_directory');
      if (empCached) {
        const emps = JSON.parse(empCached);
        if (Array.isArray(emps)) {
          for (const e of emps) {
            if (e.cccd && String(e.cccd).trim()) {
              existingCccds.add(String(e.cccd).trim());
            }
          }
        }
      }
    } catch {}

    const duplicates: string[] = [];
    for (const c of cccdList) {
      if (c && existingCccds.has(c.trim()) && !duplicates.includes(c.trim())) {
        duplicates.push(c.trim());
      }
    }
    return duplicates;
  };

  // Multi-candidate upload slots for recruitment registration step 1 (isolated photo upload/capture boxes per candidate)
  interface RecruitmentUploadSlot {
    id: string;
    files: OptimizedImageFile[];
    scanning?: boolean;
    ocrDone?: boolean;
    statusText?: string;
    engineLabel?: string;
    ocrError?: string;
    extracted?: {
      hoVaTen?: string;
      soCCCD?: string;
      ngaySinh?: string;
      ngayCap?: string;
      ngayHetHanCCCD?: string;
      nguyenQuan?: string;
      gioiTinh?: string;
    };
  }

  const createEmptySlot = (suffix?: string | number): RecruitmentUploadSlot => ({
    id: `slot-${Date.now()}-${suffix ?? Math.random().toString(36).slice(2, 6)}`,
    files: [],
  });

  const [recruitmentUploadSlots, setRecruitmentUploadSlots] = useState<RecruitmentUploadSlot[]>([
    createEmptySlot(1),
    createEmptySlot(2),
  ]);
  const [isBatchRegistering, setIsBatchRegistering] = useState(false);
  const [activeMobileUploadSlotId, setActiveMobileUploadSlotId] = useState<string>('');
  const [expandedMobileRegIds, setExpandedMobileRegIds] = useState<Record<string, boolean>>({});
  const toggleMobileRegExpanded = (id: string) => {
    setExpandedMobileRegIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };
  const [aiVisionAvailable, setAiVisionAvailable] = useState<boolean | null>(null);

  useEffect(() => {
    let active = true;
    void safeFetchJson<{ success: boolean; data?: { aiVisionAvailable?: boolean } }>(
      '/api/ocr/capabilities'
    ).then((res) => {
      if (!active) return;
      if (res.ok && res.data?.success) {
        setAiVisionAvailable(Boolean(res.data.data?.aiVisionAvailable));
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const normalizeDateForInput = (val?: string): string => {
    if (!val) return '2000-01-01';
    const trimmed = val.trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
    const match = trimmed.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
    if (match) {
      return `${match[3]}-${match[2].padStart(2, '0')}-${match[1].padStart(2, '0')}`;
    }
    return trimmed;
  };

  const formatDateToDmy = (val?: string): string => {
    if (!val) return '';
    const trimmed = val.trim();
    if (/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(trimmed)) {
      const [d, m, y] = trimmed.split('/');
      return `${d.padStart(2, '0')}/${m.padStart(2, '0')}/${y}`;
    }
    const iso = trimmed.match(/^(\d{4})[/-](\d{1,2})[/-](\d{1,2})$/);
    if (iso) {
      return `${iso[3].padStart(2, '0')}/${iso[2].padStart(2, '0')}/${iso[1]}`;
    }
    return trimmed;
  };

  const runSlotOcrExtraction = async (
    slotId: string,
    docs: OptimizedImageFile[],
    slotIndex: number
  ): Promise<{ hoVaTen?: string; soCCCD?: string; ngaySinh?: string; ngayCap?: string; ngayHetHanCCCD?: string; nguyenQuan?: string; gioiTinh?: string }> => {
    if (docs.length === 0) return {};

    setRecruitmentUploadSlots((prev) =>
      prev.map((s) =>
        s.id === slotId
          ? { ...s, scanning: true, ocrError: undefined, statusText: 'Đang đọc bằng AI Gemini & OCR...' }
          : s
      )
    );

    const group: EmployeeDocumentGroup = {
      id: slotId,
      label: `Ứng viên #${slotIndex + 1}`,
      documents: docs,
    };

    try {
      const reply = await extractOCRGroup(
        group,
        (updatedDoc) => {
          setRecruitmentUploadSlots((prev) =>
            prev.map((s) =>
              s.id === slotId
                ? { ...s, files: s.files.map((f) => (f.id === updatedDoc.id ? updatedDoc : f)) }
                : s
            )
          );
        },
        (statusMsg) => {
          setRecruitmentUploadSlots((prev) =>
            prev.map((s) => (s.id === slotId ? { ...s, statusText: statusMsg } : s))
          );
        },
        'ai'
      );

      if (reply.ok && reply.data?.success && reply.data.data) {
        const d = reply.data.data;
        const extracted = {
          hoVaTen: formatVietnameseNameTitleCase(d.hoVaTen || d.hoTen || ''),
          soCCCD: (d.soCCCD || '').replace(/\D/g, ''),
          ngaySinh: normalizeDateForInput(d.ngaySinh),
          ngayCap: formatDateToDmy(d.ngayCap || d.ngayCapCCCD),
          ngayHetHanCCCD: d.ngayHetHanCCCD === 'Không thời hạn' ? 'Không thời hạn' : formatDateToDmy(d.ngayHetHanCCCD),
          nguyenQuan: (d.nguyenQuan || (d.nguonDiaChi !== 'VNeID' ? d.queQuan : '') || '').trim(),
          gioiTinh: d.gioiTinh || 'Nam',
        };
        const engineLabel = d.aiVisionExtracted ? 'Gemini AI + OCR' : 'OCR';
        setRecruitmentUploadSlots((prev) =>
          prev.map((s) =>
            s.id === slotId
              ? {
                  ...s,
                  scanning: false,
                  ocrDone: true,
                  ocrError: undefined,
                  engineLabel,
                  statusText: extracted.hoVaTen
                    ? `${engineLabel}: ${extracted.hoVaTen}`
                    : `Đã đọc (${engineLabel})`,
                  extracted,
                }
              : s
          )
        );
        return extracted;
      }

      const errMsg = reply.data?.error || reply.error || 'Chưa đọc được thông tin từ ảnh.';
      setRecruitmentUploadSlots((prev) =>
        prev.map((s) =>
          s.id === slotId
            ? { ...s, scanning: false, ocrDone: false, ocrError: errMsg, statusText: undefined }
            : s
        )
      );
      showToast('error', `Ứng viên #${slotIndex + 1}: ${errMsg}`);
      return {};
    } catch (err) {
      const errMsg = (err as Error).message || 'Lỗi kết nối AI Gemini / OCR.';
      setRecruitmentUploadSlots((prev) =>
        prev.map((s) =>
          s.id === slotId
            ? { ...s, scanning: false, ocrDone: false, ocrError: errMsg, statusText: undefined }
            : s
        )
      );
      showToast('error', `Ứng viên #${slotIndex + 1}: ${errMsg}`);
      return {};
    }
  };

  const handleAddRecruitmentSlot = () => {
    setRecruitmentUploadSlots((prev) => [...prev, createEmptySlot(prev.length + 1)]);
  };

  const handleRemoveRecruitmentSlot = (id: string) => {
    if (recruitmentUploadSlots.length === 1) {
      setRecruitmentUploadSlots([createEmptySlot(1)]);
      return;
    }
    setRecruitmentUploadSlots((prev) => prev.filter((s) => s.id !== id));
  };

  const handleSlotFilesAdded = async (slotId: string, fileList: FileList | File[]) => {
    const rawFiles = Array.from(fileList);
    if (rawFiles.length === 0) return;

    const slotIndex = recruitmentUploadSlots.findIndex((s) => s.id === slotId);
    setRecruitmentUploadSlots((prev) =>
      prev.map((s) =>
        s.id === slotId
          ? { ...s, scanning: true, ocrDone: false, ocrError: undefined, statusText: 'Đang tối ưu ảnh...' }
          : s
      )
    );

    try {
      const optimized = await Promise.all(rawFiles.map((f) => optimizeImageFile(f, 'cccd_truoc')));
      setRecruitmentUploadSlots((prev) =>
        prev.map((s) => {
          if (s.id !== slotId) return s;
          const mergedDocs = [...s.files, ...optimized];
          return {
            ...s,
            files: mergedDocs,
            scanning: false,
            ocrDone: false,
            ocrError: undefined,
            extracted: undefined,
            statusText: `Đã tải ${mergedDocs.length} ảnh — chờ quét AI`,
          };
        })
      );
      showToast(
        'success',
        `Đã tải ${rawFiles.length} ảnh cho Nhân viên #${Math.max(1, slotIndex + 1)}. Nhấn "Quét AI & Đưa vào bảng" để trích xuất.`
      );
    } catch {
      setRecruitmentUploadSlots((prev) =>
        prev.map((s) => (s.id === slotId ? { ...s, scanning: false, ocrError: 'Không thể đọc tệp ảnh.' } : s))
      );
      showToast('error', 'Không thể đọc tệp ảnh đã chọn.');
    }
  };

  const handleRemoveSlotFile = (slotId: string, fileId: string) => {
    setRecruitmentUploadSlots((prev) =>
      prev.map((s) => {
        if (s.id !== slotId) return s;
        const remaining = s.files.filter((f) => f.id !== fileId);
        return {
          ...s,
          files: remaining,
          ocrDone: remaining.length > 0 ? s.ocrDone : false,
          extracted: remaining.length > 0 ? s.extracted : undefined,
        };
      })
    );
  };

  const handleBatchRegisterSlots = async () => {
    const filledSlots = recruitmentUploadSlots.filter((s) => s.files.length > 0);
    if (filledSlots.length === 0) {
      showToast('error', 'Vui lòng tải lên hoặc chụp ảnh CCCD cho ít nhất 1 ứng viên!');
      return;
    }

    setIsBatchRegistering(true);
    try {
      const defKhoi = DEFAULT_ORGANIZATION_HIERARCHY[0];
      const defBan = defKhoi?.bans[0];
      const defPhong = defBan?.phongs[0]?.name || 'SEV1';
      const defJob = DEFAULT_JOB_POSITIONS[0];
      const today = new Date().toISOString().slice(0, 10);

      const newRegs: RecruitmentHealthRegItem[] = [];
      let failedCount = 0;
      for (let i = 0; i < filledSlots.length; i++) {
        const slot = filledSlots[i];
        const idxInList = recruitmentUploadSlots.findIndex((s) => s.id === slot.id);
        const extracted =
          slot.ocrDone && slot.extracted
            ? slot.extracted
            : await runSlotOcrExtraction(slot.id, slot.files, Math.max(0, idxInList));

        if (!extracted.hoVaTen && !extracted.soCCCD) {
          failedCount += 1;
          continue;
        }

        newRegs.push({
          id: 'reg-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
          hoVaTen: formatVietnameseNameTitleCase(extracted.hoVaTen) || `Ứng viên mới #${i + 1}`,
          soCCCD: extracted.soCCCD || '',
          ngaySinh: extracted.ngaySinh || '2000-01-01',
          ngayCap: extracted.ngayCap || '',
          ngayHetHanCCCD: extracted.ngayHetHanCCCD || '',
          nguyenQuan: extracted.nguyenQuan || '',
          gioiTinh: extracted.gioiTinh || 'Nam',
          khoi: defKhoi?.name || 'FS MANAGEMENT',
          ban: defBan?.name || 'FS1',
          phong: defPhong,
          congViec: defJob?.name || 'Bán Hàng',
          chucVu: defJob?.chucVus[0] || 'Nhân viên',
          nhaCungCap: lookupNhaCungCap(defPhong),
          ngayDangKyKham: today,
          ngayHenKham: today,
          nguoiDangKy: currentUser.name || currentUser.email,
          nguoiDangKyEmail: currentUser.email,
          ghiChu: `Đã tải ${slot.files.length} ảnh CCCD`,
          trangThai: 'Chờ khám',
        });
      }

      if (newRegs.length > 0) {
        setDraftRecruitmentRegs((prev) => [...newRegs, ...prev]);
      }
      if (failedCount > 0 && newRegs.length === 0) {
        showToast(
          'error',
          `Không thể nhận diện CCCD cho ${failedCount} ứng viên. Vui lòng kiểm tra ảnh chụp rõ nét hoặc cấu hình GEMINI_API_KEY.`
        );
      } else if (failedCount > 0) {
        showToast(
          'error',
          `Đã đưa ${newRegs.length} ứng viên vào bảng; còn ${failedCount} ô ảnh chưa đọc được CCCD (giữ nguyên để thử lại).`
        );
      } else {
        showToast(
          'success',
          `Đã trích xuất & đưa ${newRegs.length} ứng viên vào bảng Bước 1! Kiểm tra thông tin và nhấn "Gửi đăng ký" để chuyển sang Bước 2.`
        );
      }
      setRecruitmentUploadSlots([createEmptySlot(1), createEmptySlot(2)]);
    } finally {
      setIsBatchRegistering(false);
    }
  };

  const handleRegKhoiChange = (khoiName: string) => {
    setRegKhoi(khoiName);
    const kObj = DEFAULT_ORGANIZATION_HIERARCHY.find(k => k.name === khoiName);
    if (kObj && kObj.bans.length > 0) {
      const firstBan = kObj.bans[0];
      setRegBan(firstBan.name);
      if (firstBan.phongs.length > 0) {
        const firstPhong = firstBan.phongs[0].name;
        setRegPhong(firstPhong);
        setRegNhaCungCap(lookupNhaCungCap(firstPhong));
      } else {
        setRegPhong('');
      }
    } else {
      setRegBan('');
      setRegPhong('');
    }
  };

  const handleRegBanChange = (banName: string) => {
    setRegBan(banName);
    const kObj = DEFAULT_ORGANIZATION_HIERARCHY.find(k => k.name === regKhoi);
    if (kObj) {
      const bObj = kObj.bans.find(b => b.name === banName);
      if (bObj && bObj.phongs.length > 0) {
        const firstPhong = bObj.phongs[0].name;
        setRegPhong(firstPhong);
        setRegNhaCungCap(lookupNhaCungCap(firstPhong));
      } else {
        setRegPhong('');
      }
    }
  };

  const handleRegPhongChange = (phongName: string) => {
    setRegPhong(phongName);
    setRegNhaCungCap(lookupNhaCungCap(phongName));
  };

  const handleRegCongViecChange = (jobName: string) => {
    setRegCongViec(jobName);
    const jObj = DEFAULT_JOB_POSITIONS.find(j => j.name === jobName);
    if (jObj && jObj.chucVus.length > 0) {
      setRegChucVu(jObj.chucVus[0]);
    } else {
      setRegChucVu('');
    }
  };

  const handleCccdUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setIsOcrScanning(true);
    showToast('success', `Đang quét ${files.length} ảnh CCCD / Căn cước bằng AI Gemini & OCR...`);
    try {
      const optimizedDocs = await Promise.all(files.map((f) => optimizeImageFile(f, 'cccd_truoc')));
      const group: EmployeeDocumentGroup = {
        id: 'modal-cccd',
        label: 'Đăng ký KSK tuyển dụng CCCD',
        documents: optimizedDocs,
      };
      const reply = await extractOCRGroup(
        group,
        () => {},
        () => {},
        'ai'
      );
      if (reply.ok && reply.data?.success && reply.data.data) {
        const d = reply.data.data;
        if (d.hoVaTen || d.hoTen) setRegHoVaTen(d.hoVaTen || d.hoTen || '');
        if (d.soCCCD) setRegCCCD(d.soCCCD.replace(/\D/g, ''));
        if (d.ngaySinh) setRegNgaySinh(normalizeDateForInput(d.ngaySinh));
        if (d.ngayCap || d.ngayCapCCCD) setRegNgayCap(formatDateToDmy(d.ngayCap || d.ngayCapCCCD));
        if (d.ngayHetHanCCCD) {
          setRegNgayHetHanCCCD(
            d.ngayHetHanCCCD === 'Không thời hạn'
              ? 'Không thời hạn'
              : formatDateToDmy(d.ngayHetHanCCCD)
          );
        }
        if (d.nguyenQuan || (d.nguonDiaChi !== 'VNeID' && d.queQuan)) {
          setRegNguyenQuan((d.nguyenQuan || d.queQuan || '').trim());
        }
        if (d.gioiTinh) setRegGioiTinh(d.gioiTinh);
        showToast('success', 'AI Gemini & OCR đã trích xuất thông tin CCCD thành công!');
      } else {
        showToast('error', reply.data?.error || reply.error || 'Không đọc được thông tin từ ảnh CCCD.');
      }
    } catch (err) {
      showToast('error', `Lỗi quét OCR CCCD: ${(err as Error).message}`);
    } finally {
      setIsOcrScanning(false);
    }
  };

  const handleOpenRegModal = (reg?: RecruitmentHealthRegItem) => {
    if (reg) {
      setEditingReg(reg);
      setRegHoVaTen(reg.hoVaTen);
      setRegCCCD(reg.soCCCD);
      setRegNgaySinh(reg.ngaySinh || '2000-01-01');
      setRegNgayCap(reg.ngayCap || '');
      setRegNgayHetHanCCCD(reg.ngayHetHanCCCD || '');
      setRegNguyenQuan(reg.nguyenQuan || '');
      setRegGioiTinh(reg.gioiTinh || 'Nam');
      setRegKhoi(reg.khoi || DEFAULT_ORGANIZATION_HIERARCHY[0]?.name || '');
      setRegBan(reg.ban || DEFAULT_ORGANIZATION_HIERARCHY[0]?.bans[0]?.name || '');
      setRegPhong(reg.phong || DEFAULT_ORGANIZATION_HIERARCHY[0]?.bans[0]?.phongs[0]?.name || '');
      setRegCongViec(reg.congViec || DEFAULT_JOB_POSITIONS[0]?.name || '');
      setRegChucVu(reg.chucVu || DEFAULT_JOB_POSITIONS[0]?.chucVus[0] || '');
      setRegNhaCungCap(reg.nhaCungCap || lookupNhaCungCap(reg.phong || ''));
      setRegNgayDangKyKham(reg.ngayDangKyKham || new Date().toISOString().slice(0, 10));
      setRegNgayHenKham(reg.ngayHenKham || new Date().toISOString().slice(0, 10));
      setRegNguoiDangKy(reg.nguoiDangKy || currentUser.name || currentUser.email);
      setRegGhiChu(reg.ghiChu || '');
    } else {
      setEditingReg(null);
      setRegHoVaTen('');
      setRegCCCD('');
      setRegNgaySinh('2000-01-01');
      setRegNgayCap('');
      setRegNgayHetHanCCCD('');
      setRegNguyenQuan('');
      setRegGioiTinh('Nam');
      const defKhoi = DEFAULT_ORGANIZATION_HIERARCHY[0];
      const defBan = defKhoi?.bans[0];
      const defPhong = defBan?.phongs[0]?.name || '';
      setRegKhoi(defKhoi?.name || '');
      setRegBan(defBan?.name || '');
      setRegPhong(defPhong);
      setRegCongViec(DEFAULT_JOB_POSITIONS[0]?.name || '');
      setRegChucVu(DEFAULT_JOB_POSITIONS[0]?.chucVus[0] || '');
      setRegNhaCungCap(lookupNhaCungCap(defPhong));
      setRegNgayDangKyKham(new Date().toISOString().slice(0, 10));
      setRegNgayHenKham(new Date().toISOString().slice(0, 10));
      setRegNguoiDangKy(currentUser.name || currentUser.email);
      setRegGhiChu('');
    }
    setIsRegModalOpen(true);
  };

  const handleSaveReg = (e: React.FormEvent) => {
    e.preventDefault();
    if (!regHoVaTen.trim()) {
      showToast('error', 'Vui lòng nhập họ tên ứng viên!');
      return;
    }
    if (regNgayDangKyKham && regNgayHenKham && regNgayDangKyKham > regNgayHenKham) {
      showToast('error', 'ngày đăng ký phải trước ngày khám, vui lòng chọn lại');
      return;
    }
    const cleanCccd = regCCCD.trim();
    const executeSave = () => {
      const newItem: RecruitmentHealthRegItem = {
        id: editingReg ? editingReg.id : 'reg-' + Date.now(),
        hoVaTen: formatVietnameseNameTitleCase(regHoVaTen),
        soCCCD: cleanCccd,
        ngaySinh: regNgaySinh,
        ngayCap: regNgayCap.trim(),
        ngayHetHanCCCD: regNgayHetHanCCCD.trim(),
        nguyenQuan: regNguyenQuan.trim(),
        gioiTinh: regGioiTinh,
        khoi: regKhoi,
        ban: regBan,
        phong: regPhong,
        congViec: regCongViec,
        chucVu: regChucVu,
        nhaCungCap: regNhaCungCap,
        ngayDangKyKham: regNgayDangKyKham,
        ngayHenKham: regNgayHenKham,
        nguoiDangKy: regNguoiDangKy,
        nguoiDangKyEmail: editingReg?.nguoiDangKyEmail || currentUser.email,
        ghiChu: regGhiChu.trim(),
      };
      const updated = editingReg
        ? recruitmentRegs.map((r) => (r.id === editingReg.id ? newItem : r))
        : [newItem, ...recruitmentRegs];
      setRecruitmentRegs(updated);
      setIsRegModalOpen(false);
      setDuplicateWarningModal(null);
      if (!editingReg) {
        void notifyNewHealthCheckRegistrations([newItem], currentUser, updated);
        showToast(
          'success',
          `Đã đăng ký lịch khám cho ${newItem.hoVaTen} và gửi thông báo đẩy cho Nhân viên y tế!`
        );
      } else {
        void syncHealthRegistrationsToCloud(updated);
        showToast('success', 'Đã cập nhật đăng ký KSK tuyển dụng!');
      }
    };

    if (cleanCccd) {
      const duplicates = getDuplicateCccds([cleanCccd], editingReg?.id);
      if (duplicates.length > 0) {
        setDuplicateWarningModal({
          message: `Số căn cước ${duplicates.join(', ')} đã được đăng ký, vui lòng kiểm tra lại`,
          onContinue: executeSave,
        });
        return;
      }
    }

    executeSave();
  };

  const [confirmDeleteRegId, setConfirmDeleteRegId] = useState<string | null>(null);
  const [confirmDeleteTrackingRegId, setConfirmDeleteTrackingRegId] = useState<string | null>(null);

  const handleDeleteTrackingReg = (id: string, name?: string) => {
    const target = recruitmentRegs.find((r) => r.id === id);
    if (target && isStep2LockedForUser(target, isAdmin)) {
      showToast(
        'error',
        `Ứng viên ${target.hoVaTen} đã được chốt ở Bước 3. Chỉ Admin hoặc khi Bước 3 bỏ chọn mới có thể xóa.`
      );
      setConfirmDeleteTrackingRegId(null);
      return;
    }
    setRecruitmentRegs((prev) => {
      const next = prev.filter((r) => r.id !== id);
      void syncHealthRegistrationsToCloud(next);
      return next;
    });
    setConfirmDeleteTrackingRegId((prev) => (prev === id ? null : prev));
    showToast('success', `Đã xóa ứng viên${name ? ` ${name}` : ''} khỏi danh sách theo dõi KSK!`);
  };

  const allPhongs = React.useMemo(() => {
    const map = new Map<string, { phong: string; ban: string; khoi: string }>();
    for (const k of DEFAULT_ORGANIZATION_HIERARCHY) {
      for (const b of k.bans) {
        for (const p of b.phongs) {
          if (!map.has(p.name)) {
            map.set(p.name, { phong: p.name, ban: b.name, khoi: k.name });
          }
        }
      }
    }
    return Array.from(map.values());
  }, []);

  const handleInlineUpdateReg = (id: string, patch: Partial<RecruitmentHealthRegItem>) => {
    setDraftRecruitmentRegs((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  };

  const handleAddInlineBlankReg = () => {
    const firstPhongInfo = allPhongs[0] || { phong: 'SEV1', ban: 'FS1', khoi: 'FS MANAGEMENT' };
    const defJob = DEFAULT_JOB_POSITIONS[0];
    const today = new Date().toISOString().slice(0, 10);
    const blank: RecruitmentHealthRegItem = {
      id: 'reg-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
      hoVaTen: '',
      soCCCD: '',
      ngaySinh: '2000-01-01',
      ngayCap: '',
      ngayHetHanCCCD: '',
      nguyenQuan: '',
      gioiTinh: 'Nam',
      khoi: firstPhongInfo.khoi,
      ban: firstPhongInfo.ban,
      phong: firstPhongInfo.phong,
      congViec: defJob?.name || 'Bán Hàng',
      chucVu: defJob?.chucVus[0] || 'Nhân viên',
      nhaCungCap: lookupNhaCungCap(firstPhongInfo.phong),
      ngayDangKyKham: today,
      ngayHenKham: today,
      nguoiDangKy: currentUser.name || currentUser.email,
      nguoiDangKyEmail: currentUser.email,
      ghiChu: '',
      trangThai: 'Chờ khám',
    };
    setDraftRecruitmentRegs((prev) => [blank, ...prev]);
  };

  const handleDeleteReg = (id: string) => {
    setDraftRecruitmentRegs((prev) => prev.filter((r) => r.id !== id));
    setConfirmDeleteRegId((prev) => (prev === id ? null : prev));
    showToast('success', 'Đã xóa dòng đăng ký khỏi bảng!');
  };

  const handleSubmitDraftRegs = () => {
    if (draftRecruitmentRegs.length === 0) {
      showToast('error', 'Chưa có thông tin ứng viên nào trong bảng để gửi đăng ký!');
      return;
    }

    const missingNameIdx = draftRecruitmentRegs.findIndex((r) => !r.hoVaTen || !r.hoVaTen.trim());
    if (missingNameIdx !== -1) {
      showToast('error', `Vui lòng nhập Họ và tên cho ứng viên ở dòng #${missingNameIdx + 1} trước khi gửi đăng ký!`);
      return;
    }

    const invalidDateIdx = draftRecruitmentRegs.findIndex((r) => r.ngayDangKyKham && r.ngayHenKham && r.ngayDangKyKham > r.ngayHenKham);
    if (invalidDateIdx !== -1) {
      showToast('error', 'ngày đăng ký phải trước ngày khám, vui lòng chọn lại');
      return;
    }

    const readyItems: RecruitmentHealthRegItem[] = draftRecruitmentRegs.map((r) => ({
      ...r,
      hoVaTen: formatVietnameseNameTitleCase(r.hoVaTen),
      soCCCD: (r.soCCCD || '').trim(),
      soDienThoai: r.soDienThoai || '',
      phongBanKhoi: r.phong || r.phongBanKhoi || '',
      viTriViecLam: r.viTriViecLam || [r.congViec, r.chucVu].filter(Boolean).join(' - '),
      nguoiDangKyEmail: r.nguoiDangKyEmail || currentUser.email,
      trangThai: r.trangThai || 'Chờ khám',
    }));

    const cccdList = readyItems.map((r) => r.soCCCD).filter(Boolean);
    const duplicates = getDuplicateCccds(cccdList);

    const executeSubmit = () => {
      const nextList = [...readyItems, ...recruitmentRegs];
      setRecruitmentRegs(nextList);
      setDraftRecruitmentRegs([]);
      setStep1DraftSavedAt('');
      void syncStep1HealthDraftsToCloud([]);
      setConfirmDeleteRegId(null);
      setDuplicateWarningModal(null);
      void notifyNewHealthCheckRegistrations(readyItems, currentUser, nextList);
      showToast(
        'success',
        `Đã gửi ${readyItems.length} hồ sơ đăng ký sang Bước 2 và bắn thông báo đẩy cho Nhân viên y tế!`
      );
    };

    if (duplicates.length > 0) {
      setDuplicateWarningModal({
        message: `Số căn cước ${duplicates.join(', ')} đã được đăng ký, vui lòng kiểm tra lại`,
        onContinue: executeSubmit,
      });
      return;
    }

    executeSubmit();
  };

  // 3. Tiêu chuẩn KSK Tuyển dụng
  const [recruitmentStandards, setRecruitmentStandards] = useState<RecruitmentStandardItem[]>(() => {
    try {
      const cached = localStorage.getItem('hr_recruitment_health_standards');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed)) {
          return parsed.filter((s: any) => !['std-1', 'std-2', 'std-3'].includes(String(s?.id || '')));
        }
      }
    } catch {}
    return [];
  });

  useEffect(() => {
    try {
      localStorage.setItem('hr_recruitment_health_standards', JSON.stringify(recruitmentStandards));
    } catch {}
  }, [recruitmentStandards]);

  const [isRecStdModalOpen, setIsRecStdModalOpen] = useState(false);
  const [editingRecStd, setEditingRecStd] = useState<RecruitmentStandardItem | null>(null);
  const [recStdDoiTuong, setRecStdDoiTuong] = useState('');
  const [recStdBatBuocText, setRecStdBatBuocText] = useState('');
  const [recStdLuuY, setRecStdLuuY] = useState('');

  const handleOpenRecStdModal = (std?: RecruitmentStandardItem) => {
    if (std) {
      setEditingRecStd(std);
      setRecStdDoiTuong(std.nhomDoiTuong);
      setRecStdBatBuocText(std.chiTieuKhamBatBuoc.join('\n'));
      setRecStdLuuY(std.luuYdacBiet);
    } else {
      setEditingRecStd(null);
      setRecStdDoiTuong('');
      setRecStdBatBuocText('Khám lâm sàng tổng quát\nXét nghiệm máu\nXét nghiệm nước tiểu\nX-Quang phổi');
      setRecStdLuuY('');
    }
    setIsRecStdModalOpen(true);
  };

  const handleSaveRecStd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!recStdDoiTuong.trim()) {
      showToast('error', 'Vui lòng nhập nhóm đối tượng!');
      return;
    }
    const batBuocList = recStdBatBuocText.split('\n').map((s) => s.trim()).filter(Boolean);
    const newItem: RecruitmentStandardItem = {
      id: editingRecStd ? editingRecStd.id : 'std-' + Date.now(),
      nhomDoiTuong: recStdDoiTuong.trim(),
      chiTieuKhamBatBuoc: batBuocList,
      luuYdacBiet: recStdLuuY.trim(),
    };
    const updated = editingRecStd
      ? recruitmentStandards.map((s) => (s.id === editingRecStd.id ? newItem : s))
      : [newItem, ...recruitmentStandards];
    setRecruitmentStandards(updated);
    setIsRecStdModalOpen(false);
    showToast('success', editingRecStd ? 'Đã cập nhật tiêu chuẩn tuyển dụng!' : 'Đã thêm tiêu chuẩn tuyển dụng mới!');
  };

  const handleDeleteRecStd = (id: string) => {
    if (!window.confirm('Bạn chắc chắn muốn xóa tiêu chuẩn này không?')) return;
    setRecruitmentStandards(recruitmentStandards.filter((s) => s.id !== id));
    showToast('success', 'Đã xóa tiêu chuẩn thành công!');
  };

  // 4. Tracking filters state
  const [trackingSearch, setTrackingSearch] = useState('');
  const [trackingMonth, setTrackingMonth] = useState('ALL');
  const [trackingStartDate, setTrackingStartDate] = useState('');
  const [trackingEndDate, setTrackingEndDate] = useState('');
  const [trackingStatusFilter, setTrackingStatusFilter] = useState('ALL');
  const [trackingPushFilter, setTrackingPushFilter] = useState<
    'ALL' | 'CHUA_DAY' | 'DA_DAY' | 'DA_THANH_NV' | 'KHONG_NHAN_VIEC'
  >('ALL');
  const [selectedStep2PushIds, setSelectedStep2PushIds] = useState<string[]>([]);

  const [trackingDraftRegs, setTrackingDraftRegs] = useState<RecruitmentHealthRegItem[]>(() => recruitmentRegs);
  useEffect(() => {
    setTrackingDraftRegs(recruitmentRegs);
  }, [recruitmentRegs]);

  // State cho Bước 3 mới: Danh sách nhân viên đã thực hiện khám sức khỏe (Đạt & Không đạt)
  const [step3Search, setStep3Search] = useState('');
  const [step3StatusFilter, setStep3StatusFilter] = useState<'ALL' | 'DAT' | 'KHONG_DAT'>('ALL');
  const [step3DecisionFilter, setStep3DecisionFilter] = useState<
    'ALL' | 'chuyen_nhan_vien_moi' | 'khong_nhan_viec' | 'chuyen_dia_diem' | 'chua_chon'
  >('ALL');
  const [step3HrStatusFilter, setStep3HrStatusFilter] = useState<
    'ALL' | 'CHUA_LUU_HS' | 'DA_THANH_NV_MOI'
  >('ALL');

  const handleSaveStep2TrackingResults = () => {
    const normalizedDrafts = applyStep2SaveResults(
      recruitmentRegs,
      trackingDraftRegs,
      isAdmin
    );

    setTrackingDraftRegs(normalizedDrafts);
    setRecruitmentRegs(normalizedDrafts);
    void syncHealthRegistrationsToCloud(normalizedDrafts);
    const completedTotal = normalizedDrafts.filter((r) => isCompletedHealthCheck(r.trangThai)).length;
    showToast(
      'success',
      `Đã lưu kết quả khám tại Bước 2 (${completedTotal} hồ sơ đã khám). Để đẩy sang Bước 3, hãy tick chọn ứng viên đã xác nhận và nhấn "Xác nhận & Đẩy sang Bước 3".`
    );
  };

  const handleToggleStep2PushSelect = (id: string) => {
    setSelectedStep2PushIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handlePushSelectedToStep3 = () => {
    const normalizedDrafts = applyStep2SaveResults(
      recruitmentRegs,
      trackingDraftRegs,
      isAdmin
    );
    const pushedBy = currentUser.name || currentUser.email;
    const {
      nextList,
      pushedCount,
      skippedAlreadyPushedCount,
      skippedIncompleteCount,
    } = applyStep2PushToStep3(normalizedDrafts, selectedStep2PushIds, pushedBy);

    if (pushedCount === 0) {
      if (skippedAlreadyPushedCount > 0) {
        showToast('error', 'Các ứng viên được chọn đã được đẩy sang Bước 3 trước đó, không thể đẩy lại.');
      } else if (skippedIncompleteCount > 0) {
        showToast('error', 'Chỉ đẩy được ứng viên đã có kết quả khám (Đạt hoặc Không đạt).');
      } else {
        showToast('error', 'Vui lòng tick chọn ít nhất 1 ứng viên đã có kết quả khám để đẩy sang Bước 3.');
      }
      return;
    }

    const pushedNames = nextList
      .filter((r) => selectedStep2PushIds.includes(r.id) && isStep3Pushed(r))
      .slice(0, 3)
      .map((r) => r.hoVaTen)
      .filter(Boolean);

    setTrackingDraftRegs(nextList);
    setRecruitmentRegs(nextList);
    setSelectedStep2PushIds([]);
    void syncHealthRegistrationsToCloud(nextList);
    void publishAppNotification({
      moduleId: 'ksk_theo_doi',
      category: 'health',
      title: `Xác nhận & đẩy ${pushedCount} hồ sơ KSK sang Bước 3`,
      message: `${pushedBy} vừa xác nhận kết quả KSK và đẩy ${pushedCount} ứng viên sang Bước 3${pushedNames.length > 0 ? `: ${pushedNames.join(', ')}${pushedCount > pushedNames.length ? ` (+${pushedCount - pushedNames.length})` : ''}` : ''}.`,
      link: { tab: 'health', subTab: 'tuyen_dung_ket_qua' },
      currentUser,
      candidateNames: pushedNames,
      candidateCount: pushedCount,
    });
    showToast(
      'success',
      `Đã xác nhận & đẩy ${pushedCount} ứng viên sang Bước 3! Dữ liệu vẫn được giữ đầy đủ tại Bước 2 và không thể đẩy lại.`
    );
  };

  const handleUpdateTrackingItem = (id: string, patch: Partial<RecruitmentHealthRegItem>) => {
    const { nextDrafts, blockedLockedFields } = applyStep2ItemPatch(
      recruitmentRegs,
      trackingDraftRegs,
      id,
      patch,
      isAdmin
    );

    if (blockedLockedFields) {
      showToast(
        'error',
        'Ứng viên đã xác nhận & đẩy sang Bước 3 nên Kết quả KSK & Ngày khám đã bị khóa. Bạn vẫn có thể sửa Ghi chú hoặc liên hệ Admin.'
      );
    }

    if (nextDrafts !== trackingDraftRegs) {
      setTrackingDraftRegs(nextDrafts);
    }
  };

  const handleToggleStep3Decision = (
    reg: RecruitmentHealthRegItem,
    choice: 'chuyen_nhan_vien_moi' | 'khong_nhan_viec' | 'chuyen_dia_diem'
  ) => {
    const { nextList: nextRegs, unlockedFromConfirmed } = applyStep3ToggleChoice(
      recruitmentRegs,
      reg.id,
      choice
    );
    const { nextList: nextDrafts } = applyStep3ToggleChoice(
      trackingDraftRegs,
      reg.id,
      choice
    );

    setRecruitmentRegs(nextRegs);
    setTrackingDraftRegs(nextDrafts);
    void syncHealthRegistrationsToCloud(nextRegs);

    if (unlockedFromConfirmed) {
      showToast(
        'success',
        `Đã bỏ chọn phương án Bước 3 cho ${reg.hoVaTen} và tự động mở khóa lại Trạng thái & Ngày khám tại Bước 2.`
      );
    }
  };

  const handleUpdateStep3ItemField = (id: string, patch: Partial<RecruitmentHealthRegItem>) => {
    const updateList = (list: RecruitmentHealthRegItem[]) =>
      list.map((r) => (r.id === id ? { ...r, ...patch } : r));
    const nextRegs = updateList(recruitmentRegs);
    setRecruitmentRegs(nextRegs);
    setTrackingDraftRegs(updateList(trackingDraftRegs));
  };

  const handleSaveStep3Decisions = () => {
    const confirmedBy = currentUser.name || currentUser.email;
    const { nextList: confirmedRegs, lockedCount } = applyStep3ConfirmSave(
      recruitmentRegs,
      confirmedBy
    );

    setRecruitmentRegs(confirmedRegs);
    setTrackingDraftRegs((prev) => {
      const confirmedById = new Map(confirmedRegs.map((item) => [item.id, item]));
      return prev.map((item) => {
        const synced = confirmedById.get(item.id);
        if (!synced) return item;
        return {
          ...item,
          luaChonSauKham: synced.luaChonSauKham,
          trangThaiNhanViec: synced.trangThaiNhanViec,
          step3Confirmed: synced.step3Confirmed,
          step3ConfirmedAt: synced.step3ConfirmedAt,
          step3ConfirmedBy: synced.step3ConfirmedBy,
        };
      });
    });

    void syncHealthRegistrationsToCloud(confirmedRegs);
    void publishAppNotification({
      moduleId: 'ksk_tiep_nhan_sau_kham',
      category: 'health',
      title: `Chốt tiếp nhận sau KSK (${lockedCount} hồ sơ)`,
      message: `${confirmedBy} vừa xác nhận phương án tiếp nhận sau KSK Bước 3 cho ${lockedCount} ứng viên.`,
      link: { tab: 'health', subTab: 'tuyen_dung_ket_qua' },
      currentUser,
      candidateCount: lockedCount,
    });
    showToast(
      'success',
      `Đã lưu lựa chọn Bước 3 lên Cloud Firestore (${lockedCount} hồ sơ đã khóa Trạng thái & Ngày khám tại Bước 2)!`
    );
  };

  // completedHealthCheckRegs đã được tính phía trên (đã loại bỏ hồ sơ đã hoàn tất lưu vào Hồ sơ nhân sự)

  const filteredStep3Regs = useMemo(() => {
    return step3AllPushedRegs.filter((reg) => {
      if (step3Search.trim()) {
        const q = step3Search.toLowerCase().trim();
        const matchName = (reg.hoVaTen || '').toLowerCase().includes(q);
        const matchCCCD = (reg.soCCCD || '').toLowerCase().includes(q);
        const matchRoom = (reg.phong || '').toLowerCase().includes(q);
        const matchNote = (reg.ghiChuHangMucKhongDat || '').toLowerCase().includes(q);
        if (!matchName && !matchCCCD && !matchRoom && !matchNote) return false;
      }
      const st = (reg.trangThai || '').toLowerCase();
      const isKhongDat = st.includes('không đạt');
      if (step3StatusFilter === 'DAT' && isKhongDat) return false;
      if (step3StatusFilter === 'KHONG_DAT' && !isKhongDat) return false;

      if (step3DecisionFilter !== 'ALL') {
        const curDecision = reg.luaChonSauKham || '';
        if (step3DecisionFilter === 'chua_chon') {
          if (curDecision) return false;
        } else if (curDecision !== step3DecisionFilter) {
          return false;
        }
      }

      if (step3HrStatusFilter !== 'ALL') {
        const hrSaved = isAlreadySavedInHrRecords(reg);
        if (step3HrStatusFilter === 'CHUA_LUU_HS' && hrSaved) return false;
        if (step3HrStatusFilter === 'DA_THANH_NV_MOI' && !hrSaved) return false;
      }
      return true;
    });
  }, [step3AllPushedRegs, step3Search, step3StatusFilter, step3DecisionFilter, step3HrStatusFilter, savedEmployeeKeys]);

  const trackingPeriodRegs = useMemo(() => {
    return trackingDraftRegs.filter((reg) => {
      if (trackingSearch.trim()) {
        const q = trackingSearch.toLowerCase();
        const matchName = (reg.hoVaTen || '').toLowerCase().includes(q);
        const matchCCCD = (reg.soCCCD || '').includes(q);
        const matchPhone = (reg.soDienThoai || '').includes(q);
        const matchProvider = (reg.nhaCungCap || '').toLowerCase().includes(q);
        const matchRoom = (reg.phong || '').toLowerCase().includes(q);
        const posLabel = reg.viTriViecLam || [reg.congViec, reg.chucVu].filter(Boolean).join(' - ');
        const matchPos = posLabel.toLowerCase().includes(q) || (reg.ban || '').toLowerCase().includes(q);
        if (!matchName && !matchCCCD && !matchPhone && !matchProvider && !matchRoom && !matchPos) return false;
      }
      if (reg.ngayHenKham) {
        const [, m] = reg.ngayHenKham.split('-');
        if (trackingMonth !== 'ALL' && m !== trackingMonth.padStart(2, '0')) return false;
        if (trackingStartDate && reg.ngayHenKham < trackingStartDate) return false;
        if (trackingEndDate && reg.ngayHenKham > trackingEndDate) return false;
      }
      return true;
    });
  }, [trackingDraftRegs, trackingSearch, trackingMonth, trackingStartDate, trackingEndDate]);

  const filteredTrackingRegs = useMemo(() => {
    const base = trackingPeriodRegs.filter((reg) => {
      if (trackingPushFilter === 'ALL') return true;
      const persisted = recruitmentRegs.find((item) => item.id === reg.id) || reg;
      const pushed = isStep3Pushed(persisted);
      const hrSaved = isAlreadySavedInHrRecords(persisted);
      if (trackingPushFilter === 'CHUA_DAY') return !pushed;
      if (trackingPushFilter === 'DA_DAY') return pushed;
      if (trackingPushFilter === 'DA_THANH_NV') return hrSaved;
      if (trackingPushFilter === 'KHONG_NHAN_VIEC') {
        return persisted.luaChonSauKham === 'khong_nhan_viec' || persisted.trangThaiNhanViec === 'Không nhận việc';
      }
      return true;
    });
    if (trackingStatusFilter === 'ALL') return base;
    return base.filter((reg) => {
      const st = reg.trangThai || 'Chờ Khám';
      if (trackingStatusFilter === 'Chờ Khám' || trackingStatusFilter === 'Chờ khám') {
        return st === 'Chờ Khám' || st === 'Chờ khám' || !st;
      }
      if (trackingStatusFilter.includes('Đạt') && !trackingStatusFilter.includes('không')) {
        return st.includes('Đạt') && !st.includes('không');
      }
      if (trackingStatusFilter.includes('không đạt') || trackingStatusFilter.includes('Không đạt')) {
        return st.includes('không đạt') || st.includes('Không đạt');
      }
      if (trackingStatusFilter === 'Hoãn') {
        return st === 'Hoãn';
      }
      return st === trackingStatusFilter;
    });
  }, [trackingPeriodRegs, trackingStatusFilter, trackingPushFilter, recruitmentRegs, savedEmployeeKeys]);

  const handleExportTrackingExcel = async (kind: RecruitmentExportKind) => {
    try {
      const count = await exportRecruitmentHealthExcel(
        filteredTrackingRegs,
        kind,
        isAlreadySavedInHrRecords
      );
      if (count === 0) {
        const emptyLabels: Record<RecruitmentExportKind, string> = {
          tong_danh_sach_theo_doi: 'Không có dữ liệu trong danh sách Theo dõi KSK hiện tại.',
          da_kham_nhan_viec: 'Không có ứng viên nào thuộc nhóm Đã khám và nhận việc trong bộ lọc hiện tại.',
          da_kham_khong_nhan_viec: 'Không có ứng viên nào thuộc nhóm Đã khám không nhận việc trong bộ lọc hiện tại.',
          khong_dat: 'Không có ứng viên nào có kết quả khám Không đạt trong bộ lọc hiện tại.',
          tat_ca_khong_nhan_viec: 'Không có ứng viên nào trong danh sách Không nhận việc.',
        };
        showToast('error', emptyLabels[kind]);
        return;
      }
      showToast('success', `Đã xuất file Excel (${count} ứng viên)!`);
    } catch (err) {
      showToast('error', `Lỗi xuất file Excel: ${(err as Error).message}`);
    }
  };

  const handleExportSummaryExcel = async () => {
    try {
      const res = await exportRecruitmentSummaryMultiSheet(filteredTrackingRegs);
      const total = res.nhanViecCount + res.khongNhanViecCount + res.khongDatCount;
      if (total === 0) {
        showToast('error', 'Chưa có dữ liệu ở 3 nhóm (Đã khám nhận việc / Đã khám không nhận việc / Không đạt) để xuất báo cáo.');
        return;
      }
      showToast(
        'success',
        `Đã xuất báo cáo tổng hợp 3 sheet: Nhận việc (${res.nhanViecCount}), Không nhận việc (${res.khongNhanViecCount}), Không đạt (${res.khongDatCount}).`
      );
    } catch (err) {
      showToast('error', `Lỗi xuất báo cáo Excel: ${(err as Error).message}`);
    }
  };

  useEffect(() => {
    safeFetchJson<{ success: boolean; data: any[] }>('/api/sheets/tham-gia-ksk')
      .then((res) => {
        if (res.ok && res.data?.success && Array.isArray(res.data.data)) {
          setParticipants(res.data.data);
        }
      })
      .catch(() => {});
  }, []);

  const participantCompanies = useMemo(() => {
    const set = new Set<string>();
    participants.forEach((p) => {
      if (p.donViCongTac) set.add(p.donViCongTac);
    });
    return Array.from(set);
  }, [participants]);

  const filteredParticipants = useMemo(() => {
    return participants.filter((p) => {
      if (participantSearch.trim()) {
        const q = participantSearch.toLowerCase();
        const matchName = p.hoVaTen.toLowerCase().includes(q);
        const matchUnit = p.donViCongTac.toLowerCase().includes(q);
        const matchPhone = p.soDienThoai.toLowerCase().includes(q);
        if (!matchName && !matchUnit && !matchPhone) return false;
      }
      if (filterCompany !== 'ALL' && p.donViCongTac !== filterCompany) return false;
      if (filterActivity === 'ksk' && !p.thamGiaKhamSucKhoe) return false;
      if (filterActivity === 'blood' && !p.thamGiaHienMau) return false;
      return true;
    });
  }, [participants, participantSearch, filterCompany, filterActivity]);

  const handleExportParticipantsCsv = () => {
    const headers = ['STT', 'Họ và tên', 'Đơn vị công tác', 'Số điện thoại', 'Tham gia khám sức khỏe', 'Tham gia hiến máu'];
    const rows = filteredParticipants.map((p) => [
      p.stt,
      `"${p.hoVaTen}"`,
      `"${p.donViCongTac}"`,
      `"${p.soDienThoai}"`,
      p.thamGiaKhamSucKhoe ? '1' : '',
      p.thamGiaHienMau ? '1' : '',
    ]);
    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `danh_sach_tham_gia_ksk_hien_mau_yen_phong_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('success', `Đã xuất ${filteredParticipants.length} bản ghi danh sách tham gia thành công!`);
  };

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [filterKhoi, setFilterKhoi] = useState<string>('ALL');
  const [filterBan, setFilterBan] = useState<string>('ALL');
  const [filterPhanLoai, setFilterPhanLoai] = useState<string>('ALL');
  const [filterKhuVuc, setFilterKhuVuc] = useState<string>('ALL');
  const [filterThoiHan, setFilterThoiHan] = useState<string>('ALL');
  const [filterTestItem, setFilterTestItem] = useState<HealthCheckItemKey | 'ALL'>('ALL');
  const [viewMode, setViewMode] = useState<'matrix' | 'cards'>('matrix');

  // Detail Modal state & Edit mode state
  const [selectedRoom, setSelectedRoom] = useState<HealthCheckStandardItem | null>(null);
  const [detailScope, setDetailScope] = useState<'recruitment' | 'periodic'>('periodic');
  const [formScope, setFormScope] = useState<'recruitment' | 'periodic'>('periodic');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isDetailEditing, setIsDetailEditing] = useState(false);
  const [detailKhoi, setDetailKhoi] = useState('');
  const [detailBan, setDetailBan] = useState('');
  const [detailPhong, setDetailPhong] = useState('');
  const [detailPhanLoai, setDetailPhanLoai] = useState('Bếp ngoài');
  const [detailKhuVuc, setDetailKhuVuc] = useState('Bắc Ninh');
  const [detailThoiHan, setDetailThoiHan] = useState('6 tháng');
  const [detailMucDich, setDetailMucDich] = useState('ĐK');
  const [detailNhaCungCap, setDetailNhaCungCap] = useState('Hữu Phúc');
  const [detailGhiChu, setDetailGhiChu] = useState('');
  const [detailItems, setDetailItems] = useState<Record<HealthCheckItemKey, boolean>>(() =>
    createHealthItemsMap(HEALTH_PRESET_TEMPLATES.bep_ngoai_co_ban.keys)
  );
  const [detailError, setDetailError] = useState('');

  const handleOpenDetailModal = (room: HealthCheckStandardItem, explicitScope?: 'recruitment' | 'periodic') => {
    const scope: 'recruitment' | 'periodic' =
      explicitScope || (healthSubTab === 'tuyen_dung_tieu_chuan' ? 'recruitment' : 'periodic');
    const org = lookupOrgHierarchyForRoom(room.phong, DEFAULT_ORGANIZATION_HIERARCHY);
    setDetailScope(scope);
    setSelectedRoom(room);
    setIsDetailEditing(false);
    setDetailKhoi(room.khoi || org.khoi || '');
    setDetailBan(room.ban || org.ban || '');
    setDetailPhong(room.phong);
    setDetailPhanLoai(room.phanLoai);
    setDetailKhuVuc(room.khuVuc);
    setDetailThoiHan(room.thoiHan);
    setDetailMucDich(scope === 'recruitment' ? getRecruitmentMucDichKham(room) : room.mucDichKham);
    setDetailNhaCungCap(room.nhaCungCap || '');
    setDetailGhiChu(scope === 'recruitment' ? getRecruitmentGhiChu(room) : (room.ghiChu || ''));
    const sourceItems = scope === 'recruitment' ? getRecruitmentItems(room) : room.items;
    setDetailItems({ ...sourceItems });
    setDetailError('');
  };

  const handleSaveDetailRoom = async () => {
    if (!selectedRoom) return;
    setDetailError('');
    const cleanPhong = detailPhong.trim();
    if (!cleanPhong) {
      setDetailError('Vui lòng nhập Tên Phòng / Địa điểm.');
      return;
    }

    const duplicate = standards.find(
      (item) =>
        item.id !== selectedRoom.id &&
        item.phong.toLowerCase() === cleanPhong.toLowerCase()
    );
    if (duplicate) {
      setDetailError(`Phòng / Địa điểm "${cleanPhong}" đã tồn tại ở STT #${duplicate.stt}.`);
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        id: selectedRoom.id,
        scope: detailScope,
        khoi: detailKhoi.trim(),
        ban: detailBan.trim(),
        phong: cleanPhong,
        phanLoai: detailPhanLoai.trim() || 'Bếp ngoài',
        khuVuc: detailKhuVuc.trim() || 'Bắc Ninh',
        thoiHan: detailThoiHan.trim() || '6 tháng',
        mucDichKham: detailMucDich.trim() || 'ĐK',
        nhaCungCap: detailNhaCungCap.trim(),
        ghiChu: detailGhiChu.trim(),
        items: detailItems,
      };

      const res = await safeFetchJson<{
        success: boolean;
        message?: string;
        error?: string;
        data?: HealthCheckStandardItem;
        list?: HealthCheckStandardItem[];
      }>('/api/sheets/tieu-chuan-ksk', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-email': currentUser.email,
        },
        body: JSON.stringify(payload),
      });

      if (res.ok && res.data?.success && Array.isArray(res.data.list)) {
        setStandards(res.data.list);
        localStorage.setItem('hr_health_check_standards_v2', JSON.stringify(res.data.list));
        if (res.data.data) {
          setSelectedRoom(res.data.data);
        } else {
          setSelectedRoom({
            ...selectedRoom,
            khoi: detailKhoi.trim(),
            ban: detailBan.trim(),
            phong: cleanPhong,
            phanLoai: detailPhanLoai,
            khuVuc: detailKhuVuc,
            thoiHan: detailThoiHan,
            mucDichKham: detailScope === 'periodic' ? detailMucDich : selectedRoom.mucDichKham,
            recruitmentMucDichKham:
              detailScope === 'recruitment'
                ? detailMucDich
                : getRecruitmentMucDichKham(selectedRoom),
            nhaCungCap: detailNhaCungCap,
            ghiChu: detailScope === 'periodic' ? detailGhiChu : selectedRoom.ghiChu,
            recruitmentGhiChu:
              detailScope === 'recruitment'
                ? detailGhiChu
                : getRecruitmentGhiChu(selectedRoom),
            items: detailScope === 'periodic' ? { ...detailItems } : selectedRoom.items,
            recruitmentItems:
              detailScope === 'recruitment'
                ? { ...detailItems }
                : selectedRoom.recruitmentItems || { ...selectedRoom.items },
          });
        }
        setIsDetailEditing(false);
        showToast('success', `Đã lưu cập nhật tiêu chuẩn khám cho phòng "${cleanPhong}" thành công!`);
      } else {
        throw new Error(res.error || res.data?.error || 'Không thể lưu dữ liệu.');
      }
    } catch (err) {
      const updatedItem: HealthCheckStandardItem = {
        ...selectedRoom,
        khoi: detailKhoi.trim(),
        ban: detailBan.trim(),
        phong: cleanPhong,
        phanLoai: detailPhanLoai,
        khuVuc: detailKhuVuc,
        thoiHan: detailThoiHan,
        mucDichKham: detailScope === 'periodic' ? detailMucDich : selectedRoom.mucDichKham,
        recruitmentMucDichKham:
          detailScope === 'recruitment'
            ? detailMucDich
            : getRecruitmentMucDichKham(selectedRoom),
        nhaCungCap: detailNhaCungCap,
        ghiChu: detailScope === 'periodic' ? detailGhiChu : selectedRoom.ghiChu,
        recruitmentGhiChu:
          detailScope === 'recruitment'
            ? detailGhiChu
            : getRecruitmentGhiChu(selectedRoom),
        items: detailScope === 'periodic' ? { ...detailItems } : selectedRoom.items,
        recruitmentItems:
          detailScope === 'recruitment'
            ? { ...detailItems }
            : selectedRoom.recruitmentItems || { ...selectedRoom.items },
        capNhatLuc: new Date().toISOString(),
      };
      const nextList = standards.map((s) => (s.id === selectedRoom.id ? updatedItem : s));
      setStandards(nextList);
      localStorage.setItem('hr_health_check_standards_v2', JSON.stringify(nextList));
      setSelectedRoom(updatedItem);
      setIsDetailEditing(false);
      showToast('success', `Đã lưu cập nhật tiêu chuẩn khám cho phòng "${cleanPhong}" thành công.`);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Add / Edit Form Modal state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingRoom, setEditingRoom] = useState<HealthCheckStandardItem | null>(null);
  const [formKhoi, setFormKhoi] = useState('');
  const [formBan, setFormBan] = useState('');
  const [formPhong, setFormPhong] = useState('');
  const [formPhanLoai, setFormPhanLoai] = useState('Bếp ngoài');
  const [formKhuVuc, setFormKhuVuc] = useState('Bắc Ninh');
  const [formThoiHan, setFormThoiHan] = useState('6 tháng');
  const [formMucDich, setFormMucDich] = useState('ĐK');
  const [formNhaCungCap, setFormNhaCungCap] = useState('Hữu Phúc');
  const [formGhiChu, setFormGhiChu] = useState('');
  const [formItems, setFormItems] = useState<Record<HealthCheckItemKey, boolean>>(() =>
    createHealthItemsMap(HEALTH_PRESET_TEMPLATES.bep_ngoai_co_ban.keys)
  );
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Delete Confirmation Modal state
  const [deleteTarget, setDeleteTarget] = useState<HealthCheckStandardItem | null>(null);

  // GAS Source Code Modal state
  const [isGasModalOpen, setIsGasModalOpen] = useState(false);
  const [gasTab, setGasTab] = useState<'code_gs' | 'guide'>('code_gs');

  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4500);
  };

  // Load from backend API
  const fetchStandards = async () => {
    setLoading(true);
    try {
      const res = await safeFetchJson<{
        success: boolean;
        data: HealthCheckStandardItem[];
      }>('/api/sheets/tieu-chuan-ksk');
      if (res.ok && res.data?.success && Array.isArray(res.data.data)) {
        const cleanData = res.data.data.filter((item) => {
          const p = (item.phong || '').toLowerCase();
          return (
            !p.startsWith('lưu ý') &&
            !p.includes('giấy phép lao động') &&
            !p.includes('hp dạ dày') &&
            p !== 'ngoại khoa' &&
            p !== 'ure' &&
            !p.includes('thương hàn') &&
            p !== 'morphin' &&
            p !== 'lách'
          );
        }).map((item, idx) => ({ ...item, stt: idx + 1 }));
        setStandards(cleanData);
        localStorage.setItem('hr_health_check_standards_v2', JSON.stringify(cleanData));
      }
    } catch {
      // fallback to local state
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchStandards();
  }, []);

  // Count mandatory tests for a room
  const countMandatoryTests = (item: HealthCheckStandardItem): number => {
    return HEALTH_CHECK_ITEMS.reduce(
      (acc, col) => acc + (item.items?.[col.key] ? 1 : 0),
      0
    );
  };

  // KPI Metrics Calculation
  const kpiStats = useMemo(() => {
    const total = standards.length;
    const byClassification: Record<string, number> = {
      'Bếp Samsung': 0,
      'Bếp ngoài': 0,
      OFFICE: 0,
    };
    const byRegion: Record<string, number> = {};
    let freq6Months = 0;
    let freq12Months = 0;
    let freqMixed = 0;

    for (const item of standards) {
      const pl = item.phanLoai || 'Khác';
      byClassification[pl] = (byClassification[pl] || 0) + 1;

      const kv = item.khuVuc || 'Chưa phân vùng';
      byRegion[kv] = (byRegion[kv] || 0) + 1;

      const th = (item.thoiHan || '').toLowerCase();
      if (th.includes('6 tháng') && th.includes('12 tháng')) {
        freqMixed += 1;
      } else if (th.includes('6 tháng')) {
        freq6Months += 1;
      } else {
        freq12Months += 1;
      }
    }

    const sortedRegions = Object.entries(byRegion).sort((a, b) => b[1] - a[1]);

    return {
      total,
      byClassification,
      sortedRegions,
      freq6Months,
      freq12Months,
      freqMixed,
    };
  }, [standards]);

  // Unique options from data + defaults
  const availableRegions = useMemo(() => {
    const set = new Set<string>(KHU_VUC_OPTIONS);
    standards.forEach((s) => {
      if (s.khuVuc) set.add(s.khuVuc);
    });
    return Array.from(set);
  }, [standards]);

  const availablePhanLoai = useMemo(() => {
    const set = new Set<string>(PHAN_LOAI_OPTIONS);
    standards.forEach((s) => {
      if (s.phanLoai) set.add(s.phanLoai);
    });
    return Array.from(set);
  }, [standards]);

  const availableKhois = useMemo(() => {
    return DEFAULT_ORGANIZATION_HIERARCHY.map((k) => k.name);
  }, [DEFAULT_ORGANIZATION_HIERARCHY]);

  const availableBansForFilter = useMemo(() => {
    if (filterKhoi === 'ALL') {
      const bans = new Set<string>();
      DEFAULT_ORGANIZATION_HIERARCHY.forEach((k) => {
        k.bans?.forEach((b) => bans.add(b.name));
      });
      return Array.from(bans);
    }
    const foundKhoi = DEFAULT_ORGANIZATION_HIERARCHY.find((k) => k.name === filterKhoi);
    return foundKhoi ? foundKhoi.bans.map((b) => b.name) : [];
  }, [DEFAULT_ORGANIZATION_HIERARCHY, filterKhoi]);

  const availableRecBansForFilter = useMemo(() => {
    if (recFilterKhoi === 'ALL') {
      const bans = new Set<string>();
      DEFAULT_ORGANIZATION_HIERARCHY.forEach((k) => {
        k.bans?.forEach((b) => bans.add(b.name));
      });
      return Array.from(bans);
    }
    const foundKhoi = DEFAULT_ORGANIZATION_HIERARCHY.find((k) => k.name === recFilterKhoi);
    return foundKhoi ? foundKhoi.bans.map((b) => b.name) : [];
  }, [DEFAULT_ORGANIZATION_HIERARCHY, recFilterKhoi]);

  // Filtered rows
  const filteredStandards = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return standards.filter((item) => {
      const org = lookupOrgHierarchyForRoom(item.phong, DEFAULT_ORGANIZATION_HIERARCHY);
      const kName = item.khoi || org.khoi || '';
      const bName = item.ban || org.ban || '';

      if (q) {
        const matchRoom = item.phong.toLowerCase().includes(q);
        const matchKhoi = kName.toLowerCase().includes(q);
        const matchBan = bName.toLowerCase().includes(q);
        const matchProvider = (item.nhaCungCap || '').toLowerCase().includes(q);
        const matchRegion = (item.khuVuc || '').toLowerCase().includes(q);
        const matchNote = (item.ghiChu || '').toLowerCase().includes(q);
        const matchPurpose = (item.mucDichKham || '').toLowerCase().includes(q);
        if (!matchRoom && !matchKhoi && !matchBan && !matchProvider && !matchRegion && !matchNote && !matchPurpose) {
          return false;
        }
      }

      if (filterKhoi !== 'ALL' && kName !== filterKhoi) {
        return false;
      }

      if (filterBan !== 'ALL' && bName !== filterBan) {
        return false;
      }

      if (filterPhanLoai !== 'ALL' && item.phanLoai !== filterPhanLoai) {
        return false;
      }

      if (filterKhuVuc !== 'ALL' && item.khuVuc !== filterKhuVuc) {
        return false;
      }

      if (filterThoiHan !== 'ALL') {
        if (filterThoiHan === '6 tháng' && !item.thoiHan.toLowerCase().startsWith('6 tháng')) {
          return false;
        }
        if (filterThoiHan === '12 tháng' && item.thoiHan !== '12 tháng') {
          return false;
        }
        if (
          filterThoiHan === '6 tháng (bếp chính)-12 tháng (bếp phụ)' &&
          !item.thoiHan.toLowerCase().includes('bếp phụ')
        ) {
          return false;
        }
      }

      if (filterTestItem !== 'ALL' && !item.items?.[filterTestItem]) {
        return false;
      }

      return true;
    });
  }, [
    standards,
    searchQuery,
    filterKhoi,
    filterBan,
    filterPhanLoai,
    filterKhuVuc,
    filterThoiHan,
    filterTestItem,
    DEFAULT_ORGANIZATION_HIERARCHY,
  ]);

  // Filtered rows for Recruitment Health Check Standards (15 items)
  const filteredRecStandards = useMemo(() => {
    const q = recStandardSearch.trim().toLowerCase();
    return standards.filter((item) => {
      const org = lookupOrgHierarchyForRoom(item.phong, DEFAULT_ORGANIZATION_HIERARCHY);
      const kName = item.khoi || org.khoi || '';
      const bName = item.ban || org.ban || '';

      if (q) {
        const matchRoom = item.phong.toLowerCase().includes(q);
        const matchKhoi = kName.toLowerCase().includes(q);
        const matchBan = bName.toLowerCase().includes(q);
        const matchPhanLoai = (item.phanLoai || '').toLowerCase().includes(q);
        const matchProvider = (item.nhaCungCap || '').toLowerCase().includes(q);
        const matchRegion = (item.khuVuc || '').toLowerCase().includes(q);
        const matchNote = (item.ghiChu || '').toLowerCase().includes(q);
        const matchPurpose = (item.mucDichKham || '').toLowerCase().includes(q);
        if (!matchRoom && !matchKhoi && !matchBan && !matchPhanLoai && !matchProvider && !matchRegion && !matchNote && !matchPurpose) {
          return false;
        }
      }

      if (recFilterKhoi !== 'ALL' && kName !== recFilterKhoi) {
        return false;
      }

      if (recFilterBan !== 'ALL' && bName !== recFilterBan) {
        return false;
      }

      if (recFilterPhanLoai !== 'ALL' && item.phanLoai !== recFilterPhanLoai) {
        return false;
      }

      if (recFilterKhuVuc !== 'ALL' && item.khuVuc !== recFilterKhuVuc) {
        return false;
      }

      if (recFilterTestItem !== 'ALL' && !getRecruitmentItems(item)?.[recFilterTestItem]) {
        return false;
      }

      return true;
    });
  }, [
    standards,
    recStandardSearch,
    recFilterKhoi,
    recFilterBan,
    recFilterPhanLoai,
    recFilterKhuVuc,
    recFilterTestItem,
    DEFAULT_ORGANIZATION_HIERARCHY,
  ]);

  // Format clipboard text for emailing clinics
  const formatStandardForClipboard = (room: HealthCheckStandardItem): string => {
    const org = lookupOrgHierarchyForRoom(room.phong, DEFAULT_ORGANIZATION_HIERARCHY);
    const kName = room.khoi || org.khoi || '—';
    const bName = room.ban || org.ban || '—';
    const mandatoryCols = HEALTH_CHECK_ITEMS.filter((col) => room.items?.[col.key]);
    const lines = [
      `==========================================================`,
      `TIÊU CHUẨN KHÁM SỨC KHỎE ĐỊNH KỲ - ĐỊA ĐIỂM: ${room.phong.toUpperCase()}`,
      `==========================================================`,
      `• STT (Sheet "Tiêu chuẩn"): #${room.stt} (Hàng ${room.stt + 3})`,
      `• Khối: ${kName}`,
      `• Ban: ${bName}`,
      `• Phòng / Địa điểm (Cột C): ${room.phong}`,
      `• Phân loại (Cột E): ${room.phanLoai}`,
      `• Khu vực (Cột AE): ${room.khuVuc}`,
      `• Thời hạn khám (Cột D): ${room.thoiHan}`,
      `• Mục đích khám (Cột F): ${room.mucDichKham}`,
      `• Nhà cung cấp / Phòng khám (Cột AC): ${room.nhaCungCap || 'Chưa chỉ định'}`,
      `• Ghi chú đặc biệt (Cột AD): ${room.ghiChu || 'Không có'}`,
      `----------------------------------------------------------`,
      `DANH MỤC KHÁM & XÉT NGHIỆM BẮT BUỘC (${mandatoryCols.length}/21 HẠNG MỤC CÓ DẤU "X"):`,
      ...mandatoryCols.map(
        (col, idx) => `  ${idx + 1}. [Cột ${col.colLetter}] ${col.label} (${col.description})`
      ),
      `==========================================================`,
    ];
    return lines.join('\n');
  };

  const handleCopyStandard = async (room: HealthCheckStandardItem) => {
    const text = formatStandardForClipboard(room);
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(room.id);
      showToast(
        'success',
        `Đã sao chép tiêu chuẩn khám của phòng "${room.phong}" (${countMandatoryTests(room)} hạng mục) vào bộ nhớ tạm!`
      );
      setTimeout(() => setCopiedId(null), 2500);
    } catch {
      showToast('error', 'Không thể sao chép tự động. Vui lòng thử lại.');
    }
  };

  // Open Add Modal
  const handleOpenAddModal = () => {
    setEditingRoom(null);
    setFormKhoi('');
    setFormBan('');
    setFormPhong('');
    setFormPhanLoai('Bếp ngoài');
    setFormKhuVuc('Bắc Ninh');
    setFormThoiHan('6 tháng');
    setFormMucDich('ĐK');
    setFormNhaCungCap('Hữu Phúc');
    setFormGhiChu('');
    setFormItems(createHealthItemsMap(HEALTH_PRESET_TEMPLATES.bep_ngoai_co_ban.keys));
    setFormError('');
    setIsFormOpen(true);
  };

  // Open Edit Modal
  const handleOpenEditModal = (room: HealthCheckStandardItem, explicitScope?: 'recruitment' | 'periodic') => {
    const scope: 'recruitment' | 'periodic' =
      explicitScope || (healthSubTab === 'tuyen_dung_tieu_chuan' ? 'recruitment' : 'periodic');
    const org = lookupOrgHierarchyForRoom(room.phong, DEFAULT_ORGANIZATION_HIERARCHY);
    setFormScope(scope);
    setEditingRoom(room);
    setFormKhoi(room.khoi || org.khoi || '');
    setFormBan(room.ban || org.ban || '');
    setFormPhong(room.phong);
    setFormPhanLoai(room.phanLoai);
    setFormKhuVuc(room.khuVuc);
    setFormThoiHan(room.thoiHan);
    setFormMucDich(scope === 'recruitment' ? getRecruitmentMucDichKham(room) : room.mucDichKham);
    setFormNhaCungCap(room.nhaCungCap);
    setFormGhiChu(scope === 'recruitment' ? getRecruitmentGhiChu(room) : room.ghiChu);
    const sourceItems = scope === 'recruitment' ? getRecruitmentItems(room) : room.items;
    setFormItems({ ...sourceItems });
    setFormError('');
    setIsFormOpen(true);
  };

  // Save Add / Edit
  const handleSaveRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    const cleanPhong = formPhong.trim();
    if (!cleanPhong) {
      setFormError('Vui lòng nhập Tên Phòng / Địa điểm (Cột C).');
      return;
    }

    const duplicate = standards.find(
      (item) =>
        item.id !== editingRoom?.id &&
        item.phong.toLowerCase() === cleanPhong.toLowerCase()
    );
    if (duplicate) {
      setFormError(
        `Phòng / Địa điểm "${cleanPhong}" đã tồn tại ở STT #${duplicate.stt}. Vui lòng chọn chỉnh sửa hoặc đặt tên khác.`
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        id: editingRoom?.id,
        scope: formScope,
        khoi: formKhoi.trim(),
        ban: formBan.trim(),
        phong: cleanPhong,
        phanLoai: formPhanLoai.trim() || 'Bếp ngoài',
        khuVuc: formKhuVuc.trim() || 'Bắc Ninh',
        thoiHan: formThoiHan.trim() || '6 tháng',
        mucDichKham: formMucDich.trim() || (formScope === 'recruitment' ? 'TD' : 'ĐK'),
        nhaCungCap: formNhaCungCap.trim(),
        ghiChu: formGhiChu.trim(),
        items: formItems,
      };

      const res = await safeFetchJson<{
        success: boolean;
        message?: string;
        error?: string;
        data?: HealthCheckStandardItem;
        list?: HealthCheckStandardItem[];
      }>('/api/sheets/tieu-chuan-ksk', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-email': currentUser.email,
        },
        body: JSON.stringify(payload),
      });

      if (res.ok && res.data?.success && Array.isArray(res.data.list)) {
        setStandards(res.data.list);
        localStorage.setItem('hr_health_check_standards_v2', JSON.stringify(res.data.list));
        if (selectedRoom && editingRoom && selectedRoom.id === editingRoom.id && res.data.data) {
          setSelectedRoom(res.data.data);
        }
        showToast(
          'success',
          res.data.message || `Đã lưu tiêu chuẩn khám cho phòng "${cleanPhong}" thành công!`
        );
        setIsFormOpen(false);
      } else {
        throw new Error(res.error || res.data?.error || 'Không thể lưu dữ liệu.');
      }
    } catch (err) {
      // Fallback update locally if offline
      const nextStt =
        editingRoom?.stt ??
        standards.reduce((max, item) => Math.max(max, item.stt || 0), 0) + 1;
      const fallbackItem: HealthCheckStandardItem = {
        id: editingRoom?.id || `KSK_${Date.now()}`,
        stt: nextStt,
        khoi: formKhoi.trim(),
        ban: formBan.trim(),
        phong: cleanPhong,
        phanLoai: formPhanLoai.trim() || 'Bếp ngoài',
        khuVuc: formKhuVuc.trim() || 'Bắc Ninh',
        thoiHan: formThoiHan.trim() || '6 tháng',
        mucDichKham:
          editingRoom && formScope === 'recruitment'
            ? editingRoom.mucDichKham
            : formMucDich.trim() || 'ĐK',
        recruitmentMucDichKham:
          editingRoom && formScope === 'periodic'
            ? getRecruitmentMucDichKham(editingRoom)
            : formMucDich.trim() || 'TD',
        nhaCungCap: formNhaCungCap.trim(),
        ghiChu:
          editingRoom && formScope === 'recruitment'
            ? editingRoom.ghiChu
            : formGhiChu.trim(),
        recruitmentGhiChu:
          editingRoom && formScope === 'periodic'
            ? getRecruitmentGhiChu(editingRoom)
            : formGhiChu.trim(),
        items:
          editingRoom && formScope === 'recruitment'
            ? { ...editingRoom.items }
            : { ...formItems },
        recruitmentItems:
          editingRoom && formScope === 'periodic'
            ? { ...(editingRoom.recruitmentItems || editingRoom.items) }
            : { ...formItems },
        capNhatLuc: new Date().toISOString(),
      };
      const nextList = editingRoom
        ? standards.map((s) => (s.id === editingRoom.id ? fallbackItem : s))
        : [...standards, fallbackItem];
      setStandards(nextList);
      localStorage.setItem('hr_health_check_standards_v2', JSON.stringify(nextList));
      showToast(
        'success',
        `Đã lưu tiêu chuẩn khám cho phòng "${cleanPhong}" (${(err as Error).message ? 'Chế độ cục bộ' : 'Thành công'}).`
      );
      setIsFormOpen(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Confirm Delete Room
  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    setDeleteTarget(null);

    try {
      const res = await safeFetchJson<{
        success: boolean;
        message?: string;
        list?: HealthCheckStandardItem[];
      }>(`/api/sheets/tieu-chuan-ksk/${target.id}`, {
        method: 'DELETE',
        headers: { 'x-user-email': currentUser.email },
      });

      if (res.ok && res.data?.success && Array.isArray(res.data.list)) {
        setStandards(res.data.list);
        localStorage.setItem('hr_health_check_standards_v2', JSON.stringify(res.data.list));
      } else {
        const updated = standards
          .filter((item) => item.id !== target.id)
          .map((item, idx) => ({ ...item, stt: idx + 1 }));
        setStandards(updated);
        localStorage.setItem('hr_health_check_standards_v2', JSON.stringify(updated));
      }

      if (selectedRoom?.id === target.id) {
        setSelectedRoom(null);
      }
      showToast('success', `Đã xóa phòng "${target.phong}" khỏi Sheet "Tiêu chuẩn".`);
    } catch {
      const updated = standards
        .filter((item) => item.id !== target.id)
        .map((item, idx) => ({ ...item, stt: idx + 1 }));
      setStandards(updated);
      localStorage.setItem('hr_health_check_standards_v2', JSON.stringify(updated));
      showToast('success', `Đã xóa phòng "${target.phong}".`);
    }
  };

  // Reset default standards
  const handleResetDefaults = async () => {
    if (
      !window.confirm(
        'Khôi phục lại toàn bộ danh sách Phòng / Bếp tiêu chuẩn gốc của Sheet "Tiêu chuẩn"?'
      )
    ) {
      return;
    }
    try {
      const res = await safeFetchJson<{
        success: boolean;
        list?: HealthCheckStandardItem[];
      }>('/api/sheets/tieu-chuan-ksk/reset', {
        method: 'POST',
        headers: { 'x-user-email': currentUser.email },
      });
      if (res.ok && res.data?.list) {
        setStandards(res.data.list);
        localStorage.setItem('hr_health_check_standards_v2', JSON.stringify(res.data.list));
      } else {
        setStandards(DEFAULT_HEALTH_CHECK_STANDARDS);
        localStorage.setItem(
          'hr_health_check_standards_v2',
          JSON.stringify(DEFAULT_HEALTH_CHECK_STANDARDS)
        );
      }
      showToast('success', 'Đã khôi phục dữ liệu gốc của Sheet "Tiêu chuẩn".');
    } catch {
      setStandards(DEFAULT_HEALTH_CHECK_STANDARDS);
      showToast('success', 'Đã khôi phục dữ liệu gốc của Sheet "Tiêu chuẩn".');
    }
  };

  // Export CSV matching exact Google Sheet "Tiêu chuẩn" layout (Row 3 Header, Columns B -> AE)
  const handleExportCsv = () => {
    const escapeCsv = (val: string | number | undefined | null) => {
      if (val === null || val === undefined) return '""';
      const s = String(val).replace(/"/g, '""');
      return `"${s}"`;
    };

    const row1Title = [
      '',
      'BẢNG TIÊU CHUẨN KHÁM SỨC KHỎE ĐỊNH KỲ (SHEET: TIÊU CHUẨN)',
      ...Array(29).fill(''),
    ];
    const row2Meta = [
      '',
      `Ngày xuất báo cáo: ${new Date().toLocaleString('vi-VN')} | Số điểm lọc: ${filteredStandards.length}`,
      ...Array(29).fill(''),
    ];

    // Row 3 Header: Col A (blank), Col B..F, Col G..AA (21 items), Col AB (Tổng mục khám), Col AC..AE
    const row3Headers = [
      'Cột A',
      'STT (Cột B)',
      'Khối',
      'Ban',
      'Phòng (Cột C)',
      'Thời hạn (Cột D)',
      'Phân loại (Cột E)',
      'Mục đích khám (Cột F)',
      ...HEALTH_CHECK_ITEMS.map((col) => `${col.label} (${col.colLetter})`),
      'Tổng mục (Cột AB)',
      'Nhà cung cấp (Cột AC)',
      'Note / Ghi chú (Cột AD)',
      'Khu vực (Cột AE)',
    ];

    const dataRows = filteredStandards.map((item) => {
      const org = lookupOrgHierarchyForRoom(item.phong, DEFAULT_ORGANIZATION_HIERARCHY);
      const k = item.khoi || org.khoi || '';
      const b = item.ban || org.ban || '';
      return [
        '',
        item.stt,
        k,
        b,
        item.phong,
        item.thoiHan,
        item.phanLoai,
        item.mucDichKham,
        ...HEALTH_CHECK_ITEMS.map((col) => (item.items?.[col.key] ? 'X' : '')),
        countMandatoryTests(item),
        item.nhaCungCap,
        item.ghiChu,
        item.khuVuc,
      ];
    });

    const csvLines = [row1Title, row2Meta, row3Headers, ...dataRows].map((row) =>
      row.map(escapeCsv).join(',')
    );

    const csvContent = '\uFEFF' + csvLines.join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute(
      'download',
      `Tieu_Chuan_Kham_Suc_Khoe_${new Date().toISOString().slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    showToast(
      'success',
      `Đã xuất ${filteredStandards.length} địa điểm ra file Excel/CSV chuẩn cấu trúc Sheet "Tiêu chuẩn"!`
    );
  };

  // Export CSV for Recruitment Health Check Standards (15 items)
  const handleExportRecCsv = () => {
    const escapeCsv = (val: string | number | undefined | null) => {
      if (val === null || val === undefined) return '""';
      const s = String(val).replace(/"/g, '""');
      return `"${s}"`;
    };

    const row1Title = [
      '',
      'BẢNG TIÊU CHUẨN KHÁM SỨC KHỎE TUYỂN DỤNG (15 HẠNG MỤC)',
      ...Array(23).fill(''),
    ];
    const row2Meta = [
      '',
      `Ngày xuất báo cáo: ${new Date().toLocaleString('vi-VN')} | Số điểm lọc: ${filteredRecStandards.length}`,
      ...Array(23).fill(''),
    ];

    const row3Headers = [
      'Cột A',
      'STT',
      'Khối',
      'Ban',
      'Nhóm Đối Tượng / Vị Trí',
      'Phân loại',
      'Mục đích khám',
      ...RECRUITMENT_CHECK_ITEMS.map((col, idx) => `#${idx + 1} ${col.label}`),
      'Tổng X',
      'Nhà cung cấp',
      'Lưu ý đặc biệt / Tiêu chuẩn',
      'Khu vực',
    ];

    const dataRows = filteredRecStandards.map((item, idx) => {
      const org = lookupOrgHierarchyForRoom(item.phong, DEFAULT_ORGANIZATION_HIERARCHY);
      const k = item.khoi || org.khoi || '';
      const b = item.ban || org.ban || '';
      const recItems = getRecruitmentItems(item);
      const totalRecX = RECRUITMENT_CHECK_ITEMS.filter((col) => Boolean(recItems?.[col.key])).length;
      return [
        '',
        idx + 1,
        k,
        b,
        item.phong,
        item.phanLoai,
        getRecruitmentMucDichKham(item),
        ...RECRUITMENT_CHECK_ITEMS.map((col) => (recItems?.[col.key] ? 'X' : '')),
        totalRecX,
        item.nhaCungCap,
        getRecruitmentGhiChu(item),
        item.khuVuc,
      ];
    });

    const csvLines = [row1Title, row2Meta, row3Headers, ...dataRows].map((row) =>
      row.map(escapeCsv).join(',')
    );

    const csvContent = '\uFEFF' + csvLines.join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute(
      'download',
      `Tieu_Chuan_KSK_Tuyen_Dung_${new Date().toISOString().slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    showToast(
      'success',
      `Đã xuất ${filteredRecStandards.length} vị trí tiêu chuẩn KSK tuyển dụng ra file Excel/CSV!`
    );
  };

  // Badge styling helper for Phan Loai
  const renderPhanLoaiBadge = (phanLoai: string) => {
    if (phanLoai === 'Bếp Samsung') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-blue-100 text-blue-800 border border-blue-200">
          Bếp Samsung
        </span>
      );
    }
    if (phanLoai === 'OFFICE') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-purple-100 text-purple-800 border border-purple-200">
          OFFICE
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-teal-100 text-teal-800 border border-teal-200">
        {phanLoai || 'Bếp ngoài'}
      </span>
    );
  };

  // Group items by clinical category for Detail Inspection Modal
  const groupedHealthColumns = useMemo(() => {
    const groups: Record<string, HealthCheckColumnDef[]> = {
      lam_sang: [],
      xet_nghiem_co_ban: [],
      vi_sinh_tieu_hoa: [],
      phu_khoa: [],
      truyen_nhiem: [],
      doc_chat_nhom_mau: [],
    };
    for (const col of HEALTH_CHECK_ITEMS) {
      if (!groups[col.group]) groups[col.group] = [];
      groups[col.group].push(col);
    }
    return groups;
  }, []);

  return (
    <div className="space-y-5">
      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 max-w-md animate-in slide-in-from-bottom-4">
          <div
            className={`px-4 py-3 rounded-xl shadow-lg border flex items-center gap-2.5 text-xs font-semibold ${
              toast.type === 'success'
                ? 'bg-teal-900 text-teal-50 border-teal-700'
                : 'bg-rose-900 text-rose-50 border-rose-700'
            }`}
          >
            {toast.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-teal-300 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-rose-300 shrink-0" />
            )}
            <span>{toast.message}</span>
          </div>
        </div>
      )}

      {/* Sub-Tabs Navigation (Hiển thị nội bộ chỉ khi không dùng Sidebar ngoài) */}
      {!onSubTabChange && (
      <div className="flex flex-wrap items-center gap-2 bg-slate-100 border border-slate-200 rounded-2xl p-2 shadow-2xs">
        {(isAdmin || isRecruiter) && (
          <button
            type="button"
            onClick={() => setHealthSubTab('tuyen_dung_dang_ky')}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${
              healthSubTab === 'tuyen_dung_dang_ky'
                ? 'bg-[#1a73e8] text-white shadow-sm'
                : 'bg-white text-slate-700 hover:bg-slate-50 border border-slate-200'
            }`}
          >
            <UserPlus className="w-4 h-4 text-teal-300" />
            <span>1. Đăng ký KSK tuyển dụng ({recruitmentRegs.length})</span>
          </button>
        )}

        {(isAdmin || isMedicalStaff) && (
          <button
            type="button"
            onClick={() => setHealthSubTab('tuyen_dung_theo_doi')}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${
              healthSubTab === 'tuyen_dung_theo_doi'
                ? 'bg-[#1a73e8] text-white shadow-sm'
                : 'bg-white text-slate-700 hover:bg-slate-50 border border-slate-200'
            }`}
          >
            <CalendarCheck className="w-4 h-4 text-purple-300" />
            <span>2. Theo dõi KSK tuyển dụng</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => setHealthSubTab('tuyen_dung_ket_qua')}
          className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${
            healthSubTab === 'tuyen_dung_ket_qua'
              ? 'bg-[#1a73e8] text-white shadow-sm'
              : 'bg-white text-slate-700 hover:bg-slate-50 border border-slate-200'
          }`}
        >
          <UserCheck className="w-4 h-4 text-emerald-300" />
          <span>3. Tiếp nhận sau KSK ({completedHealthCheckRegs.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setHealthSubTab('tuyen_dung_tieu_chuan')}
          className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${
            healthSubTab === 'tuyen_dung_tieu_chuan'
              ? 'bg-[#1a73e8] text-white shadow-sm'
              : 'bg-white text-slate-700 hover:bg-slate-50 border border-slate-200'
          }`}
        >
          <FileText className="w-4 h-4 text-amber-300" />
          <span>4. Tiêu chuẩn KSK tuyển dụng</span>
        </button>

        {(isAdmin || isMedicalStaff) && (
          <>
            <button
              type="button"
              onClick={() => setHealthSubTab('dinh_ky')}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${
                healthSubTab === 'dinh_ky'
                  ? 'bg-[#1a73e8] text-white shadow-sm'
                  : 'bg-white text-slate-700 hover:bg-slate-50 border border-slate-200'
              }`}
            >
              <Stethoscope className="w-4 h-4 text-emerald-300" />
              <span>5. Tiêu chuẩn KSK định kỳ ({standards.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setHealthSubTab('nha_cung_cap')}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${
                healthSubTab === 'nha_cung_cap'
                  ? 'bg-[#1a73e8] text-white shadow-sm'
                  : 'bg-white text-slate-700 hover:bg-slate-50 border border-slate-200'
              }`}
            >
              <Hospital className="w-4 h-4 text-blue-300" />
              <span>6. Nhà cung cấp KSK ({providers.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setHealthSubTab('tuyen_dung_dashboard')}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${
                healthSubTab === 'tuyen_dung_dashboard'
                  ? 'bg-[#1a73e8] text-white shadow-sm'
                  : 'bg-white text-slate-700 hover:bg-slate-50 border border-slate-200'
              }`}
            >
              <BarChart3 className="w-4 h-4 text-indigo-300" />
              <span>7. Dashboard khám sức khỏe tuyển dụng</span>
            </button>
          </>
        )}
      </div>
      )}

      {healthSubTab === 'tuyen_dung_dang_ky' && (isAdmin || isRecruiter) && (
        <div className="space-y-6 animate-fade-in">
          {/* Thanh chọn 2 phương thức nhập hồ sơ KSK tại Bước 1 */}
          <div className="flex flex-wrap items-center gap-2 bg-white rounded-2xl border border-slate-200 p-2 shadow-sm">
            <button
              type="button"
              onClick={() => {
                setRegistrationInputMode('zalo');
                void fetchZaloInbox(true);
              }}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                registrationInputMode === 'zalo'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
              }`}
            >
              <Send className="w-3.5 h-3.5" />
              <span>1. Lấy kết quả từ nhóm Zalo</span>
              {zaloInboxItems.length > 0 && (
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                    registrationInputMode === 'zalo'
                      ? 'bg-white text-blue-700'
                      : 'bg-rose-500 text-white'
                  }`}
                >
                  {zaloInboxItems.length}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setRegistrationInputMode('upload')}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                registrationInputMode === 'upload'
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
              }`}
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Upload ảnh CCCD trực tiếp</span>
            </button>
            {isAdmin && (
              <button
                type="button"
                onClick={handleClearAllHealthRegistrations}
                disabled={isClearingHealthData}
                className="ml-auto inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border border-rose-300 bg-rose-50 text-rose-700 hover:bg-rose-100 transition cursor-pointer disabled:opacity-50"
                title="Xóa toàn bộ hồ sơ đăng ký KSK thử nghiệm (giữ nguyên Tiêu chuẩn KSK & Nhà cung cấp)"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{isClearingHealthData ? 'Đang xóa...' : 'Xóa toàn bộ dữ liệu đăng ký KSK'}</span>
              </button>
            )}
          </div>

          {/* Cảnh báo nếu máy chủ chưa cấu hình GEMINI_API_KEY */}
          {aiVisionAvailable === false && (
            <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs text-amber-900 flex items-center gap-2">
              <span className="font-bold">Lưu ý OCR:</span>
              <span>
                Máy chủ hiện chưa cấu hình <code className="font-mono font-bold">GEMINI_API_KEY</code> nên hệ thống đang dùng OCR cục bộ (Tesseract). Với ảnh CCCD chụp bằng điện thoại bị nghiêng hoặc có hoa văn nền, nên bổ sung <code className="font-mono font-bold">GEMINI_API_KEY</code> vào tệp <code className="font-mono">.env</code> để AI Vision đọc chính xác tuyệt đối.
              </span>
            </div>
          )}

          {/* Lựa chọn 1: Lấy kết quả từ nhóm Zalo */}
          {registrationInputMode === 'zalo' && (
            <div className="bg-[#0f172a] rounded-2xl border border-slate-800 p-4 sm:p-5 text-slate-100 shadow-xl space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
                <div>
                  <h3 className="text-sm font-bold text-slate-100">
                    Bước 1 (Zalo): Lấy Đăng ký Từ Nhóm Zalo
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Chọn hồ sơ và đưa vào bảng đăng ký bên dưới.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => void fetchZaloInbox(false)}
                    disabled={zaloInboxLoading}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-bold transition cursor-pointer disabled:opacity-50"
                  >
                    <RotateCcw className={`w-3.5 h-3.5 text-sky-400 ${zaloInboxLoading ? 'animate-spin' : ''}`} />
                    <span>{zaloInboxLoading ? 'Đang tải...' : 'Làm mới từ Zalo'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleImportZaloInboxToDrafts()}
                    disabled={selectedZaloIds.length === 0}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 text-xs font-bold shadow-sm cursor-pointer transition"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Đưa vào bảng đăng ký ({selectedZaloIds.length})</span>
                  </button>
                </div>
              </div>

              {zaloInboxItems.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-700 bg-slate-900/50 py-8 px-4 text-center text-xs text-slate-400">
                  Chưa có hồ sơ KSK mới nào từ nhóm Zalo.
                </div>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-slate-800">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-800/90 text-slate-300">
                      <tr>
                        <th className="px-3 py-2 w-8">
                          <input
                            type="checkbox"
                            checked={selectedZaloIds.length === zaloInboxItems.length && zaloInboxItems.length > 0}
                            onChange={(e) =>
                              setSelectedZaloIds(e.target.checked ? zaloInboxItems.map((it) => it.id) : [])
                            }
                          />
                        </th>
                        <th className="px-3 py-2">Ngày khám</th>
                        <th className="px-3 py-2">Tên bếp</th>
                        <th className="px-3 py-2">Họ và tên</th>
                        <th className="px-3 py-2">Số CCCD</th>
                        <th className="px-3 py-2">Ngày sinh</th>
                        <th className="px-3 py-2">Ngày cấp CCCD</th>
                        <th className="px-3 py-2">Ngày hết hạn CCCD</th>
                        <th className="px-3 py-2">Quê quán (theo CCCD)</th>
                        <th className="px-3 py-2">Giới tính</th>
                        <th className="px-3 py-2">Người gửi</th>
                        <th className="px-3 py-2 w-10"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800 bg-slate-900/60">
                      {zaloInboxItems.map((item) => {
                        const checked = selectedZaloIds.includes(item.id);
                        return (
                          <tr key={item.id} className="hover:bg-slate-800/40">
                            <td className="px-3 py-2">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={(e) =>
                                  setSelectedZaloIds((prev) =>
                                    e.target.checked
                                      ? [...prev, item.id]
                                      : prev.filter((id) => id !== item.id)
                                  )
                                }
                              />
                            </td>
                            <td className="px-3 py-2 font-mono text-amber-300">{formatDateDDMMYYYY(item.ngayHenKham) || '-'}</td>
                            <td className="px-3 py-2 font-semibold text-sky-300">{item.phong || '-'}</td>
                            <td className="px-3 py-2 font-semibold text-slate-100">{item.hoVaTen || '-'}</td>
                            <td className="px-3 py-2 font-mono text-emerald-300">{item.soCCCD || '-'}</td>
                            <td className="px-3 py-2 font-mono">{formatDateDDMMYYYY(item.ngaySinh) || '-'}</td>
                            <td className="px-3 py-2 font-mono">{formatDateDDMMYYYY(item.ngayCap || item.ngayCapCCCD) || '-'}</td>
                            <td className="px-3 py-2 font-mono">{formatDateDDMMYYYY(item.ngayHetHanCCCD) || '-'}</td>
                            <td className="px-3 py-2 text-slate-200 max-w-[200px] truncate" title={item.nguyenQuan || item.queQuan || ''}>
                              {item.nguyenQuan || item.queQuan || '-'}
                            </td>
                            <td className="px-3 py-2">{item.gioiTinh || '-'}</td>
                            <td className="px-3 py-2 text-slate-300">{item.nguoiDangKy || '-'}</td>
                            <td className="px-3 py-2 text-right">
                              <button
                                type="button"
                                onClick={() => void handleDismissZaloInboxItem(item.id)}
                                className="text-slate-400 hover:text-rose-400 cursor-pointer"
                                title="Bỏ qua hồ sơ này"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* Lựa chọn 2: Multi-Candidate Compact Dark Upload Boxes (Phương thức hiện tại) */}
          {registrationInputMode === 'upload' && (
          <div className="bg-[#0f172a] rounded-2xl border border-slate-800 p-4 sm:p-5 text-slate-100 shadow-xl space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
              <div className="flex flex-wrap items-baseline gap-2">
                <h3 className="text-sm font-bold text-slate-100">
                  Bước 1: Tải Lên Ảnh CCCD
                </h3>
                <span className="text-[11px] text-slate-400">
                  • Mỗi nhân viên 1 ô
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleAddRecruitmentSlot}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-bold transition cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5 text-blue-400" />
                  <span>Thêm nhân viên</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleBatchRegisterSlots()}
                  disabled={isBatchRegistering || recruitmentUploadSlots.every((s) => s.files.length === 0)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 text-xs font-bold shadow-sm cursor-pointer transition"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>
                    {isBatchRegistering
                      ? 'Đang đọc AI & OCR...'
                      : `Quét AI & Đưa vào bảng (${recruitmentUploadSlots.filter((s) => s.files.length > 0).length})`}
                  </span>
                </button>
              </div>
            </div>

            {/* Mobile: Gọn 1 khung chụp/tải ảnh + chip chuyển nhanh từng nhân viên */}
            <div className="md:hidden space-y-2.5">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                {recruitmentUploadSlots.map((slot, index) => {
                  const isActive =
                    (activeMobileUploadSlotId &&
                      recruitmentUploadSlots.some((s) => s.id === activeMobileUploadSlotId)
                      ? activeMobileUploadSlotId
                      : recruitmentUploadSlots[0]?.id) === slot.id;
                  return (
                    <button
                      key={slot.id}
                      type="button"
                      onClick={() => setActiveMobileUploadSlotId(slot.id)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-bold shrink-0 border transition cursor-pointer ${
                        isActive
                          ? 'bg-blue-600 text-white border-blue-500 shadow-xs'
                          : 'bg-slate-800/80 text-slate-300 border-slate-700'
                      }`}
                    >
                      <span>NV #{index + 1}</span>
                      {slot.files.length > 0 && (
                        <span className="px-1.5 py-0.2 rounded bg-black/25 text-[10px]">
                          {slot.files.length}
                        </span>
                      )}
                      {slot.ocrDone && <CheckCircle2 className="w-3 h-3 text-emerald-300" />}
                      {slot.ocrError && <AlertTriangle className="w-3 h-3 text-rose-300" />}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={handleAddRecruitmentSlot}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-blue-300 text-[11px] font-bold shrink-0 cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                  <span>Thêm</span>
                </button>
              </div>

              {(() => {
                const activeSlotIndex = Math.max(
                  0,
                  recruitmentUploadSlots.findIndex(
                    (s) => s.id === activeMobileUploadSlotId
                  )
                );
                const activeSlot = recruitmentUploadSlots[activeSlotIndex];
                if (!activeSlot) return null;
                return (
                  <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-2.5 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="px-2 py-0.5 rounded-md bg-blue-600/20 border border-blue-500/40 text-blue-300 font-bold text-[11px] shrink-0">
                          NV #{activeSlotIndex + 1}
                        </span>
                        {activeSlot.scanning ? (
                          <span className="text-[11px] text-amber-300 truncate">Đang đọc AI &amp; OCR...</span>
                        ) : activeSlot.ocrDone ? (
                          <span className="text-[11px] text-emerald-400 font-semibold truncate">
                            {activeSlot.extracted?.hoVaTen || 'Đã đọc xong'}
                          </span>
                        ) : activeSlot.ocrError ? (
                          <span className="text-[11px] text-rose-400 truncate">{activeSlot.ocrError}</span>
                        ) : (
                          <span className="text-[11px] text-slate-400 truncate">
                            {activeSlot.files.length > 0
                              ? `Đã tải ${activeSlot.files.length} ảnh`
                              : 'Chụp hoặc chọn ảnh CCCD'}
                          </span>
                        )}
                      </div>
                      {recruitmentUploadSlots.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveRecruitmentSlot(activeSlot.id)}
                          className="p-1 rounded text-slate-400 hover:text-rose-400 cursor-pointer"
                          title="Xóa ô nhân viên này"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <label
                        htmlFor={`slot-camera-${activeSlot.id}`}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-bold cursor-pointer border border-slate-700"
                      >
                        <Camera className="w-4 h-4 text-sky-400" />
                        <span>Chụp ảnh</span>
                      </label>
                      <label
                        htmlFor={`slot-file-${activeSlot.id}`}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold cursor-pointer"
                      >
                        <Upload className="w-4 h-4" />
                        <span>Chọn tệp</span>
                      </label>
                    </div>

                    {activeSlot.files.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {activeSlot.files.map((f, fIdx) => (
                          <span
                            key={f.id}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-800 text-[10px] text-slate-200 border border-slate-700"
                          >
                            <span>Ảnh {fIdx + 1}</span>
                            <button
                              type="button"
                              onClick={() => handleRemoveSlotFile(activeSlot.id, f.id)}
                              className="text-slate-400 hover:text-rose-400"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>

            <div
              className={`hidden md:grid gap-3 ${
                recruitmentUploadSlots.length === 1
                  ? 'grid-cols-1'
                  : recruitmentUploadSlots.length === 2
                  ? 'grid-cols-1 md:grid-cols-2'
                  : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'
              }`}
            >
              {recruitmentUploadSlots.map((slot, index) => (
                <div
                  key={slot.id}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (e.dataTransfer.files?.length) {
                      void handleSlotFilesAdded(slot.id, e.dataTransfer.files);
                    }
                  }}
                  className="rounded-xl border border-slate-800 bg-slate-900/60 p-2.5 flex flex-col justify-between gap-2 transition"
                >
                  <div className="flex items-center justify-between gap-2 px-1">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="px-2 py-0.5 rounded-md bg-blue-600/20 border border-blue-500/40 text-blue-300 font-bold text-[11px] shrink-0">
                        Nhân viên #{index + 1}
                      </span>
                      {slot.extracted?.hoVaTen && (
                        <span className="text-xs font-semibold text-teal-300 truncate">{slot.extracted.hoVaTen}</span>
                      )}
                      {slot.scanning ? (
                        <span className="text-[11px] text-amber-300 font-medium truncate">
                          Đang đọc AI &amp; OCR...
                        </span>
                      ) : slot.ocrDone ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-400 shrink-0">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>{slot.engineLabel || 'AI + OCR'} ({slot.files.length} ảnh)</span>
                        </span>
                      ) : slot.ocrError ? (
                        <span className="text-[11px] font-medium text-rose-400 truncate" title={slot.ocrError}>
                          Lỗi OCR: {slot.ocrError}
                        </span>
                      ) : slot.files.length > 0 ? (
                        <span className="text-[11px] font-medium text-blue-300 truncate">
                          Đã tải {slot.files.length} ảnh • Chờ quét AI
                        </span>
                      ) : null}
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      {slot.files.length > 0 && !slot.scanning && (
                        <button
                          type="button"
                          onClick={() => void runSlotOcrExtraction(slot.id, slot.files, index)}
                          className="p-1 rounded hover:bg-slate-800 text-blue-400 cursor-pointer"
                          title="Quét lại bằng AI Gemini & OCR"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {recruitmentUploadSlots.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveRecruitmentSlot(slot.id)}
                          className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-rose-400 cursor-pointer"
                          title="Xóa ô nhân viên này"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Exact Compact Horizontal Dropzone */}
                  <div
                    onClick={() => document.getElementById(`slot-file-${slot.id}`)?.click()}
                    className="border border-dashed border-slate-700 hover:border-blue-500 bg-[#131d32] rounded-xl px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5 cursor-pointer transition group"
                  >
                    <div className="flex items-center gap-2.5 min-w-[160px] flex-1">
                      <div className="w-8 h-8 rounded-lg bg-slate-800 group-hover:bg-blue-600/20 text-slate-400 group-hover:text-blue-400 flex items-center justify-center shrink-0 transition">
                        <Upload className="w-4 h-4" />
                      </div>
                      <div className="text-left min-w-0">
                        <div className="text-xs font-bold text-slate-200 leading-snug">
                          Chọn tệp từ thiết bị (Tối đa 10MB)
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0 ml-auto" onClick={(e) => e.stopPropagation()}>
                      <label
                        htmlFor={`slot-camera-${slot.id}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-semibold cursor-pointer transition"
                        title="Chụp ảnh CCCD"
                      >
                        <Camera className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Chụp ảnh</span>
                      </label>
                      <label
                        htmlFor={`slot-file-${slot.id}`}
                        className="px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-semibold cursor-pointer transition"
                      >
                        Chọn tệp
                      </label>
                    </div>
                    <input
                      id={`slot-file-${slot.id}`}
                      type="file"
                      accept="image/*,application/pdf"
                      multiple
                      className="hidden"
                      onChange={(e) => {
                        if (e.target.files?.length) {
                          void handleSlotFilesAdded(slot.id, e.target.files);
                        }
                        e.target.value = '';
                      }}
                    />
                    <input
                      id={`slot-camera-${slot.id}`}
                      type="file"
                      accept="image/*"
                      capture="environment"
                      className="hidden"
                      onChange={(e) => {
                        if (e.target.files?.length) {
                          void handleSlotFilesAdded(slot.id, e.target.files);
                        }
                        e.target.value = '';
                      }}
                    />
                  </div>

                  {/* Uploaded files preview chips for this candidate */}
                  {slot.files.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 px-1">
                      <span className="text-[11px] font-semibold text-slate-400">
                        Ảnh đã tải ({slot.files.length}):
                      </span>
                      {slot.files.map((doc) => (
                        <span
                          key={doc.id}
                          className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-slate-800 text-teal-400 text-[11px] font-mono"
                        >
                          <span className="truncate max-w-[180px]">{doc.fileName}</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveSlotFile(slot.id, doc.id)}
                            className="text-slate-400 hover:text-rose-400 cursor-pointer"
                            title="Xóa ảnh này"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
          )}

          {/* BOTTOM: Bảng thông tin đăng ký khám sức khỏe tuyển dụng (Chỉnh sửa trực tiếp trên bảng, chỉ hiển thị Phòng) */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl p-3 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3 md:sticky md:top-2 md:z-20 md:bg-white/95 md:backdrop-blur md:pt-1">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Danh Sách Đăng Ký Khám Sức Khỏe Tuyển Dụng ({draftRecruitmentRegs.length} hồ sơ chờ gửi)
                </h3>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {step1DraftSavedAt && (
                  <span className="text-[11px] font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-lg">
                    Đã lưu tạm:{' '}
                    {new Date(step1DraftSavedAt).toLocaleTimeString('vi-VN', {
                      hour: '2-digit',
                      minute: '2-digit',
                      second: '2-digit',
                    })}
                  </span>
                )}
                {draftRecruitmentRegs.length > 1 && (
                  <button
                    type="button"
                    onClick={() => {
                      const allExpanded = draftRecruitmentRegs.every((reg, idx) =>
                        expandedMobileRegIds[reg.id] !== undefined
                          ? expandedMobileRegIds[reg.id]
                          : draftRecruitmentRegs.length <= 2 || idx === 0
                      );
                      const nextMap: Record<string, boolean> = {};
                      draftRecruitmentRegs.forEach((reg) => {
                        nextMap[reg.id] = !allExpanded;
                      });
                      setExpandedMobileRegIds(nextMap);
                    }}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold transition cursor-pointer"
                  >
                    <ChevronDown className="w-3.5 h-3.5" />
                    <span>
                      {draftRecruitmentRegs.every((reg, idx) =>
                        expandedMobileRegIds[reg.id] !== undefined
                          ? expandedMobileRegIds[reg.id]
                          : draftRecruitmentRegs.length <= 2 || idx === 0
                      )
                        ? 'Thu gọn tất cả'
                        : 'Mở tất cả'}
                    </span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => void handleSaveStep1Draft()}
                  disabled={isSavingStep1Draft}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 disabled:opacity-50 text-emerald-800 text-xs font-bold transition cursor-pointer"
                  title="Lưu tạm danh sách Bước 1 lên tài khoản Cloud để tiếp tục trên thiết bị khác"
                >
                  <Check className="w-4 h-4" />
                  <span>{isSavingStep1Draft ? 'Đang lưu tạm...' : 'Lưu tạm'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleAddInlineBlankReg}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Thêm dòng nhập tay</span>
                </button>
                <button
                  type="button"
                  onClick={handleSubmitDraftRegs}
                  disabled={draftRecruitmentRegs.length === 0}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1a73e8] hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold shadow-sm transition cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span>Gửi đăng ký ({draftRecruitmentRegs.length})</span>
                </button>
              </div>
            </div>

            {/* Unified Responsive Card Stack (0 cuộn ngang cho cả Web & Mobile) */}
            <div className="space-y-3 pb-20 md:pb-2">
              {draftRecruitmentRegs.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-xs text-slate-500">
                  Chưa có ứng viên nào trong danh sách chờ gửi. Nhấn &quot;Quét AI &amp; Đưa vào bảng&quot; hoặc &quot;Thêm dòng nhập tay&quot; để nhập thông tin đăng ký.
                </div>
              ) : (
                draftRecruitmentRegs.map((reg, idx) => {
                  const isExpanded =
                    expandedMobileRegIds[reg.id] !== undefined
                      ? expandedMobileRegIds[reg.id]
                      : draftRecruitmentRegs.length <= 2 || idx === 0;
                  const jobObj = DEFAULT_JOB_POSITIONS.find((j) => j.name === reg.congViec);
                  const chucVuOptions = jobObj?.chucVus || [];
                  const isMissingPhong = !reg.phong?.trim();
                  const isReady = Boolean(reg.phong?.trim() && reg.hoVaTen?.trim() && reg.soCCCD?.trim());
                  return (
                    <div
                      key={reg.id}
                      className={`rounded-xl border bg-white shadow-2xs overflow-hidden transition ${
                        isMissingPhong ? 'border-amber-300/90' : 'border-slate-200'
                      }`}
                    >
                      <div
                        onClick={() => toggleMobileRegExpanded(reg.id)}
                        className="flex items-center justify-between gap-2 px-3.5 py-2.5 bg-slate-50/90 border-b border-slate-100 cursor-pointer hover:bg-slate-100/80 transition"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="px-2 py-0.5 rounded bg-blue-100 text-blue-800 text-[11px] font-bold shrink-0">
                              #{idx + 1}
                            </span>
                            <span className="text-xs md:text-sm font-bold text-slate-900 truncate">
                              {reg.hoVaTen || 'Chưa có họ tên'}
                            </span>
                            {reg.phong ? (
                              <span className="px-2 py-0.5 rounded-md bg-indigo-50 border border-indigo-200 text-indigo-700 text-[11px] font-semibold">
                                {reg.phong}
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-amber-700 text-[11px] font-semibold">
                                Chưa chọn Phòng/Bếp
                              </span>
                            )}
                            {isReady && (
                              <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-semibold">
                                <CheckCircle2 className="w-3 h-3" />
                                <span>Đủ thông tin cơ bản</span>
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-500 truncate mt-1">
                            CCCD: {reg.soCCCD || 'Chưa có'} • Khám dự kiến: {formatDateDDMMYYYY(reg.ngayHenKham) || '---'} • {reg.congViec || '---'} ({reg.chucVu || '---'}) • {reg.nhaCungCap || 'Chưa có NCC'}
                          </div>
                        </div>
                        <div
                          className="flex items-center gap-1.5 shrink-0"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {confirmDeleteRegId === reg.id ? (
                            <>
                              <button
                                type="button"
                                onClick={() => handleDeleteReg(reg.id)}
                                className="px-2.5 py-1 rounded bg-rose-600 text-white text-[11px] font-bold cursor-pointer"
                              >
                                Xóa
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteRegId(null)}
                                className="px-2.5 py-1 rounded bg-slate-200 text-slate-700 text-[11px] font-semibold cursor-pointer"
                              >
                                Hủy
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteRegId(reg.id)}
                              className="p-1.5 rounded text-rose-500 hover:bg-rose-50 cursor-pointer"
                              title="Xóa dòng này"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => toggleMobileRegExpanded(reg.id)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-slate-600 hover:bg-slate-200/80 text-[11px] font-semibold cursor-pointer"
                          >
                            <span className="hidden md:inline">{isExpanded ? 'Thu gọn' : 'Mở rộng'}</span>
                            {isExpanded ? (
                              <ChevronUp className="w-4 h-4" />
                            ) : (
                              <ChevronDown className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                      </div>

                      {isExpanded && (
                        <div className="p-3.5 grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-2.5 text-xs">
                          <div className="col-span-2 lg:col-span-1">
                            <label className="block text-[10px] font-bold text-slate-500 mb-1">
                              Phòng / Bếp *
                            </label>
                            <OrgRoomAutocomplete
                              value={reg.phong}
                              options={allPhongs}
                              placeholder="Gõ tên bếp (VD: SJ)..."
                              onChangeText={(nextPhong) => {
                                const exact = allPhongs.find(
                                  (p) => p.phong.toLowerCase() === nextPhong.trim().toLowerCase()
                                );
                                handleInlineUpdateReg(reg.id, {
                                  phong: nextPhong,
                                  ...(exact
                                    ? {
                                        ban: exact.ban,
                                        khoi: exact.khoi,
                                        nhaCungCap: lookupNhaCungCap(exact.phong),
                                      }
                                    : {}),
                                });
                              }}
                              onSelectOption={(matched) => {
                                handleInlineUpdateReg(reg.id, {
                                  phong: matched.phong,
                                  ban: matched.ban,
                                  khoi: matched.khoi,
                                  nhaCungCap: lookupNhaCungCap(matched.phong),
                                });
                              }}
                              className="px-2.5 py-1.5 rounded-lg border border-slate-200 focus:border-[#1a73e8] bg-white font-semibold text-slate-900 outline-none"
                            />
                          </div>

                          <div className="col-span-2 lg:col-span-1">
                            <label className="block text-[10px] font-bold text-slate-500 mb-1">
                              Họ và tên
                            </label>
                            <input
                              type="text"
                              value={reg.hoVaTen}
                              onChange={(e) => handleInlineUpdateReg(reg.id, { hoVaTen: e.target.value })}
                              placeholder="Họ và tên ứng viên..."
                              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 focus:border-[#1a73e8] bg-white font-semibold text-slate-900 outline-none"
                            />
                          </div>

                          <div>
                            <label className="block text-[10px] font-bold text-slate-500 mb-1">
                              Công việc
                            </label>
                            <select
                              value={reg.congViec}
                              onChange={(e) => {
                                const nextJob = e.target.value;
                                const found = DEFAULT_JOB_POSITIONS.find((j) => j.name === nextJob);
                                handleInlineUpdateReg(reg.id, {
                                  congViec: nextJob,
                                  chucVu: found?.chucVus[0] || reg.chucVu,
                                });
                              }}
                              className="w-full px-2 py-1.5 rounded-lg border border-slate-200 bg-white font-medium text-blue-800 outline-none"
                            >
                              {!jobObj && reg.congViec && <option value={reg.congViec}>{reg.congViec}</option>}
                              {DEFAULT_JOB_POSITIONS.map((j) => (
                                <option key={j.id} value={j.name}>
                                  {j.name}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label className="block text-[10px] font-bold text-slate-500 mb-1">
                              Chức vụ
                            </label>
                            <select
                              value={reg.chucVu}
                              onChange={(e) => handleInlineUpdateReg(reg.id, { chucVu: e.target.value })}
                              className="w-full px-2 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-800 outline-none"
                            >
                              {!chucVuOptions.includes(reg.chucVu) && reg.chucVu && (
                                <option value={reg.chucVu}>{reg.chucVu}</option>
                              )}
                              {chucVuOptions.map((cv) => (
                                <option key={cv} value={cv}>
                                  {cv}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label className="block text-[10px] font-bold text-slate-500 mb-1">
                              Số CCCD
                            </label>
                            <input
                              type="text"
                              value={reg.soCCCD}
                              onChange={(e) => handleInlineUpdateReg(reg.id, { soCCCD: e.target.value })}
                              placeholder="12 số CCCD"
                              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 focus:border-[#1a73e8] bg-slate-50 font-mono text-xs text-slate-700 outline-none"
                            />
                          </div>

                          <div>
                            <label className="block text-[10px] font-bold text-slate-500 mb-1">
                              Ngày cấp CCCD
                            </label>
                            <input
                              type="text"
                              value={reg.ngayCap || ''}
                              onChange={(e) => handleInlineUpdateReg(reg.id, { ngayCap: e.target.value })}
                              placeholder="dd/mm/yyyy"
                              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 focus:border-[#1a73e8] bg-white font-mono text-xs text-slate-700 outline-none"
                            />
                          </div>

                          <div>
                            <label className="block text-[10px] font-bold text-slate-500 mb-1">
                              Ngày hết hạn
                            </label>
                            <input
                              type="text"
                              value={reg.ngayHetHanCCCD || ''}
                              onChange={(e) => handleInlineUpdateReg(reg.id, { ngayHetHanCCCD: e.target.value })}
                              placeholder="dd/mm/yyyy"
                              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 focus:border-[#1a73e8] bg-white font-mono text-xs text-slate-700 outline-none"
                            />
                          </div>

                          <div>
                            <label className="block text-[10px] font-bold text-slate-500 mb-1">
                              Ngày dự kiến khám
                            </label>
                            <DateInputDDMMYYYY
                              value={reg.ngayHenKham || ''}
                              onChange={(val) => handleInlineUpdateReg(reg.id, { ngayHenKham: val })}
                              className="px-2 py-1.5 rounded-lg border border-slate-200 focus:border-[#1a73e8] bg-white font-mono text-slate-800 outline-none"
                            />
                          </div>

                          <div className="col-span-2 lg:col-span-1">
                            <label className="block text-[10px] font-bold text-slate-500 mb-1">
                              Ngày đăng ký
                            </label>
                            <DateInputDDMMYYYY
                              value={reg.ngayDangKyKham || ''}
                              onChange={(val) => handleInlineUpdateReg(reg.id, { ngayDangKyKham: val })}
                              className="px-2 py-1.5 rounded-lg border border-slate-200 focus:border-[#1a73e8] bg-white font-mono text-slate-700 outline-none"
                            />
                          </div>

                          <div className="col-span-2 lg:col-span-1">
                            <label className="block text-[10px] font-bold text-slate-500 mb-1">
                              Quê quán (theo CCCD)
                            </label>
                            <input
                              type="text"
                              value={reg.nguyenQuan || ''}
                              onChange={(e) => handleInlineUpdateReg(reg.id, { nguyenQuan: e.target.value })}
                              placeholder="Quê quán mặt trước CCCD / Nơi ĐKKS..."
                              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 focus:border-[#1a73e8] bg-white text-xs text-slate-700 outline-none"
                            />
                          </div>

                          <div className="col-span-2 lg:col-span-1">
                            <label className="block text-[10px] font-bold text-slate-500 mb-1">
                              Nhà cung cấp khám
                            </label>
                            <input
                              type="text"
                              list="recruitment-providers-list"
                              value={reg.nhaCungCap}
                              onChange={(e) => handleInlineUpdateReg(reg.id, { nhaCungCap: e.target.value })}
                              placeholder="Nhà cung cấp khám..."
                              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 focus:border-[#1a73e8] bg-white font-medium text-teal-800 outline-none"
                            />
                          </div>

                          <div className="col-span-2 lg:col-span-1">
                            <label className="block text-[10px] font-bold text-slate-500 mb-1">
                              Nhân viên phụ trách
                            </label>
                            <input
                              type="text"
                              value={reg.nguoiDangKy}
                              onChange={(e) => handleInlineUpdateReg(reg.id, { nguoiDangKy: e.target.value })}
                              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 focus:border-[#1a73e8] bg-white text-slate-700 outline-none"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
              <datalist id="recruitment-providers-list">
                {providers.map((prov) => (
                  <option key={prov.id} value={prov.tenNhaCungCap} />
                ))}
              </datalist>
            </div>
          </div>

          {/* Sticky Bottom Action Bar trên Mobile */}
          <div className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur border-t border-slate-200 px-3 py-2.5 shadow-[0_-4px_16px_rgba(15,23,42,0.08)] flex items-center gap-2">
            <button
              type="button"
              onClick={() => void handleSaveStep1Draft()}
              disabled={isSavingStep1Draft}
              className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-2.5 rounded-xl border border-emerald-300 bg-emerald-50 text-emerald-800 text-xs font-bold disabled:opacity-50"
            >
              <Check className="w-3.5 h-3.5 shrink-0" />
              <span>{isSavingStep1Draft ? 'Đang lưu...' : 'Lưu tạm'}</span>
            </button>
            <button
              type="button"
              onClick={() =>
                registrationInputMode === 'upload'
                  ? void handleBatchRegisterSlots()
                  : void handleImportZaloInboxToDrafts()
              }
              disabled={
                registrationInputMode === 'upload'
                  ? isBatchRegistering || recruitmentUploadSlots.every((s) => s.files.length === 0)
                  : selectedZaloIds.length === 0
              }
              className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-2.5 rounded-xl bg-amber-500 text-slate-950 text-xs font-bold disabled:opacity-50"
            >
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>
                {registrationInputMode === 'upload'
                  ? isBatchRegistering
                    ? 'Đang quét...'
                    : `Quét AI (${recruitmentUploadSlots.filter((s) => s.files.length > 0).length})`
                  : `Đưa Zalo (${selectedZaloIds.length})`}
              </span>
            </button>
            <button
              type="button"
              onClick={handleSubmitDraftRegs}
              disabled={draftRecruitmentRegs.length === 0}
              className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-2.5 rounded-xl bg-[#1a73e8] text-white text-xs font-bold disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5 shrink-0" />
              <span>Gửi ({draftRecruitmentRegs.length})</span>
            </button>
          </div>
        </div>
      )}

      {healthSubTab === 'tuyen_dung_tieu_chuan' && (
        <div className="space-y-4 animate-fade-in">
          {/* TOP HEADER BANNER (Medical / Corporate Deep Blue Theme) */}
          <div className="rounded-2xl bg-gradient-to-r from-[#1e3c72] via-[#1a56b0] to-[#1a73e8] text-white p-5 sm:p-6 shadow-md border border-blue-800/40">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
              <div className="space-y-1">
                <h2 className="text-lg sm:text-xl font-bold tracking-tight text-white">
                  HỆ THỐNG QUẢN LÝ TIÊU CHUẨN KHÁM SỨC KHỎE TUYỂN DỤNG
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={handleExportRecCsv}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/25 text-xs font-semibold transition cursor-pointer"
                  title="Xuất dữ liệu tiêu chuẩn KSK tuyển dụng đang lọc ra file Excel/CSV"
                >
                  <Download className="w-4 h-4 text-teal-300" />
                  <span>Xuất Excel / CSV</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsGasModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/25 text-xs font-semibold transition cursor-pointer"
                  title="Xem mã nguồn Google Apps Script (Code.gs) đồng bộ trực tiếp Google Sheet"
                >
                  <Code2 className="w-4 h-4 text-amber-300" />
                  <span>Mã Apps Script (Sheet)</span>
                </button>

                <button
                  type="button"
                  onClick={handleOpenAddModal}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 text-xs font-bold shadow-sm transition cursor-pointer"
                >
                  <Plus className="w-4 h-4 stroke-[2.5]" />
                  <span>Thêm Phòng / Điểm Khám</span>
                </button>
              </div>
            </div>
          </div>

          {/* 1. DASHBOARD & KPI OVERVIEW */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {/* Card 1: Total Rooms */}
            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  Tổng Điểm / Phòng Quản Lý
                </span>
                <div className="w-8 h-8 rounded-lg bg-blue-50 text-[#1a73e8] flex items-center justify-center">
                  <Building2 className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-2xl font-bold text-slate-900 tabular-nums">
                  {kpiStats.total}
                </span>
                <span className="text-xs text-slate-500">
                  địa điểm (Đang hiển thị:{' '}
                  <strong className="text-[#1a73e8] tabular-nums">
                    {filteredRecStandards.length}
                  </strong>
                  )
                </span>
              </div>
              <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                <span>Chuẩn 15 cột khám tuyển dụng</span>
                <button
                  type="button"
                  onClick={handleResetDefaults}
                  className="text-blue-600 hover:underline inline-flex items-center gap-1 cursor-pointer font-medium"
                  title="Khôi phục dữ liệu mẫu"
                >
                  <RotateCcw className="w-3 h-3" /> Mặc định
                </button>
              </div>
            </div>

            {/* Card 2: Classification Distribution */}
            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  Phân Loại (Cột E)
                </span>
                <div className="w-8 h-8 rounded-lg bg-teal-50 text-teal-600 flex items-center justify-center">
                  <ClipboardList className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-2 grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setRecFilterPhanLoai(
                      recFilterPhanLoai === 'Bếp Samsung' ? 'ALL' : 'Bếp Samsung'
                    )
                  }
                  className={`p-2 rounded-lg border text-left transition cursor-pointer ${
                    recFilterPhanLoai === 'Bếp Samsung'
                      ? 'bg-blue-50 border-blue-400 ring-1 ring-blue-400'
                      : 'bg-slate-50/80 border-slate-200 hover:bg-blue-50/40'
                  }`}
                >
                  <div className="text-[10px] font-semibold text-blue-700 truncate">
                    Bếp Samsung
                  </div>
                  <div className="text-base font-bold text-slate-900 tabular-nums">
                    {kpiStats.byClassification['Bếp Samsung'] || 0}
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setRecFilterPhanLoai(recFilterPhanLoai === 'Bếp ngoài' ? 'ALL' : 'Bếp ngoài')
                  }
                  className={`p-2 rounded-lg border text-left transition cursor-pointer ${
                    recFilterPhanLoai === 'Bếp ngoài'
                      ? 'bg-teal-50 border-teal-400 ring-1 ring-teal-400'
                      : 'bg-slate-50/80 border-slate-200 hover:bg-teal-50/40'
                  }`}
                >
                  <div className="text-[10px] font-semibold text-teal-700 truncate">
                    Bếp ngoài
                  </div>
                  <div className="text-base font-bold text-slate-900 tabular-nums">
                    {kpiStats.byClassification['Bếp ngoài'] || 0}
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setRecFilterPhanLoai(recFilterPhanLoai === 'OFFICE' ? 'ALL' : 'OFFICE')
                  }
                  className={`p-2 rounded-lg border text-left transition cursor-pointer ${
                    recFilterPhanLoai === 'OFFICE'
                      ? 'bg-purple-50 border-purple-400 ring-1 ring-purple-400'
                      : 'bg-slate-50/80 border-slate-200 hover:bg-purple-50/40'
                  }`}
                >
                  <div className="text-[10px] font-semibold text-purple-700 truncate">
                    OFFICE
                  </div>
                  <div className="text-base font-bold text-slate-900 tabular-nums">
                    {kpiStats.byClassification['OFFICE'] || 0}
                  </div>
                </button>
              </div>
              <div className="mt-2 pt-1.5 text-[11px] text-slate-400">
                Nhấn vào từng nhóm để lọc nhanh
              </div>
            </div>

            {/* Card 3: Regional Distribution (Khu vực) */}
            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  Phân Bổ Khu Vực (Cột AE)
                </span>
                <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
                  <MapPin className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5 max-h-[76px] overflow-y-auto pr-1">
                {kpiStats.sortedRegions.map(([region, count]) => (
                  <button
                    key={region}
                    type="button"
                    onClick={() =>
                      setRecFilterKhuVuc(recFilterKhuVuc === region ? 'ALL' : region)
                    }
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium border transition cursor-pointer ${
                      recFilterKhuVuc === region
                        ? 'bg-[#1a73e8] text-white border-[#1a73e8]'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <span>{region}</span>
                    <span
                      className={`font-bold tabular-nums px-1 rounded text-[10px] ${
                        recFilterKhuVuc === region
                          ? 'bg-white/20 text-white'
                          : 'bg-slate-200 text-slate-800'
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                ))}
              </div>
              <div className="mt-2 pt-1.5 text-[11px] text-slate-400">
                {kpiStats.sortedRegions.length} tỉnh/thành phố vận hành
              </div>
            </div>
          </div>

          {/* 2. MULTI-CRITERIA SEARCH & REAL-TIME FILTER BAR */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-12 gap-2.5">
              {/* Global Search */}
              <div className="lg:col-span-3 relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={recStandardSearch}
                  onChange={(e) => setRecStandardSearch(e.target.value)}
                  placeholder="Tìm theo Phòng, NCC, Khối, Ban..."
                  className="w-full pl-9 pr-8 py-2 text-xs rounded-lg border border-slate-300 focus:border-[#1a73e8] focus:ring-2 focus:ring-blue-500/20 outline-none"
                />
                {recStandardSearch && (
                  <button
                    type="button"
                    onClick={() => setRecStandardSearch('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Filter by Khối */}
              <div className="lg:col-span-2">
                <select
                  value={recFilterKhoi}
                  onChange={(e) => {
                    setRecFilterKhoi(e.target.value);
                    setRecFilterBan('ALL');
                  }}
                  aria-label="Lọc theo Khối"
                  className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-300 bg-white text-slate-700 font-medium focus:border-[#1a73e8] outline-none"
                >
                  <option value="ALL">Tất cả Khối</option>
                  {availableKhois.map((k) => (
                    <option key={k} value={k}>
                      {k}
                    </option>
                  ))}
                </select>
              </div>

              {/* Filter by Ban */}
              <div className="lg:col-span-2">
                <select
                  value={recFilterBan}
                  onChange={(e) => setRecFilterBan(e.target.value)}
                  aria-label="Lọc theo Ban"
                  className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-300 bg-white text-slate-700 font-medium focus:border-[#1a73e8] outline-none"
                >
                  <option value="ALL">Tất cả Ban</option>
                  {availableRecBansForFilter.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>

              {/* Filter by Phân loại */}
              <div className="lg:col-span-1">
                <select
                  value={recFilterPhanLoai}
                  onChange={(e) => setRecFilterPhanLoai(e.target.value)}
                  aria-label="Lọc theo Phân loại"
                  className="w-full px-2 py-2 text-xs rounded-lg border border-slate-300 bg-white text-slate-700 font-medium focus:border-[#1a73e8] outline-none"
                >
                  <option value="ALL">Phân loại</option>
                  {availablePhanLoai.map((pl) => (
                    <option key={pl} value={pl}>
                      {pl}
                    </option>
                  ))}
                </select>
              </div>

              {/* Filter by Khu vực */}
              <div className="lg:col-span-2">
                <select
                  value={recFilterKhuVuc}
                  onChange={(e) => setRecFilterKhuVuc(e.target.value)}
                  aria-label="Lọc theo Khu vực"
                  className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-300 bg-white text-slate-700 font-medium focus:border-[#1a73e8] outline-none"
                >
                  <option value="ALL">Khu vực</option>
                  {availableRegions.map((kv) => (
                    <option key={kv} value={kv}>
                      {kv}
                    </option>
                  ))}
                </select>
              </div>

              {/* Filter by Specific Recruitment Medical Test Item (15 items) */}
              <div className="lg:col-span-2">
                <select
                  value={recFilterTestItem}
                  onChange={(e) =>
                    setRecFilterTestItem(e.target.value as HealthCheckItemKey | 'ALL')
                  }
                  aria-label="Lọc theo Hạng mục xét nghiệm tuyển dụng"
                  className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-300 bg-white text-slate-700 font-medium focus:border-[#1a73e8] outline-none"
                >
                  <option value="ALL">Xét nghiệm (15 mục)</option>
                  {RECRUITMENT_CHECK_ITEMS.map((col, idx) => (
                    <option key={col.key} value={col.key}>
                      [#{idx + 1}] {col.shortLabel}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Active filter bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                <span className="inline-flex items-center gap-1 font-medium text-slate-500">
                  <Filter className="w-3.5 h-3.5 text-[#1a73e8]" />
                  Kết quả lọc:{' '}
                  <strong className="text-slate-900 tabular-nums">
                    {filteredRecStandards.length}
                  </strong>{' '}
                  / {standards.length} phòng
                </span>

                {(recStandardSearch ||
                  recFilterKhoi !== 'ALL' ||
                  recFilterBan !== 'ALL' ||
                  recFilterPhanLoai !== 'ALL' ||
                  recFilterKhuVuc !== 'ALL' ||
                  recFilterTestItem !== 'ALL') && (
                  <button
                    type="button"
                    onClick={() => {
                      setRecStandardSearch('');
                      setRecFilterKhoi('ALL');
                      setRecFilterBan('ALL');
                      setRecFilterPhanLoai('ALL');
                      setRecFilterKhuVuc('ALL');
                      setRecFilterTestItem('ALL');
                    }}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200 text-[11px] font-semibold transition cursor-pointer"
                  >
                    <X className="w-3 h-3" /> Xóa bộ lọc
                  </button>
                )}
              </div>

              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-teal-50 text-teal-800 border border-teal-200 text-[11px] font-bold">
                15 Hạng mục y khoa (Từ 1 đến 15 theo hàng ngang)
              </span>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
            <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
              <div className="flex items-center gap-2">
                <FileSpreadsheet className="w-4 h-4 text-[#1a73e8]" />
                <span className="font-semibold text-slate-800">
                  Bảng Ma Trận Tiêu Chuẩn Tuyển Dụng (Thứ tự từ 1 đến 15 theo hàng ngang)
                </span>
              </div>
              <div className="flex items-center gap-3 text-[11px]">
                <span className="inline-flex items-center gap-1">
                  <span className="w-4 h-4 rounded bg-teal-600 text-white font-bold inline-flex items-center justify-center text-[10px]">
                    X
                  </span>
                  Bắt buộc
                </span>
              </div>
            </div>

            <div className="overflow-x-auto max-h-[640px]">
              <table className="w-full border-collapse text-left text-xs">
                <thead className="bg-[#1e3c72] text-white sticky top-0 z-20">
                  <tr>
                    <th className="py-2.5 px-2.5 font-bold text-center border-r border-blue-800/60 w-12 sticky left-0 bg-[#1e3c72] z-30">
                      STT
                    </th>
                    <th className="py-2.5 px-2.5 font-bold border-r border-blue-800/60 min-w-[130px]">
                      Khối
                    </th>
                    <th className="py-2.5 px-2.5 font-bold border-r border-blue-800/60 min-w-[130px]">
                      Ban
                    </th>
                    <th className="py-2.5 px-3 font-bold border-r border-blue-800/60 min-w-[140px]">
                      Nhóm Đối Tượng / Vị Trí
                    </th>
                    <th className="py-2.5 px-2.5 font-bold border-r border-blue-800/60 min-w-[100px]">
                      Phân loại
                    </th>
                    <th className="py-2.5 px-2 font-bold text-center border-r border-blue-800/60 min-w-[70px]">
                      Mục đích
                    </th>

                    {/* 15 Recruitment Examination Columns numbered 1 to 15 horizontally */}
                    {RECRUITMENT_CHECK_ITEMS.map((col, idx) => (
                      <th
                        key={col.key}
                        title={`${col.label} (${col.description})`}
                        className="py-2 px-1 text-center border-r border-blue-800/50 min-w-[56px] max-w-[70px]"
                      >
                        <div className="text-[10px] font-bold text-teal-300 tabular-nums">#{idx + 1}</div>
                        <div className="text-[9px] font-semibold leading-tight line-clamp-2">
                          {col.shortLabel}
                        </div>
                      </th>
                    ))}

                    <th className="py-2.5 px-2 font-bold text-center border-r border-blue-800/60 min-w-[60px] bg-blue-950/50">
                      Tổng X
                    </th>
                    <th className="py-2.5 px-2.5 font-bold border-r border-blue-800/60 min-w-[140px]">
                      Nhà cung cấp
                    </th>
                    <th className="py-2.5 px-3 font-bold border-r border-blue-800/60 min-w-[160px]">
                      Lưu ý đặc biệt / Tiêu chuẩn
                    </th>
                    <th className="py-2.5 px-2.5 font-bold border-r border-blue-800/60 min-w-[95px]">
                      Khu vực
                    </th>
                    <th className="py-2.5 px-2.5 font-bold text-center min-w-[100px]">
                      Thao tác
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-200">
                  {(() => {
                    if (filteredRecStandards.length === 0) {
                      return (
                        <tr>
                          <td colSpan={26} className="py-8 text-center text-slate-400">
                            Không tìm thấy tiêu chuẩn vị trí tuyển dụng phù hợp với bộ lọc hiện tại.
                          </td>
                        </tr>
                      );
                    }

                    return filteredRecStandards.map((room, roomIdx) => {
                      const org = lookupOrgHierarchyForRoom(room.phong, DEFAULT_ORGANIZATION_HIERARCHY);
                      const kName = room.khoi || org.khoi || '—';
                      const bName = room.ban || org.ban || '—';
                      const recItems = getRecruitmentItems(room);
                      const mandatoryRecCount = RECRUITMENT_CHECK_ITEMS.filter((col) => recItems?.[col.key]).length;
                      const providerName = room.nhaCungCap || lookupNhaCungCap(room.phong);
                      return (
                        <tr
                          key={room.id}
                          onClick={() => handleOpenEditModal(room)}
                          className="hover:bg-blue-50/60 transition cursor-pointer group"
                        >
                          <td className="py-2.5 px-2.5 text-center font-mono font-bold text-slate-500 border-r border-slate-100 sticky left-0 bg-white group-hover:bg-blue-50/90 z-10 tabular-nums">
                            {roomIdx + 1}
                          </td>
                          <td className="py-2.5 px-2.5 text-slate-800 font-semibold border-r border-slate-100 whitespace-nowrap">
                            <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[11px] font-bold">
                              {kName}
                            </span>
                          </td>
                          <td className="py-2.5 px-2.5 text-slate-800 font-medium border-r border-slate-100 whitespace-nowrap">
                            <span className="text-slate-700 text-[11px]">
                              {bName}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 font-bold text-slate-900 border-r border-slate-100">
                            <span className="text-[#1e3c72]">
                              {room.phong}
                            </span>
                          </td>
                          <td className="py-2.5 px-2.5 border-r border-slate-100 whitespace-nowrap">
                            {renderPhanLoaiBadge(room.phanLoai)}
                          </td>
                          <td className="py-2.5 px-2 text-center border-r border-slate-100 whitespace-nowrap">
                            <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 font-mono text-[10px] font-bold">
                              {getRecruitmentMucDichKham(room)}
                            </span>
                          </td>

                          {/* 15 "X" cells */}
                          {RECRUITMENT_CHECK_ITEMS.map((col) => {
                            const checked = Boolean(recItems?.[col.key]);
                            return (
                              <td
                                key={col.key}
                                className={`py-2 px-1 text-center border-r border-slate-100 ${
                                  checked ? 'bg-teal-50/50' : ''
                                }`}
                              >
                                {checked ? (
                                  <span
                                    className="inline-flex items-center justify-center w-5 h-5 rounded bg-teal-600 text-white font-bold text-[11px] shadow-2xs"
                                    title={`Bắt buộc ${col.label}`}
                                  >
                                    X
                                  </span>
                                ) : (
                                  <span className="text-slate-300 text-[10px]">·</span>
                                )}
                              </td>
                            );
                          })}

                          <td className="py-2.5 px-2 text-center font-mono font-bold text-teal-700 bg-teal-50/30 border-r border-slate-100 tabular-nums">
                            {mandatoryRecCount}
                          </td>
                          <td className="py-2.5 px-2.5 text-slate-800 font-medium border-r border-slate-100 whitespace-nowrap">
                            {providerName ? (
                              <div className="flex items-center gap-1.5">
                                <Hospital className="w-3.5 h-3.5 text-[#1a73e8] shrink-0" />
                                <span className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-900 border border-blue-200/80 font-bold text-[11px]">
                                  {providerName}
                                </span>
                              </div>
                            ) : (
                              <span className="text-slate-400 font-normal">—</span>
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-slate-600 text-[11px] border-r border-slate-100">
                            {getRecruitmentGhiChu(room) || 'Tiêu chuẩn KSK tuyển dụng theo quy định công ty.'}
                          </td>
                          <td className="py-2.5 px-2.5 text-slate-700 font-medium border-r border-slate-100 whitespace-nowrap">
                            {room.khuVuc || '—'}
                          </td>

                          {/* Actions */}
                          <td
                            className="py-2 px-2 text-center whitespace-nowrap"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => void handleCopyStandard(room)}
                                className="p-1.5 rounded-lg text-slate-600 hover:text-[#1a73e8] hover:bg-blue-50 transition cursor-pointer"
                                title="Sao chép tiêu chuẩn gửi Phòng khám"
                              >
                                {copiedId === room.id ? (
                                  <Check className="w-3.5 h-3.5 text-teal-600" />
                                ) : (
                                  <Copy className="w-3.5 h-3.5" />
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleOpenEditModal(room)}
                                className="p-1.5 rounded-lg text-slate-600 hover:text-amber-600 hover:bg-amber-50 transition cursor-pointer"
                                title="Chỉnh sửa tiêu chuẩn vị trí"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              {isAdmin && (
                                <button
                                  type="button"
                                  onClick={() => setDeleteTarget(room)}
                                  className="p-1.5 rounded-lg text-slate-600 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                                  title="Xóa vị trí khỏi danh sách"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    });
                  })()}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {healthSubTab === 'tuyen_dung_theo_doi' && (isAdmin || isMedicalStaff) && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-3 sm:p-6 space-y-5 animate-fade-in">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
            <h3 className="text-base font-bold text-slate-900">Quản lý KSK tuyển dụng</h3>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void handleExportTrackingExcel('tong_danh_sach_theo_doi')}
                disabled={filteredTrackingRegs.length === 0}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold shadow-xs transition cursor-pointer"
                title="Xuất danh sách theo kết quả lọc hiện tại"
              >
                <FileSpreadsheet className="w-4 h-4" />
                <span>Xuất Excel ({filteredTrackingRegs.length})</span>
              </button>
              <button
                type="button"
                onClick={() => void handleExportSummaryExcel()}
                disabled={filteredTrackingRegs.length === 0}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed text-slate-700 text-xs font-bold transition cursor-pointer"
                title="Xuất báo cáo tổng hợp 3 sheet (Nhận việc, Không nhận việc, Không đạt)"
              >
                <Download className="w-4 h-4 text-[#1a73e8]" />
                <span>Tổng hợp 3 Sheet</span>
              </button>
            </div>
          </div>

          {/* Search & Date Range Filters Bar */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 items-end gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={trackingSearch}
                onChange={(e) => setTrackingSearch(e.target.value)}
                placeholder="Tìm tên, CCCD, Phòng..."
                className="w-full pl-9 pr-3 py-2 bg-white border border-slate-300 rounded-lg text-xs outline-none focus:border-[#1a73e8]"
              />
            </div>

            <div>
              <div className="text-[10px] font-semibold text-slate-500 mb-0.5">Tháng:</div>
              <select
                value={trackingMonth}
                onChange={(e) => setTrackingMonth(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs outline-none font-medium"
              >
                <option value="ALL">Tất cả các tháng</option>
                {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                  <option key={m} value={String(m)}>Tháng {m}</option>
                ))}
              </select>
            </div>

            <div>
              <div className="text-[10px] font-semibold text-slate-500 mb-0.5">Từ ngày:</div>
              <DateInputDDMMYYYY
                value={trackingStartDate}
                onChange={setTrackingStartDate}
                className="px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs outline-none font-mono"
              />
            </div>

            <div>
              <div className="text-[10px] font-semibold text-slate-500 mb-0.5">Đến ngày:</div>
              <DateInputDDMMYYYY
                value={trackingEndDate}
                onChange={setTrackingEndDate}
                className="px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs outline-none font-mono"
              />
            </div>

            <div>
              <select
                value={trackingStatusFilter}
                onChange={(e) => setTrackingStatusFilter(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs outline-none font-medium"
              >
                <option value="ALL">Tất cả kết quả khám</option>
                <option value="Chờ Khám">Chờ Khám</option>
                <option value="Đã khám (Đạt)">Đã khám (Đạt)</option>
                <option value="Đã khám (không đạt)">Đã khám (không đạt)</option>
                <option value="Hoãn">Hoãn</option>
              </select>
            </div>

            <div>
              <select
                value={trackingPushFilter}
                onChange={(e) =>
                  setTrackingPushFilter(
                    e.target.value as
                      | 'ALL'
                      | 'CHUA_DAY'
                      | 'DA_DAY'
                      | 'DA_THANH_NV'
                      | 'KHONG_NHAN_VIEC'
                  )
                }
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs outline-none font-medium"
              >
                <option value="ALL">Tất cả trạng thái Bước 3 / NV mới</option>
                <option value="CHUA_DAY">Chưa đẩy sang Bước 3</option>
                <option value="DA_DAY">Đã đẩy sang Bước 3</option>
                <option value="DA_THANH_NV">Đã thành Nhân viên mới</option>
                <option value="KHONG_NHAN_VIEC">Không nhận việc</option>
              </select>
            </div>
          </div>

          {/* Summary Progress Bar */}
          {(() => {
            let daKham = 0;
            let hoan = 0;
            let choKham = 0;
            let daDayBuoc3 = 0;
            let daThanhNVMoi = 0;
            const currentList = filteredTrackingRegs;
            for (const reg of currentList) {
              const st = reg.trangThai || 'Chờ Khám';
              if (st.includes('Đạt') || st.includes('không đạt') || st.includes('Đã khám')) {
                daKham += 1;
              } else if (st === 'Hoãn') {
                hoan += 1;
              } else {
                choKham += 1;
              }
              const persisted = recruitmentRegs.find((item) => item.id === reg.id) || reg;
              if (isStep3Pushed(persisted)) daDayBuoc3 += 1;
              if (isAlreadySavedInHrRecords(persisted)) daThanhNVMoi += 1;
            }
            const total = currentList.length;
            return (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                <div className="bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 flex items-center justify-between shadow-2xs">
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-md bg-blue-100 text-[#1a73e8] flex items-center justify-center font-bold text-xs">👥</span>
                    <span className="text-xs font-semibold text-slate-600">Tổng ứng viên</span>
                  </div>
                  <span className="text-base font-bold text-slate-900">{total}</span>
                </div>

                <div className="bg-teal-50/60 border border-teal-200/80 rounded-xl px-3.5 py-2.5 flex items-center justify-between shadow-2xs">
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-md bg-teal-100 text-teal-700 flex items-center justify-center font-bold text-xs">✓</span>
                    <span className="text-xs font-semibold text-teal-700">Đã khám</span>
                  </div>
                  <span className="text-base font-bold text-teal-900">{daKham}</span>
                </div>

                <div className="bg-amber-50/60 border border-amber-200/80 rounded-xl px-3.5 py-2.5 flex items-center justify-between shadow-2xs">
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-md bg-amber-100 text-amber-700 flex items-center justify-center font-bold text-xs">⏳</span>
                    <span className="text-xs font-semibold text-amber-700">Hoãn</span>
                  </div>
                  <span className="text-base font-bold text-amber-900">{hoan}</span>
                </div>

                <div className="bg-blue-50/60 border border-blue-200/80 rounded-xl px-3.5 py-2.5 flex items-center justify-between shadow-2xs">
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-md bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-xs">🕒</span>
                    <span className="text-xs font-semibold text-blue-700">Chờ khám</span>
                  </div>
                  <span className="text-base font-bold text-blue-900">{choKham}</span>
                </div>

                <div className="bg-indigo-50/60 border border-indigo-200/80 rounded-xl px-3.5 py-2.5 flex items-center justify-between shadow-2xs">
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-md bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-xs">➡</span>
                    <span className="text-xs font-semibold text-indigo-700">Đã đẩy B3</span>
                  </div>
                  <span className="text-base font-bold text-indigo-900">{daDayBuoc3}</span>
                </div>

                <div className="bg-emerald-50/60 border border-emerald-200/80 rounded-xl px-3.5 py-2.5 flex items-center justify-between shadow-2xs">
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-md bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-xs">★</span>
                    <span className="text-xs font-semibold text-emerald-700">Đã thành NV mới</span>
                  </div>
                  <span className="text-base font-bold text-emerald-900">{daThanhNVMoi}</span>
                </div>
              </div>
            );
          })()}

          {/* Action Bar: Title & Save Button above table */}
          {(() => {
            const eligibleUnpushedIds = filteredTrackingRegs
              .filter((reg) => {
                const persisted = recruitmentRegs.find((item) => item.id === reg.id) || reg;
                return isCompletedHealthCheck(reg.trangThai) && !isStep3Pushed(persisted);
              })
              .map((reg) => reg.id);
            const selectedValidCount = selectedStep2PushIds.filter((id) =>
              eligibleUnpushedIds.includes(id)
            ).length;

            return (
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-slate-100 rounded-xl text-xs font-bold text-slate-800 shrink-0">
                  <CalendarCheck className="w-3.5 h-3.5 text-[#1a73e8]" />
                  <span>Theo dõi KSK ({filteredTrackingRegs.length})</span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleSaveStep2TrackingResults}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold shadow-sm transition cursor-pointer"
                  >
                    <Check className="w-4 h-4" />
                    <span>Lưu nháp KQ khám</span>
                  </button>

                  {eligibleUnpushedIds.length > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedStep2PushIds(
                          selectedValidCount === eligibleUnpushedIds.length
                            ? []
                            : eligibleUnpushedIds
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold transition cursor-pointer"
                    >
                      <span>
                        {selectedValidCount === eligibleUnpushedIds.length
                          ? 'Bỏ chọn đẩy B3'
                          : `Chọn đủ ĐK chưa đẩy (${eligibleUnpushedIds.length})`}
                      </span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handlePushSelectedToStep3}
                    disabled={selectedValidCount === 0}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold shadow-sm transition ${
                      selectedValidCount > 0
                        ? 'bg-indigo-600 hover:bg-indigo-700 text-white cursor-pointer'
                        : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                    }`}
                  >
                    <UserCheck className="w-4 h-4" />
                    <span>Xác nhận &amp; Đẩy sang Bước 3 ({selectedValidCount})</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setHealthSubTab('tuyen_dung_ket_qua')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1a73e8] hover:bg-blue-700 text-white text-xs font-bold shadow-sm transition cursor-pointer"
                  >
                    <span>Mở Bước 3 ({completedHealthCheckRegs.length} chờ xử lý)</span>
                  </button>
                </div>
              </div>
            );
          })()}

          <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                    <th className="p-3 text-center w-12">Đẩy B3</th>
                    <th className="p-3 text-center w-12">STT</th>
                    <th className="p-3 min-w-[160px]">Họ và tên ứng viên</th>
                    <th className="p-3 min-w-[140px]">Vị trí việc làm</th>
                    <th className="p-3 min-w-[190px]">Nhà cung cấp khám</th>
                    <th className="p-3 text-center min-w-[115px]">Ngày hẹn khám</th>
                    <th className="p-3 text-center min-w-[145px] bg-blue-50/60 text-blue-900">
                      Ngày khám sức khỏe
                    </th>
                    <th className="p-3 text-center min-w-[125px]">Trạng thái KSK</th>
                    <th className="p-3 text-center min-w-[160px]">Cập nhật Kết quả</th>
                    <th className="p-3 text-center min-w-[175px] bg-indigo-50/60 text-indigo-900">
                      Trạng thái Bước 3 / NV mới
                    </th>
                    <th className="p-3 min-w-[230px] bg-rose-50/50 text-rose-900">
                      Ghi chú (Hạng mục khám không đạt)
                    </th>
                    <th className="p-3 text-center w-20">Xóa</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {filteredTrackingRegs.length === 0 ? (
                    <tr>
                      <td colSpan={12} className="p-8 text-center text-slate-500">
                        Không tìm thấy lịch khám tuyển dụng phù hợp với điều kiện tìm kiếm.
                      </td>
                    </tr>
                  ) : (
                    filteredTrackingRegs.map((reg, idx) => {
                      const persistedReg = recruitmentRegs.find((item) => item.id === reg.id) || reg;
                      const step3Confirmed = isStep3ConfirmedLocked(persistedReg);
                      const isRowLockedForUser = isStep2LockedForUser(persistedReg, isAdmin);
                      const step3ChoiceText = getStep3ChoiceShortLabel(persistedReg.luaChonSauKham);
                      const pushedToStep3 = isStep3Pushed(persistedReg);
                      const eligibleToPush = isCompletedHealthCheck(reg.trangThai) && !pushedToStep3;
                      const isHrSaved = isAlreadySavedInHrRecords(persistedReg);
                      const isSelectedForPush = selectedStep2PushIds.includes(reg.id);

                      return (
                      <tr key={reg.id} className="hover:bg-slate-50 transition">
                        <td className="p-3 text-center">
                          {pushedToStep3 ? (
                            <span
                              className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-indigo-100 text-indigo-700"
                              title={`Đã đẩy sang Bước 3${persistedReg.step3PushedBy ? ` bởi ${persistedReg.step3PushedBy}` : ''} — không thể đẩy lại`}
                            >
                              <Lock className="w-3.5 h-3.5" />
                            </span>
                          ) : (
                            <input
                              type="checkbox"
                              checked={isSelectedForPush}
                              disabled={!eligibleToPush}
                              onChange={() => handleToggleStep2PushSelect(reg.id)}
                              title={
                                eligibleToPush
                                  ? 'Tick để xác nhận kết quả & đẩy sang Bước 3'
                                  : 'Cần chọn kết quả Đã khám (Đạt / Không đạt) trước khi đẩy sang Bước 3'
                              }
                              className="w-4 h-4 rounded border-slate-300 accent-indigo-600 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                            />
                          )}
                        </td>
                        <td className="p-3 text-center font-bold text-slate-600">{idx + 1}</td>
                        <td className="p-3">
                          <div className="font-bold text-slate-900">{reg.hoVaTen}</div>
                          <div className="text-[10px] text-slate-400 font-mono">
                            CCCD: {reg.soCCCD || '---'}{reg.soDienThoai ? ` • SĐT: ${reg.soDienThoai}` : ''}
                          </div>
                          {reg.nguoiDangKy && (
                            <div className="text-[10px] text-slate-400">
                              Phụ trách: {reg.nguoiDangKy}
                            </div>
                          )}
                        </td>
                        <td className="p-3">
                          <div className="font-semibold text-blue-800">
                            {reg.viTriViecLam || [reg.congViec, reg.chucVu].filter(Boolean).join(' - ') || '---'}
                          </div>
                          {reg.phong && (
                            <div className="text-[10px] text-slate-500 font-medium">Phòng: {reg.phong}</div>
                          )}
                        </td>
                        <td className="p-2.5 text-slate-700">
                          <select
                            value={reg.nhaCungCap || ''}
                            onChange={(e) =>
                              handleUpdateTrackingItem(reg.id, { nhaCungCap: e.target.value })
                            }
                            title="Chọn lại nhà cung cấp / phòng khám nếu tuyển dụng đăng ký sai"
                            className="w-full px-2.5 py-1.5 bg-white border border-slate-300 focus:border-[#1a73e8] rounded-lg text-xs text-slate-800 outline-none cursor-pointer"
                          >
                            {!reg.nhaCungCap && <option value="">-- Chọn phòng khám --</option>}
                            {reg.nhaCungCap &&
                              !providers.some((p) => p.tenNhaCungCap === reg.nhaCungCap) && (
                                <option value={reg.nhaCungCap}>{reg.nhaCungCap}</option>
                              )}
                            {providers.map((prov) => (
                              <option key={prov.id} value={prov.tenNhaCungCap}>
                                {prov.tenNhaCungCap}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="p-3 text-center font-mono font-bold text-slate-700">{formatDateDDMMYYYY(reg.ngayHenKham) || '---'}</td>
                        <td className="p-2.5 text-center bg-blue-50/20 min-w-[140px]">
                          <DateInputDDMMYYYY
                            value={reg.ngayKhamSucKhoe || reg.ngayHenKham || ''}
                            disabled={isRowLockedForUser}
                            title={
                              isRowLockedForUser
                                ? 'Đã xác nhận & đẩy sang Bước 3 — không thể đổi ngày khám (chỉ Admin sửa được)'
                                : 'Chọn ngày khám sức khỏe thực tế (dd/mm/yyyy)'
                            }
                            onChange={(val) =>
                              handleUpdateTrackingItem(reg.id, { ngayKhamSucKhoe: val })
                            }
                            className={`px-2.5 py-1.5 border rounded-lg text-xs font-mono font-semibold outline-none ${
                              isRowLockedForUser
                                ? 'bg-slate-100 border-slate-200 text-slate-500 cursor-not-allowed'
                                : 'bg-white border-slate-300 focus:border-[#1a73e8] text-slate-800'
                            }`}
                          />
                        </td>
                        <td className="p-3 text-center">
                          {(() => {
                            const currentStatus = reg.trangThai || 'Chờ khám';
                            return (
                              <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                                currentStatus.includes('Đạt') && !currentStatus.includes('không') ? 'bg-teal-100 text-teal-800' :
                                currentStatus.includes('không đạt') || currentStatus.includes('Không đạt') ? 'bg-rose-100 text-rose-800' :
                                currentStatus === 'Hoãn' ? 'bg-amber-100 text-amber-800' :
                                'bg-blue-100 text-blue-800'
                              }`}>
                                {currentStatus}
                              </span>
                            );
                          })()}
                        </td>
                        <td className="p-3 text-center">
                          <div className="flex flex-col items-center gap-1">
                            <select
                              value={reg.trangThai || 'Chờ Khám'}
                              disabled={isRowLockedForUser}
                              title={
                                isRowLockedForUser
                                  ? 'Đã xác nhận & đẩy sang Bước 3 — không thể đổi kết quả khám (chỉ Admin sửa được)'
                                  : 'Chọn trạng thái kết quả khám sức khỏe'
                              }
                              onChange={(e) => {
                                if (isRowLockedForUser) {
                                  handleUpdateTrackingItem(reg.id, { trangThai: e.target.value });
                                  return;
                                }
                                const nextStatus = e.target.value;
                                const patch: Partial<RecruitmentHealthRegItem> = {
                                  trangThai: nextStatus,
                                };
                                if (isCompletedHealthCheck(nextStatus) && !reg.ngayKhamSucKhoe) {
                                  patch.ngayKhamSucKhoe =
                                    reg.ngayHenKham || new Date().toISOString().slice(0, 10);
                                }
                                handleUpdateTrackingItem(reg.id, patch);
                                showToast(
                                  'success',
                                  `Đã chọn kết quả KSK "${nextStatus}". Nhấn "Lưu kết quả khám" để áp dụng & chuyển sang Bước 3!`
                                );
                              }}
                              className={`px-2.5 py-1.5 border rounded-lg text-xs font-semibold outline-none ${
                                isRowLockedForUser
                                  ? 'bg-slate-100 border-slate-200 text-slate-500 cursor-not-allowed'
                                  : 'bg-white border-slate-300 text-slate-700 cursor-pointer'
                              }`}
                            >
                              <option value="Chờ Khám">Chờ Khám</option>
                              <option value="Đã khám (Đạt)">Đã khám (Đạt)</option>
                              <option value="Đã khám (không đạt)">Đã khám (không đạt)</option>
                              <option value="Hoãn">Hoãn</option>
                            </select>
                            {isRowLockedForUser && (
                              <span
                                className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-700"
                                title="Đã xác nhận kết quả & đẩy sang Bước 3. Liên hệ Admin nếu cần chỉnh sửa."
                              >
                                <Lock className="w-3 h-3 shrink-0" />
                                <span>
                                  {step3Confirmed
                                    ? `Đã khóa Bước 3${step3ChoiceText ? ` · ${step3ChoiceText}` : ''}`
                                    : 'Đã khóa (Đã đẩy Bước 3)'}
                                </span>
                              </span>
                            )}
                            {!isRowLockedForUser && (step3Confirmed || pushedToStep3) && isAdmin && (
                              <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-500">
                                <Lock className="w-3 h-3 shrink-0 text-amber-600" />
                                <span>
                                  {step3Confirmed
                                    ? `Đã chốt Bước 3${step3ChoiceText ? ` (${step3ChoiceText})` : ''}`
                                    : 'Đã đẩy Bước 3'}{' '}
                                  · Quyền Admin
                                </span>
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="p-3 text-center bg-indigo-50/15">
                          {isHrSaved ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                              <Check className="w-3 h-3 shrink-0" />
                              <span>Đã thành Nhân viên mới</span>
                            </span>
                          ) : persistedReg.luaChonSauKham === 'khong_nhan_viec' ||
                            persistedReg.trangThaiNhanViec === 'Không nhận việc' ? (
                            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-200">
                              Không nhận việc
                            </span>
                          ) : persistedReg.luaChonSauKham === 'chuyen_dia_diem' ? (
                            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold bg-indigo-100 text-indigo-800 border border-indigo-200">
                              Chuyển địa điểm
                            </span>
                          ) : persistedReg.luaChonSauKham === 'chuyen_nhan_vien_moi' ? (
                            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
                              Chốt NV mới (Chờ lưu HS)
                            </span>
                          ) : pushedToStep3 ? (
                            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800 border border-blue-200">
                              Đã đẩy Bước 3 · Chờ TD
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-600">
                              Chưa đẩy Bước 3
                            </span>
                          )}
                        </td>
                        <td className="p-2.5 bg-rose-50/15">
                          <input
                            type="text"
                            value={reg.ghiChuHangMucKhongDat || ''}
                            onChange={(e) =>
                              handleUpdateTrackingItem(reg.id, {
                                ghiChuHangMucKhongDat: e.target.value,
                              })
                            }
                            placeholder="Nhập hạng mục khám không đạt / ghi chú..."
                            className="w-full px-2.5 py-1.5 bg-white border border-slate-300 focus:border-rose-500 rounded-lg text-xs text-slate-800 outline-none"
                          />
                          {isRowLockedForUser && (
                            <div className="mt-1 text-[10px] text-slate-500">
                              Vẫn cho phép bổ sung ghi chú
                            </div>
                          )}
                        </td>
                        <td className="p-3 text-center">
                          {isRowLockedForUser ? (
                            <button
                              type="button"
                              disabled
                              className="p-1.5 rounded text-slate-300 cursor-not-allowed"
                              title="Đã xác nhận đẩy Bước 3 — không thể xóa ứng viên này"
                            >
                              <Lock className="w-4 h-4" />
                            </button>
                          ) : confirmDeleteTrackingRegId === reg.id ? (
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleDeleteTrackingReg(reg.id, reg.hoVaTen)}
                                className="px-2 py-1 rounded bg-rose-600 hover:bg-rose-700 text-white font-bold text-[10px] cursor-pointer transition"
                              >
                                Xác nhận xóa
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteTrackingRegId(null)}
                                className="px-2 py-1 rounded bg-slate-200 hover:bg-slate-300 text-slate-700 font-semibold text-[10px] cursor-pointer transition"
                              >
                                Hủy
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteTrackingRegId(reg.id)}
                              className="p-1.5 rounded hover:bg-rose-100 text-rose-600 cursor-pointer transition"
                              title={`Xóa ứng viên ${reg.hoVaTen}`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </td>
                      </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
        </div>
      )}

      {/* BƯỚC 3 MỚI (SAU BƯỚC 2 THEO DÕI KSK TUYỂN DỤNG):
          Danh sách nhân viên đã thực hiện khám sức khỏe (bao gồm Đạt và Không đạt) */}
      {healthSubTab === 'tuyen_dung_ket_qua' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-3 sm:p-6 space-y-5 animate-fade-in">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-extrabold">
                  Bước 3
                </span>
                <h3 className="text-base font-bold text-slate-900">
                  Kết Quả KSK Tuyển Dụng &amp; Điều Phối Tiếp Nhận Nhân Viên
                </h3>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Tích chọn phương án xử lý: <strong>Chuyển nhân viên mới</strong>, <strong>Không nhận việc</strong>, hoặc <strong>Chuyển địa điểm</strong>.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setHealthSubTab('tuyen_dung_theo_doi')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition cursor-pointer"
              >
                <CalendarCheck className="w-4 h-4 text-purple-600" />
                <span>Quay lại Bước 2</span>
              </button>

              {(() => {
                const pendingStep3ConfirmCount = completedHealthCheckRegs.filter(
                  (r) => Boolean(r.luaChonSauKham) && !r.step3Confirmed
                ).length;
                return (
                  <button
                    type="button"
                    onClick={handleSaveStep3Decisions}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-white text-xs font-bold shadow-sm transition cursor-pointer ${
                      pendingStep3ConfirmCount > 0
                        ? 'bg-amber-600 hover:bg-amber-700 ring-2 ring-amber-300'
                        : 'bg-teal-600 hover:bg-teal-700'
                    }`}
                  >
                    <Check className="w-4 h-4" />
                    <span>
                      {pendingStep3ConfirmCount > 0
                        ? `Lưu lựa chọn Bước 3 (${pendingStep3ConfirmCount} chờ khóa Bước 2)`
                        : 'Lưu lựa chọn Bước 3'}
                    </span>
                  </button>
                );
              })()}
            </div>
          </div>

          {/* Thống kê nhanh Bước 3 */}
          {(() => {
            const totalExamined = completedHealthCheckRegs.length;
            const countDat = completedHealthCheckRegs.filter(
              (r) => !(r.trangThai || '').toLowerCase().includes('không đạt')
            ).length;
            const countKhongDat = totalExamined - countDat;
            const countChuyenNVMoi = completedHealthCheckRegs.filter(
              (r) => r.luaChonSauKham === 'chuyen_nhan_vien_moi'
            ).length;
            const countKhongNhan = completedHealthCheckRegs.filter(
              (r) => r.luaChonSauKham === 'khong_nhan_viec'
            ).length;
            const countChuyenDiaDiem = completedHealthCheckRegs.filter(
              (r) => r.luaChonSauKham === 'chuyen_dia_diem'
            ).length;

            return (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                <div className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-600">Đã khám KSK</span>
                  <span className="text-sm font-extrabold text-slate-900">{totalExamined}</span>
                </div>
                <div className="bg-teal-50/70 border border-teal-200 rounded-xl px-3 py-2.5 flex items-center justify-between">
                  <span className="text-xs font-semibold text-teal-800">Kết quả Đạt</span>
                  <span className="text-sm font-extrabold text-teal-900">{countDat}</span>
                </div>
                <div className="bg-rose-50/70 border border-rose-200 rounded-xl px-3 py-2.5 flex items-center justify-between">
                  <span className="text-xs font-semibold text-rose-800">Không đạt</span>
                  <span className="text-sm font-extrabold text-rose-900">{countKhongDat}</span>
                </div>
                <div className="bg-emerald-50/80 border border-emerald-200 rounded-xl px-3 py-2.5 flex items-center justify-between">
                  <span className="text-xs font-semibold text-emerald-800">Chuyển NV mới</span>
                  <span className="text-sm font-extrabold text-emerald-900">{countChuyenNVMoi}</span>
                </div>
                <div className="bg-amber-50/80 border border-amber-200 rounded-xl px-3 py-2.5 flex items-center justify-between">
                  <span className="text-xs font-semibold text-amber-800">Không nhận việc</span>
                  <span className="text-sm font-extrabold text-amber-900">{countKhongNhan}</span>
                </div>
                <div className="bg-indigo-50/80 border border-indigo-200 rounded-xl px-3 py-2.5 flex items-center justify-between">
                  <span className="text-xs font-semibold text-indigo-800">Chuyển địa điểm</span>
                  <span className="text-sm font-extrabold text-indigo-900">{countChuyenDiaDiem}</span>
                </div>
              </div>
            );
          })()}

          {/* Thanh tìm kiếm & bộ lọc Bước 3 */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={step3Search}
                onChange={(e) => setStep3Search(e.target.value)}
                placeholder="Tìm theo Họ tên, Số CCCD, Phòng, Ghi chú..."
                className="w-full pl-9 pr-3 py-2 bg-white border border-slate-300 rounded-lg text-xs outline-none focus:border-[#1a73e8]"
              />
            </div>

            <div>
              <select
                value={step3StatusFilter}
                onChange={(e) => setStep3StatusFilter(e.target.value as 'ALL' | 'DAT' | 'KHONG_DAT')}
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs font-semibold text-slate-700 outline-none cursor-pointer"
              >
                <option value="ALL">Tất cả trạng thái KSK (Đạt &amp; Không đạt)</option>
                <option value="DAT">Đã khám (Đạt)</option>
                <option value="KHONG_DAT">Đã khám (Không đạt)</option>
              </select>
            </div>

            <div>
              <select
                value={step3DecisionFilter}
                onChange={(e) =>
                  setStep3DecisionFilter(
                    e.target.value as
                      | 'ALL'
                      | 'chuyen_nhan_vien_moi'
                      | 'khong_nhan_viec'
                      | 'chuyen_dia_diem'
                      | 'chua_chon'
                  )
                }
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs font-semibold text-slate-700 outline-none cursor-pointer"
              >
                <option value="ALL">Tất cả lựa chọn xử lý</option>
                <option value="chuyen_nhan_vien_moi">Đã chọn: Chuyển nhân viên mới</option>
                <option value="khong_nhan_viec">Đã chọn: Không nhận việc</option>
                <option value="chuyen_dia_diem">Đã chọn: Chuyển địa điểm</option>
                <option value="chua_chon">Chưa chọn phương án</option>
              </select>
            </div>

            <div>
              <select
                value={step3HrStatusFilter}
                onChange={(e) =>
                  setStep3HrStatusFilter(
                    e.target.value as 'ALL' | 'CHUA_LUU_HS' | 'DA_THANH_NV_MOI'
                  )
                }
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs font-semibold text-slate-700 outline-none cursor-pointer"
              >
                <option value="ALL">Tất cả trạng thái Hồ sơ NV mới</option>
                <option value="CHUA_LUU_HS">Chưa lưu Hồ sơ NV mới</option>
                <option value="DA_THANH_NV_MOI">Đã thành Nhân viên mới</option>
              </select>
            </div>
          </div>

          {/* Bảng danh sách nhân viên đã thực hiện KSK (Đạt & Không đạt) */}
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-100 text-slate-800 font-bold border-b border-slate-200">
                  <th className="p-3 text-center w-12">STT</th>
                  <th className="p-3 min-w-[180px]">Họ tên ứng viên</th>
                  <th className="p-3 text-center min-w-[130px]">Số căn cước</th>
                  <th className="p-3 text-center min-w-[125px]">Ngày khám</th>
                  <th className="p-3 min-w-[190px]">Trạng thái KSK</th>
                  <th className="p-3 min-w-[380px] bg-blue-50/60 text-blue-950">
                    Lựa chọn xử lý (Tích chọn: Chuyển nhân viên mới / Không nhận việc / Chuyển địa điểm)
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredStep3Regs.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-8 text-center text-slate-500">
                      Chưa có ứng viên nào đã thực hiện khám sức khỏe (Đạt hoặc Không đạt) từ Bước 2. Hãy cập nhật kết quả khám tại Bước 2 và nhấn &ldquo;Lưu kết quả khám&rdquo;.
                    </td>
                  </tr>
                ) : (
                  filteredStep3Regs.map((reg, idx) => {
                    const currentStatus = reg.trangThai || 'Đã khám';
                    const isKhongDat = currentStatus.toLowerCase().includes('không đạt');
                    const examDate = formatDateDDMMYYYY(reg.ngayKhamSucKhoe || reg.ngayHenKham) || '---';
                    const decision = reg.luaChonSauKham || '';
                    const isHrSaved = isAlreadySavedInHrRecords(reg);

                    return (
                      <tr key={reg.id} className="hover:bg-slate-50/90 transition align-top">
                        <td className="p-3 text-center font-bold text-slate-600">{idx + 1}</td>

                        {/* Họ tên ứng viên */}
                        <td className="p-3">
                          <div className="font-bold text-slate-900 text-xs sm:text-sm">
                            {reg.hoVaTen}
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            Phòng/Bếp: <strong className="text-slate-700">{reg.phong || '---'}</strong>
                            {reg.congViec || reg.chucVu
                              ? ` • ${[reg.congViec, reg.chucVu].filter(Boolean).join(' - ')}`
                              : ''}
                          </div>
                        </td>

                        {/* Số căn cước */}
                        <td className="p-3 text-center font-mono font-bold text-slate-800">
                          {reg.soCCCD || '---'}
                        </td>

                        {/* Ngày khám */}
                        <td className="p-3 text-center font-mono font-bold text-blue-800">
                          {examDate}
                        </td>

                        {/* Trạng thái KSK + Ghi chú hạng mục không đạt */}
                        <td className="p-3">
                          <div className="flex flex-col items-start gap-1.5">
                            <span
                              className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                                isKhongDat
                                  ? 'bg-rose-100 text-rose-800 border border-rose-200'
                                  : 'bg-teal-100 text-teal-800 border border-teal-200'
                              }`}
                            >
                              {currentStatus}
                            </span>
                            {reg.ghiChuHangMucKhongDat && (
                              <div className="text-[11px] text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-2.5 py-1 w-full">
                                <span className="font-bold">Hạng mục không đạt:</span>{' '}
                                {reg.ghiChuHangMucKhongDat}
                              </div>
                            )}
                          </div>
                        </td>

                        {/* Cột Checkbox lựa chọn: Chuyển nhân viên mới, Không nhận việc, Chuyển địa điểm */}
                        <td className="p-3 bg-blue-50/15">
                          <div className="space-y-2.5">
                            {isHrSaved && (
                              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 text-[11px] font-bold">
                                <Check className="w-3.5 h-3.5 shrink-0" />
                                <span>Đã thành Nhân viên mới (Đã lưu Hồ sơ nhân sự)</span>
                              </div>
                            )}
                            <div className="flex flex-wrap items-center gap-3">
                              {/* Checkbox 1: Chuyển nhân viên mới */}
                              <label
                                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-bold select-none transition ${
                                  isHrSaved ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'
                                } ${
                                  decision === 'chuyen_nhan_vien_moi'
                                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                                    : 'bg-white hover:bg-emerald-50 text-slate-700 border-slate-300'
                                }`}
                              >
                                <input
                                  type="checkbox"
                                  disabled={isHrSaved}
                                  checked={decision === 'chuyen_nhan_vien_moi'}
                                  onChange={() =>
                                    handleToggleStep3Decision(reg, 'chuyen_nhan_vien_moi')
                                  }
                                  className="w-3.5 h-3.5 rounded border-slate-300 accent-emerald-600 cursor-pointer disabled:cursor-not-allowed"
                                />
                                <span>Chuyển nhân viên mới</span>
                              </label>

                              {/* Checkbox 2: Không nhận việc */}
                              <label
                                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-bold select-none transition ${
                                  isHrSaved ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'
                                } ${
                                  decision === 'khong_nhan_viec'
                                    ? 'bg-rose-600 text-white border-rose-600 shadow-2xs'
                                    : 'bg-white hover:bg-rose-50 text-slate-700 border-slate-300'
                                }`}
                              >
                                <input
                                  type="checkbox"
                                  disabled={isHrSaved}
                                  checked={decision === 'khong_nhan_viec'}
                                  onChange={() => handleToggleStep3Decision(reg, 'khong_nhan_viec')}
                                  className="w-3.5 h-3.5 rounded border-slate-300 accent-rose-600 cursor-pointer disabled:cursor-not-allowed"
                                />
                                <span>Không nhận việc</span>
                              </label>

                              {/* Checkbox 3: Chuyển địa điểm */}
                              <label
                                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-bold select-none transition ${
                                  isHrSaved ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'
                                } ${
                                  decision === 'chuyen_dia_diem'
                                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                                    : 'bg-white hover:bg-indigo-50 text-slate-700 border-slate-300'
                                }`}
                              >
                                <input
                                  type="checkbox"
                                  disabled={isHrSaved}
                                  checked={decision === 'chuyen_dia_diem'}
                                  onChange={() => handleToggleStep3Decision(reg, 'chuyen_dia_diem')}
                                  className="w-3.5 h-3.5 rounded border-slate-300 accent-indigo-600 cursor-pointer disabled:cursor-not-allowed"
                                />
                                <span>Chuyển địa điểm</span>
                              </label>
                            </div>

                            {/* Hành động / Ô nhập bổ sung tương ứng với lựa chọn */}
                            {decision === 'chuyen_nhan_vien_moi' && !isHrSaved && (
                              <div className="flex flex-wrap items-center justify-between gap-2 p-2 rounded-lg bg-emerald-50 border border-emerald-200">
                                <span className="text-[11px] font-semibold text-emerald-800">
                                  Đã chọn chuyển thành nhân viên mới.
                                </span>
                                {onTransferToNewEmployee && (
                                  <button
                                    type="button"
                                    onClick={() => onTransferToNewEmployee(reg)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold shadow-2xs cursor-pointer transition"
                                  >
                                    <UserPlus className="w-3.5 h-3.5" />
                                    <span>Chuyển sang Đăng ký NV mới ngay</span>
                                  </button>
                                )}
                              </div>
                            )}

                            {decision === 'khong_nhan_viec' && (
                              <div className="p-2 rounded-lg bg-rose-50 border border-rose-200 flex items-center gap-2">
                                <span className="text-[11px] font-bold text-rose-800 shrink-0">
                                  Lý do:
                                </span>
                                <input
                                  type="text"
                                  value={reg.lyDoKhongNhanViec || ''}
                                  onChange={(e) =>
                                    handleUpdateStep3ItemField(reg.id, {
                                      lyDoKhongNhanViec: e.target.value,
                                    })
                                  }
                                  placeholder="Nhập lý do không nhận việc..."
                                  className="w-full px-2.5 py-1 bg-white border border-rose-200 rounded-md text-xs text-slate-800 outline-none focus:border-rose-500"
                                />
                              </div>
                            )}

                            {decision === 'chuyen_dia_diem' && (
                              <div className="p-2 rounded-lg bg-indigo-50 border border-indigo-200 flex flex-wrap items-center justify-between gap-2">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="text-[11px] font-bold text-indigo-900 shrink-0">
                                    Địa điểm chuyển đến:
                                  </span>
                                  <select
                                    value={reg.diaDiemChuyenDen || reg.phong || ''}
                                    onChange={(e) => {
                                      const newPhong = e.target.value;
                                      const phongInfo = allPhongs.find((p) => p.phong === newPhong);
                                      handleUpdateStep3ItemField(reg.id, {
                                        diaDiemChuyenDen: newPhong,
                                        ...(phongInfo
                                          ? {
                                              phong: phongInfo.phong,
                                              ban: phongInfo.ban,
                                              khoi: phongInfo.khoi,
                                            }
                                          : {}),
                                      });
                                    }}
                                    className="px-2.5 py-1 bg-white border border-indigo-200 rounded-md text-xs font-semibold text-slate-800 outline-none focus:border-indigo-500"
                                  >
                                    <option value="">-- Chọn Phòng / Địa điểm mới --</option>
                                    {allPhongs.map((p) => (
                                      <option key={p.phong} value={p.phong}>
                                        {p.phong} ({p.ban} - {p.khoi})
                                      </option>
                                    ))}
                                  </select>
                                  {reg.diaDiemChuyenDen && (
                                    <span className="text-[11px] font-semibold text-indigo-700">
                                      &rarr; <strong>{reg.diaDiemChuyenDen}</strong>
                                    </span>
                                  )}
                                </div>
                                {onTransferToNewEmployee && (
                                  <button
                                    type="button"
                                    onClick={() => onTransferToNewEmployee(reg)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold shadow-2xs cursor-pointer transition"
                                  >
                                    <UserPlus className="w-3.5 h-3.5" />
                                    <span>Chuyển sang Đăng ký NV mới ngay</span>
                                  </button>
                                )}
                              </div>
                            )}
                            {/* Trạng thái xác nhận khóa Bước 2 */}
                            {Boolean(decision) && reg.step3Confirmed && (
                              <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700">
                                <Lock className="w-3.5 h-3.5 shrink-0" />
                                <span>
                                  Đã lưu xác nhận · Bước 2 đã khóa Trạng thái &amp; Ngày khám
                                </span>
                              </div>
                            )}
                            {Boolean(decision) && !reg.step3Confirmed && (
                              <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-amber-700">
                                <Clock className="w-3.5 h-3.5 shrink-0" />
                                <span>
                                  Đã tích chọn · Bấm &ldquo;Lưu lựa chọn Bước 3&rdquo; để khóa Bước 2
                                </span>
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {healthSubTab === 'tuyen_dung_dashboard' && (isAdmin || isMedicalStaff) && (
        <RecruitmentHealthDashboard
          records={recruitmentRegs}
          onNavigateToTrackingWithFilter={(status) => {
            setTrackingStatusFilter(status);
            setHealthSubTab('tuyen_dung_theo_doi');
          }}
        />
      )}

      {healthSubTab === 'nha_cung_cap' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-3 sm:p-6 space-y-6 animate-fade-in">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-slate-200 pb-4">
            <div>
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center text-[#1a73e8]">
                  <Hospital className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Quản Lý Danh Sách Nhà Cung Cấp Khám Sức Khỏe (Bệnh Viện / Phòng Khám)</h3>
                  <p className="text-xs text-slate-500">Danh bạ 17 đối tác y tế, đầu mối liên hệ phụ trách công nợ, phương thức thanh toán và email tiếp nhận.</p>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={providerSearchTerm}
                  onChange={(e) => setProviderSearchTerm(e.target.value)}
                  placeholder="Tìm viết tắt, tên NCC, khu vực..."
                  className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-xl focus:border-[#1a73e8] focus:ring-1 focus:ring-[#1a73e8] outline-none bg-slate-50/50"
                />
              </div>

              {isAdmin && (
                <button
                  type="button"
                  onClick={handleResetDefaultProviders}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold cursor-pointer transition border border-slate-300/60"
                  title="Nạp lại danh mục 17 Nhà cung cấp chuẩn ban đầu"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-slate-600" />
                  <span>Nạp lại 17 NCC chuẩn</span>
                </button>
              )}

              {(isAdmin || isMedicalStaff) && (
                <button
                  type="button"
                  onClick={() => handleOpenProviderModal()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1a73e8] hover:bg-blue-700 text-white text-xs font-bold shadow-sm cursor-pointer transition"
                >
                  <Plus className="w-4 h-4" />
                  <span>Thêm Nhà Cung Cấp Mới</span>
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between text-xs text-slate-500">
            <div>
              Hiển thị <span className="font-bold text-slate-800">{providers.filter(p => !providerSearchTerm.trim() || Object.values(p).some(v => typeof v === 'string' && v.toLowerCase().includes(providerSearchTerm.toLowerCase()))).length}</span> / <span className="font-bold text-slate-800">{providers.length}</span> nhà cung cấp y tế
            </div>
            {providerSearchTerm && (
              <button
                type="button"
                onClick={() => setProviderSearchTerm('')}
                className="text-xs text-blue-600 hover:underline cursor-pointer"
              >
                Xóa bộ lọc tìm kiếm
              </button>
            )}
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200 shadow-xs">
            <table className="w-full border-collapse text-left text-xs">
              <thead className="bg-[#1e3c72] text-white">
                <tr>
                  <th className="py-3 px-3 font-bold text-center border-r border-blue-800/60 w-12 shrink-0">STT</th>
                  <th className="py-3 px-3 font-bold border-r border-blue-800/60 min-w-[120px]">Tên viết tắt</th>
                  <th className="py-3 px-3 font-bold border-r border-blue-800/60 min-w-[270px]">TÊN NCC</th>
                  <th className="py-3 px-3 font-bold border-r border-blue-800/60 min-w-[150px]">KHU VỰC</th>
                  <th className="py-3 px-3 font-bold border-r border-blue-800/60 min-w-[140px]">THỜI GIAN THANH TOÁN</th>
                  <th className="py-3 px-3 font-bold border-r border-blue-800/60 min-w-[130px]">Ngày BĐ hợp đồng</th>
                  <th className="py-3 px-3 font-bold border-r border-blue-800/60 min-w-[130px]">Ngày KT hợp đồng</th>
                  <th className="py-3 px-3 font-bold border-r border-blue-800/60 min-w-[150px]">Người phụ trách</th>
                  <th className="py-3 px-3 font-bold border-r border-blue-800/60 min-w-[140px]">Số điện thoại</th>
                  <th className="py-3 px-3 font-bold border-r border-blue-800/60 min-w-[190px]">Email</th>
                  <th className="py-3 px-3 font-bold border-r border-blue-800/60 min-w-[180px]">GHI CHÚ</th>
                  {(isAdmin || isMedicalStaff) && <th className="py-3 px-3 font-bold text-center min-w-[85px]">Thao tác</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white">
                {(() => {
                  const filtered = providers.filter(p =>
                    !providerSearchTerm.trim() ||
                    Object.values(p).some(v => typeof v === 'string' && v.toLowerCase().includes(providerSearchTerm.toLowerCase()))
                  );
                  if (filtered.length === 0) {
                    return (
                      <tr>
                        <td colSpan={(isAdmin || isMedicalStaff) ? 12 : 11} className="py-8 text-center text-slate-400">
                          {providerSearchTerm ? 'Không tìm thấy nhà cung cấp phù hợp với từ khóa.' : 'Chưa có nhà cung cấp nào được thêm.'}
                        </td>
                      </tr>
                    );
                  }
                  return filtered.map((prov, index) => (
                    <tr key={prov.id} className="hover:bg-blue-50/40 transition">
                      <td className="py-3 px-3 text-center font-mono font-bold text-slate-500 border-r border-slate-100 bg-slate-50/50">
                        {index + 1}
                      </td>
                      <td className="py-3 px-3 font-bold border-r border-slate-100">
                        <span className="inline-block px-2.5 py-1 rounded-md bg-blue-50 text-[#1a73e8] font-bold border border-blue-200/80">
                          {prov.tenVietTat || '—'}
                        </span>
                      </td>
                      <td className="py-3 px-3 font-semibold text-slate-900 border-r border-slate-100">
                        <div className="flex items-start gap-2">
                          <Hospital className="w-4 h-4 text-[#1a73e8] shrink-0 mt-0.5" />
                          <span className="leading-relaxed">{prov.tenNhaCungCap}</span>
                        </div>
                      </td>
                      <td className="py-3 px-3 border-r border-slate-100">
                        <div className="flex items-center gap-1.5 text-slate-700">
                          <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span>{prov.khuVuc || prov.diaChi || '—'}</span>
                        </div>
                      </td>
                      <td className="py-3 px-3 border-r border-slate-100">
                        <span
                          className={`inline-block px-2.5 py-1 rounded-md text-[11px] font-semibold border ${
                            (prov.thoiGianThanhToan || '').includes('quý')
                              ? 'bg-amber-50 text-amber-900 border-amber-300/80'
                              : 'bg-emerald-50 text-emerald-900 border-emerald-300/80'
                          }`}
                        >
                          {prov.thoiGianThanhToan || '—'}
                        </span>
                      </td>
                      <td className="py-3 px-3 border-r border-slate-100 font-mono text-center text-slate-700">
                        {prov.ngayBatDauHD ? (
                          <span className="inline-block px-2 py-0.5 rounded bg-blue-50 text-blue-900 border border-blue-200 text-[11px] font-semibold">
                            {prov.ngayBatDauHD}
                          </span>
                        ) : (
                          <span className="text-slate-300">—</span>
                        )}
                      </td>
                      <td className="py-3 px-3 border-r border-slate-100 font-mono text-center text-slate-700">
                        {prov.ngayKetThucHD ? (
                          <span className="inline-block px-2 py-0.5 rounded bg-amber-50 text-amber-900 border border-amber-200 text-[11px] font-semibold">
                            {prov.ngayKetThucHD}
                          </span>
                        ) : (
                          <span className="text-slate-300">—</span>
                        )}
                      </td>
                      <td className="py-3 px-3 border-r border-slate-100 font-medium text-slate-800">
                        <div className="flex items-center gap-1.5">
                          <UserCheck className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                          <span>{prov.nguoiPhuTrach || '—'}</span>
                        </div>
                      </td>
                      <td className="py-3 px-3 border-r border-slate-100 font-mono text-slate-700">
                        <div className="flex items-center gap-1.5">
                          <Phone className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          <span>{prov.soDienThoai || '—'}</span>
                        </div>
                      </td>
                      <td className="py-3 px-3 border-r border-slate-100">
                        <div className="flex items-start gap-1.5 text-blue-600">
                          <Mail className="w-3.5 h-3.5 text-blue-400 shrink-0 mt-0.5" />
                          <span className="break-all" title={prov.email}>{prov.email || '—'}</span>
                        </div>
                      </td>
                      <td className="py-3 px-3 text-slate-600 text-[11px] border-r border-slate-100">
                        {prov.ghiChu ? (
                          <span className="italic">{prov.ghiChu}</span>
                        ) : (
                          <span className="text-slate-300">—</span>
                        )}
                      </td>
                      {(isAdmin || isMedicalStaff) && (
                        <td className="py-3 px-3 text-center whitespace-nowrap">
                          <div className="inline-flex items-center justify-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleOpenProviderModal(prov)}
                              className="p-1.5 rounded-lg hover:bg-amber-50 text-slate-500 hover:text-amber-600 transition cursor-pointer"
                              title="Chỉnh sửa thông tin NCC"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            {isAdmin && (
                              <button
                                type="button"
                                onClick={() => handleDeleteProvider(prov.id)}
                                className="p-1.5 rounded-lg hover:bg-rose-50 text-slate-500 hover:text-rose-600 transition cursor-pointer"
                                title="Xóa nhà cung cấp"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </td>
                      )}
                    </tr>
                  ));
                })()}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {healthSubTab === 'dinh_ky' && (
      <div>

          {/* TOP HEADER BANNER (Medical / Corporate Deep Blue Theme) */}
          <div className="rounded-2xl bg-gradient-to-r from-[#1e3c72] via-[#1a56b0] to-[#1a73e8] text-white p-5 sm:p-6 shadow-md border border-blue-800/40">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-lg sm:text-xl font-bold tracking-tight text-white">
              HỆ THỐNG QUẢN LÝ TIÊU CHUẨN KHÁM SỨC KHỎE ĐỊNH KỲ
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/25 text-xs font-semibold transition cursor-pointer"
              title="Xuất dữ liệu đang lọc ra file Excel/CSV chuẩn Sheet Tiêu chuẩn"
            >
              <Download className="w-4 h-4 text-teal-300" />
              <span>Xuất Excel / CSV</span>
            </button>

            <button
              type="button"
              onClick={() => setIsGasModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/25 text-xs font-semibold transition cursor-pointer"
              title="Xem mã nguồn Google Apps Script (Code.gs) đồng bộ trực tiếp Google Sheet"
            >
              <Code2 className="w-4 h-4 text-amber-300" />
              <span>Mã Apps Script (Sheet)</span>
            </button>

            <button
              type="button"
              onClick={handleOpenAddModal}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 text-xs font-bold shadow-sm transition cursor-pointer"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>Thêm Phòng / Điểm Khám</span>
            </button>
          </div>
        </div>
      </div>

      {/* 1. DASHBOARD & KPI OVERVIEW */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {/* Card 1: Total Rooms */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Tổng Điểm / Phòng Quản Lý
            </span>
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-[#1a73e8] flex items-center justify-center">
              <Building2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-900 tabular-nums">
              {kpiStats.total}
            </span>
            <span className="text-xs text-slate-500">
              địa điểm (Đang hiển thị:{' '}
              <strong className="text-[#1a73e8] tabular-nums">
                {filteredStandards.length}
              </strong>
              )
            </span>
          </div>
          <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
            <span>Chuẩn 21 cột khám (G &rarr; AA)</span>
            <button
              type="button"
              onClick={handleResetDefaults}
              className="text-blue-600 hover:underline inline-flex items-center gap-1 cursor-pointer font-medium"
              title="Khôi phục dữ liệu mẫu"
            >
              <RotateCcw className="w-3 h-3" /> Mặc định
            </button>
          </div>
        </div>

        {/* Card 2: Classification Distribution */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Phân Loại (Cột E)
            </span>
            <div className="w-8 h-8 rounded-lg bg-teal-50 text-teal-600 flex items-center justify-center">
              <ClipboardList className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() =>
                setFilterPhanLoai(
                  filterPhanLoai === 'Bếp Samsung' ? 'ALL' : 'Bếp Samsung'
                )
              }
              className={`p-2 rounded-lg border text-left transition cursor-pointer ${
                filterPhanLoai === 'Bếp Samsung'
                  ? 'bg-blue-50 border-blue-400 ring-1 ring-blue-400'
                  : 'bg-slate-50/80 border-slate-200 hover:bg-blue-50/40'
              }`}
            >
              <div className="text-[10px] font-semibold text-blue-700 truncate">
                Bếp Samsung
              </div>
              <div className="text-base font-bold text-slate-900 tabular-nums">
                {kpiStats.byClassification['Bếp Samsung'] || 0}
              </div>
            </button>

            <button
              type="button"
              onClick={() =>
                setFilterPhanLoai(filterPhanLoai === 'Bếp ngoài' ? 'ALL' : 'Bếp ngoài')
              }
              className={`p-2 rounded-lg border text-left transition cursor-pointer ${
                filterPhanLoai === 'Bếp ngoài'
                  ? 'bg-teal-50 border-teal-400 ring-1 ring-teal-400'
                  : 'bg-slate-50/80 border-slate-200 hover:bg-teal-50/40'
              }`}
            >
              <div className="text-[10px] font-semibold text-teal-700 truncate">
                Bếp ngoài
              </div>
              <div className="text-base font-bold text-slate-900 tabular-nums">
                {kpiStats.byClassification['Bếp ngoài'] || 0}
              </div>
            </button>

            <button
              type="button"
              onClick={() =>
                setFilterPhanLoai(filterPhanLoai === 'OFFICE' ? 'ALL' : 'OFFICE')
              }
              className={`p-2 rounded-lg border text-left transition cursor-pointer ${
                filterPhanLoai === 'OFFICE'
                  ? 'bg-purple-50 border-purple-400 ring-1 ring-purple-400'
                  : 'bg-slate-50/80 border-slate-200 hover:bg-purple-50/40'
              }`}
            >
              <div className="text-[10px] font-semibold text-purple-700 truncate">
                OFFICE
              </div>
              <div className="text-base font-bold text-slate-900 tabular-nums">
                {kpiStats.byClassification['OFFICE'] || 0}
              </div>
            </button>
          </div>
          <div className="mt-2 pt-1.5 text-[11px] text-slate-400">
            Nhấn vào từng nhóm để lọc nhanh
          </div>
        </div>

        {/* Card 3: Checkup Frequency (Thời hạn) */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Chu Kỳ / Thời Hạn Khám (Cột D)
            </span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-600 font-medium">Định kỳ 6 tháng:</span>
              <span className="font-bold text-slate-900 tabular-nums bg-amber-50 text-amber-800 px-2 py-0.5 rounded border border-amber-200">
                {kpiStats.freq6Months} điểm
              </span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-600 font-medium">Định kỳ 12 tháng:</span>
              <span className="font-bold text-slate-900 tabular-nums bg-sky-50 text-sky-800 px-2 py-0.5 rounded border border-sky-200">
                {kpiStats.freq12Months} điểm
              </span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-600 font-medium">6T (Bếp chính) - 12T (Phụ):</span>
              <span className="font-bold text-slate-900 tabular-nums bg-indigo-50 text-indigo-800 px-2 py-0.5 rounded border border-indigo-200">
                {kpiStats.freqMixed} điểm
              </span>
            </div>
          </div>
        </div>

        {/* Card 4: Regional Distribution (Khu vực) */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Phân Bổ Khu Vực (Cột AE)
            </span>
            <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <MapPin className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5 max-h-[76px] overflow-y-auto pr-1">
            {kpiStats.sortedRegions.map(([region, count]) => (
              <button
                key={region}
                type="button"
                onClick={() =>
                  setFilterKhuVuc(filterKhuVuc === region ? 'ALL' : region)
                }
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium border transition cursor-pointer ${
                  filterKhuVuc === region
                    ? 'bg-[#1a73e8] text-white border-[#1a73e8]'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <span>{region}</span>
                <span
                  className={`font-bold tabular-nums px-1 rounded text-[10px] ${
                    filterKhuVuc === region
                      ? 'bg-white/20 text-white'
                      : 'bg-slate-200 text-slate-800'
                  }`}
                >
                  {count}
                </span>
              </button>
            ))}
          </div>
          <div className="mt-2 pt-1.5 text-[11px] text-slate-400">
            {kpiStats.sortedRegions.length} tỉnh/thành phố vận hành
          </div>
        </div>
      </div>

      {/* 2. MULTI-CRITERIA SEARCH & REAL-TIME FILTER BAR */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-12 gap-2.5">
          {/* Global Search */}
          <div className="lg:col-span-3 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm theo Phòng, NCC, Khối, Ban..."
              className="w-full pl-9 pr-8 py-2 text-xs rounded-lg border border-slate-300 focus:border-[#1a73e8] focus:ring-2 focus:ring-blue-500/20 outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Filter by Khối */}
          <div className="lg:col-span-2">
            <select
              value={filterKhoi}
              onChange={(e) => {
                setFilterKhoi(e.target.value);
                setFilterBan('ALL');
              }}
              aria-label="Lọc theo Khối"
              className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-300 bg-white text-slate-700 font-medium focus:border-[#1a73e8] outline-none"
            >
              <option value="ALL">Tất cả Khối</option>
              {availableKhois.map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>
          </div>

          {/* Filter by Ban */}
          <div className="lg:col-span-2">
            <select
              value={filterBan}
              onChange={(e) => setFilterBan(e.target.value)}
              aria-label="Lọc theo Ban"
              className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-300 bg-white text-slate-700 font-medium focus:border-[#1a73e8] outline-none"
            >
              <option value="ALL">Tất cả Ban</option>
              {availableBansForFilter.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>

          {/* Filter by Phân loại */}
          <div className="lg:col-span-1">
            <select
              value={filterPhanLoai}
              onChange={(e) => setFilterPhanLoai(e.target.value)}
              aria-label="Lọc theo Phân loại"
              className="w-full px-2 py-2 text-xs rounded-lg border border-slate-300 bg-white text-slate-700 font-medium focus:border-[#1a73e8] outline-none"
            >
              <option value="ALL">Phân loại</option>
              {availablePhanLoai.map((pl) => (
                <option key={pl} value={pl}>
                  {pl}
                </option>
              ))}
            </select>
          </div>

          {/* Filter by Khu vực */}
          <div className="lg:col-span-1">
            <select
              value={filterKhuVuc}
              onChange={(e) => setFilterKhuVuc(e.target.value)}
              aria-label="Lọc theo Khu vực"
              className="w-full px-2 py-2 text-xs rounded-lg border border-slate-300 bg-white text-slate-700 font-medium focus:border-[#1a73e8] outline-none"
            >
              <option value="ALL">Khu vực</option>
              {availableRegions.map((kv) => (
                <option key={kv} value={kv}>
                  {kv}
                </option>
              ))}
            </select>
          </div>

          {/* Filter by Thời hạn */}
          <div className="lg:col-span-1">
            <select
              value={filterThoiHan}
              onChange={(e) => setFilterThoiHan(e.target.value)}
              aria-label="Lọc theo Thời hạn"
              className="w-full px-2 py-2 text-xs rounded-lg border border-slate-300 bg-white text-slate-700 font-medium focus:border-[#1a73e8] outline-none"
            >
              <option value="ALL">Thời hạn</option>
              {THOI_HAN_OPTIONS.map((th) => (
                <option key={th} value={th}>
                  {th}
                </option>
              ))}
            </select>
          </div>

          {/* Filter by Specific Medical Test Item (21 items) */}
          <div className="lg:col-span-2">
            <select
              value={filterTestItem}
              onChange={(e) =>
                setFilterTestItem(e.target.value as HealthCheckItemKey | 'ALL')
              }
              aria-label="Lọc theo Hạng mục xét nghiệm"
              className="w-full px-2 py-2 text-xs rounded-lg border border-slate-300 bg-white text-slate-700 font-medium focus:border-[#1a73e8] outline-none"
            >
              <option value="ALL">Xét nghiệm (21 mục)</option>
              {HEALTH_CHECK_ITEMS.map((col) => (
                <option key={col.key} value={col.key}>
                  [{col.colLetter}] {col.shortLabel}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Active filter bar & View Mode switcher */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1 font-medium text-slate-500">
              <Filter className="w-3.5 h-3.5 text-[#1a73e8]" />
              Kết quả lọc:{' '}
              <strong className="text-slate-900 tabular-nums">
                {filteredStandards.length}
              </strong>{' '}
              / {standards.length} phòng
            </span>

            {(searchQuery ||
              filterKhoi !== 'ALL' ||
              filterBan !== 'ALL' ||
              filterPhanLoai !== 'ALL' ||
              filterKhuVuc !== 'ALL' ||
              filterThoiHan !== 'ALL' ||
              filterTestItem !== 'ALL') && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setFilterKhoi('ALL');
                  setFilterBan('ALL');
                  setFilterPhanLoai('ALL');
                  setFilterKhuVuc('ALL');
                  setFilterThoiHan('ALL');
                  setFilterTestItem('ALL');
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-rose-50 text-rose-700 hover:bg-rose-100 font-semibold text-[11px] transition cursor-pointer"
              >
                <X className="w-3 h-3" /> Xóa bộ lọc
              </button>
            )}

            {filterTestItem !== 'ALL' && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-blue-50 text-blue-800 border border-blue-200 text-[11px] font-semibold">
                Đang lọc nơi bắt buộc có:{' '}
                {HEALTH_CHECK_ITEMS.find((c) => c.key === filterTestItem)?.label}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-[11px] text-slate-400 mr-1 hidden sm:inline">
              Chế độ xem:
            </span>
            <button
              type="button"
              onClick={() => setViewMode('matrix')}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                viewMode === 'matrix'
                  ? 'bg-[#1a73e8] text-white shadow-2xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <TableIcon className="w-3.5 h-3.5" />
              <span>Bảng Ma Trận (Sheet)</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('cards')}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                viewMode === 'cards'
                  ? 'bg-[#1a73e8] text-white shadow-2xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Thẻ Địa Điểm</span>
            </button>
          </div>
        </div>
      </div>

      {/* 3. DATA VIEW: MATRIX TABLE OR CARD GRID */}
      {loading ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center text-sm text-slate-500">
          Đang đồng bộ dữ liệu từ Sheet &ldquo;Tiêu chuẩn&rdquo;...
        </div>
      ) : filteredStandards.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-10 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 mx-auto flex items-center justify-center">
            <Stethoscope className="w-6 h-6" />
          </div>
          <div className="text-sm font-bold text-slate-800">
            Không tìm thấy Phòng / Địa điểm nào khớp với điều kiện lọc
          </div>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Hãy thử xóa bớt bộ lọc hoặc nhấn nút &ldquo;Thêm Phòng / Điểm Khám&rdquo; để bổ sung tiêu chuẩn mới vào Sheet.
          </p>
        </div>
      ) : viewMode === 'matrix' ? (
        /* SHEET MATRIX TABLE VIEW (Columns B -> AE) */
        <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
          <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
            <div className="flex items-center gap-2">
              <FileSpreadsheet className="w-4 h-4 text-[#1a73e8]" />
              <span className="font-semibold text-slate-800">
                Bảng Ma Trận Tiêu Chuẩn Khám Sức Khỏe (Cấu trúc dòng 3 Sheet &ldquo;Tiêu chuẩn&rdquo;)
              </span>
              <span className="text-[11px] text-slate-500 hidden md:inline">
                &bull; Nhấp vào bất kỳ hàng nào để mở Cửa sổ Đối chiếu Chi tiết &amp; Sao chép gửi Phòng khám
              </span>
            </div>
            <div className="flex items-center gap-3 text-[11px]">
              <span className="inline-flex items-center gap-1">
                <span className="w-4 h-4 rounded bg-teal-600 text-white font-bold inline-flex items-center justify-center text-[10px]">
                  X
                </span>
                Bắt buộc khám
              </span>
              <span className="inline-flex items-center gap-1 text-slate-400">
                <span className="w-4 h-4 rounded border border-slate-200 inline-flex items-center justify-center text-[10px]">
                  -
                </span>
                Không áp dụng
              </span>
            </div>
          </div>

          <div className="overflow-x-auto max-h-[640px]">
            <table className="w-full border-collapse text-left text-xs">
              <thead className="bg-[#1e3c72] text-white sticky top-0 z-20">
                <tr>
                  <th className="py-2.5 px-2.5 font-bold text-center border-r border-blue-800/60 w-12 sticky left-0 bg-[#1e3c72] z-30">
                    STT
                  </th>
                  <th className="py-2.5 px-2.5 font-bold border-r border-blue-800/60 min-w-[130px]">
                    Khối
                  </th>
                  <th className="py-2.5 px-2.5 font-bold border-r border-blue-800/60 min-w-[130px]">
                    Ban
                  </th>
                  <th className="py-2.5 px-3 font-bold border-r border-blue-800/60 min-w-[130px]">
                    Phòng / Điểm
                  </th>
                  <th className="py-2.5 px-2.5 font-bold border-r border-blue-800/60 min-w-[110px]">
                    Thời hạn
                  </th>
                  <th className="py-2.5 px-2.5 font-bold border-r border-blue-800/60 min-w-[105px]">
                    Phân loại
                  </th>
                  <th className="py-2.5 px-2 font-bold text-center border-r border-blue-800/60 min-w-[72px]">
                    Mục đích
                  </th>

                  {/* 21 Medical Examination Columns */}
                  {HEALTH_CHECK_ITEMS.map((col) => (
                    <th
                      key={col.key}
                      title={`${col.label} (${col.description})`}
                      className={`py-2 px-1.5 text-center border-r border-blue-800/50 min-w-[54px] max-w-[68px] ${
                        filterTestItem === col.key ? 'bg-teal-700' : ''
                      }`}
                    >
                      <div className="text-[10px] font-semibold leading-tight line-clamp-2">
                        {col.shortLabel}
                      </div>
                    </th>
                  ))}

                  <th className="py-2.5 px-2 font-bold text-center border-r border-blue-800/60 min-w-[65px] bg-blue-950/50">
                    Tổng X
                  </th>
                  <th className="py-2.5 px-2.5 font-bold border-r border-blue-800/60 min-w-[95px]">
                    Nhà cung cấp
                  </th>
                  <th className="py-2.5 px-3 font-bold border-r border-blue-800/60 min-w-[170px]">
                    Note / Ghi chú
                  </th>
                  <th className="py-2.5 px-2.5 font-bold border-r border-blue-800/60 min-w-[95px]">
                    Khu vực
                  </th>
                  <th className="py-2.5 px-2.5 font-bold text-center min-w-[100px]">
                    Thao tác
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-200">
                {filteredStandards.map((room) => {
                  const org = lookupOrgHierarchyForRoom(room.phong, DEFAULT_ORGANIZATION_HIERARCHY);
                  const kName = room.khoi || org.khoi || '—';
                  const bName = room.ban || org.ban || '—';
                  const mandatoryCount = countMandatoryTests(room);
                  return (
                    <tr
                      key={room.id}
                      onClick={() => handleOpenEditModal(room)}
                      className="hover:bg-blue-50/60 transition cursor-pointer group"
                    >
                      <td className="py-2.5 px-2.5 text-center font-mono font-bold text-slate-500 border-r border-slate-100 sticky left-0 bg-white group-hover:bg-blue-50/90 z-10 tabular-nums">
                        {room.stt}
                      </td>
                      <td className="py-2.5 px-2.5 text-slate-800 font-semibold border-r border-slate-100 whitespace-nowrap">
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[11px] font-bold">
                          {kName}
                        </span>
                      </td>
                      <td className="py-2.5 px-2.5 text-slate-800 font-medium border-r border-slate-100 whitespace-nowrap">
                        <span className="text-slate-700 text-[11px]">
                          {bName}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 font-bold text-slate-900 border-r border-slate-100">
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[#1e3c72] group-hover:underline">
                            {room.phong}
                          </span>
                        </div>
                      </td>
                      <td className="py-2.5 px-2.5 text-slate-700 border-r border-slate-100">
                        <span className="text-[11px] font-medium">{room.thoiHan}</span>
                      </td>
                      <td className="py-2.5 px-2.5 border-r border-slate-100 whitespace-nowrap">
                        {renderPhanLoaiBadge(room.phanLoai)}
                      </td>
                      <td className="py-2.5 px-2 text-center border-r border-slate-100 whitespace-nowrap">
                        <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 font-mono text-[10px] font-bold">
                          {room.mucDichKham}
                        </span>
                      </td>

                      {/* 21 "X" cells */}
                      {HEALTH_CHECK_ITEMS.map((col) => {
                        const checked = Boolean(room.items?.[col.key]);
                        return (
                          <td
                            key={col.key}
                            className={`py-2 px-1 text-center border-r border-slate-100 ${
                              checked
                                ? 'bg-teal-50/50'
                                : ''
                            }`}
                          >
                            {checked ? (
                              <span
                                className="inline-flex items-center justify-center w-5 h-5 rounded bg-teal-600 text-white font-bold text-[11px] shadow-2xs"
                                title={`${room.phong}: Bắt buộc ${col.label}`}
                              >
                                X
                              </span>
                            ) : (
                              <span className="text-slate-300 text-[10px]">·</span>
                            )}
                          </td>
                        );
                      })}

                      <td className="py-2.5 px-2 text-center border-r border-slate-100 bg-slate-50/70 font-bold tabular-nums">
                        <span className="inline-flex items-center justify-center px-2 py-0.5 rounded-full text-[11px] bg-blue-100 text-blue-900">
                          {mandatoryCount}/21
                        </span>
                      </td>
                      <td className="py-2.5 px-2.5 text-slate-700 font-medium border-r border-slate-100 whitespace-nowrap">
                        {room.nhaCungCap || <span className="text-slate-400">—</span>}
                      </td>
                      <td className="py-2.5 px-3 text-slate-600 text-[11px] border-r border-slate-100 max-w-[220px] truncate">
                        {room.ghiChu || <span className="text-slate-300">—</span>}
                      </td>
                      <td className="py-2.5 px-2.5 text-slate-700 font-medium border-r border-slate-100 whitespace-nowrap">
                        {room.khuVuc}
                      </td>

                      {/* Actions */}
                      <td
                        className="py-2 px-2 text-center whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => void handleCopyStandard(room)}
                            className="p-1.5 rounded-lg text-slate-600 hover:text-[#1a73e8] hover:bg-blue-50 transition cursor-pointer"
                            title="Sao chép tiêu chuẩn gửi Phòng khám"
                          >
                            {copiedId === room.id ? (
                              <Check className="w-3.5 h-3.5 text-teal-600" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenEditModal(room)}
                            className="p-1.5 rounded-lg text-slate-600 hover:text-amber-600 hover:bg-amber-50 transition cursor-pointer"
                            title="Chỉnh sửa tiêu chuẩn phòng"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          {isAdmin && (
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(room)}
                              className="p-1.5 rounded-lg text-slate-600 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                              title="Xóa phòng khỏi Sheet"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* CARD GRID VIEW */
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredStandards.map((room) => {
            const mandatoryCols = HEALTH_CHECK_ITEMS.filter(
              (col) => room.items?.[col.key]
            );
            return (
              <div
                key={room.id}
                onClick={() => handleOpenEditModal(room)}
                className="bg-white rounded-xl border border-slate-200 hover:border-[#1a73e8] p-4 shadow-2xs hover:shadow-md transition cursor-pointer flex flex-col justify-between space-y-3"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-mono font-bold text-slate-400">
                          #{room.stt}
                        </span>
                        <h3 className="text-base font-bold text-[#1e3c72]">
                          {room.phong}
                        </h3>
                        {renderPhanLoaiBadge(room.phanLoai)}
                      </div>
                      <div className="flex flex-wrap items-center gap-3 mt-1 text-xs text-slate-600">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-slate-400" />
                          {room.khuVuc}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Hospital className="w-3.5 h-3.5 text-slate-400" />
                          {room.nhaCungCap || 'Chưa chỉ định'}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-slate-400" />
                          {room.thoiHan}
                        </span>
                      </div>
                    </div>

                    <span className="px-2.5 py-1 rounded-lg bg-teal-50 text-teal-800 border border-teal-200 font-bold text-xs tabular-nums shrink-0">
                      {mandatoryCols.length}/21 mục
                    </span>
                  </div>

                  {room.ghiChu && (
                    <div className="text-[11px] bg-amber-50/80 text-amber-900 border border-amber-200/80 rounded-lg px-2.5 py-1.5">
                      <strong>Ghi chú:</strong> {room.ghiChu}
                    </div>
                  )}

                  <div className="pt-1">
                    <div className="text-[11px] font-semibold text-slate-500 mb-1.5">
                      Danh mục đánh dấu &ldquo;X&rdquo;:
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {mandatoryCols.slice(0, 10).map((col) => (
                        <span
                          key={col.key}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[11px] font-medium"
                        >
                          <span className="text-teal-600 font-bold">X</span>
                          {col.shortLabel}
                        </span>
                      ))}
                      {mandatoryCols.length > 10 && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded bg-blue-50 text-blue-700 text-[11px] font-semibold">
                          +{mandatoryCols.length - 10} mục khác
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div
                  className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() => void handleCopyStandard(room)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-[#1a73e8] text-xs font-semibold transition cursor-pointer"
                  >
                    {copiedId === room.id ? (
                      <Check className="w-3.5 h-3.5 text-teal-600" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>Sao chép tiêu chuẩn</span>
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleOpenEditModal(room)}
                      className="p-1.5 rounded-lg text-slate-600 hover:text-amber-600 hover:bg-amber-50 transition cursor-pointer"
                      title="Chỉnh sửa"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(room)}
                        className="p-1.5 rounded-lg text-slate-600 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                        title="Xóa"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
        </div>
      )}

      {/* 4. DETAIL INSPECTION MODAL (SHARED BY TUYỂN DỤNG & ĐỊNH KỲ) */}
      {selectedRoom && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => {
            if (!isDetailEditing) setSelectedRoom(null);
          }}
        >
          <div
            className="bg-white rounded-2xl max-w-4xl w-full shadow-2xl border border-slate-200 overflow-hidden animate-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-[#1e3c72] to-[#1a73e8] text-white px-6 py-4 flex items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2 py-0.5 rounded bg-white/20 text-white font-mono text-xs font-bold">
                    STT #{selectedRoom.stt} (Hàng {selectedRoom.stt + 3})
                  </span>
                  <span className="px-2.5 py-0.5 rounded bg-teal-400 text-slate-950 text-xs font-bold">
                    {isDetailEditing ? detailPhanLoai : selectedRoom.phanLoai}
                  </span>
                  <span className="px-2.5 py-0.5 rounded bg-white/15 text-white text-xs font-medium">
                    Khu vực: {isDetailEditing ? detailKhuVuc : selectedRoom.khuVuc}
                  </span>
                  {isDetailEditing && (
                    <span className="px-2.5 py-0.5 rounded bg-amber-400 text-slate-950 text-xs font-bold animate-pulse">
                      Đang chỉnh sửa tiêu chuẩn
                    </span>
                  )}
                </div>
                <h3 className="text-xl font-bold">
                  Phòng / Địa điểm: {isDetailEditing ? detailPhong : selectedRoom.phong}
                </h3>
              </div>

              <button
                type="button"
                onClick={() => setSelectedRoom(null)}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-5 max-h-[78vh] overflow-y-auto">
              {detailError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{detailError}</span>
                </div>
              )}

              {isDetailEditing ? (
                /* Editable Metadata & Form Inputs */
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Tên Phòng / Địa điểm <span className="text-rose-600">*</span>
                    </label>
                    <input
                      type="text"
                      value={detailPhong}
                      onChange={(e) => {
                        const newP = e.target.value;
                        setDetailPhong(newP);
                        const org = lookupOrgHierarchyForRoom(newP, DEFAULT_ORGANIZATION_HIERARCHY);
                        if (org.khoi) setDetailKhoi(org.khoi);
                        if (org.ban) setDetailBan(org.ban);
                      }}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:border-[#1a73e8] outline-none font-semibold bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Khối</label>
                    <select
                      value={detailKhoi}
                      onChange={(e) => {
                        setDetailKhoi(e.target.value);
                        setDetailBan('');
                      }}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white outline-none font-medium"
                    >
                      <option value="">-- Chọn Khối --</option>
                      {availableKhois.map((k) => (
                        <option key={k} value={k}>{k}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Ban</label>
                    <select
                      value={detailBan}
                      onChange={(e) => setDetailBan(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white outline-none font-medium"
                    >
                      <option value="">-- Chọn Ban --</option>
                      {(DEFAULT_ORGANIZATION_HIERARCHY.find((k) => k.name === detailKhoi)?.bans || []).map((b) => (
                        <option key={b.id} value={b.name}>{b.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Phân loại</label>
                    <select
                      value={detailPhanLoai}
                      onChange={(e) => setDetailPhanLoai(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white outline-none font-medium"
                    >
                      {PHAN_LOAI_OPTIONS.map((pl) => (
                        <option key={pl} value={pl}>{pl}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Khu vực</label>
                    <input
                      type="text"
                      list="khu-vuc-list-detail"
                      value={detailKhuVuc}
                      onChange={(e) => setDetailKhuVuc(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white outline-none"
                    />
                    <datalist id="khu-vuc-list-detail">
                      {availableRegions.map((kv) => (
                        <option key={kv} value={kv} />
                      ))}
                    </datalist>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Thời hạn khám</label>
                    <input
                      type="text"
                      list="thoi-han-list-detail"
                      value={detailThoiHan}
                      onChange={(e) => setDetailThoiHan(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white outline-none"
                    />
                    <datalist id="thoi-han-list-detail">
                      {THOI_HAN_OPTIONS.map((th) => (
                        <option key={th} value={th} />
                      ))}
                    </datalist>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Mục đích khám</label>
                    <input
                      type="text"
                      list="muc-dich-list-detail"
                      value={detailMucDich}
                      onChange={(e) => setDetailMucDich(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white outline-none"
                    />
                    <datalist id="muc-dich-list-detail">
                      {MUC_DICH_OPTIONS.map((md) => (
                        <option key={md} value={md} />
                      ))}
                    </datalist>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Nhà cung cấp</label>
                    <input
                      type="text"
                      list="ncc-list-detail"
                      value={detailNhaCungCap}
                      onChange={(e) => setDetailNhaCungCap(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white outline-none"
                    />
                    <datalist id="ncc-list-detail">
                      {NHA_CUNG_CAP_SUGGESTIONS.map((ncc) => (
                        <option key={ncc} value={ncc} />
                      ))}
                    </datalist>
                  </div>
                  <div className="sm:col-span-2 lg:col-span-3">
                    <label className="block text-xs font-bold text-slate-700 mb-1">Ghi chú</label>
                    <input
                      type="text"
                      value={detailGhiChu}
                      onChange={(e) => setDetailGhiChu(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white outline-none"
                    />
                  </div>
                </div>
              ) : (
                /* Metadata Summary Grid (Read-only) */
                <div className="grid grid-cols-2 sm:grid-cols-6 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs">
                  <div>
                    <div className="text-slate-400 font-medium">Khối</div>
                    <div className="font-bold text-slate-900 mt-0.5">
                      {selectedRoom.khoi || lookupOrgHierarchyForRoom(selectedRoom.phong, DEFAULT_ORGANIZATION_HIERARCHY).khoi || '—'}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-400 font-medium">Ban</div>
                    <div className="font-bold text-slate-900 mt-0.5">
                      {selectedRoom.ban || lookupOrgHierarchyForRoom(selectedRoom.phong, DEFAULT_ORGANIZATION_HIERARCHY).ban || '—'}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-400 font-medium">Thời hạn (Cột D)</div>
                    <div className="font-bold text-slate-900 mt-0.5">
                      {selectedRoom.thoiHan}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-400 font-medium">Mục đích (Cột F)</div>
                    <div className="font-bold text-slate-900 mt-0.5">
                      {detailScope === 'recruitment' ? getRecruitmentMucDichKham(selectedRoom) : selectedRoom.mucDichKham}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-400 font-medium">Nhà cung cấp (Cột AC)</div>
                    <div className="font-bold text-[#1a73e8] mt-0.5">
                      {selectedRoom.nhaCungCap || 'Chưa chỉ định'}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-400 font-medium">Tổng bắt buộc</div>
                    <div className="font-bold text-teal-700 mt-0.5 tabular-nums">
                      {countMandatoryTests(selectedRoom)} / 21 mục (&ldquo;X&rdquo;)
                    </div>
                  </div>
                </div>
              )}

              {!isDetailEditing &&
                (detailScope === 'recruitment' ? getRecruitmentGhiChu(selectedRoom) : selectedRoom.ghiChu) && (
                <div className="rounded-xl bg-amber-50 border border-amber-200 p-3.5 flex items-start gap-2.5 text-xs text-amber-950">
                  <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <strong>Note / Ghi chú đặc biệt ({detailScope === 'recruitment' ? 'KSK Tuyển dụng' : 'KSK Định kỳ'}):</strong>{' '}
                    {detailScope === 'recruitment' ? getRecruitmentGhiChu(selectedRoom) : selectedRoom.ghiChu}
                  </div>
                </div>
              )}

              {/* Checklist of 21 Clinical & Laboratory Items */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold text-slate-900">
                    {isDetailEditing
                      ? `Chỉnh Sửa Danh Mục Khám — ${detailScope === 'recruitment' ? 'KSK Tuyển Dụng (độc lập)' : 'KSK Định Kỳ (độc lập)'}`
                      : `Chi Tiết Danh Mục Khám — ${detailScope === 'recruitment' ? 'KSK Tuyển Dụng' : 'KSK Định Kỳ'}`}
                  </h4>
                  <span className="text-xs text-slate-500">
                    {isDetailEditing ? (
                      <strong className="text-teal-700 bg-teal-50 px-2 py-0.5 rounded border border-teal-200">
                        Đã chọn: {HEALTH_CHECK_ITEMS.filter((c) => Boolean(detailItems[c.key])).length} / 21 mục
                      </strong>
                    ) : (
                      `Các mục đánh dấu X là bắt buộc đối với nhân sự tại ${selectedRoom.phong}`
                    )}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {Object.entries(groupedHealthColumns).map(([groupKey, cols]) => (
                    <div
                      key={groupKey}
                      className="rounded-xl border border-slate-200 p-3.5 bg-white space-y-2"
                    >
                      <div className="text-xs font-bold text-[#1e3c72] border-b border-slate-100 pb-1.5">
                        {HEALTH_CHECK_GROUP_LABELS[
                          groupKey as HealthCheckColumnDef['group']
                        ] || groupKey}
                      </div>
                      <div className="space-y-1.5">
                        {cols.map((col) => {
                          const activeReadItems =
                            detailScope === 'recruitment'
                              ? getRecruitmentItems(selectedRoom)
                              : selectedRoom.items;
                          const isMandatory = isDetailEditing
                            ? Boolean(detailItems[col.key])
                            : Boolean(activeReadItems?.[col.key]);
                          return isDetailEditing ? (
                            <label
                              key={col.key}
                              className={`flex items-start gap-2 p-2 rounded-lg text-xs cursor-pointer transition select-none ${
                                isMandatory
                                  ? 'bg-teal-50 border border-teal-300 text-slate-900'
                                  : 'bg-slate-50/80 border border-slate-200 text-slate-600 hover:bg-slate-100'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={isMandatory}
                                onChange={(e) =>
                                  setDetailItems((prev) => ({
                                    ...prev,
                                    [col.key]: e.target.checked,
                                  }))
                                }
                                className="mt-0.5 h-3.5 w-3.5 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                              />
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center justify-between gap-1">
                                  <span className="font-semibold">{col.label}</span>
                                  <span className="font-mono text-[10px] px-1 py-0.2 rounded bg-white border border-slate-200 text-slate-600 shrink-0">
                                    Cột {col.colLetter}
                                  </span>
                                </div>
                              </div>
                            </label>
                          ) : (
                            <div
                              key={col.key}
                              className={`flex items-start gap-2 p-2 rounded-lg text-xs transition ${
                                isMandatory
                                  ? 'bg-teal-50/90 border border-teal-200 text-teal-950'
                                  : 'bg-slate-50/60 text-slate-400'
                              }`}
                            >
                              <span
                                className={`w-5 h-5 rounded flex items-center justify-center font-bold text-[11px] shrink-0 mt-0.5 ${
                                  isMandatory
                                    ? 'bg-teal-600 text-white'
                                    : 'bg-slate-200 text-slate-400'
                                }`}
                              >
                                {isMandatory ? 'X' : '—'}
                              </span>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <span className="font-mono text-[10px] px-1.5 py-0.2 rounded bg-white border border-slate-200 text-slate-600">
                                    Cột {col.colLetter}
                                  </span>
                                  <span
                                    className={`font-semibold ${
                                      isMandatory ? 'text-slate-900' : 'text-slate-400'
                                    }`}
                                  >
                                    {col.label}
                                  </span>
                                </div>
                                <p className="text-[11px] text-slate-500 mt-0.5">
                                  {col.description}
                                </p>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                {!isDetailEditing ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleCopyStandard(selectedRoom)}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#1a73e8] hover:bg-blue-700 text-white text-xs font-bold shadow-xs transition cursor-pointer"
                    >
                      <Copy className="w-4 h-4" />
                      <span>Sao chép Tiêu chuẩn gửi Phòng khám</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setIsDetailEditing(true)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold transition cursor-pointer"
                    >
                      <Edit3 className="w-4 h-4 text-amber-600" />
                      <span>Chỉnh sửa tiêu chuẩn</span>
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setIsDetailEditing(false)}
                    className="px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold cursor-pointer"
                  >
                    Hủy chỉnh sửa
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                {isDetailEditing ? (
                  <button
                    type="button"
                    onClick={() => void handleSaveDetailRoom()}
                    disabled={isSubmitting}
                    className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold shadow-sm transition cursor-pointer disabled:opacity-50"
                  >
                    <Check className="w-4 h-4" />
                    <span>{isSubmitting ? 'Đang lưu...' : 'Lưu Thay Đổi Tiêu Chuẩn'}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setSelectedRoom(null)}
                    className="px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold cursor-pointer"
                  >
                    Đóng
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 5. ADD / EDIT ROOM MODAL (FULL CRUD SUPPORT) */}
      {isFormOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setIsFormOpen(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-4xl w-full shadow-2xl border border-slate-200 overflow-hidden animate-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-gradient-to-r from-[#1e3c72] to-[#1a73e8] text-white px-6 py-4 flex items-center justify-between">
              <div>
                <h3 className="text-base sm:text-lg font-bold">
                  {editingRoom
                    ? `Chỉnh Sửa Tiêu Chuẩn Khám: ${editingRoom.phong} (STT #${editingRoom.stt})`
                    : 'Thêm Phòng / Địa Điểm Khám Mới Vào Sheet "Tiêu chuẩn"'}
                </h3>
                <p className="text-xs text-blue-100">
                  Tích chọn các hạng mục bắt buộc khám để hệ thống tự động điền dấu &ldquo;X&rdquo; vào cột tương ứng (Cột G &rarr; AA).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveRoom} className="p-6 space-y-5 max-h-[80vh] overflow-y-auto">
              {formError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              {/* Metadata Inputs */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Tên Phòng / Địa điểm (Cột C) <span className="text-rose-600">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formPhong}
                    onChange={(e) => {
                      const newP = e.target.value;
                      setFormPhong(newP);
                      const org = lookupOrgHierarchyForRoom(newP, DEFAULT_ORGANIZATION_HIERARCHY);
                      if (org.khoi) setFormKhoi(org.khoi);
                      if (org.ban) setFormBan(org.ban);
                    }}
                    placeholder="VD: SEV1, TCE, OFFICE, REGENT2..."
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:border-[#1a73e8] outline-none font-semibold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Khối</label>
                  <select
                    value={formKhoi}
                    onChange={(e) => {
                      setFormKhoi(e.target.value);
                      setFormBan('');
                    }}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:border-[#1a73e8] outline-none font-medium"
                  >
                    <option value="">-- Chọn Khối --</option>
                    {availableKhois.map((k) => (
                      <option key={k} value={k}>{k}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Ban</label>
                  <select
                    value={formBan}
                    onChange={(e) => setFormBan(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:border-[#1a73e8] outline-none font-medium"
                  >
                    <option value="">-- Chọn Ban --</option>
                    {(DEFAULT_ORGANIZATION_HIERARCHY.find((k) => k.name === formKhoi)?.bans || []).map((b) => (
                      <option key={b.id} value={b.name}>{b.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Phân loại (Cột E)
                  </label>
                  <select
                    value={formPhanLoai}
                    onChange={(e) => setFormPhanLoai(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:border-[#1a73e8] outline-none font-medium"
                  >
                    {PHAN_LOAI_OPTIONS.map((pl) => (
                      <option key={pl} value={pl}>
                        {pl}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Khu vực / Tỉnh thành (Cột AE)
                  </label>
                  <input
                    type="text"
                    list="khu-vuc-list"
                    value={formKhuVuc}
                    onChange={(e) => setFormKhuVuc(e.target.value)}
                    placeholder="VD: Bắc Ninh, Thái Nguyên, Hà Nội..."
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:border-[#1a73e8] outline-none"
                  />
                  <datalist id="khu-vuc-list">
                    {availableRegions.map((kv) => (
                      <option key={kv} value={kv} />
                    ))}
                  </datalist>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Thời hạn khám (Cột D)
                  </label>
                  <input
                    type="text"
                    list="thoi-han-list"
                    value={formThoiHan}
                    onChange={(e) => setFormThoiHan(e.target.value)}
                    placeholder="VD: 6 tháng, 12 tháng..."
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:border-[#1a73e8] outline-none"
                  />
                  <datalist id="thoi-han-list">
                    {THOI_HAN_OPTIONS.map((th) => (
                      <option key={th} value={th} />
                    ))}
                  </datalist>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Mục đích khám (Cột F)
                  </label>
                  <input
                    type="text"
                    list="muc-dich-list"
                    value={formMucDich}
                    onChange={(e) => setFormMucDich(e.target.value)}
                    placeholder="VD: ĐK, ĐK VP, ĐK 4C, ĐK & GPLĐ..."
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:border-[#1a73e8] outline-none"
                  />
                  <datalist id="muc-dich-list">
                    {MUC_DICH_OPTIONS.map((md) => (
                      <option key={md} value={md} />
                    ))}
                  </datalist>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Nhà cung cấp / Bệnh viện (Cột AC)
                  </label>
                  <input
                    type="text"
                    list="ncc-list"
                    value={formNhaCungCap}
                    onChange={(e) => setFormNhaCungCap(e.target.value)}
                    placeholder="VD: Hữu Phúc, Âu Cơ, Huệ Linh, Đông Âu..."
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:border-[#1a73e8] outline-none"
                  />
                  <datalist id="ncc-list">
                    {NHA_CUNG_CAP_SUGGESTIONS.map((ncc) => (
                      <option key={ncc} value={ncc} />
                    ))}
                  </datalist>
                </div>

                <div className="sm:col-span-2 lg:col-span-3">
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Note / Ghi chú đặc biệt (Cột AD)
                  </label>
                  <input
                    type="text"
                    value={formGhiChu}
                    onChange={(e) => setFormGhiChu(e.target.value)}
                    placeholder="VD: XN nuôi cấy phân; Bỏ VGB, HIV từ 10/7/2023..."
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:border-[#1a73e8] outline-none"
                  />
                </div>
              </div>

              {/* Preset Templates Bar */}
              <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-700 inline-flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-[#1a73e8]" />
                    Áp dụng nhanh Mẫu tiêu chuẩn (Preset):
                  </span>
                  <div className="flex items-center gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() =>
                        setFormItems(
                          createHealthItemsMap(HEALTH_CHECK_ITEMS.map((c) => c.key))
                        )
                      }
                      className="text-blue-600 hover:underline font-semibold cursor-pointer"
                    >
                      Chọn tất cả (21/21)
                    </button>
                    <span className="text-slate-300">|</span>
                    <button
                      type="button"
                      onClick={() => setFormItems(createHealthItemsMap([]))}
                      className="text-rose-600 hover:underline font-semibold cursor-pointer"
                    >
                      Bỏ chọn hết
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  {Object.entries(HEALTH_PRESET_TEMPLATES).map(([key, tpl]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setFormItems(createHealthItemsMap(tpl.keys))}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-blue-50 hover:border-blue-400 text-xs font-medium text-slate-700 transition cursor-pointer"
                      title={tpl.description}
                    >
                      {tpl.name}
                    </button>
                  ))}
                </div>
              </div>

              {/* 21 Medical Check Items Multi-Checkbox Grid */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-800">
                    Danh Mục 21 Xét Nghiệm &amp; Khám Lâm Sàng (Tích chọn = Ghi &ldquo;X&rdquo; vào Cột G &rarr; AA)
                  </label>
                  <span className="text-xs font-bold text-teal-700 bg-teal-50 px-2.5 py-0.5 rounded-full border border-teal-200 tabular-nums">
                    Đã chọn:{' '}
                    {
                      HEALTH_CHECK_ITEMS.filter((c) => Boolean(formItems[c.key]))
                        .length
                    }{' '}
                    / 21 mục
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {HEALTH_CHECK_ITEMS.map((col, idx) => {
                    const checked = Boolean(formItems[col.key]);
                    return (
                      <label
                        key={col.key}
                        className={`flex items-start gap-2.5 p-2.5 rounded-xl border text-xs cursor-pointer transition select-none ${
                          checked
                            ? 'bg-teal-50/90 border-teal-400 text-slate-900 shadow-2xs'
                            : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) =>
                            setFormItems((prev) => ({
                              ...prev,
                              [col.key]: e.target.checked,
                            }))
                          }
                          className="mt-0.5 h-4 w-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-bold leading-snug">
                              {idx + 1}. {col.shortLabel}
                            </span>
                            <span className="font-mono text-[10px] px-1.5 py-0.2 rounded bg-slate-100 text-slate-600 shrink-0">
                              Cột {col.colLetter}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-500 truncate mt-0.5">
                            {col.label}
                          </div>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsFormOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold cursor-pointer"
                >
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[#1a73e8] hover:bg-blue-700 text-white text-xs font-bold shadow-sm transition cursor-pointer disabled:opacity-50"
                >
                  <Check className="w-4 h-4" />
                  <span>
                    {isSubmitting
                      ? 'Đang ghi vào Sheet...'
                      : editingRoom
                      ? 'Lưu Cập Nhật Tiêu Chuẩn'
                      : 'Ghi Phòng Mới Vào Sheet "Tiêu chuẩn"'}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION DIALOG */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setDeleteTarget(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4 animate-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h4 className="text-base font-bold text-slate-900">
                  Bạn chắc chắn muốn xóa không?
                </h4>
                <p className="text-xs text-slate-600">
                  Hành động này sẽ xóa tiêu chuẩn khám sức khỏe của phòng{' '}
                  <strong className="text-slate-900">{deleteTarget.phong}</strong> (STT #
                  {deleteTarget.stt}, khu vực {deleteTarget.khuVuc}) khỏi Sheet &ldquo;Tiêu chuẩn&rdquo;.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold cursor-pointer"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmDelete()}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-xs cursor-pointer"
              >
                Đồng ý xóa
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 6. GOOGLE APPS SCRIPT DELIVERABLE MODAL (Code.gs & Deployment Guide) */}
      {isGasModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setIsGasModalOpen(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-4xl w-full shadow-2xl border border-slate-200 overflow-hidden animate-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Code2 className="w-5 h-5 text-teal-400" />
                <div>
                  <h3 className="text-base font-bold">
                    Bộ Mã Nguồn Google Apps Script Kết Nối Trực Tiếp Sheet &ldquo;Tiêu chuẩn&rdquo;
                  </h3>
                  <p className="text-xs text-slate-300">
                    Đọc/Ghi từ Hàng 3 (Header) và Hàng 4+ (Dữ liệu), Cột B (STT) đến Cột AE (Khu vực).
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsGasModalOpen(false)}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="px-6 pt-3 bg-slate-100 border-b border-slate-200 flex items-center justify-between">
              <div className="flex space-x-2">
                <button
                  type="button"
                  onClick={() => setGasTab('code_gs')}
                  className={`px-3.5 py-2 text-xs font-bold rounded-t-lg border-b-2 transition cursor-pointer ${
                    gasTab === 'code_gs'
                      ? 'bg-white text-[#1a73e8] border-[#1a73e8]'
                      : 'text-slate-600 border-transparent hover:text-slate-900'
                  }`}
                >
                  1. File Code.gs (Backend Google Sheet)
                </button>
                <button
                  type="button"
                  onClick={() => setGasTab('guide')}
                  className={`px-3.5 py-2 text-xs font-bold rounded-t-lg border-b-2 transition cursor-pointer ${
                    gasTab === 'guide'
                      ? 'bg-white text-[#1a73e8] border-[#1a73e8]'
                      : 'text-slate-600 border-transparent hover:text-slate-900'
                  }`}
                >
                  2. Hướng dẫn triển khai (Deployment Guide)
                </button>
              </div>

              {gasTab === 'code_gs' && (
                <button
                  type="button"
                  onClick={async () => {
                    await navigator.clipboard.writeText(HEALTH_STANDARD_GAS_CODE_GS);
                    showToast('success', 'Đã sao chép toàn bộ mã Code.gs vào bộ nhớ tạm!');
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1a73e8] text-white text-xs font-bold cursor-pointer mb-1.5"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Sao chép Code.gs</span>
                </button>
              )}
            </div>

            <div className="p-6 max-h-[70vh] overflow-y-auto text-xs">
              {gasTab === 'code_gs' ? (
                <pre className="bg-slate-950 text-slate-100 p-4 rounded-xl font-mono text-[11px] leading-relaxed overflow-x-auto">
                  {HEALTH_STANDARD_GAS_CODE_GS}
                </pre>
              ) : (
                <div className="space-y-4 text-slate-700 leading-relaxed">
                  <div className="p-4 rounded-xl bg-blue-50 border border-blue-200 text-blue-950">
                    <h4 className="font-bold text-sm mb-1">
                      Quy trình tích hợp lên Google Sheets thực tế của công ty
                    </h4>
                    <p className="text-xs">
                      Bạn có thể sử dụng trực tiếp giao diện này ngay trên Web App, hoặc gắn mã <code>Code.gs</code> vào file Google Sheet có tab <strong>&ldquo;Tiêu chuẩn&rdquo;</strong> để đồng bộ hai chiều.
                    </p>
                  </div>

                  <ol className="list-decimal list-inside space-y-2.5 font-medium">
                    <li>
                      Mở file Google Sheets chứa tab <strong>Tiêu chuẩn</strong> (Dòng 3 là tiêu đề cột từ Cột B đến Cột AE, dữ liệu từ Dòng 4).
                    </li>
                    <li>
                      Trên thanh menu Google Sheets, chọn <strong>Tiện ích mở rộng (Extensions) &rarr; Apps Script</strong>.
                    </li>
                    <li>
                      Xóa mã mặc định trong file <code>Code.gs</code> và dán toàn bộ nội dung <strong>Code.gs</strong> ở tab bên cạnh vào, sau đó nhấn <strong>Lưu (Ctrl+S)</strong>.
                    </li>
                    <li>
                      Nhấn nút <strong>Triển khai (Deploy) &rarr; Tùy chọn triển khai mới (New deployment)</strong>.
                    </li>
                    <li>
                      Chọn loại: <strong>Ứng dụng web (Web App)</strong>:
                      <ul className="list-disc list-inside ml-5 mt-1 text-slate-600 font-normal space-y-1">
                        <li>Thực thi dưới dạng (Execute as): <strong>Tôi (Me)</strong></li>
                        <li>Ai có quyền truy cập (Who has access): <strong>Bất kỳ ai trong tổ chức / Bất kỳ ai (Anyone)</strong></li>
                      </ul>
                    </li>
                    <li>
                      Nhấn <strong>Triển khai (Deploy)</strong>, cấp quyền truy cập Google Sheets và sử dụng đường dẫn Web App URL.
                    </li>
                  </ol>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Provider Modal */}
      {isProviderModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto" onClick={() => setIsProviderModalOpen(false)}>
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 space-y-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-blue-50 text-[#1a73e8] flex items-center justify-center">
                  <Hospital className="w-4 h-4" />
                </div>
                <h3 className="text-base font-bold text-slate-900">{editingProvider ? 'Cập Nhật Nhà Cung Cấp' : 'Thêm Nhà Cung Cấp Mới'}</h3>
              </div>
              <button type="button" onClick={() => setIsProviderModalOpen(false)} className="p-1 rounded hover:bg-slate-100 text-slate-500 cursor-pointer"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleSaveProvider} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-1">
                  <label className="block font-bold text-slate-700 mb-1">Tên viết tắt *</label>
                  <input
                    type="text"
                    required
                    value={provTenVietTat}
                    onChange={(e) => setProvTenVietTat(e.target.value)}
                    placeholder="VD: Hữu Phúc"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none font-bold text-[#1a73e8]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-700 mb-1">TÊN NCC (Tên pháp nhân / Đầy đủ) *</label>
                  <input
                    type="text"
                    required
                    value={provTen}
                    onChange={(e) => setProvTen(e.target.value)}
                    placeholder="VD: CÔNG TY TNHH Y DƯỢC HỮU PHÚC - PKĐK HỮU PHÚC"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none font-semibold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Khu vực</label>
                  <input
                    type="text"
                    value={provKhuVuc}
                    onChange={(e) => setProvKhuVuc(e.target.value)}
                    placeholder="VD: Tam Đa- Bắc Ninh"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Thời gian thanh toán</label>
                  <input
                    type="text"
                    value={provThoiGianThanhToan}
                    onChange={(e) => setProvThoiGianThanhToan(e.target.value)}
                    placeholder="VD: Hàng tháng hoặc Theo quý 3 tháng/lần"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none font-medium"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Thời hạn HĐ (Ngày bắt đầu)</label>
                  <DateInputDDMMYYYY
                    value={provNgayBatDauHD}
                    onChange={setProvNgayBatDauHD}
                    className="px-3 py-2 border border-slate-300 rounded-lg outline-none font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Thời hạn HĐ (Ngày kết thúc)</label>
                  <DateInputDDMMYYYY
                    value={provNgayKetThucHD}
                    onChange={setProvNgayKetThucHD}
                    className="px-3 py-2 border border-slate-300 rounded-lg outline-none font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Tên người phụ trách</label>
                  <input
                    type="text"
                    value={provNguoiPhuTrach}
                    onChange={(e) => setProvNguoiPhuTrach(e.target.value)}
                    placeholder="VD: Ms Nguyên"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none font-medium"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Số điện thoại người phụ trách</label>
                  <input
                    type="text"
                    value={provSoDienThoai}
                    onChange={(e) => setProvSoDienThoai(e.target.value)}
                    placeholder="VD: 0336.172.192"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Email liên hệ / nhận hồ sơ</label>
                <input
                  type="text"
                  value={provEmail}
                  onChange={(e) => setProvEmail(e.target.value)}
                  placeholder="VD: suckhoe6666@gmail.com"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Ghi chú</label>
                <textarea
                  rows={2}
                  value={provGhiChu}
                  onChange={(e) => setProvGhiChu(e.target.value)}
                  placeholder="VD: Lịch thanh toán có thể thay đổi theo số lượng khám hàng tháng..."
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsProviderModalOpen(false)}
                  className="px-4 py-2 border border-slate-300 rounded-xl bg-white hover:bg-slate-100 font-semibold text-slate-700 cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#1a73e8] hover:bg-blue-700 text-white font-bold rounded-xl shadow-xs cursor-pointer"
                >
                  {editingProvider ? 'Cập Nhật Thay Đổi' : 'Thêm Nhà Cung Cấp'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Recruitment Registration Modal */}
      {isRegModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto" onClick={() => setIsRegModalOpen(false)}>
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 space-y-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-base font-bold text-slate-900">{editingReg ? 'Cập Nhật Đăng Ký Khám Tuyển Dụng' : 'Đăng Ký Khám Sức Khỏe Cho Ứng Viên'}</h3>
              <button type="button" onClick={() => setIsRegModalOpen(false)} className="p-1 rounded hover:bg-slate-100 text-slate-500 cursor-pointer"><X className="w-5 h-5" /></button>
            </div>

            {/* CCCD OCR Upload Dropzone */}
            <div className="bg-blue-50/70 border border-blue-200 rounded-xl p-3 flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#1a73e8] text-white flex items-center justify-center shrink-0">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs font-bold text-blue-950">Đăng ký tự động qua CCCD (AI OCR)</div>
                  <div className="text-[11px] text-blue-700">Tải lên ảnh CCCD mặt trước/mặt sau để hệ thống tự động điền họ tên, ngày sinh, số CCCD.</div>
                </div>
              </div>
              <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1a73e8] hover:bg-blue-700 text-white text-xs font-bold shadow-xs cursor-pointer shrink-0 transition">
                <FileText className="w-4 h-4" />
                <span>{isOcrScanning ? 'Đang quét OCR...' : 'Chọn ảnh CCCD'}</span>
                <input type="file" accept="image/*" multiple onChange={handleCccdUpload} className="hidden" disabled={isOcrScanning} />
              </label>
            </div>

            <form onSubmit={handleSaveReg} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Họ và tên ứng viên *</label>
                  <input type="text" required value={regHoVaTen} onChange={(e) => setRegHoVaTen(e.target.value)} placeholder="VD: Nguyễn Văn An" className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none font-semibold" />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Số CCCD</label>
                  <input type="text" value={regCCCD} onChange={(e) => setRegCCCD(e.target.value)} placeholder="VD: 001098002345" className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none font-mono" />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Ngày sinh</label>
                  <DateInputDDMMYYYY value={regNgaySinh} onChange={setRegNgaySinh} outputFormat="dmy" className="px-3 py-2 border border-slate-300 rounded-lg outline-none font-mono" />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Ngày cấp CCCD (dd/mm/yyyy)</label>
                  <input type="text" value={regNgayCap} onChange={(e) => setRegNgayCap(e.target.value)} placeholder="dd/mm/yyyy" className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none font-mono" />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Ngày hết hạn CCCD</label>
                  <input type="text" value={regNgayHetHanCCCD} onChange={(e) => setRegNgayHetHanCCCD(e.target.value)} placeholder="dd/mm/yyyy hoặc Không thời hạn" className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none font-mono" />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-700 mb-1">Quê quán (theo mặt trước CCCD)</label>
                  <input type="text" value={regNguyenQuan} onChange={(e) => setRegNguyenQuan(e.target.value)} placeholder="Xã/Phường, Huyện/Quận, Tỉnh/TP..." className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none" />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Giới tính</label>
                  <select value={regGioiTinh} onChange={(e) => setRegGioiTinh(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none bg-white">
                    <option value="Nam">Nam</option>
                    <option value="Nữ">Nữ</option>
                  </select>
                </div>
              </div>

              {/* Cascading Org Hierarchy (Khối > Ban > Phòng) */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Khối</label>
                  <select value={regKhoi} onChange={(e) => handleRegKhoiChange(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none bg-white font-medium">
                    {DEFAULT_ORGANIZATION_HIERARCHY.map((k) => (
                      <option key={k.id} value={k.name}>{k.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Ban</label>
                  <select value={regBan} onChange={(e) => handleRegBanChange(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none bg-white font-medium">
                    {DEFAULT_ORGANIZATION_HIERARCHY.find(k => k.name === regKhoi)?.bans.map((b) => (
                      <option key={b.id} value={b.name}>{b.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Phòng</label>
                  <OrgRoomAutocomplete
                    value={regPhong}
                    options={allPhongs}
                    placeholder="Gõ tên bếp / phòng..."
                    onChangeText={(nextPhong) => {
                      const exact = allPhongs.find(
                        (p) => p.phong.toLowerCase() === nextPhong.trim().toLowerCase()
                      );
                      if (exact) {
                        setRegKhoi(exact.khoi);
                        setRegBan(exact.ban);
                        handleRegPhongChange(exact.phong);
                      } else {
                        setRegPhong(nextPhong);
                      }
                    }}
                    onSelectOption={(matched) => {
                      setRegKhoi(matched.khoi);
                      setRegBan(matched.ban);
                      handleRegPhongChange(matched.phong);
                    }}
                    className="px-3 py-2 border border-slate-300 rounded-lg outline-none bg-white font-medium"
                  />
                </div>
              </div>

              {/* Job Position Hierarchy (Công việc -> Chức vụ) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Công việc</label>
                  <select value={regCongViec} onChange={(e) => handleRegCongViecChange(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none bg-white font-medium">
                    {DEFAULT_JOB_POSITIONS.map((j) => (
                      <option key={j.id} value={j.name}>{j.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Chức vụ</label>
                  <select value={regChucVu} onChange={(e) => setRegChucVu(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none bg-white font-medium">
                    {DEFAULT_JOB_POSITIONS.find(j => j.name === regCongViec)?.chucVus.map((cv) => (
                      <option key={cv} value={cv}>{cv}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Phòng khám dự kiến (AI Lookup theo Phòng)</label>
                  <input type="text" value={regNhaCungCap} readOnly className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-slate-100 font-bold text-teal-800" />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Ngày khám (Dự kiến)</label>
                  <DateInputDDMMYYYY value={regNgayHenKham} onChange={setRegNgayHenKham} className="px-3 py-2 border border-slate-300 rounded-lg outline-none font-mono" />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Nhân viên tuyển dụng phụ trách (Người đăng ký)</label>
                  <input type="text" value={regNguoiDangKy} onChange={(e) => setRegNguoiDangKy(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-slate-50 font-medium" />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Ghi chú</label>
                  <input type="text" value={regGhiChu} onChange={(e) => setRegGhiChu(e.target.value)} placeholder="VD: Đợt tuyển tháng 11..." className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none" />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                <button type="button" onClick={() => setIsRegModalOpen(false)} className="px-4 py-2 border border-slate-300 rounded-xl bg-white hover:bg-slate-100 font-semibold text-slate-700 cursor-pointer">Hủy</button>
                <button type="submit" className="px-5 py-2 bg-[#1a73e8] hover:bg-blue-700 text-white font-bold rounded-xl shadow-xs cursor-pointer">Xác Nhận Đăng Ký</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Recruitment Standard Modal */}
      {isRecStdModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto" onClick={() => setIsRecStdModalOpen(false)}>
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-base font-bold text-slate-900">{editingRecStd ? 'Cập Nhật Tiêu Chuẩn Tuyển Dụng' : 'Thêm Nhóm Tiêu Chuẩn Tuyển Dụng'}</h3>
              <button type="button" onClick={() => setIsRecStdModalOpen(false)} className="p-1 rounded hover:bg-slate-100 text-slate-500 cursor-pointer"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleSaveRecStd} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Nhóm đối tượng / Vị trí *</label>
                <input type="text" required value={recStdDoiTuong} onChange={(e) => setRecStdDoiTuong(e.target.value)} placeholder="VD: Công nhân sản xuất / Nhân viên bếp..." className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none font-semibold" />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Danh mục khám bắt buộc (mỗi dòng 1 mục)</label>
                <textarea rows={5} value={recStdBatBuocText} onChange={(e) => setRecStdBatBuocText(e.target.value)} placeholder="Khám lâm sàng tổng quát&#10;Xét nghiệm máu&#10;Xét nghiệm nước tiểu" className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none font-mono text-xs" />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Lưu ý đặc biệt / Quy định</label>
                <input type="text" value={recStdLuuY} onChange={(e) => setRecStdLuuY(e.target.value)} placeholder="VD: Theo thông tư 14/2013/TT-BYT..." className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none" />
              </div>
              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                <button type="button" onClick={() => setIsRecStdModalOpen(false)} className="px-4 py-2 border border-slate-300 rounded-xl bg-white hover:bg-slate-100 font-semibold text-slate-700 cursor-pointer">Hủy</button>
                <button type="submit" className="px-5 py-2 bg-[#1a73e8] hover:bg-blue-700 text-white font-bold rounded-xl shadow-xs cursor-pointer">Lưu Tiêu Chuẩn</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {duplicateWarningModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4 animate-in zoom-in-95 duration-150">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                <ShieldAlert className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">Cảnh Báo Trùng Lặp CCCD</h3>
                <p className="text-xs text-slate-500">Phát hiện hồ sơ trùng thông tin định danh.</p>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 text-xs font-semibold">
              &ldquo;{duplicateWarningModal.message}&rdquo;
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setDuplicateWarningModal(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold cursor-pointer transition"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={() => duplicateWarningModal.onContinue()}
                className="px-5 py-2 rounded-xl bg-[#1a73e8] hover:bg-blue-700 text-white text-xs font-bold shadow-xs cursor-pointer transition"
              >
                Tiếp tục
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

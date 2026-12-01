import type { TieuChuanLuongItem } from '../types.js';

/**
 * Bảng thông tin tiêu chuẩn lương và phụ cấp theo dữ liệu chuẩn của doanh nghiệp
 * (Sheet "TieuChuanLuong"):
 * - Các khoản cố định: Lương cơ bản, Phụ cấp chức, Trợ cấp tay nghề, Trợ cấp Gia đình, Thưởng chuyên cần, Thưởng sáng kiến
 * - Các khoản nhập thủ công nếu có: Phụ cấp môi trường, An toàn vệ sinh viên, Phụ cấp kinh doanh, Phụ cấp nặng nhọc
 * - Các vị trí công việc khác không được đề cập tại đây sẽ là nhập thủ công tự do hoàn toàn.
 */
export const DEFAULT_TIEU_CHUAN_LUONG: TieuChuanLuongItem[] = [
  // 1. Bán Hàng
  {
    id: 'TCL_BH_01',
    congViec: 'Bán Hàng',
    chucVu: 'Cửa Hàng Trưởng',
    luongCoBan: 5895000,
    phuCapChucVu: 500000,
    troCapTayNghe: 0,
    troCapGiaDinh: 150000,
    thuongChuyenCan: 200000,
    thuongSangKien: 200000,
    phuCapMoiTruong: 'Thủ công',
    phuCapXangXe: 'Thủ công',
    anToanVeSinhVien: 'Thủ công',
    phuCapKinhDoanh: 'Thủ công',
    phuCapNangNhoc: 'Thủ công',
    phuCapCoDinh: 1050000, // 500k + 0 + 150k + 200k + 200k
    moTa: 'Quản lý điểm bán hàng và nhân viên bán hàng',
  },
  {
    id: 'TCL_BH_02',
    congViec: 'Bán Hàng',
    chucVu: 'Nhân Viên',
    luongCoBan: 5447000,
    phuCapChucVu: 0,
    troCapTayNghe: 500000,
    troCapGiaDinh: 150000,
    thuongChuyenCan: 200000,
    thuongSangKien: 0,
    phuCapMoiTruong: 'Thủ công',
    phuCapXangXe: 'Thủ công',
    anToanVeSinhVien: 'Thủ công',
    phuCapKinhDoanh: 'Thủ công',
    phuCapNangNhoc: 'Thủ công',
    phuCapCoDinh: 850000, // 0 + 500k + 150k + 200k + 0
    moTa: 'Nhân viên bán hàng trực tiếp tại điểm bán',
  },

  // 2. Bếp Phụ
  {
    id: 'TCL_BP_01',
    congViec: 'Bếp Phụ',
    chucVu: 'Bếp Phụ',
    luongCoBan: 4962000,
    phuCapChucVu: 0,
    troCapTayNghe: 0,
    troCapGiaDinh: 150000,
    thuongChuyenCan: 200000,
    thuongSangKien: 0,
    phuCapMoiTruong: 'Thủ công',
    phuCapXangXe: 'Thủ công',
    anToanVeSinhVien: 'Thủ công',
    phuCapKinhDoanh: 'Thủ công',
    phuCapNangNhoc: 'Thủ công',
    phuCapCoDinh: 350000, // 150k + 200k
    moTa: 'Sơ chế nguyên liệu và hỗ trợ công tác bếp',
  },

  // 3. Coffee Shop
  {
    id: 'TCL_CF_01',
    congViec: 'Coffee Shop',
    chucVu: 'Cửa Hàng Trưởng',
    luongCoBan: 5895000,
    phuCapChucVu: 500000,
    troCapTayNghe: 500000,
    troCapGiaDinh: 150000,
    thuongChuyenCan: 200000,
    thuongSangKien: 200000,
    phuCapMoiTruong: 'Thủ công',
    phuCapXangXe: 'Thủ công',
    anToanVeSinhVien: 'Thủ công',
    phuCapKinhDoanh: 'Thủ công',
    phuCapNangNhoc: 'Thủ công',
    phuCapCoDinh: 1550000, // 500k + 500k + 150k + 200k + 200k
    moTa: 'Quản lý vận hành cửa hàng cà phê và pha chế',
  },
  {
    id: 'TCL_CF_02',
    congViec: 'Coffee Shop',
    chucVu: 'Nhân Viên',
    luongCoBan: 5447000,
    phuCapChucVu: 0,
    troCapTayNghe: 500000,
    troCapGiaDinh: 150000,
    thuongChuyenCan: 200000,
    thuongSangKien: 0,
    phuCapMoiTruong: 'Thủ công',
    phuCapXangXe: 'Thủ công',
    anToanVeSinhVien: 'Thủ công',
    phuCapKinhDoanh: 'Thủ công',
    phuCapNangNhoc: 'Thủ công',
    phuCapCoDinh: 850000, // 0 + 500k + 150k + 200k + 0
    moTa: 'Nhân viên phục vụ và hỗ trợ pha chế cà phê',
  },

  // 4. Đầu Bếp
  {
    id: 'TCL_DB_01',
    congViec: 'Đầu Bếp',
    chucVu: 'Bếp Chính',
    luongCoBan: 5447000,
    phuCapChucVu: 0,
    troCapTayNghe: 0,
    troCapGiaDinh: 150000,
    thuongChuyenCan: 200000,
    thuongSangKien: 200000,
    phuCapMoiTruong: 'Thủ công',
    phuCapXangXe: 'Thủ công',
    anToanVeSinhVien: 'Thủ công',
    phuCapKinhDoanh: 'Thủ công',
    phuCapNangNhoc: 'Thủ công',
    phuCapCoDinh: 550000,
    moTa: 'Nấu chính và chế biến các món ăn tiêu chuẩn',
  },
  {
    id: 'TCL_DB_02',
    congViec: 'Đầu Bếp',
    chucVu: 'Bếp Chính Âu',
    luongCoBan: 5447000,
    phuCapChucVu: 0,
    troCapTayNghe: 1200000,
    troCapGiaDinh: 150000,
    thuongChuyenCan: 200000,
    thuongSangKien: 200000,
    phuCapMoiTruong: 'Thủ công',
    phuCapXangXe: 'Thủ công',
    anToanVeSinhVien: 'Thủ công',
    phuCapKinhDoanh: 'Thủ công',
    phuCapNangNhoc: 'Thủ công',
    phuCapCoDinh: 1750000,
    moTa: 'Bếp chính chuyên trách các món Âu',
  },
  {
    id: 'TCL_DB_03',
    congViec: 'Đầu Bếp',
    chucVu: 'Bếp Chính Hàn',
    luongCoBan: 5447000,
    phuCapChucVu: 0,
    troCapTayNghe: 1200000,
    troCapGiaDinh: 150000,
    thuongChuyenCan: 200000,
    thuongSangKien: 200000,
    phuCapMoiTruong: 'Thủ công',
    phuCapXangXe: 'Thủ công',
    anToanVeSinhVien: 'Thủ công',
    phuCapKinhDoanh: 'Thủ công',
    phuCapNangNhoc: 'Thủ công',
    phuCapCoDinh: 1750000,
    moTa: 'Bếp chính chuyên trách ẩm thực Hàn Quốc',
  },
  {
    id: 'TCL_DB_04',
    congViec: 'Đầu Bếp',
    chucVu: 'Bếp Chính Trung',
    luongCoBan: 5447000,
    phuCapChucVu: 0,
    troCapTayNghe: 1200000,
    troCapGiaDinh: 150000,
    thuongChuyenCan: 200000,
    thuongSangKien: 200000,
    phuCapMoiTruong: 'Thủ công',
    phuCapXangXe: 'Thủ công',
    anToanVeSinhVien: 'Thủ công',
    phuCapKinhDoanh: 'Thủ công',
    phuCapNangNhoc: 'Thủ công',
    phuCapCoDinh: 1750000,
    moTa: 'Bếp chính chuyên trách món Trung Hoa',
  },
  {
    id: 'TCL_DB_05',
    congViec: 'Đầu Bếp',
    chucVu: 'Bếp Trưởng',
    luongCoBan: 7683000,
    phuCapChucVu: 1500000,
    troCapTayNghe: 500000,
    troCapGiaDinh: 150000,
    thuongChuyenCan: 200000,
    thuongSangKien: 200000,
    phuCapMoiTruong: 'Thủ công',
    phuCapXangXe: 'Thủ công',
    anToanVeSinhVien: 'Thủ công',
    phuCapKinhDoanh: 'Thủ công',
    phuCapNangNhoc: 'Thủ công',
    phuCapCoDinh: 2550000, // 1500k + 500k + 150k + 200k + 200k
    moTa: 'Điều hành tổng thể khu vực bếp và thực đơn',
  },
  {
    id: 'TCL_DB_06',
    congViec: 'Đầu Bếp',
    chucVu: 'Bếp Trưởng Hàn',
    luongCoBan: 7683000,
    phuCapChucVu: 1500000,
    troCapTayNghe: 1200000,
    troCapGiaDinh: 150000,
    thuongChuyenCan: 200000,
    thuongSangKien: 200000,
    phuCapMoiTruong: 'Thủ công',
    phuCapXangXe: 'Thủ công',
    anToanVeSinhVien: 'Thủ công',
    phuCapKinhDoanh: 'Thủ công',
    phuCapNangNhoc: 'Thủ công',
    phuCapCoDinh: 3250000, // 1500k + 1200k + 150k + 200k + 200k
    moTa: 'Bếp trưởng chuyên sâu khu ẩm thực Hàn Quốc',
  },
  {
    id: 'TCL_DB_07',
    congViec: 'Đầu Bếp',
    chucVu: 'Phó Bếp Trưởng',
    luongCoBan: 5895000,
    phuCapChucVu: 1000000,
    troCapTayNghe: 500000,
    troCapGiaDinh: 150000,
    thuongChuyenCan: 200000,
    thuongSangKien: 200000,
    phuCapMoiTruong: 'Thủ công',
    phuCapXangXe: 'Thủ công',
    anToanVeSinhVien: 'Thủ công',
    phuCapKinhDoanh: 'Thủ công',
    phuCapNangNhoc: 'Thủ công',
    phuCapCoDinh: 2050000, // 1000k + 500k + 150k + 200k + 200k
    moTa: 'Trực tiếp phó điều hành bếp và giám sát ra món',
  },
  {
    id: 'TCL_DB_08',
    congViec: 'Đầu Bếp',
    chucVu: 'Phó Bếp Trưởng Âu',
    luongCoBan: 5895000,
    phuCapChucVu: 1000000,
    troCapTayNghe: 1200000,
    troCapGiaDinh: 150000,
    thuongChuyenCan: 200000,
    thuongSangKien: 200000,
    phuCapMoiTruong: 'Thủ công',
    phuCapXangXe: 'Thủ công',
    anToanVeSinhVien: 'Thủ công',
    phuCapKinhDoanh: 'Thủ công',
    phuCapNangNhoc: 'Thủ công',
    phuCapCoDinh: 2750000, // 1000k + 1200k + 150k + 200k + 200k
    moTa: 'Phó bếp trưởng chuyên trách khu vực bếp Âu',
  },
  {
    id: 'TCL_DB_09',
    congViec: 'Đầu Bếp',
    chucVu: 'Phó Bếp Trưởng Hàn',
    luongCoBan: 5895000,
    phuCapChucVu: 1000000,
    troCapTayNghe: 1200000,
    troCapGiaDinh: 150000,
    thuongChuyenCan: 200000,
    thuongSangKien: 200000,
    phuCapMoiTruong: 'Thủ công',
    phuCapXangXe: 'Thủ công',
    anToanVeSinhVien: 'Thủ công',
    phuCapKinhDoanh: 'Thủ công',
    phuCapNangNhoc: 'Thủ công',
    phuCapCoDinh: 2750000,
    moTa: 'Phó bếp trưởng ẩm thực Hàn Quốc',
  },
  {
    id: 'TCL_DB_10',
    congViec: 'Đầu Bếp',
    chucVu: 'Phó Bếp Trưởng Trung',
    luongCoBan: 5895000,
    phuCapChucVu: 1000000,
    troCapTayNghe: 1200000,
    troCapGiaDinh: 150000,
    thuongChuyenCan: 200000,
    thuongSangKien: 200000,
    phuCapMoiTruong: 'Thủ công',
    phuCapXangXe: 'Thủ công',
    anToanVeSinhVien: 'Thủ công',
    phuCapKinhDoanh: 'Thủ công',
    phuCapNangNhoc: 'Thủ công',
    phuCapCoDinh: 2750000,
    moTa: 'Phó bếp trưởng ẩm thực Trung Hoa',
  },

  // 5. Dinh Dưỡng Viên
  {
    id: 'TCL_DDV_01',
    congViec: 'Dinh Dưỡng Viên',
    chucVu: 'DDV I',
    luongCoBan: 5895000,
    phuCapChucVu: 0,
    troCapTayNghe: 0,
    troCapGiaDinh: 150000,
    thuongChuyenCan: 200000,
    thuongSangKien: 200000,
    phuCapMoiTruong: 'Thủ công',
    phuCapXangXe: 'Thủ công',
    anToanVeSinhVien: 'Thủ công',
    phuCapKinhDoanh: 'Thủ công',
    phuCapNangNhoc: 'Thủ công',
    phuCapCoDinh: 550000,
    moTa: 'Chuyên viên dinh dưỡng bậc I',
  },
  {
    id: 'TCL_DDV_02',
    congViec: 'Dinh Dưỡng Viên',
    chucVu: 'DDV II',
    luongCoBan: 6389000,
    phuCapChucVu: 0,
    troCapTayNghe: 0,
    troCapGiaDinh: 150000,
    thuongChuyenCan: 200000,
    thuongSangKien: 200000,
    phuCapMoiTruong: 'Thủ công',
    phuCapXangXe: 'Thủ công',
    anToanVeSinhVien: 'Thủ công',
    phuCapKinhDoanh: 'Thủ công',
    phuCapNangNhoc: 'Thủ công',
    phuCapCoDinh: 550000,
    moTa: 'Chuyên viên dinh dưỡng bậc II',
  },
  {
    id: 'TCL_DDV_03',
    congViec: 'Dinh Dưỡng Viên',
    chucVu: 'DDV III',
    luongCoBan: 7166000,
    phuCapChucVu: 0,
    troCapTayNghe: 0,
    troCapGiaDinh: 150000,
    thuongChuyenCan: 200000,
    thuongSangKien: 200000,
    phuCapMoiTruong: 'Thủ công',
    phuCapXangXe: 'Thủ công',
    anToanVeSinhVien: 'Thủ công',
    phuCapKinhDoanh: 'Thủ công',
    phuCapNangNhoc: 'Thủ công',
    phuCapCoDinh: 550000,
    moTa: 'Chuyên viên dinh dưỡng bậc III',
  },
  {
    id: 'TCL_DDV_04',
    congViec: 'Dinh Dưỡng Viên',
    chucVu: 'DDV IV',
    luongCoBan: 7683000,
    phuCapChucVu: 0,
    troCapTayNghe: 0,
    troCapGiaDinh: 150000,
    thuongChuyenCan: 200000,
    thuongSangKien: 200000,
    phuCapMoiTruong: 'Thủ công',
    phuCapXangXe: 'Thủ công',
    anToanVeSinhVien: 'Thủ công',
    phuCapKinhDoanh: 'Thủ công',
    phuCapNangNhoc: 'Thủ công',
    phuCapCoDinh: 550000,
    moTa: 'Chuyên viên dinh dưỡng cao cấp bậc IV',
  },

  // 6. Giám Sát Bếp
  {
    id: 'TCL_GSB_01',
    congViec: 'Giám Sát Bếp',
    chucVu: 'GS II',
    luongCoBan: 6389000,
    phuCapChucVu: 0,
    troCapTayNghe: 0,
    troCapGiaDinh: 150000,
    thuongChuyenCan: 200000,
    thuongSangKien: 200000,
    phuCapMoiTruong: 'Thủ công',
    phuCapXangXe: 'Thủ công',
    anToanVeSinhVien: 'Thủ công',
    phuCapKinhDoanh: 'Thủ công',
    phuCapNangNhoc: 'Thủ công',
    phuCapCoDinh: 550000,
    moTa: 'Giám sát vận hành bếp bậc II',
  },
  {
    id: 'TCL_GSB_02',
    congViec: 'Giám Sát Bếp',
    chucVu: 'GS III',
    luongCoBan: 7166000,
    phuCapChucVu: 0,
    troCapTayNghe: 0,
    troCapGiaDinh: 150000,
    thuongChuyenCan: 200000,
    thuongSangKien: 200000,
    phuCapMoiTruong: 'Thủ công',
    phuCapXangXe: 'Thủ công',
    anToanVeSinhVien: 'Thủ công',
    phuCapKinhDoanh: 'Thủ công',
    phuCapNangNhoc: 'Thủ công',
    phuCapCoDinh: 550000,
    moTa: 'Giám sát vận hành bếp bậc III',
  },
  {
    id: 'TCL_GSB_03',
    congViec: 'Giám Sát Bếp',
    chucVu: 'GS IV',
    luongCoBan: 7683000,
    phuCapChucVu: 0,
    troCapTayNghe: 0,
    troCapGiaDinh: 150000,
    thuongChuyenCan: 200000,
    thuongSangKien: 200000,
    phuCapMoiTruong: 'Thủ công',
    phuCapXangXe: 'Thủ công',
    anToanVeSinhVien: 'Thủ công',
    phuCapKinhDoanh: 'Thủ công',
    phuCapNangNhoc: 'Thủ công',
    phuCapCoDinh: 550000,
    moTa: 'Giám sát vận hành bếp trưởng thành bậc IV',
  },

  // 7. Quản Lý & Điều Hành (Không áp dụng Trợ cấp gia đình, Thưởng chuyên cần, Thưởng sáng kiến)
  {
    id: 'TCL_QL_01',
    congViec: 'Quản Lý & Điều Hành',
    chucVu: 'Trưởng phòng',
    luongCoBan: 20000000,
    phuCapChucVu: 4000000,
    phuCapDienThoai: 500000,
    troCapTayNghe: 0,
    troCapGiaDinh: 0,
    thuongChuyenCan: 0,
    thuongSangKien: 0,
    phuCapMoiTruong: 'Thủ công',
    phuCapXangXe: 'Thủ công',
    anToanVeSinhVien: 'Thủ công',
    phuCapKinhDoanh: 'Thủ công',
    phuCapNangNhoc: 'Thủ công',
    phuCapCoDinh: 4500000, // 4tr (chức vụ) + 500k (điện thoại)
    moTa: 'Trưởng phòng phụ trách bộ phận/phòng ban nghiệp vụ (Không áp dụng TC Gia đình, Thưởng CC, Thưởng SK)',
  },
  {
    id: 'TCL_QL_02',
    congViec: 'Quản Lý & Điều Hành',
    chucVu: 'Giám đốc',
    luongCoBan: 30000000,
    phuCapChucVu: 5000000,
    phuCapDienThoai: 600000,
    troCapTayNghe: 0,
    troCapGiaDinh: 0,
    thuongChuyenCan: 0,
    thuongSangKien: 0,
    phuCapMoiTruong: 'Thủ công',
    phuCapXangXe: 'Thủ công',
    anToanVeSinhVien: 'Thủ công',
    phuCapKinhDoanh: 'Thủ công',
    phuCapNangNhoc: 'Thủ công',
    phuCapCoDinh: 5600000, // 5tr (chức vụ) + 600k (điện thoại)
    moTa: 'Giám đốc phụ trách điều hành khối/trung tâm (Không áp dụng TC Gia đình, Thưởng CC, Thưởng SK)',
  },
  {
    id: 'TCL_QL_03',
    congViec: 'Quản Lý & Điều Hành',
    chucVu: 'Phó Tổng Giám đốc',
    luongCoBan: 45000000,
    phuCapChucVu: 6000000,
    phuCapDienThoai: 700000,
    troCapTayNghe: 0,
    troCapGiaDinh: 0,
    thuongChuyenCan: 0,
    thuongSangKien: 0,
    phuCapMoiTruong: 'Thủ công',
    phuCapXangXe: 'Thủ công',
    anToanVeSinhVien: 'Thủ công',
    phuCapKinhDoanh: 'Thủ công',
    phuCapNangNhoc: 'Thủ công',
    phuCapCoDinh: 6700000, // 6tr (chức vụ) + 700k (điện thoại)
    moTa: 'Phó Tổng Giám đốc điều hành ban lãnh đạo công ty (Không áp dụng TC Gia đình, Thưởng CC, Thưởng SK)',
  },
  {
    id: 'TCL_QL_04',
    congViec: 'Quản Lý & Điều Hành',
    chucVu: 'Quản lý vùng',
    luongCoBan: 16000000,
    phuCapChucVu: 0,
    phuCapDienThoai: 500000,
    troCapTayNghe: 0,
    troCapGiaDinh: 0,
    thuongChuyenCan: 0,
    thuongSangKien: 0,
    phuCapMoiTruong: 'Thủ công',
    phuCapXangXe: 'Thủ công',
    anToanVeSinhVien: 'Thủ công',
    phuCapKinhDoanh: 'Thủ công',
    phuCapNangNhoc: 'Thủ công',
    phuCapCoDinh: 500000, // 0 (chức vụ) + 500k (điện thoại)
    moTa: 'Quản lý vận hành các đơn vị điểm kinh doanh theo phân vùng (Không áp dụng TC Gia đình, Thưởng CC, Thưởng SK)',
  },
];

/**
 * Các chức vụ không áp dụng Phụ cấp gia đình, Thưởng sáng kiến, Thưởng chuyên cần
 */
export function isExcludedFromStandardBonuses(chucVu?: string): boolean {
  const normalized = (chucVu || '').trim().toLowerCase();
  if (!normalized) return false;
  return (
    normalized === 'trưởng phòng' ||
    normalized === 'giám đốc' ||
    normalized === 'phó tổng giám đốc' ||
    normalized === 'quản lý vùng'
  );
}

/**
 * Tra cứu chính xác tiêu chuẩn lương theo Công việc, Chức vụ và Thẩm quyền
 */
export function findTieuChuanLuong(
  congViec?: string,
  chucVu?: string,
  thamQuyen?: string,
  sourceList: TieuChuanLuongItem[] = DEFAULT_TIEU_CHUAN_LUONG
): TieuChuanLuongItem | undefined {
  if (!chucVu && !thamQuyen) return undefined;
  const cleanPos = (chucVu || '').trim().toLowerCase();
  const cleanJob = (congViec || '').trim().toLowerCase();
  const cleanAuth = (thamQuyen || '').trim().toLowerCase();
  const list = sourceList && sourceList.length > 0 ? sourceList : DEFAULT_TIEU_CHUAN_LUONG;

  const jobMatches = (item: TieuChuanLuongItem) =>
    !cleanJob ||
    (item.congViec || '').trim().toLowerCase() === cleanJob ||
    cleanJob.includes((item.congViec || '').trim().toLowerCase());

  const posMatches = (item: TieuChuanLuongItem) =>
    (item.chucVu || '').trim().toLowerCase() === cleanPos;

  const authOf = (item: TieuChuanLuongItem) => (item.thamQuyen || '').trim().toLowerCase();

  // 1. Nếu có chọn Thẩm quyền: ưu tiên dòng khớp (Công việc + Chức vụ + Thẩm quyền) -> (Chức vụ + Thẩm quyền)
  if (cleanAuth) {
    if (cleanJob && cleanPos) {
      const exactAll = list.find((item) => jobMatches(item) && posMatches(item) && authOf(item) === cleanAuth);
      if (exactAll) return exactAll;
    }
    if (cleanPos) {
      const posAndAuth = list.find((item) => posMatches(item) && authOf(item) === cleanAuth);
      if (posAndAuth) return posAndAuth;
    }
  }

  // 2. Khớp chính xác cả Công việc và Chức vụ (ưu tiên dòng chuẩn chung không gắn thẩm quyền riêng)
  if (cleanJob && cleanPos) {
    const exactBase = list.find((item) => jobMatches(item) && posMatches(item) && !authOf(item));
    if (exactBase) return exactBase;
    const exactAny = list.find((item) => jobMatches(item) && posMatches(item));
    if (exactAny) return exactAny;
  }

  // 3. Khớp chính xác Chức vụ (ưu tiên dòng chung không gắn thẩm quyền)
  if (cleanPos) {
    const posBase = list.find((item) => posMatches(item) && !authOf(item));
    if (posBase) return posBase;
    const posAny = list.find((item) => posMatches(item));
    if (posAny) return posAny;

    // 4. Khớp tương đối chức vụ
    return list.find(
      (item) =>
        cleanPos.includes((item.chucVu || '').toLowerCase()) ||
        (item.chucVu || '').toLowerCase().includes(cleanPos)
    );
  }

  return undefined;
}

/**
 * Kiểm tra xem vị trí công việc có thuộc bảng tiêu chuẩn hay không
 */
export function isStandardPosition(congViec?: string, chucVu?: string, thamQuyen?: string): boolean {
  return !!findTieuChuanLuong(congViec, chucVu, thamQuyen);
}

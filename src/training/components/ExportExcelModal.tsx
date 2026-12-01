import React, { useState } from 'react';
import {
  FileSpreadsheet,
  X,
  CheckCircle2,
  Download,
  Calendar,
  Building,
  GraduationCap,
  Users,
  Award,
  Layers,
  Sparkles,
  Filter,
  Check,
  ChevronRight,
  ShieldCheck,
  BarChart3,
  TableProperties
} from 'lucide-react';
import { useTraining } from '../context/TrainingContext';
import {
  generateVisualManagementExcelReport,
  ExportReportMode,
  ExcelExportFilterOptions
} from '../utils/excelReportGenerator';

interface ExportExcelModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialFilters?: ExcelExportFilterOptions;
}

export const ExportExcelModal: React.FC<ExportExcelModalProps> = ({
  isOpen,
  onClose,
  initialFilters = {}
}) => {
  const context = useTraining();
  const { programs, employees, trainers, sessions } = context;

  const [selectedMode, setSelectedMode] = useState<ExportReportMode>('full');
  const [department, setDepartment] = useState<string>(initialFilters.department || 'ALL');
  const [programId, setProgramId] = useState<string>(initialFilters.programId || 'ALL');
  const [trainerId, setTrainerId] = useState<string>(initialFilters.trainerId || 'ALL');
  const [status, setStatus] = useState<string>(initialFilters.status || 'ALL');
  const [startDate, setStartDate] = useState<string>(initialFilters.startDate || '');
  const [endDate, setEndDate] = useState<string>(initialFilters.endDate || '');
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [exportSuccess, setExportSuccess] = useState<boolean>(false);

  if (!isOpen) return null;

  const departments = Array.from(new Set(employees.map(e => e.department).filter(Boolean)));

  const handleExport = async () => {
    setIsExporting(true);
    setExportSuccess(false);

    try {
      const activeFilters: ExcelExportFilterOptions = {
        department,
        programId,
        trainerId,
        status,
        startDate: startDate || undefined,
        endDate: endDate || undefined
      };

      await generateVisualManagementExcelReport(
        {
          programs: context.programs,
          modules: context.modules,
          sessions: context.sessions,
          employees: context.employees,
          trainers: context.trainers,
          enrollments: context.enrollments,
          attendance: context.attendance,
          results: context.results,
          settings: context.settings,
          currentUser: context.currentUser
        },
        selectedMode,
        activeFilters
      );

      setExportSuccess(true);
      setTimeout(() => {
        setIsExporting(false);
      }, 600);
    } catch (err) {
      console.error('Export failed:', err);
      setIsExporting(false);
    }
  };

  const reportModes: {
    id: ExportReportMode;
    title: string;
    description: string;
    sheets: string[];
    recommendedFor: string;
    icon: any;
    badge: string;
  }[] = [
    {
      id: 'full',
      title: 'Báo Cáo Toàn Diện (Đầy Đủ 7 Sheets)',
      description: 'Bao gồm đầy đủ Bảng điều khiển quản trị, Tổng hợp chương trình, Tổng hợp học viên, Kết quả đào tạo, Điểm danh, Tiến độ và Dữ liệu gốc.',
      sheets: [
        '1. EXECUTIVE DASHBOARD (Bảng điều khiển)',
        '2. TRAINING SUMMARY (Tổng hợp chương trình)',
        '3. TRAINEE SUMMARY (Tổng hợp học viên)',
        '4. TRAINING RESULT (Kết quả đào tạo)',
        '5. ATTENDANCE (Điểm danh & Chuyên cần)',
        '6. PROGRESS (Tiến độ đào tạo)',
        '7. RAW_CHART_DATA (Dữ liệu biểu đồ)'
      ],
      recommendedFor: 'Ban Giám Đốc, Trưởng bộ phận Nhân sự & Đào tạo, Quản lý',
      icon: Sparkles,
      badge: 'Khuyên Dùng / Chuẩn BGD'
    },
    {
      id: 'executive',
      title: 'Báo Cáo Ban Giám Đốc (Trực Quan & Tinh Gọn)',
      description: 'Tập trung vào thẻ chỉ số KPI, biểu đồ phân tích, nhận định quản trị và xếp hạng phòng ban.',
      sheets: [
        '1. EXECUTIVE DASHBOARD (Chỉ số KPI + Biểu đồ)',
        '2. TRAINING SUMMARY (Tổng hợp chương trình)'
      ],
      recommendedFor: 'Họp giao ban Lãnh đạo, Báo cáo nhanh Ban Giám Đốc',
      icon: BarChart3,
      badge: 'Trực Quan & Nhanh'
    },
    {
      id: 'detailed',
      title: 'Báo Cáo Chi Tiết Chuyên Sâu',
      description: 'Tập trung toàn bộ bảng dữ liệu chi tiết từng học viên, bảng điểm 4 thành phần, điểm danh và tiến độ từng nội dung.',
      sheets: [
        '1. TRAINEE SUMMARY (Danh sách học viên)',
        '2. TRAINING RESULT (4 thành phần điểm)',
        '3. ATTENDANCE (Chi tiết chuyên cần)',
        '4. PROGRESS (Tiến độ từng nội dung)'
      ],
      recommendedFor: 'Nhân viên đào tạo, Giảng viên phụ trách, Kèm cặp 1-1',
      icon: TableProperties,
      badge: 'Chi Tiết Dữ Liệu'
    },
    {
      id: 'filtered',
      title: 'Báo Cáo Theo Bộ Lọc Tùy Chọn',
      description: 'Xuất báo cáo trực quan và dữ liệu đã được lọc theo Phòng ban, Chương trình, Giảng viên hoặc Mốc thời gian.',
      sheets: [
        '1. EXECUTIVE DASHBOARD (Lọc theo tiêu chí)',
        '2. TRAINING SUMMARY',
        '3. TRAINEE SUMMARY',
        '4. TRAINING RESULT'
      ],
      recommendedFor: 'Trưởng bộ phận xem riêng dữ liệu phòng ban mình',
      icon: Filter,
      badge: 'Tùy Biến Linh Hoạt'
    }
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white rounded-3xl shadow-2xl border border-slate-200/90 w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        
        {/* Header */}
        <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 text-white shrink-0">
          <div className="flex items-center space-x-3.5">
            <div className="w-12 h-12 rounded-2xl bg-blue-600 text-white flex items-center justify-center shadow-md shadow-blue-500/20">
              <FileSpreadsheet className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="text-lg font-bold">Xuất Báo Cáo Quản Trị Excel</h3>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[11px] font-bold">
                  Báo Cáo Đa Trang
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                Tạo Workbook Excel trực quan tích hợp KPI Dashboard, Biểu đồ, Bảng xếp hạng và Phân tích chuyên sâu
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">

          {/* Step 1: Select Report Mode */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-3">
              1. Chọn Định Dạng Báo Cáo
            </label>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {reportModes.map(mode => {
                const Icon = mode.icon;
                const isSelected = selectedMode === mode.id;

                return (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => setSelectedMode(mode.id)}
                    className={`text-left p-4 rounded-2xl border transition-all cursor-pointer relative ${
                      isSelected
                        ? 'border-blue-600 bg-blue-50/50 ring-2 ring-blue-600/20 shadow-xs'
                        : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center space-x-2.5">
                        <div
                          className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                            isSelected ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                        </div>
                        <div>
                          <h4 className="font-bold text-xs text-slate-900">{mode.title}</h4>
                          <span className="text-[10px] font-semibold text-blue-600">{mode.badge}</span>
                        </div>
                      </div>

                      <div
                        className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 ${
                          isSelected ? 'bg-blue-600 border-blue-600 text-white' : 'border-slate-300 bg-white'
                        }`}
                      >
                        {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                      </div>
                    </div>

                    <p className="text-xs text-slate-500 mt-2.5 leading-relaxed">{mode.description}</p>

                    <div className="mt-3 pt-2.5 border-t border-slate-100/80 flex items-center justify-between text-[11px]">
                      <span className="text-slate-400">Đối tượng: <strong className="text-slate-700">{mode.recommendedFor}</strong></span>
                      <span className="font-bold text-blue-700 bg-blue-100/60 px-2 py-0.5 rounded-md">
                        {mode.sheets.length} Sheets
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 2: Filter Parameters */}
          <div className="bg-slate-50/80 rounded-2xl p-4.5 border border-slate-200/80 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Filter className="w-4 h-4 text-blue-600" />
                <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                  2. Bộ Lọc Dữ Liệu Xuất Báo Cáo
                </h4>
              </div>
              <button
                type="button"
                onClick={() => {
                  setDepartment('ALL');
                  setProgramId('ALL');
                  setTrainerId('ALL');
                  setStatus('ALL');
                  setStartDate('');
                  setEndDate('');
                }}
                className="text-[11px] font-semibold text-blue-600 hover:text-blue-800 transition-colors"
              >
                Đặt lại mặc định (Tất cả)
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {/* Department */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Phòng Ban</label>
                <select
                  value={department}
                  onChange={e => setDepartment(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-xl px-2.5 py-1.5 text-xs text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                >
                  <option value="ALL">Tất cả phòng ban</option>
                  {departments.map(d => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>

              {/* Program */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Chương Trình</label>
                <select
                  value={programId}
                  onChange={e => setProgramId(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-xl px-2.5 py-1.5 text-xs text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                >
                  <option value="ALL">Tất cả chương trình</option>
                  {programs.map(p => (
                    <option key={p.id} value={p.id}>[{p.code}] {p.title}</option>
                  ))}
                </select>
              </div>

              {/* Trainer */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Giảng Viên</label>
                <select
                  value={trainerId}
                  onChange={e => setTrainerId(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-xl px-2.5 py-1.5 text-xs text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                >
                  <option value="ALL">Tất cả giảng viên</option>
                  {trainers.map(t => (
                    <option key={t.id} value={t.id}>{t.name}</option>
                  ))}
                </select>
              </div>

              {/* Status */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Trạng Thái</label>
                <select
                  value={status}
                  onChange={e => setStatus(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-xl px-2.5 py-1.5 text-xs text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                >
                  <option value="ALL">Tất cả trạng thái</option>
                  <option value="In Progress">Đang triển khai (In Progress)</option>
                  <option value="Completed">Đã hoàn thành (Completed)</option>
                  <option value="Planned">Kế hoạch (Planned)</option>
                  <option value="On Hold">Tạm hoãn (On Hold)</option>
                </select>
              </div>
            </div>

            {/* Date Range */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 border-t border-slate-200/60">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Từ Ngày (Start Date)</label>
                <input
                  type="date"
                  value={startDate}
                  onChange={e => setStartDate(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-xl px-2.5 py-1.5 text-xs text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Đến Ngày (End Date)</label>
                <input
                  type="date"
                  value={endDate}
                  onChange={e => setEndDate(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-xl px-2.5 py-1.5 text-xs text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
          </div>

          {/* Included Sheets Preview */}
          <div className="bg-white rounded-2xl p-4 border border-slate-200/80">
            <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2.5">
              Các Sheet Sẽ Được Tạo Tự Động Trong File Excel:
            </h4>
            <div className="flex flex-wrap gap-2">
              {reportModes.find(m => m.id === selectedMode)?.sheets.map((sheetName, idx) => (
                <span
                  key={idx}
                  className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-blue-50 text-blue-800 border border-blue-200/80 text-xs font-semibold"
                >
                  <CheckCircle2 className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                  <span>{sheetName}</span>
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-5 border-t border-slate-100 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
          <div className="flex items-center space-x-2 text-xs text-slate-500">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Định dạng chuẩn <strong>Corporate Executive Palette</strong>, tự động căn trang in Landscape A4.</span>
          </div>

          <div className="flex items-center space-x-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold transition-colors cursor-pointer"
            >
              Đóng
            </button>

            <button
              type="button"
              disabled={isExporting}
              onClick={handleExport}
              className={`flex items-center space-x-2 px-6 py-2.5 rounded-xl text-white text-xs font-bold shadow-md transition-all cursor-pointer ${
                exportSuccess
                  ? 'bg-emerald-600 shadow-emerald-600/20'
                  : 'bg-blue-600 hover:bg-blue-700 shadow-blue-600/20'
              } ${isExporting ? 'opacity-75 cursor-not-allowed' : ''}`}
            >
              {isExporting ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Đang Tạo Báo Cáo Excel...</span>
                </>
              ) : exportSuccess ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-white" />
                  <span>Đã Tải Báo Cáo Thành Công!</span>
                </>
              ) : (
                <>
                  <Download className="w-4 h-4" />
                  <span>Tải Báo Cáo Quản Trị Excel</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

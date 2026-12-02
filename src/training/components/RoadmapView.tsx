import React, { useState, useMemo } from 'react';
import {
  Milestone,
  Calendar,
  Layers,
  Users,
  UserCheck,
  CheckCircle2,
  Clock,
  Filter,
  Search,
  Plus,
  Download,
  Printer,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  Info,
  Building2,
  GraduationCap,
  Sparkles,
  ArrowUpRight,
  Eye,
  SlidersHorizontal,
  FileSpreadsheet,
  BarChart3,
  CalendarRange,
  Kanban,
  CheckCircle,
  AlertCircle,
  Clock4,
  ExternalLink,
  BookOpen,
  MapPin,
  X,
  Edit,
  Trash2
} from 'lucide-react';
import { useTraining } from '../context/TrainingContext';
import { TrainingProgram, ProgramType, ProgramStatus, TrainingModule } from '../types';
import { NavTab } from '../types';
import { hasPermission } from '../utils/rbac';

interface RoadmapViewProps {
  setActiveTab?: (tab: NavTab) => void;
  onSelectProgram?: (programId: string) => void;
}

type ViewMode = 'gantt' | 'table' | 'kanban';
type GroupBy = 'category' | 'quarter' | 'department' | 'pic';

interface QuickAddFormData {
  code: string;
  title: string;
  description: string;
  type: ProgramType;
  department: string;
  targetAudience: string;
  responsiblePerson: string;
  startDate: string;
  endDate: string;
  status: ProgramStatus;
  budget: number;
  location: string;
}

const PROGRAM_TYPES: { id: ProgramType; label: string; color: string; bg: string; border: string }[] = [
  { id: 'Thăng tiến', label: 'Thăng tiến', color: 'text-blue-700', bg: 'bg-blue-50', border: 'border-blue-200' },
  { id: 'Hội nhập', label: 'Hội nhập', color: 'text-teal-700', bg: 'bg-teal-50', border: 'border-teal-200' },
  { id: 'Nguồn kế cận', label: 'Nguồn kế cận', color: 'text-indigo-700', bg: 'bg-indigo-50', border: 'border-indigo-200' },
  { id: 'Tuyển ngoài', label: 'Tuyển ngoài', color: 'text-amber-700', bg: 'bg-amber-50', border: 'border-amber-200' },
  { id: 'Leadership', label: 'Lãnh đạo & Quản trị', color: 'text-indigo-700', bg: 'bg-indigo-50', border: 'border-indigo-200' },
  { id: 'Technical', label: 'Công nghệ & CNTT', color: 'text-blue-700', bg: 'bg-blue-50', border: 'border-blue-200' },
  { id: 'Soft Skills', label: 'Kỹ năng mềm', color: 'text-emerald-700', bg: 'bg-emerald-50', border: 'border-emerald-200' },
  { id: 'Compliance', label: 'Tuân thủ & Bảo mật', color: 'text-purple-700', bg: 'bg-purple-50', border: 'border-purple-200' },
  { id: 'Sales & Marketing', label: 'Bán hàng & Khách hàng', color: 'text-amber-700', bg: 'bg-amber-50', border: 'border-amber-200' },
  { id: 'Onboarding', label: 'Hội nhập văn hóa', color: 'text-teal-700', bg: 'bg-teal-50', border: 'border-teal-200' },
];

const STATUS_CONFIG: Record<ProgramStatus, { label: string; color: string; bg: string; border: string; dot: string }> = {
  'Planned': { label: 'Kế hoạch', color: 'text-amber-700', bg: 'bg-amber-50', border: 'border-amber-200', dot: 'bg-amber-500' },
  'In Progress': { label: 'Đang triển khai', color: 'text-blue-700', bg: 'bg-blue-50', border: 'border-blue-200', dot: 'bg-blue-500' },
  'Completed': { label: 'Đã hoàn thành', color: 'text-emerald-700', bg: 'bg-emerald-50', border: 'border-emerald-200', dot: 'bg-emerald-500' },
  'Cancelled': { label: 'Đã hủy', color: 'text-slate-600', bg: 'bg-slate-100', border: 'border-slate-300', dot: 'bg-slate-400' },
  'On Hold': { label: 'Tạm hoãn', color: 'text-rose-700', bg: 'bg-rose-50', border: 'border-rose-200', dot: 'bg-rose-500' },
};

const MONTHS = [
  { num: 1, name: 'Tháng 1', short: 'T1', quarter: 'Q1' },
  { num: 2, name: 'Tháng 2', short: 'T2', quarter: 'Q1' },
  { num: 3, name: 'Tháng 3', short: 'T3', quarter: 'Q1' },
  { num: 4, name: 'Tháng 4', short: 'T4', quarter: 'Q2' },
  { num: 5, name: 'Tháng 5', short: 'T5', quarter: 'Q2' },
  { num: 6, name: 'Tháng 6', short: 'T6', quarter: 'Q2' },
  { num: 7, name: 'Tháng 7', short: 'T7', quarter: 'Q3' },
  { num: 8, name: 'Tháng 8', short: 'T8', quarter: 'Q3' },
  { num: 9, name: 'Tháng 9', short: 'T9', quarter: 'Q3' },
  { num: 10, name: 'Tháng 10', short: 'T10', quarter: 'Q4' },
  { num: 11, name: 'Tháng 11', short: 'T11', quarter: 'Q4' },
  { num: 12, name: 'Tháng 12', short: 'T12', quarter: 'Q4' },
];

const QUARTERS = [
  { id: 'Q1', name: 'Quý 1 (Q1)', months: [1, 2, 3], range: 'Tháng 1 - Tháng 3', color: 'border-blue-300 text-blue-800 bg-blue-50/50' },
  { id: 'Q2', name: 'Quý 2 (Q2)', months: [4, 5, 6], range: 'Tháng 4 - Tháng 6', color: 'border-indigo-300 text-indigo-800 bg-indigo-50/50' },
  { id: 'Q3', name: 'Quý 3 (Q3)', months: [7, 8, 9], range: 'Tháng 7 - Tháng 9', color: 'border-emerald-300 text-emerald-800 bg-emerald-50/50' },
  { id: 'Q4', name: 'Quý 4 (Q4)', months: [10, 11, 12], range: 'Tháng 10 - Tháng 12', color: 'border-amber-300 text-amber-800 bg-amber-50/50' },
];

export const RoadmapView: React.FC<RoadmapViewProps> = ({ setActiveTab, onSelectProgram }) => {
  const { programs, modules, currentUser, addProgram, updateProgram, deleteProgram } = useTraining();

  const [selectedYear, setSelectedYear] = useState<number>(2026);
  const [viewMode, setViewMode] = useState<ViewMode>('gantt');
  const [groupBy, setGroupBy] = useState<GroupBy>('category');
  
  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [selectedQuarter, setSelectedQuarter] = useState<string>('ALL');
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL');
  const [selectedDepartment, setSelectedDepartment] = useState<string>('ALL');
  const [selectedPic, setSelectedPic] = useState<string>('ALL');

  // Drawer & Modal states
  const [selectedProgramDetail, setSelectedProgramDetail] = useState<TrainingProgram | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingProgram, setEditingProgram] = useState<TrainingProgram | null>(null);

  const canManage = hasPermission(currentUser.role, 'canCreateProgram');

  // Extract unique PICs & Departments for filters
  const allPics = useMemo(() => {
    const set = new Set<string>();
    programs.forEach(p => {
      if (p.responsiblePerson) set.add(p.responsiblePerson);
    });
    return Array.from(set);
  }, [programs]);

  const allDepartments = useMemo(() => {
    const set = new Set<string>();
    programs.forEach(p => {
      if (p.department) set.add(p.department);
    });
    return Array.from(set);
  }, [programs]);

  // Dynamic counts for Quarters in the selected year
  const quarterCounts = useMemo(() => {
    const counts: Record<string, number> = { ALL: 0, Q1: 0, Q2: 0, Q3: 0, Q4: 0 };
    const yearPrograms = programs.filter(p => {
      const start = new Date(p.startDate);
      const end = new Date(p.endDate);
      const sY = start.getFullYear();
      const eY = end.getFullYear();
      return (sY === selectedYear || eY === selectedYear || (sY < selectedYear && eY > selectedYear));
    });

    counts.ALL = yearPrograms.length;
    yearPrograms.forEach(p => {
      const start = new Date(p.startDate);
      const end = new Date(p.endDate);
      const sM = start.getFullYear() < selectedYear ? 1 : Math.max(1, start.getMonth() + 1);
      const eM = end.getFullYear() > selectedYear ? 12 : Math.min(12, end.getMonth() + 1);

      if (!(eM < 1 || sM > 3)) counts.Q1++;
      if (!(eM < 4 || sM > 6)) counts.Q2++;
      if (!(eM < 7 || sM > 9)) counts.Q3++;
      if (!(eM < 10 || sM > 12)) counts.Q4++;
    });

    return counts;
  }, [programs, selectedYear]);

  // Dynamic counts for Departments in the selected year
  const departmentCounts = useMemo(() => {
    const counts: Record<string, number> = { ALL: 0 };
    const yearPrograms = programs.filter(p => {
      const start = new Date(p.startDate);
      const end = new Date(p.endDate);
      const sY = start.getFullYear();
      const eY = end.getFullYear();
      return (sY === selectedYear || eY === selectedYear || (sY < selectedYear && eY > selectedYear));
    });

    counts.ALL = yearPrograms.length;
    yearPrograms.forEach(p => {
      const dept = p.department || 'Toàn công ty (All)';
      counts[dept] = (counts[dept] || 0) + 1;
    });

    return counts;
  }, [programs, selectedYear]);

  // Helper: Extract month span info from start/end dates
  const getProgramSpan = (program: TrainingProgram) => {
    const start = new Date(program.startDate);
    const end = new Date(program.endDate);

    const startYear = start.getFullYear();
    const endYear = end.getFullYear();

    // Check if within selected year
    const isInYear = (startYear === selectedYear || endYear === selectedYear || (startYear < selectedYear && endYear > selectedYear));

    const startMonth = startYear < selectedYear ? 1 : Math.max(1, start.getMonth() + 1);
    const endMonth = endYear > selectedYear ? 12 : Math.min(12, end.getMonth() + 1);

    const startDay = start.getDate();
    const endDay = end.getDate();

    // Determine Quarters
    const getQuarter = (m: number) => {
      if (m <= 3) return 'Q1';
      if (m <= 6) return 'Q2';
      if (m <= 9) return 'Q3';
      return 'Q4';
    };

    const startQuarter = getQuarter(startMonth);
    const endQuarter = getQuarter(endMonth);
    const quarterText = startQuarter === endQuarter ? startQuarter : `${startQuarter} - ${endQuarter}`;

    const monthRangeText = startMonth === endMonth 
      ? `Tháng ${startMonth} (${quarterText})`
      : `Tháng ${startMonth} - Tháng ${endMonth} (${quarterText})`;

    const formattedDates = `${start.toLocaleDateString('vi-VN')} - ${end.toLocaleDateString('vi-VN')}`;

    // Modules count & total duration
    const programModules = modules.filter(m => m.programId === program.id);
    const totalHours = programModules.reduce((sum, m) => sum + (m.durationHours || 0), 0) || 16;

    return {
      isInYear,
      startMonth,
      endMonth,
      startQuarter,
      endQuarter,
      quarterText,
      monthRangeText,
      formattedDates,
      startDay,
      endDay,
      modulesCount: programModules.length,
      totalHours
    };
  };

  // Filtered programs
  const filteredPrograms = useMemo(() => {
    return programs.filter(prog => {
      const span = getProgramSpan(prog);
      if (!span.isInYear) return false;

      // Search match
      if (searchTerm.trim()) {
        const term = searchTerm.toLowerCase();
        const matchTitle = prog.title.toLowerCase().includes(term);
        const matchCode = prog.code.toLowerCase().includes(term);
        const matchPic = prog.responsiblePerson.toLowerCase().includes(term);
        const matchDesc = prog.description.toLowerCase().includes(term);
        const matchAudience = prog.targetAudience.toLowerCase().includes(term);
        if (!matchTitle && !matchCode && !matchPic && !matchDesc && !matchAudience) return false;
      }

      // Category match
      if (selectedCategory !== 'ALL' && prog.type !== selectedCategory) return false;

      // Status match
      if (selectedStatus !== 'ALL' && prog.status !== selectedStatus) return false;

      // Department match
      if (selectedDepartment !== 'ALL' && prog.department !== selectedDepartment) return false;

      // PIC match
      if (selectedPic !== 'ALL' && prog.responsiblePerson !== selectedPic) return false;

      // Quarter match
      if (selectedQuarter !== 'ALL') {
        const qMonths = selectedQuarter === 'Q1' ? [1, 2, 3] : selectedQuarter === 'Q2' ? [4, 5, 6] : selectedQuarter === 'Q3' ? [7, 8, 9] : [10, 11, 12];
        const overlaps = !(span.endMonth < qMonths[0] || span.startMonth > qMonths[2]);
        if (!overlaps) return false;
      }

      return true;
    }).sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime());
  }, [programs, selectedYear, searchTerm, selectedCategory, selectedQuarter, selectedStatus, selectedDepartment, selectedPic, modules]);

  // Statistics for the selected year
  const stats = useMemo(() => {
    const yearPrograms = programs.filter(p => getProgramSpan(p).isInYear);
    const totalCount = yearPrograms.length;
    const completedCount = yearPrograms.filter(p => p.status === 'Completed').length;
    const inProgressCount = yearPrograms.filter(p => p.status === 'In Progress').length;
    const plannedCount = yearPrograms.filter(p => p.status === 'Planned').length;
    const totalBudget = yearPrograms.reduce((sum, p) => sum + (p.budget || 0), 0);
    
    // Total hours calculated from modules
    const yearProgramIds = new Set(yearPrograms.map(p => p.id));
    const yearModules = modules.filter(m => yearProgramIds.has(m.programId));
    const totalHours = yearModules.reduce((sum, m) => sum + (m.durationHours || 0), 0) || (totalCount * 24);

    const completionRate = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

    return {
      totalCount,
      completedCount,
      inProgressCount,
      plannedCount,
      totalBudget,
      totalHours,
      completionRate
    };
  }, [programs, selectedYear, modules]);

  // Grouped programs for Gantt View
  const groupedPrograms = useMemo(() => {
    const groups: { key: string; title: string; subtitle?: string; items: TrainingProgram[] }[] = [];

    if (groupBy === 'category') {
      PROGRAM_TYPES.forEach(pt => {
        const items = filteredPrograms.filter(p => p.type === pt.id);
        if (items.length > 0) {
          groups.push({
            key: pt.id,
            title: pt.label,
            subtitle: `${items.length} khóa học`,
            items
          });
        }
      });
    } else if (groupBy === 'quarter') {
      QUARTERS.forEach(q => {
        const items = filteredPrograms.filter(p => {
          const span = getProgramSpan(p);
          return !(span.endMonth < q.months[0] || span.startMonth > q.months[2]);
        });
        if (items.length > 0) {
          groups.push({
            key: q.id,
            title: `${q.name} - ${q.range}`,
            subtitle: `${items.length} khóa học triển khai`,
            items
          });
        }
      });
    } else if (groupBy === 'department') {
      const deptMap: Record<string, TrainingProgram[]> = {};
      filteredPrograms.forEach(p => {
        const d = p.department || 'Toàn công ty (All)';
        if (!deptMap[d]) deptMap[d] = [];
        deptMap[d].push(p);
      });
      Object.keys(deptMap).forEach(d => {
        groups.push({
          key: d,
          title: `Phòng ban: ${d}`,
          subtitle: `${deptMap[d].length} khóa học`,
          items: deptMap[d]
        });
      });
    } else if (groupBy === 'pic') {
      const picMap: Record<string, TrainingProgram[]> = {};
      filteredPrograms.forEach(p => {
        const pic = p.responsiblePerson || 'Chưa phân công';
        if (!picMap[pic]) picMap[pic] = [];
        picMap[pic].push(p);
      });
      Object.keys(picMap).forEach(pic => {
        groups.push({
          key: pic,
          title: `Phụ trách: ${pic}`,
          subtitle: `${picMap[pic].length} khóa học`,
          items: picMap[pic]
        });
      });
    }

    // Fallback if no specific groups formed
    if (groups.length === 0 && filteredPrograms.length > 0) {
      groups.push({
        key: 'all',
        title: 'Tất Cả Khóa Học Đào Tạo',
        subtitle: `${filteredPrograms.length} khóa học`,
        items: filteredPrograms
      });
    }

    return groups;
  }, [filteredPrograms, groupBy, selectedYear]);

  // Export to Excel / CSV
  const handleExportCSV = () => {
    const headers = [
      'STT',
      'Mã Khóa Học',
      'Tên Khóa Học / Chuyên Đề',
      'Chương Trình / Danh Mục',
      'Thời Gian Bắt Đầu',
      'Thời Gian Kết Thúc',
      'Từ Tháng - Đến Tháng',
      'Quý Triển Khai',
      'Người Phụ Trách (PIC)',
      'Phòng Ban Áp Dụng',
      'Đối Tượng Học Viên',
      'Địa Điểm / Hình Thức',
      'Ngân Sách (VND)',
      'Trạng Thái'
    ];

    const rows = filteredPrograms.map((prog, idx) => {
      const span = getProgramSpan(prog);
      const cat = PROGRAM_TYPES.find(t => t.id === prog.type)?.label || prog.type;
      const statusLabel = STATUS_CONFIG[prog.status]?.label || prog.status;
      return [
        idx + 1,
        `"${prog.code}"`,
        `"${prog.title.replace(/"/g, '""')}"`,
        `"${cat}"`,
        `"${prog.startDate}"`,
        `"${prog.endDate}"`,
        `"Tháng ${span.startMonth} - Tháng ${span.endMonth}"`,
        `"${span.quarterText}"`,
        `"${prog.responsiblePerson.replace(/"/g, '""')}"`,
        `"${prog.department}"`,
        `"${prog.targetAudience.replace(/"/g, '""')}"`,
        `"${(prog.location || 'Tại văn phòng & Online').replace(/"/g, '""')}"`,
        prog.budget || 0,
        `"${statusLabel}"`
      ];
    });

    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map(r => r.join(','))].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Roadmap_Ke_Hoach_Dao_Tao_Nam_${selectedYear}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Print view
  const handlePrint = () => {
    window.print();
  };

  // Quick navigate to detailed program tab
  const handleNavigateToProgram = (programId: string) => {
    if (onSelectProgram) {
      onSelectProgram(programId);
    } else if (setActiveTab) {
      setActiveTab('programs');
    }
  };

  return (
    <div id="annual-roadmap-view" className="space-y-6">
      {/* 1. Header Banner & Year Selector */}
      <div className="bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 rounded-2xl p-6 sm:p-8 text-white shadow-lg border border-slate-800 relative overflow-hidden">
        {/* Background ambient decoration */}
        <div className="absolute top-0 right-0 -mt-10 -mr-10 w-80 h-80 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/3 -mb-10 w-60 h-60 bg-indigo-500/10 rounded-full blur-2xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-blue-500/20 text-blue-300 border border-blue-400/30 text-xs font-semibold">
              <Milestone className="w-3.5 h-3.5 text-blue-400" />
              <span>LỘ TRÌNH ĐÀO TẠO TỔNG THỂ DOANH NGHIỆP</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white flex items-center gap-3">
              Kế Hoạch & Roadmap Đào Tạo Năm {selectedYear}
            </h1>
            <p className="text-slate-300 text-sm max-w-2xl leading-relaxed">
              Bức tranh tổng thể 12 tháng về toàn bộ khóa học, chương trình đào tạo, thời gian triển khai từ tháng đến tháng, phân bổ theo quý và người phụ trách chuyên trách.
            </p>
          </div>

          {/* Year selector & Action Buttons */}
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {/* Year Switcher */}
            <div className="flex items-center bg-slate-800/90 border border-slate-700 rounded-xl p-1 shadow-inner">
              {[2025, 2026, 2027].map(year => (
                <button
                  key={year}
                  id={`roadmap-year-${year}`}
                  onClick={() => setSelectedYear(year)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    selectedYear === year
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'text-slate-400 hover:text-white hover:bg-slate-700/50'
                  }`}
                >
                  Năm {year}
                </button>
              ))}
            </div>

            {/* Export CSV */}
            <button
              id="roadmap-btn-export"
              onClick={handleExportCSV}
              className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold transition-all cursor-pointer hover:text-white shadow-sm"
              title="Xuất bảng kế hoạch đào tạo năm ra file CSV/Excel"
            >
              <Download className="w-4 h-4 text-emerald-400" />
              <span>Xuất Excel/CSV</span>
            </button>

            {/* Print */}
            <button
              id="roadmap-btn-print"
              onClick={handlePrint}
              className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold transition-all cursor-pointer hover:text-white shadow-sm"
              title="In ấn hoặc lưu PDF lộ trình đào tạo"
            >
              <Printer className="w-4 h-4 text-blue-400" />
              <span>In Roadmap</span>
            </button>

            {/* Add Course Button */}
            {canManage && (
              <button
                id="roadmap-btn-add-course"
                onClick={() => {
                  setEditingProgram(null);
                  setIsAddModalOpen(true);
                }}
                className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition-all cursor-pointer shadow-md shadow-blue-600/30"
              >
                <Plus className="w-4 h-4" />
                <span>Thêm Khóa Học</span>
              </button>
            )}
          </div>
        </div>

        {/* 2. Key Annual KPI Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mt-6 pt-6 border-t border-slate-800/80 text-xs">
          <div className="bg-slate-800/50 border border-slate-700/60 rounded-xl p-3">
            <span className="text-slate-400 block mb-1">Tổng khóa học</span>
            <div className="text-xl font-bold text-white flex items-center justify-between">
              <span>{stats.totalCount}</span>
              <BookOpen className="w-4 h-4 text-blue-400 opacity-80" />
            </div>
          </div>

          <div className="bg-slate-800/50 border border-slate-700/60 rounded-xl p-3">
            <span className="text-emerald-400 block mb-1">Đã hoàn thành</span>
            <div className="text-xl font-bold text-emerald-400 flex items-center justify-between">
              <span>{stats.completedCount}</span>
              <CheckCircle className="w-4 h-4 text-emerald-400 opacity-80" />
            </div>
          </div>

          <div className="bg-slate-800/50 border border-slate-700/60 rounded-xl p-3">
            <span className="text-blue-400 block mb-1">Đang triển khai</span>
            <div className="text-xl font-bold text-blue-400 flex items-center justify-between">
              <span>{stats.inProgressCount}</span>
              <Clock4 className="w-4 h-4 text-blue-400 opacity-80" />
            </div>
          </div>

          <div className="bg-slate-800/50 border border-slate-700/60 rounded-xl p-3">
            <span className="text-amber-400 block mb-1">Kế hoạch sắp tới</span>
            <div className="text-xl font-bold text-amber-400 flex items-center justify-between">
              <span>{stats.plannedCount}</span>
              <Calendar className="w-4 h-4 text-amber-400 opacity-80" />
            </div>
          </div>

          <div className="bg-slate-800/50 border border-slate-700/60 rounded-xl p-3">
            <span className="text-slate-400 block mb-1">Tổng giờ đào tạo</span>
            <div className="text-xl font-bold text-purple-300 flex items-center justify-between">
              <span>{stats.totalHours}h</span>
              <Clock className="w-4 h-4 text-purple-400 opacity-80" />
            </div>
          </div>

          <div className="bg-slate-800/50 border border-slate-700/60 rounded-xl p-3">
            <span className="text-slate-400 block mb-1">Tổng ngân sách</span>
            <div className="text-base font-bold text-teal-300 truncate" title={`${(stats.totalBudget).toLocaleString('vi-VN')} VND`}>
              {(stats.totalBudget / 1000000).toFixed(0)} tr
            </div>
          </div>
        </div>
      </div>

      {/* 3. Filter & View Mode Controls Bar */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-5">
        {/* Top Control Bar: View Switcher & Group By */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          {/* View Mode Switcher */}
          <div className="flex items-center bg-slate-100 p-1 rounded-xl w-fit">
            <button
              id="roadmap-view-gantt"
              onClick={() => setViewMode('gantt')}
              className={`flex items-center space-x-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                viewMode === 'gantt'
                  ? 'bg-white text-blue-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <BarChart3 className="w-4 h-4" />
              <span>Timeline Gantt 12 Tháng</span>
            </button>

            <button
              id="roadmap-view-table"
              onClick={() => setViewMode('table')}
              className={`flex items-center space-x-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                viewMode === 'table'
                  ? 'bg-white text-blue-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Bảng Kế Hoạch Năm Chi Tiết</span>
            </button>

            <button
              id="roadmap-view-kanban"
              onClick={() => setViewMode('kanban')}
              className={`flex items-center space-x-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                viewMode === 'kanban'
                  ? 'bg-white text-blue-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Kanban className="w-4 h-4" />
              <span>Kanban 4 Quý (Q1-Q4)</span>
            </button>
          </div>

          {/* Group By selector (Active in Gantt mode) */}
          {viewMode === 'gantt' && (
            <div className="flex items-center space-x-2 text-xs">
              <span className="text-slate-500 font-medium">Nhóm theo:</span>
              <select
                id="roadmap-group-by"
                value={groupBy}
                onChange={e => setGroupBy(e.target.value as GroupBy)}
                className="bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="category">Chương trình đào tạo (Category)</option>
                <option value="quarter">Quý triển khai (Q1 - Q4)</option>
                <option value="department">Phòng ban áp dụng</option>
                <option value="pic">Người phụ trách (PIC)</option>
              </select>
            </div>
          )}
        </div>

        {/* 🌟 ENHANCED FILTER 1: QUICK FILTER BY QUARTER (LỌC NHANH THEO QUÝ) */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2 text-xs font-bold text-slate-800">
              <CalendarRange className="w-4 h-4 text-blue-600" />
              <span>BỘ LỌC THEO QUÝ (QUARTER FILTER):</span>
            </div>
            {selectedQuarter !== 'ALL' && (
              <button
                onClick={() => setSelectedQuarter('ALL')}
                className="text-xs text-blue-600 hover:text-blue-800 font-semibold underline cursor-pointer"
              >
                Xem cả 4 Quý
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {/* All Quarters Pill */}
            <button
              id="roadmap-quarter-filter-all"
              onClick={() => setSelectedQuarter('ALL')}
              className={`px-3 py-2 rounded-xl text-xs font-bold transition-all flex items-center justify-between border cursor-pointer ${
                selectedQuarter === 'ALL'
                  ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              <span>Cả Năm {selectedYear}</span>
              <span
                className={`text-[10px] px-1.5 py-0.5 rounded-full font-mono ${
                  selectedQuarter === 'ALL' ? 'bg-blue-800 text-blue-100' : 'bg-slate-200 text-slate-700'
                }`}
              >
                {quarterCounts.ALL} khóa
              </span>
            </button>

            {/* Q1, Q2, Q3, Q4 Pills */}
            {QUARTERS.map(q => {
              const isSelected = selectedQuarter === q.id;
              const count = quarterCounts[q.id] || 0;
              return (
                <button
                  key={q.id}
                  id={`roadmap-quarter-filter-${q.id}`}
                  onClick={() => setSelectedQuarter(isSelected ? 'ALL' : q.id)}
                  className={`px-3 py-2 rounded-xl text-xs font-bold transition-all flex items-center justify-between border cursor-pointer ${
                    isSelected
                      ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100 hover:border-slate-300'
                  }`}
                >
                  <div className="flex flex-col text-left">
                    <span>{q.name}</span>
                    <span className={`text-[10px] font-normal ${isSelected ? 'text-blue-100' : 'text-slate-500'}`}>
                      {q.range}
                    </span>
                  </div>
                  <span
                    className={`text-[10px] px-1.5 py-0.5 rounded-full font-mono shrink-0 ml-1.5 ${
                      isSelected ? 'bg-blue-800 text-blue-100' : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    {count} khóa
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 🌟 ENHANCED FILTER 2: QUICK FILTER BY DEPARTMENT (LỌC THEO PHÒNG BAN) */}
        <div className="space-y-2 pt-2 border-t border-slate-100">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2 text-xs font-bold text-slate-800">
              <Building2 className="w-4 h-4 text-indigo-600" />
              <span>BỘ LỌC THEO PHÒNG BAN (DEPARTMENT FILTER):</span>
            </div>
            {selectedDepartment !== 'ALL' && (
              <button
                onClick={() => setSelectedDepartment('ALL')}
                className="text-xs text-indigo-600 hover:text-indigo-800 font-semibold underline cursor-pointer"
              >
                Xem tất cả phòng ban
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* All Departments Pill */}
            <button
              id="roadmap-dept-filter-all"
              onClick={() => setSelectedDepartment('ALL')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 border cursor-pointer ${
                selectedDepartment === 'ALL'
                  ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              <Building2 className="w-3.5 h-3.5" />
              <span>Tất Cả Phòng Ban</span>
              <span
                className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                  selectedDepartment === 'ALL' ? 'bg-indigo-800 text-indigo-100' : 'bg-slate-200 text-slate-700'
                }`}
              >
                {departmentCounts.ALL}
              </span>
            </button>

            {/* Individual Department Pills */}
            {allDepartments.map(dept => {
              const isSelected = selectedDepartment === dept;
              const count = departmentCounts[dept] || 0;
              return (
                <button
                  key={dept}
                  id={`roadmap-dept-filter-${dept.replace(/\s+/g, '-').toLowerCase()}`}
                  onClick={() => setSelectedDepartment(isSelected ? 'ALL' : dept)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 border cursor-pointer ${
                    isSelected
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100 hover:border-slate-300'
                  }`}
                >
                  <span className="truncate max-w-[200px]">{dept}</span>
                  <span
                    className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                      isSelected ? 'bg-indigo-800 text-indigo-100' : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Filters Row: Search, Category, Status, PIC */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3 pt-3 border-t border-slate-100 text-xs">
          {/* Search box */}
          <div className="relative lg:col-span-2">
            <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              id="roadmap-search-input"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              placeholder="Tìm theo tên khóa học, mã, PIC..."
              className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 text-xs text-slate-800 bg-white"
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Program Type Filter */}
          <div>
            <select
              id="roadmap-filter-category"
              value={selectedCategory}
              onChange={e => setSelectedCategory(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-2.5 py-1.5 text-xs text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="ALL">Tất cả danh mục đào tạo</option>
              {PROGRAM_TYPES.map(pt => (
                <option key={pt.id} value={pt.id}>{pt.label}</option>
              ))}
            </select>
          </div>

          {/* Status Filter */}
          <div>
            <select
              id="roadmap-filter-status"
              value={selectedStatus}
              onChange={e => setSelectedStatus(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-2.5 py-1.5 text-xs text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="ALL">Tất cả trạng thái</option>
              <option value="In Progress">Đang triển khai</option>
              <option value="Completed">Đã hoàn thành</option>
              <option value="Planned">Kế hoạch sắp tới</option>
              <option value="On Hold">Tạm hoãn</option>
            </select>
          </div>

          {/* PIC Filter */}
          <div>
            <select
              id="roadmap-filter-pic"
              value={selectedPic}
              onChange={e => setSelectedPic(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-2.5 py-1.5 text-xs text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="ALL">Tất cả người phụ trách</option>
              {allPics.map(pic => (
                <option key={pic} value={pic}>{pic}</option>
              ))}
            </select>
          </div>

          {/* Reset All Filters button */}
          <div className="flex items-center">
            <button
              id="roadmap-reset-filters-btn"
              onClick={() => {
                setSearchTerm('');
                setSelectedCategory('ALL');
                setSelectedQuarter('ALL');
                setSelectedStatus('ALL');
                setSelectedDepartment('ALL');
                setSelectedPic('ALL');
              }}
              className="w-full py-1.5 px-3 rounded-xl border border-slate-300 text-slate-600 hover:bg-slate-100 hover:text-slate-900 font-semibold text-xs transition-colors flex items-center justify-center gap-1.5"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Đặt lại bộ lọc</span>
            </button>
          </div>
        </div>

        {/* Active Filter Badges & Summary */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs pt-1 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-slate-500">
              Kết quả: <strong>{filteredPrograms.length}</strong> / {programs.length} khóa học
            </span>

            {/* Active Quarter Badge */}
            {selectedQuarter !== 'ALL' && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-800 font-semibold text-[11px]">
                <span>Quý: {selectedQuarter}</span>
                <button onClick={() => setSelectedQuarter('ALL')} className="hover:text-blue-950">
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}

            {/* Active Department Badge */}
            {selectedDepartment !== 'ALL' && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-800 font-semibold text-[11px]">
                <span>Phòng ban: {selectedDepartment}</span>
                <button onClick={() => setSelectedDepartment('ALL')} className="hover:text-indigo-950">
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}

            {/* Active Category Badge */}
            {selectedCategory !== 'ALL' && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-semibold text-[11px]">
                <span>{PROGRAM_TYPES.find(t => t.id === selectedCategory)?.label || selectedCategory}</span>
                <button onClick={() => setSelectedCategory('ALL')} className="hover:text-emerald-950">
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}

            {/* Active Status Badge */}
            {selectedStatus !== 'ALL' && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 font-semibold text-[11px]">
                <span>Trạng thái: {STATUS_CONFIG[selectedStatus as ProgramStatus]?.label || selectedStatus}</span>
                <button onClick={() => setSelectedStatus('ALL')} className="hover:text-amber-950">
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}

            {/* Active PIC Badge */}
            {selectedPic !== 'ALL' && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-purple-100 text-purple-800 font-semibold text-[11px]">
                <span>Phụ trách: {selectedPic}</span>
                <button onClick={() => setSelectedPic('ALL')} className="hover:text-purple-950">
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}

            {/* Active Search Badge */}
            {searchTerm && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-200 text-slate-800 font-semibold text-[11px]">
                <span>Tìm: "{searchTerm}"</span>
                <button onClick={() => setSearchTerm('')} className="hover:text-slate-950">
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
          </div>

          {(searchTerm || selectedCategory !== 'ALL' || selectedQuarter !== 'ALL' || selectedStatus !== 'ALL' || selectedDepartment !== 'ALL' || selectedPic !== 'ALL') && (
            <button
              onClick={() => {
                setSearchTerm('');
                setSelectedCategory('ALL');
                setSelectedQuarter('ALL');
                setSelectedStatus('ALL');
                setSelectedDepartment('ALL');
                setSelectedPic('ALL');
              }}
              className="text-blue-600 hover:text-blue-800 font-semibold cursor-pointer underline text-[11px]"
            >
              Xóa tất cả bộ lọc
            </button>
          )}
        </div>
      </div>

      {/* 4. MAIN VIEW CONTENT */}

      {/* MODE 1: 12-MONTH INTERACTIVE GANTT TIMELINE */}
      {viewMode === 'gantt' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
          {/* Gantt Header with 12 Months & Quarters */}
          <div className="overflow-x-auto">
            <div className="min-w-[960px]">
              {/* Quarters row */}
              <div className="grid grid-cols-12 bg-slate-900 text-white text-[11px] font-bold border-b border-slate-800 text-center">
                <div className="col-span-3 border-r border-slate-800 py-2 bg-slate-900/90 text-blue-300">
                  QUÝ 1 (Q1: Tháng 1 - Tháng 3)
                </div>
                <div className="col-span-3 border-r border-slate-800 py-2 bg-slate-900/90 text-indigo-300">
                  QUÝ 2 (Q2: Tháng 4 - Tháng 6)
                </div>
                <div className="col-span-3 border-r border-slate-800 py-2 bg-slate-900/90 text-emerald-300">
                  QUÝ 3 (Q3: Tháng 7 - Tháng 9)
                </div>
                <div className="col-span-3 py-2 bg-slate-900/90 text-amber-300">
                  QUÝ 4 (Q4: Tháng 10 - Tháng 12)
                </div>
              </div>

              {/* Months row */}
              <div className="grid grid-cols-12 bg-slate-100/80 border-b border-slate-200 text-xs font-semibold text-slate-700 text-center">
                {MONTHS.map(m => (
                  <div
                    key={m.num}
                    className={`py-2.5 border-r border-slate-200 last:border-r-0 ${
                      m.num === 9 ? 'bg-blue-50/80 text-blue-700 font-bold' : ''
                    }`}
                  >
                    <span>{m.name}</span>
                    {m.num === 9 && (
                      <span className="block text-[9px] text-blue-600 font-normal">● Hiện tại</span>
                    )}
                  </div>
                ))}
              </div>

              {/* Gantt Body with Program Groups */}
              <div className="divide-y divide-slate-100">
                {groupedPrograms.length === 0 ? (
                  <div className="p-12 text-center text-slate-400">
                    <BookOpen className="w-12 h-12 mx-auto text-slate-300 mb-3" />
                    <p className="font-semibold text-slate-600">Không tìm thấy khóa học nào phù hợp với bộ lọc</p>
                    <p className="text-xs text-slate-400 mt-1">Vui lòng chọn lại tiêu chí tìm kiếm hoặc thêm mới khóa học vào Roadmap.</p>
                  </div>
                ) : (
                  groupedPrograms.map(group => (
                    <div key={group.key} className="bg-white">
                      {/* Group Header */}
                      <div className="px-5 py-2.5 bg-slate-50/80 border-y border-slate-200/60 flex items-center justify-between sticky left-0 z-10">
                        <div className="flex items-center space-x-2">
                          <span className="w-2.5 h-2.5 rounded-full bg-blue-600" />
                          <h3 className="font-bold text-xs text-slate-900 uppercase tracking-wider">{group.title}</h3>
                          {group.subtitle && (
                            <span className="text-[11px] text-slate-500 font-medium">({group.subtitle})</span>
                          )}
                        </div>
                      </div>

                      {/* Course Rows */}
                      <div className="divide-y divide-slate-100/80">
                        {group.items.map(program => {
                          const span = getProgramSpan(program);
                          const catInfo = PROGRAM_TYPES.find(t => t.id === program.type) || PROGRAM_TYPES[0];
                          const statusInfo = STATUS_CONFIG[program.status] || STATUS_CONFIG['Planned'];

                          // Calculate Gantt bar column span (1-indexed grid column: start to end+1)
                          const colStart = span.startMonth;
                          const colSpan = Math.max(1, span.endMonth - span.startMonth + 1);

                          return (
                            <div
                              key={program.id}
                              id={`roadmap-item-${program.id}`}
                              className="group hover:bg-slate-50/90 transition-colors py-3 px-4 flex flex-col space-y-2 cursor-pointer"
                              onClick={() => setSelectedProgramDetail(program)}
                            >
                              {/* Row top metadata */}
                              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                                <div className="flex items-center space-x-2.5">
                                  <span className="font-mono font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                                    {program.code}
                                  </span>
                                  <span className="font-bold text-slate-900 text-sm group-hover:text-blue-600 transition-colors">
                                    {program.title}
                                  </span>
                                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${catInfo.bg} ${catInfo.color} ${catInfo.border}`}>
                                    {catInfo.label}
                                  </span>
                                  <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${statusInfo.bg} ${statusInfo.color} ${statusInfo.border}`}>
                                    <span className={`w-1.5 h-1.5 rounded-full ${statusInfo.dot}`} />
                                    {statusInfo.label}
                                  </span>
                                </div>

                                <div className="flex items-center space-x-4 text-slate-500 text-xs">
                                  {/* Duration Month Pill */}
                                  <span className="inline-flex items-center gap-1 font-semibold text-slate-700 bg-slate-100 px-2.5 py-1 rounded-md">
                                    <CalendarRange className="w-3.5 h-3.5 text-blue-600" />
                                    <span>{span.monthRangeText}</span>
                                  </span>

                                  {/* Implementation Dates */}
                                  <span className="text-[11px] text-slate-500 hidden sm:inline">
                                    {span.formattedDates}
                                  </span>

                                  {/* PIC */}
                                  <div className="flex items-center space-x-1.5 bg-slate-50 border border-slate-200 px-2 py-0.5 rounded-md text-slate-700">
                                    <UserCheck className="w-3.5 h-3.5 text-slate-500" />
                                    <span className="font-medium text-slate-800">{program.responsiblePerson}</span>
                                  </div>
                                </div>
                              </div>

                              {/* Visual Gantt Bar Track (12 columns) */}
                              <div className="grid grid-cols-12 gap-1.5 h-8 items-center relative rounded-lg bg-slate-50/70 p-1 border border-slate-200/50">
                                {/* Grid dividers */}
                                {MONTHS.map(m => (
                                  <div key={m.num} className="h-full border-r border-slate-200/60 last:border-r-0" />
                                ))}

                                {/* The Floating Bar */}
                                <div
                                  style={{
                                    gridColumnStart: colStart,
                                    gridColumnEnd: `span ${colSpan}`
                                  }}
                                  className={`absolute top-1 bottom-1 left-0 right-0 mx-1 rounded-md px-3 flex items-center justify-between text-xs font-bold text-white shadow-sm transition-all group-hover:shadow-md ${
                                    program.status === 'Completed'
                                      ? 'bg-gradient-to-r from-emerald-600 to-teal-600'
                                      : program.status === 'In Progress'
                                      ? 'bg-gradient-to-r from-blue-600 to-indigo-600'
                                      : 'bg-gradient-to-r from-amber-500 to-orange-500'
                                  }`}
                                >
                                  <span className="truncate pr-2 text-[11px] flex items-center gap-1.5">
                                    <BookOpen className="w-3 h-3 shrink-0" />
                                    <span className="truncate">{program.title}</span>
                                  </span>
                                  <span className="text-[10px] font-mono shrink-0 bg-black/20 px-1.5 py-0.5 rounded">
                                    {span.monthRangeText}
                                  </span>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODE 2: MASTER PLAN TABLE VIEW (Bảng Kế Hoạch Năm Chi Tiết) */}
      {viewMode === 'table' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-900 text-slate-200 border-b border-slate-800 text-[11px] uppercase tracking-wider font-bold">
                  <th className="py-3.5 px-4">STT</th>
                  <th className="py-3.5 px-4 min-w-[240px]">Tên Khóa Học & Mã Số</th>
                  <th className="py-3.5 px-4 min-w-[160px]">Chương Trình Học</th>
                  <th className="py-3.5 px-4 min-w-[170px]">Thời Gian Triển Khai</th>
                  <th className="py-3.5 px-4 min-w-[160px]">Từ Tháng Đến Tháng</th>
                  <th className="py-3.5 px-4 min-w-[180px]">Người Phụ Trách (PIC)</th>
                  <th className="py-3.5 px-4 min-w-[180px]">Đối Tượng Tham Gia</th>
                  <th className="py-3.5 px-4 min-w-[130px]">Trạng Thái</th>
                  <th className="py-3.5 px-4 text-right">Thao Tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80">
                {filteredPrograms.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-12 text-center text-slate-400">
                      Không tìm thấy khóa học nào phù hợp với bộ lọc.
                    </td>
                  </tr>
                ) : (
                  filteredPrograms.map((prog, index) => {
                    const span = getProgramSpan(prog);
                    const catInfo = PROGRAM_TYPES.find(t => t.id === prog.type) || PROGRAM_TYPES[0];
                    const statusInfo = STATUS_CONFIG[prog.status] || STATUS_CONFIG['Planned'];

                    return (
                      <tr
                        key={prog.id}
                        id={`roadmap-table-row-${prog.id}`}
                        className="hover:bg-slate-50 transition-colors"
                      >
                        <td className="py-3.5 px-4 font-mono text-slate-400 font-bold">{index + 1}</td>
                        <td className="py-3.5 px-4">
                          <div className="flex flex-col">
                            <span className="font-bold text-slate-900 text-sm hover:text-blue-600 cursor-pointer" onClick={() => setSelectedProgramDetail(prog)}>
                              {prog.title}
                            </span>
                            <span className="font-mono text-[11px] text-blue-600 font-semibold">{prog.code}</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className={`inline-block px-2.5 py-1 rounded-full text-[11px] font-bold border ${catInfo.bg} ${catInfo.color} ${catInfo.border}`}>
                            {catInfo.label}
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center space-x-1.5 text-slate-800 font-medium">
                            <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span>{span.formattedDates}</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex flex-col">
                            <span className="font-bold text-slate-800 bg-slate-100 px-2 py-0.5 rounded w-fit text-[11px]">
                              Tháng {span.startMonth} - Tháng {span.endMonth}
                            </span>
                            <span className="text-[10px] text-blue-600 font-semibold mt-0.5">
                              {span.quarterText}
                            </span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center space-x-2">
                            <div className="w-7 h-7 rounded-full bg-blue-100 text-blue-700 font-bold text-xs flex items-center justify-center shrink-0">
                              {prog.responsiblePerson.charAt(0)}
                            </div>
                            <div className="flex flex-col">
                              <span className="font-bold text-slate-900">{prog.responsiblePerson}</span>
                              <span className="text-[10px] text-slate-500">{prog.department}</span>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-slate-600 max-w-xs truncate" title={prog.targetAudience}>
                          {prog.targetAudience}
                        </td>
                        <td className="py-3.5 px-4">
                          <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border ${statusInfo.bg} ${statusInfo.color} ${statusInfo.border}`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${statusInfo.dot}`} />
                            {statusInfo.label}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <div className="flex items-center justify-end space-x-2">
                            <button
                              id={`roadmap-table-view-${prog.id}`}
                              onClick={() => setSelectedProgramDetail(prog)}
                              className="p-1.5 rounded-lg bg-slate-100 hover:bg-blue-50 text-slate-600 hover:text-blue-600 transition-colors"
                              title="Xem chi tiết lộ trình khóa học"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            <button
                              id={`roadmap-table-goto-${prog.id}`}
                              onClick={() => handleNavigateToProgram(prog.id)}
                              className="p-1.5 rounded-lg bg-slate-100 hover:bg-blue-50 text-slate-600 hover:text-blue-600 transition-colors"
                              title="Đi đến quản lý chương trình"
                            >
                              <ExternalLink className="w-4 h-4" />
                            </button>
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

      {/* MODE 3: KANBAN 4 QUARTERS VIEW */}
      {viewMode === 'kanban' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {QUARTERS.map(q => {
            const qPrograms = filteredPrograms.filter(prog => {
              const span = getProgramSpan(prog);
              return !(span.endMonth < q.months[0] || span.startMonth > q.months[2]);
            });

            return (
              <div
                key={q.id}
                className="bg-white rounded-2xl border border-slate-200/80 shadow-sm flex flex-col overflow-hidden"
              >
                {/* Quarter Column Header */}
                <div className={`p-4 border-b ${q.color}`}>
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-bold text-sm tracking-tight">{q.name}</h3>
                      <span className="text-xs opacity-80">{q.range}</span>
                    </div>
                    <span className="w-6 h-6 rounded-full bg-white/80 text-slate-800 font-bold text-xs flex items-center justify-center shadow-xs">
                      {qPrograms.length}
                    </span>
                  </div>
                </div>

                {/* Quarter Cards List */}
                <div className="p-3 space-y-3 flex-1 overflow-y-auto max-h-[700px] bg-slate-50/50">
                  {qPrograms.length === 0 ? (
                    <div className="py-8 text-center text-slate-400 text-xs">
                      Chưa có khóa học trong {q.name}
                    </div>
                  ) : (
                    qPrograms.map(prog => {
                      const span = getProgramSpan(prog);
                      const catInfo = PROGRAM_TYPES.find(t => t.id === prog.type) || PROGRAM_TYPES[0];
                      const statusInfo = STATUS_CONFIG[prog.status] || STATUS_CONFIG['Planned'];

                      return (
                        <div
                          key={prog.id}
                          id={`roadmap-kanban-card-${prog.id}`}
                          onClick={() => setSelectedProgramDetail(prog)}
                          className="bg-white rounded-xl border border-slate-200/80 p-3.5 shadow-xs hover:shadow-md hover:border-blue-300 transition-all cursor-pointer space-y-2.5 group"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-mono text-[10px] font-bold text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded border border-blue-200">
                              {prog.code}
                            </span>
                            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${statusInfo.bg} ${statusInfo.color} ${statusInfo.border}`}>
                              <span className={`w-1.5 h-1.5 rounded-full ${statusInfo.dot}`} />
                              {statusInfo.label}
                            </span>
                          </div>

                          <h4 className="font-bold text-xs text-slate-900 group-hover:text-blue-600 transition-colors line-clamp-2">
                            {prog.title}
                          </h4>

                          <div className="text-[11px] text-slate-600 space-y-1 pt-1 border-t border-slate-100">
                            <div className="flex items-center space-x-1.5">
                              <CalendarRange className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                              <span className="font-semibold text-slate-800">{span.monthRangeText}</span>
                            </div>
                            <div className="flex items-center space-x-1.5 text-slate-500">
                              <Clock className="w-3.5 h-3.5 shrink-0" />
                              <span>{span.formattedDates}</span>
                            </div>
                            <div className="flex items-center space-x-1.5 text-slate-700 pt-1">
                              <UserCheck className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              <span className="truncate">{prog.responsiblePerson}</span>
                            </div>
                          </div>

                          <div className="pt-2 flex items-center justify-between text-[10px] text-slate-400 border-t border-slate-100">
                            <span className={`px-2 py-0.5 rounded ${catInfo.bg} ${catInfo.color} font-semibold`}>
                              {catInfo.label}
                            </span>
                            <span className="text-blue-600 font-bold group-hover:translate-x-0.5 transition-transform">
                              Chi tiết →
                            </span>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 5. QUICK COURSE DETAIL DRAWER / MODAL */}
      {selectedProgramDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-200 p-6 space-y-6">
            {/* Header */}
            <div className="flex items-start justify-between border-b border-slate-200 pb-4">
              <div className="space-y-1">
                <div className="flex items-center space-x-2">
                  <span className="font-mono text-xs font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                    {selectedProgramDetail.code}
                  </span>
                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${STATUS_CONFIG[selectedProgramDetail.status].bg} ${STATUS_CONFIG[selectedProgramDetail.status].color} ${STATUS_CONFIG[selectedProgramDetail.status].border}`}>
                    {STATUS_CONFIG[selectedProgramDetail.status].label}
                  </span>
                </div>
                <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                  {selectedProgramDetail.title}
                </h2>
              </div>
              <button
                onClick={() => setSelectedProgramDetail(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Details Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="bg-slate-50 rounded-xl p-3.5 space-y-1">
                <span className="text-slate-500 block font-medium">Chương trình / Lĩnh vực:</span>
                <span className="font-bold text-slate-900 text-sm">
                  {PROGRAM_TYPES.find(t => t.id === selectedProgramDetail.type)?.label || selectedProgramDetail.type}
                </span>
              </div>

              <div className="bg-slate-50 rounded-xl p-3.5 space-y-1">
                <span className="text-slate-500 block font-medium">Người phụ trách (PIC):</span>
                <span className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
                  <UserCheck className="w-4 h-4 text-blue-600" />
                  {selectedProgramDetail.responsiblePerson}
                </span>
              </div>

              <div className="bg-slate-50 rounded-xl p-3.5 space-y-1">
                <span className="text-slate-500 block font-medium">Thời gian từ tháng đến tháng:</span>
                <span className="font-bold text-blue-700 text-sm flex items-center gap-1.5">
                  <CalendarRange className="w-4 h-4 text-blue-600" />
                  {getProgramSpan(selectedProgramDetail).monthRangeText}
                </span>
              </div>

              <div className="bg-slate-50 rounded-xl p-3.5 space-y-1">
                <span className="text-slate-500 block font-medium">Thời gian triển khai thực tế:</span>
                <span className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-slate-500" />
                  {getProgramSpan(selectedProgramDetail).formattedDates}
                </span>
              </div>

              <div className="bg-slate-50 rounded-xl p-3.5 space-y-1">
                <span className="text-slate-500 block font-medium">Phòng ban áp dụng:</span>
                <span className="font-bold text-slate-900 text-sm">
                  {selectedProgramDetail.department}
                </span>
              </div>

              <div className="bg-slate-50 rounded-xl p-3.5 space-y-1">
                <span className="text-slate-500 block font-medium">Ngân sách dự kiến:</span>
                <span className="font-bold text-emerald-700 text-sm">
                  {selectedProgramDetail.budget ? `${selectedProgramDetail.budget.toLocaleString('vi-VN')} VND` : 'Chưa thiết lập'}
                </span>
              </div>
            </div>

            {/* Description & Target Audience */}
            <div className="space-y-3 text-xs">
              <div>
                <h4 className="font-bold text-slate-900 mb-1">Mục tiêu & Nội dung khóa học:</h4>
                <p className="text-slate-600 leading-relaxed bg-slate-50 p-3 rounded-xl border border-slate-200/60">
                  {selectedProgramDetail.description}
                </p>
              </div>

              <div>
                <h4 className="font-bold text-slate-900 mb-1">Đối tượng học viên:</h4>
                <p className="text-slate-600 bg-slate-50 p-3 rounded-xl border border-slate-200/60">
                  {selectedProgramDetail.targetAudience}
                </p>
              </div>
            </div>

            {/* Modules breakdown */}
            <div className="space-y-2">
              <h4 className="font-bold text-xs text-slate-900 flex items-center justify-between">
                <span>Danh sách học phần / chuyên đề ({modules.filter(m => m.programId === selectedProgramDetail.id).length}):</span>
              </h4>
              <div className="space-y-1.5 max-h-40 overflow-y-auto">
                {modules.filter(m => m.programId === selectedProgramDetail.id).length === 0 ? (
                  <p className="text-xs text-slate-400 italic">Chưa có học phần chi tiết.</p>
                ) : (
                  modules.filter(m => m.programId === selectedProgramDetail.id).map(m => (
                    <div key={m.id} className="flex items-center justify-between bg-slate-50 p-2.5 rounded-lg text-xs border border-slate-200/60">
                      <span className="font-semibold text-slate-800">{m.title}</span>
                      <span className="text-slate-500 font-mono">{m.durationHours} giờ</span>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Footer Actions */}
            <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-200">
              <button
                onClick={() => setSelectedProgramDetail(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors"
              >
                Đóng
              </button>
              <button
                id="roadmap-drawer-goto-btn"
                onClick={() => {
                  const id = selectedProgramDetail.id;
                  setSelectedProgramDetail(null);
                  handleNavigateToProgram(id);
                }}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-500 text-white transition-all shadow-md shadow-blue-600/30 flex items-center gap-1.5"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Xem Chi Tiết Chương Trình</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 6. MODAL THÊM KHÓA HỌC NHANH VÀO ROADMAP */}
      {isAddModalOpen && (
        <QuickAddCourseModal
          isOpen={isAddModalOpen}
          onClose={() => setIsAddModalOpen(false)}
          defaultYear={selectedYear}
          onSave={(newProg) => {
            addProgram(newProg);
            setIsAddModalOpen(false);
          }}
        />
      )}
    </div>
  );
};

interface QuickAddModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultYear: number;
  onSave: (data: Omit<TrainingProgram, 'id' | 'createdAt' | 'updatedAt'>) => void;
}

const QuickAddCourseModal: React.FC<QuickAddModalProps> = ({
  isOpen,
  onClose,
  defaultYear,
  onSave
}) => {
  const [formData, setFormData] = useState<QuickAddFormData>({
    code: `CRS-${defaultYear}-${Math.floor(100 + Math.random() * 900)}`,
    title: '',
    description: '',
    type: 'Technical',
    department: 'All',
    targetAudience: 'Toàn bộ nhân sự hoặc vị trí chuyên môn',
    responsiblePerson: 'Trần Thị Mai (HR Director)',
    startDate: `${defaultYear}-01-15`,
    endDate: `${defaultYear}-03-30`,
    status: 'Planned',
    budget: 50000000,
    location: 'Hội trường chính & Hybrid'
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title.trim()) return;

    onSave({
      code: formData.code,
      title: formData.title,
      description: formData.description,
      type: formData.type,
      department: formData.department,
      targetAudience: formData.targetAudience,
      responsiblePerson: formData.responsiblePerson,
      startDate: formData.startDate,
      endDate: formData.endDate,
      status: formData.status,
      passingScore: 70,
      scoringWeights: {
        preTestWeight: 0.2,
        postTestWeight: 0.3,
        assignmentWeight: 0.2,
        practicalWeight: 0.3,
        passingScore: 70
      },
      budget: Number(formData.budget) || 0,
      location: formData.location
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in">
      <div className="bg-white rounded-2xl max-w-xl w-full p-6 space-y-5 shadow-2xl border border-slate-200">
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Plus className="w-4 h-4 text-blue-600" />
            Thêm Khóa Học Vào Kế Hoạch Năm {defaultYear}
          </h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-700 font-semibold mb-1">Mã khóa học *</label>
              <input
                type="text"
                required
                value={formData.code}
                onChange={e => setFormData({ ...formData, code: e.target.value })}
                className="w-full px-3 py-1.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-blue-500 font-mono"
              />
            </div>
            <div>
              <label className="block text-slate-700 font-semibold mb-1">Chương trình / Lĩnh vực *</label>
              <select
                value={formData.type}
                onChange={e => setFormData({ ...formData, type: e.target.value as ProgramType })}
                className="w-full px-3 py-1.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-blue-500 bg-white"
              >
                {PROGRAM_TYPES.map(pt => (
                  <option key={pt.id} value={pt.id}>{pt.label}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-slate-700 font-semibold mb-1">Tên khóa học / Chuyên đề *</label>
            <input
              type="text"
              required
              placeholder="VD: Kỹ Năng Lãnh Đạo Cấp Trung 2026..."
              value={formData.title}
              onChange={e => setFormData({ ...formData, title: e.target.value })}
              className="w-full px-3 py-1.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-700 font-semibold mb-1">Thời gian bắt đầu *</label>
              <input
                type="date"
                required
                value={formData.startDate}
                onChange={e => setFormData({ ...formData, startDate: e.target.value })}
                className="w-full px-3 py-1.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-slate-700 font-semibold mb-1">Thời gian kết thúc *</label>
              <input
                type="date"
                required
                value={formData.endDate}
                onChange={e => setFormData({ ...formData, endDate: e.target.value })}
                className="w-full px-3 py-1.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-700 font-semibold mb-1">Người phụ trách (PIC) *</label>
              <input
                type="text"
                required
                placeholder="VD: Trần Thị Mai (HR Director)"
                value={formData.responsiblePerson}
                onChange={e => setFormData({ ...formData, responsiblePerson: e.target.value })}
                className="w-full px-3 py-1.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-slate-700 font-semibold mb-1">Trạng thái triển khai</label>
              <select
                value={formData.status}
                onChange={e => setFormData({ ...formData, status: e.target.value as ProgramStatus })}
                className="w-full px-3 py-1.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-blue-500 bg-white"
              >
                <option value="Planned">Kế hoạch</option>
                <option value="In Progress">Đang triển khai</option>
                <option value="Completed">Đã hoàn thành</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-700 font-semibold mb-1">Phòng ban áp dụng</label>
              <input
                type="text"
                value={formData.department}
                onChange={e => setFormData({ ...formData, department: e.target.value })}
                placeholder="All / Phòng Kỹ thuật..."
                className="w-full px-3 py-1.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-slate-700 font-semibold mb-1">Ngân sách dự kiến (VND)</label>
              <input
                type="number"
                value={formData.budget}
                onChange={e => setFormData({ ...formData, budget: Number(e.target.value) })}
                className="w-full px-3 py-1.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-slate-700 font-semibold mb-1">Mục tiêu & Mô tả khóa học</label>
            <textarea
              rows={2}
              value={formData.description}
              onChange={e => setFormData({ ...formData, description: e.target.value })}
              placeholder="Mô tả nội dung đào tạo chính..."
              className="w-full px-3 py-1.5 rounded-lg border border-slate-300 focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="flex items-center justify-end space-x-3 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-semibold"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold shadow-md shadow-blue-600/30"
            >
              Lưu Vào Roadmap
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

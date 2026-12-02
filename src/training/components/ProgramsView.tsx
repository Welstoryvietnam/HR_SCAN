import React, { useState, useMemo } from 'react';
import {
  GraduationCap,
  Plus,
  Search,
  Filter,
  Calendar,
  Clock,
  Users,
  Layers,
  CheckCircle2,
  Copy,
  Edit2,
  Trash2,
  FileSpreadsheet,
  ArrowRight,
  BookOpen,
  LayoutGrid,
  List,
  SlidersHorizontal,
  RotateCcw,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  TrendingUp,
  Building2,
  MapPin,
  Check,
  X,
  ShieldAlert,
  Award,
  Wallet,
  Sparkles,
  Info,
  Sliders
} from 'lucide-react';
import { useTraining } from '../context/TrainingContext';
import { TrainingProgram, ProgramStatus, ProgramType } from '../types';
import { getProgramProgress, getProgramTotalHours, exportToExcel, formatVND } from '../utils/calculations';
import { ProgramDetailDrawer } from './ProgramDetailDrawer';
import { CurriculumTemplatesModal } from './CurriculumTemplatesModal';
import { WELSTORY_CURRICULUM_TEMPLATES } from '../curriculumTemplates';
import { ROLE_CONFIGS } from '../utils/rbac';

interface ProgramsViewProps {
  initialSelectedProgramId?: string | null;
  setActiveTab?: (tab: any) => void;
}

const statusColors: Record<ProgramStatus, { bg: string; text: string; border: string; dot: string }> = {
  'Planned': { bg: 'bg-slate-50', text: 'text-slate-700', border: 'border-slate-300', dot: 'bg-slate-400' },
  'In Progress': { bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200', dot: 'bg-blue-600' },
  'Completed': { bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200', dot: 'bg-emerald-600' },
  'Cancelled': { bg: 'bg-red-50', text: 'text-red-700', border: 'border-red-200', dot: 'bg-red-600' },
  'On Hold': { bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200', dot: 'bg-amber-600' }
};

const PROGRAM_TYPES: ProgramType[] = [
  'Thăng tiến',
  'Hội nhập',
  'Nguồn kế cận',
  'Tuyển ngoài',
  'Leadership',
  'Technical',
  'Soft Skills',
  'Onboarding',
  'Compliance',
  'Sales & Marketing'
];

type SortField =
  | 'startDate_desc'
  | 'startDate_asc'
  | 'title_asc'
  | 'title_desc'
  | 'code_asc'
  | 'progress_desc'
  | 'hours_desc'
  | 'trainees_desc'
  | 'budget_desc';

export const ProgramsView: React.FC<ProgramsViewProps> = ({ initialSelectedProgramId, setActiveTab }) => {
  const {
    programs,
    modules,
    sessions,
    enrollments,
    results,
    addProgram,
    updateProgram,
    deleteProgram,
    cloneProgram,
    settings,
    currentUser
  } = useTraining();

  const roleConfig = ROLE_CONFIGS[currentUser.role] || ROLE_CONFIGS.admin;

  // Search, Filters & Sorting State
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [typeFilter, setTypeFilter] = useState<string>('ALL');
  const [departmentFilter, setDepartmentFilter] = useState<string>('ALL');
  const [sortBy, setSortBy] = useState<SortField>('startDate_desc');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');

  // Pagination State
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [itemsPerPage, setItemsPerPage] = useState<number>(9);

  // Modals & Drawers
  const [selectedProgramId, setSelectedProgramId] = useState<string | null>(initialSelectedProgramId || null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isTemplatesModalOpen, setIsTemplatesModalOpen] = useState(false);
  const [editingProgram, setEditingProgram] = useState<TrainingProgram | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [actionSuccessToast, setActionSuccessToast] = useState<string | null>(null);

  // Form State for Create / Edit
  const [formData, setFormData] = useState<{
    code: string;
    title: string;
    description: string;
    type: ProgramType;
    targetAudience: string;
    department: string;
    responsiblePerson: string;
    startDate: string;
    endDate: string;
    status: ProgramStatus;
    passingScore: number;
    budget: number;
    location: string;
  }>({
    code: '',
    title: '',
    description: '',
    type: 'Leadership',
    targetAudience: '',
    department: 'All',
    responsiblePerson: '',
    startDate: new Date().toISOString().slice(0, 10),
    endDate: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
    status: 'Planned',
    passingScore: 70,
    budget: 50000000,
    location: 'Hội trường Innovation Hall'
  });

  // Validation Errors State
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  const showToast = (message: string) => {
    setActionSuccessToast(message);
    setTimeout(() => {
      setActionSuccessToast(null);
    }, 4000);
  };

  // Distinct Departments from existing programs
  const distinctDepartments = useMemo(() => {
    const set = new Set<string>();
    programs.forEach(p => {
      if (p.department && p.department.trim()) set.add(p.department);
    });
    return Array.from(set).sort();
  }, [programs]);

  // Overall Statistics across all programs in real data
  const stats = useMemo(() => {
    const total = programs.length;
    const inProgress = programs.filter(p => p.status === 'In Progress').length;
    const completed = programs.filter(p => p.status === 'Completed').length;
    const planned = programs.filter(p => p.status === 'Planned').length;
    const totalHours = programs.reduce((sum, p) => sum + getProgramTotalHours(p.id, modules), 0);
    const totalEnrollments = enrollments.length;
    
    // Average progress of active/all programs
    const avgProgress = total > 0
      ? Math.round(programs.reduce((sum, p) => sum + getProgramProgress(p.id, modules), 0) / total)
      : 0;

    return {
      total,
      inProgress,
      completed,
      planned,
      totalHours,
      totalEnrollments,
      avgProgress
    };
  }, [programs, modules, enrollments]);

  // Handle Opening Create Modal
  const handleOpenCreate = () => {
    const nextNum = (programs.length + 1).toString().padStart(3, '0');
    setFormData({
      code: `PRG-${nextNum}`,
      title: '',
      description: '',
      type: 'Technical',
      targetAudience: 'Toàn thể nhân viên hoặc đội ngũ kỹ thuật',
      department: 'All',
      responsiblePerson: currentUser.name || 'Trần Thị Mai',
      startDate: new Date().toISOString().slice(0, 10),
      endDate: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
      status: 'Planned',
      passingScore: 70,
      budget: 45000000,
      location: 'Phòng đào tạo Trụ sở chính / Trực tuyến'
    });
    setFormErrors({});
    setEditingProgram(null);
    setIsCreateModalOpen(true);
  };

  // Handle Opening Edit Modal
  const handleOpenEdit = (program: TrainingProgram) => {
    setFormData({
      code: program.code,
      title: program.title,
      description: program.description || '',
      type: program.type,
      targetAudience: program.targetAudience || '',
      department: program.department || 'All',
      responsiblePerson: program.responsiblePerson || '',
      startDate: program.startDate || new Date().toISOString().slice(0, 10),
      endDate: program.endDate || new Date().toISOString().slice(0, 10),
      status: program.status,
      passingScore: program.passingScore ?? 70,
      budget: program.budget || 0,
      location: program.location || ''
    });
    setFormErrors({});
    setEditingProgram(program);
    setIsCreateModalOpen(true);
  };

  // Form Validation Logic
  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};

    // 1. Code Validation
    if (!formData.code.trim()) {
      errors.code = 'Mã chương trình không được để trống';
    } else if (!/^[A-Za-z0-9_-]+$/.test(formData.code.trim())) {
      errors.code = 'Mã chương trình chỉ được chứa chữ cái, số, gạch nối (-) hoặc gạch dưới (_)';
    } else {
      // Check duplicate code
      const duplicate = programs.find(
        p => p.code.toLowerCase() === formData.code.trim().toLowerCase() && p.id !== editingProgram?.id
      );
      if (duplicate) {
        errors.code = `Mã chương trình '${formData.code.trim()}' đã tồn tại`;
      }
    }

    // 2. Title Validation
    if (!formData.title.trim()) {
      errors.title = 'Tên chương trình không được để trống';
    } else if (formData.title.trim().length < 3) {
      errors.title = 'Tên chương trình phải có ít nhất 3 ký tự';
    } else if (formData.title.trim().length > 150) {
      errors.title = 'Tên chương trình không được vượt quá 150 ký tự';
    }

    // 3. Responsible Person
    if (!formData.responsiblePerson.trim()) {
      errors.responsiblePerson = 'Người phụ trách (PIC) không được để trống';
    }

    // 4. Date Validation
    if (!formData.startDate) {
      errors.startDate = 'Vui lòng chọn ngày bắt đầu';
    }
    if (!formData.endDate) {
      errors.endDate = 'Vui lòng chọn ngày kết thúc';
    }
    if (formData.startDate && formData.endDate) {
      if (new Date(formData.endDate) < new Date(formData.startDate)) {
        errors.endDate = 'Ngày kết thúc không được trước ngày bắt đầu';
      }
    }

    // 5. Passing Score
    if (isNaN(formData.passingScore) || formData.passingScore < 0 || formData.passingScore > 100) {
      errors.passingScore = 'Điểm đạt yêu cầu phải nằm trong khoảng từ 0 đến 100';
    }

    // 6. Budget
    if (isNaN(formData.budget) || formData.budget < 0) {
      errors.budget = 'Ngân sách dự kiến không được là số âm';
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Submit Save
  const handleSaveProgram = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    if (editingProgram) {
      updateProgram(editingProgram.id, {
        ...formData,
        code: formData.code.trim().toUpperCase(),
        title: formData.title.trim(),
        description: formData.description.trim(),
        responsiblePerson: formData.responsiblePerson.trim(),
        location: formData.location.trim(),
        scoringWeights: {
          ...editingProgram.scoringWeights,
          passingScore: formData.passingScore
        }
      });
      showToast(`Đã cập nhật chương trình: ${formData.title.trim()}`);
    } else {
      addProgram({
        ...formData,
        code: formData.code.trim().toUpperCase(),
        title: formData.title.trim(),
        description: formData.description.trim(),
        responsiblePerson: formData.responsiblePerson.trim(),
        location: formData.location.trim(),
        scoringWeights: {
          ...settings.defaultScoringWeights,
          passingScore: formData.passingScore
        },
        documents: []
      });
      showToast(`Đã tạo mới chương trình: ${formData.title.trim()}`);
    }
    setIsCreateModalOpen(false);
  };

  // Direct status update
  const handleQuickStatusChange = (programId: string, newStatus: ProgramStatus) => {
    if (!roleConfig.permissions.canEditProgram) return;
    updateProgram(programId, { status: newStatus });
    showToast(`Đã đổi trạng thái chương trình sang "${newStatus}"`);
  };

  // Clone Program
  const handleClone = (program: TrainingProgram) => {
    if (!roleConfig.permissions.canCreateProgram) return;
    cloneProgram(program.id);
    showToast(`Đã sao chép chương trình: ${program.title}`);
  };

  // Delete Program
  const handleConfirmDelete = () => {
    if (!deleteConfirmId) return;
    const target = programs.find(p => p.id === deleteConfirmId);
    deleteProgram(deleteConfirmId);
    showToast(`Đã xóa vĩnh viễn chương trình: ${target?.title || deleteConfirmId}`);
    setDeleteConfirmId(null);
  };

  // Excel Export
  const handleExportExcel = () => {
    const data = filteredAndSortedPrograms.map(p => {
      const pModules = modules.filter(m => m.programId === p.id);
      const pEnrollments = enrollments.filter(e => e.programId === p.id);
      const pSessions = sessions.filter(s => s.programId === p.id);
      return {
        'Mã Chương Trình': p.code,
        'Tên Chương Trình': p.title,
        'Phân Loại': p.type,
        'Phòng Ban': p.department,
        'Đối Tượng': p.targetAudience,
        'Người Phụ Trách': p.responsiblePerson,
        'Địa Điểm': p.location || 'N/A',
        'Ngày Bắt Đầu': p.startDate,
        'Ngày Kết Thúc': p.endDate,
        'Trạng Thái': p.status,
        'Số Module': pModules.length,
        'Số Buổi Học': pSessions.length,
        'Số Học Viên Ghi Danh': pEnrollments.length,
        'Tổng Thời Lượng (Giờ)': getProgramTotalHours(p.id, modules),
        'Tiến Độ Hoàn Thành (%)': `${getProgramProgress(p.id, modules)}%`,
        'Điểm Đạt Chuẩn': p.passingScore,
        'Ngân Sách (VNĐ)': p.budget || 0
      };
    });
    exportToExcel(data, 'Danh_Sach_Chuong_Trinh_Dao_Tao', 'Programs');
    showToast('Đã xuất danh sách chương trình ra tệp Excel!');
  };

  // Reset Filters
  const handleResetFilters = () => {
    setSearchTerm('');
    setStatusFilter('ALL');
    setTypeFilter('ALL');
    setDepartmentFilter('ALL');
    setSortBy('startDate_desc');
    setCurrentPage(1);
  };

  const isFilterActive =
    searchTerm.trim() !== '' ||
    statusFilter !== 'ALL' ||
    typeFilter !== 'ALL' ||
    departmentFilter !== 'ALL';

  // Filter & Sort Logic
  const filteredAndSortedPrograms = useMemo(() => {
    const term = searchTerm.toLowerCase().trim();

    const filtered = programs.filter(p => {
      const matchesSearch =
        !term ||
        p.title.toLowerCase().includes(term) ||
        p.code.toLowerCase().includes(term) ||
        (p.responsiblePerson && p.responsiblePerson.toLowerCase().includes(term)) ||
        (p.description && p.description.toLowerCase().includes(term)) ||
        (p.targetAudience && p.targetAudience.toLowerCase().includes(term)) ||
        (p.department && p.department.toLowerCase().includes(term)) ||
        (p.location && p.location.toLowerCase().includes(term));

      const matchesStatus = statusFilter === 'ALL' || p.status === statusFilter;
      const matchesType = typeFilter === 'ALL' || p.type === typeFilter;
      const matchesDept = departmentFilter === 'ALL' || p.department === departmentFilter;

      return matchesSearch && matchesStatus && matchesType && matchesDept;
    });

    // Sorting
    return filtered.sort((a, b) => {
      switch (sortBy) {
        case 'startDate_desc':
          return new Date(b.startDate).getTime() - new Date(a.startDate).getTime();
        case 'startDate_asc':
          return new Date(a.startDate).getTime() - new Date(b.startDate).getTime();
        case 'title_asc':
          return a.title.localeCompare(b.title, 'vi');
        case 'title_desc':
          return b.title.localeCompare(a.title, 'vi');
        case 'code_asc':
          return a.code.localeCompare(b.code);
        case 'progress_desc':
          return getProgramProgress(b.id, modules) - getProgramProgress(a.id, modules);
        case 'hours_desc':
          return getProgramTotalHours(b.id, modules) - getProgramTotalHours(a.id, modules);
        case 'trainees_desc': {
          const aCount = enrollments.filter(e => e.programId === a.id).length;
          const bCount = enrollments.filter(e => e.programId === b.id).length;
          return bCount - aCount;
        }
        case 'budget_desc':
          return (b.budget || 0) - (a.budget || 0);
        default:
          return 0;
      }
    });
  }, [programs, searchTerm, statusFilter, typeFilter, departmentFilter, sortBy, modules, enrollments]);

  // Pagination Calculations
  const totalItems = filteredAndSortedPrograms.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / itemsPerPage));
  const validCurrentPage = Math.min(currentPage, totalPages);

  const paginatedPrograms = useMemo(() => {
    const startIndex = (validCurrentPage - 1) * itemsPerPage;
    return filteredAndSortedPrograms.slice(startIndex, startIndex + itemsPerPage);
  }, [filteredAndSortedPrograms, validCurrentPage, itemsPerPage]);

  const targetDeleteProgram = useMemo(() => {
    if (!deleteConfirmId) return null;
    const prog = programs.find(p => p.id === deleteConfirmId);
    if (!prog) return null;
    const pModules = modules.filter(m => m.programId === prog.id);
    const pSessions = sessions.filter(s => s.programId === prog.id);
    const pEnrollments = enrollments.filter(e => e.programId === prog.id);
    return {
      program: prog,
      moduleCount: pModules.length,
      sessionCount: pSessions.length,
      enrollmentCount: pEnrollments.length
    };
  }, [deleteConfirmId, programs, modules, sessions, enrollments]);

  return (
    <div id="programs-view-container" className="space-y-6">
      {/* Toast Notification */}
      {actionSuccessToast && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center space-x-2 bg-slate-900 text-white px-4 py-3 rounded-2xl shadow-xl border border-slate-700 animate-in fade-in slide-in-from-bottom-2 text-xs font-medium">
          <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
          <span>{actionSuccessToast}</span>
        </div>
      )}

      {/* Top Statistics Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-slate-500">Tổng chương trình</span>
            <GraduationCap className="h-4 w-4 text-blue-600" />
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-xl font-bold text-slate-900">{stats.total}</span>
            <span className="text-[10px] text-slate-400 font-medium">100%</span>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-blue-700">Đang triển khai</span>
            <span className="w-2 h-2 rounded-full bg-blue-600 animate-pulse"></span>
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-xl font-bold text-blue-700">{stats.inProgress}</span>
            <span className="text-[10px] text-blue-600/80 font-semibold">
              {stats.total > 0 ? Math.round((stats.inProgress / stats.total) * 100) : 0}%
            </span>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-emerald-700">Đã hoàn thành</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-xl font-bold text-emerald-700">{stats.completed}</span>
            <span className="text-[10px] text-emerald-600 font-semibold">
              {stats.total > 0 ? Math.round((stats.completed / stats.total) * 100) : 0}%
            </span>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-slate-600">Lên kế hoạch</span>
            <Calendar className="h-4 w-4 text-slate-400" />
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-xl font-bold text-slate-800">{stats.planned}</span>
            <span className="text-[10px] text-slate-400 font-medium">Sắp chạy</span>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-indigo-700">Tổng thời lượng</span>
            <Clock className="h-4 w-4 text-indigo-600" />
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-xl font-bold text-indigo-900">{stats.totalHours}h</span>
            <span className="text-[10px] text-indigo-600 font-medium">Toàn hệ thống</span>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-purple-700">Lượt học viên</span>
            <Users className="h-4 w-4 text-purple-600" />
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-xl font-bold text-purple-900">{stats.totalEnrollments}</span>
            <span className="text-[10px] text-purple-600 font-semibold">Ghi danh</span>
          </div>
        </div>
      </div>

      {/* Top Controls & Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
        <div>
          <div className="flex items-center space-x-2">
            <h2 className="text-xl font-bold text-slate-900">Quản Lý Chương Trình Đào Tạo</h2>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200">
              {filteredAndSortedPrograms.length} khóa học
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Quản trị vòng đời kế hoạch đào tạo, phân bổ module, lịch trình, giảng viên và theo dõi tiến độ thời gian thực
          </p>
        </div>

        <div className="flex items-center flex-wrap gap-2.5">
          {/* View mode toggle */}
          <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200">
            <button
              onClick={() => setViewMode('grid')}
              title="Dạng thẻ (Grid View)"
              className={`p-1.5 rounded-lg text-xs font-semibold transition-all ${
                viewMode === 'grid'
                  ? 'bg-white text-blue-600 shadow-2xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
            <button
              onClick={() => setViewMode('table')}
              title="Dạng bảng (Table View)"
              className={`p-1.5 rounded-lg text-xs font-semibold transition-all ${
                viewMode === 'table'
                  ? 'bg-white text-blue-600 shadow-2xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <List className="h-4 w-4" />
            </button>
          </div>

          <button
            id="export-programs-excel-btn"
            onClick={handleExportExcel}
            className="flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
          >
            <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
            <span>Xuất Excel</span>
          </button>

          {roleConfig.permissions.canCreateProgram && (
            <>
              <button
                id="open-curriculum-templates-btn"
                onClick={() => setIsTemplatesModalOpen(true)}
                className="flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-xs font-semibold transition-colors cursor-pointer"
              >
                <BookOpen className="h-4 w-4" />
                <span>Khung mẫu chuẩn ({WELSTORY_CURRICULUM_TEMPLATES.length})</span>
              </button>
              <button
                id="create-program-btn"
                onClick={handleOpenCreate}
                className="flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-sm shadow-blue-600/20 transition-all cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                <span>Tạo chương trình mới</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs space-y-3">
        <div className="flex flex-col lg:flex-row gap-3">
          {/* Search Input */}
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Tìm theo mã, tên chương trình, người phụ trách, phòng ban, đối tượng..."
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full pl-10 pr-9 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
            />
            {searchTerm && (
              <button
                onClick={() => {
                  setSearchTerm('');
                  setCurrentPage(1);
                }}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Filters Row */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Status Filter */}
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 focus:outline-hidden focus:border-blue-500"
            >
              <option value="ALL">Tất cả trạng thái ({programs.length})</option>
              <option value="Planned">Planned - Kế hoạch ({programs.filter(p => p.status === 'Planned').length})</option>
              <option value="In Progress">In Progress - Đang chạy ({programs.filter(p => p.status === 'In Progress').length})</option>
              <option value="Completed">Completed - Hoàn thành ({programs.filter(p => p.status === 'Completed').length})</option>
              <option value="On Hold">On Hold - Tạm dừng ({programs.filter(p => p.status === 'On Hold').length})</option>
              <option value="Cancelled">Cancelled - Hủy bỏ ({programs.filter(p => p.status === 'Cancelled').length})</option>
            </select>

            {/* Type Filter */}
            <select
              value={typeFilter}
              onChange={(e) => {
                setTypeFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 focus:outline-hidden focus:border-blue-500"
            >
              <option value="ALL">Tất cả loại đào tạo</option>
              {PROGRAM_TYPES.map(type => (
                <option key={type} value={type}>{type}</option>
              ))}
            </select>

            {/* Department Filter */}
            <select
              value={departmentFilter}
              onChange={(e) => {
                setDepartmentFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 focus:outline-hidden focus:border-blue-500"
            >
              <option value="ALL">Tất cả phòng ban</option>
              {distinctDepartments.map(dept => (
                <option key={dept} value={dept}>{dept}</option>
              ))}
            </select>

            {/* Sort Select */}
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortField)}
              className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 focus:outline-hidden focus:border-blue-500"
            >
              <option value="startDate_desc">Mới nhất (Ngày bắt đầu ↓)</option>
              <option value="startDate_asc">Cũ nhất (Ngày bắt đầu ↑)</option>
              <option value="title_asc">Tên chương trình (A → Z)</option>
              <option value="title_desc">Tên chương trình (Z → A)</option>
              <option value="code_asc">Mã chương trình (A → Z)</option>
              <option value="progress_desc">Tiến độ cao nhất</option>
              <option value="hours_desc">Thời lượng nhiều nhất</option>
              <option value="trainees_desc">Nhiều học viên nhất</option>
              <option value="budget_desc">Ngân sách cao nhất</option>
            </select>

            {/* Reset Filters Button */}
            {isFilterActive && (
              <button
                onClick={handleResetFilters}
                className="flex items-center space-x-1 px-3 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-700 text-xs font-semibold transition-colors"
                title="Xóa toàn bộ bộ lọc"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Đặt lại</span>
              </button>
            )}
          </div>
        </div>

        {/* Filter Summary Tags */}
        <div className="flex flex-wrap items-center justify-between text-xs text-slate-500 pt-1 border-t border-slate-100">
          <div className="flex items-center space-x-2">
            <span>
              Hiển thị <strong className="text-slate-800">{paginatedPrograms.length}</strong> / <strong className="text-slate-800">{totalItems}</strong> kết quả
            </span>
            {isFilterActive && (
              <span className="text-[11px] bg-blue-50 text-blue-600 px-2 py-0.5 rounded-md font-medium">
                (Đang áp dụng bộ lọc)
              </span>
            )}
          </div>

          <div className="flex items-center space-x-2">
            <span className="text-slate-400">Hiển thị mỗi trang:</span>
            {[6, 9, 12, 18, 24].map((size) => (
              <button
                key={size}
                onClick={() => {
                  setItemsPerPage(size);
                  setCurrentPage(1);
                }}
                className={`px-2 py-0.5 rounded-md font-semibold text-xs transition-colors ${
                  itemsPerPage === size
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {size}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Content: Grid or Table */}
      {paginatedPrograms.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center shadow-2xs space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
            <GraduationCap className="h-7 w-7" />
          </div>
          <h3 className="font-bold text-slate-800 text-base">Không tìm thấy chương trình đào tạo nào</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Không có dữ liệu phù hợp với từ khóa tìm kiếm hoặc các tiêu chí lọc hiện tại. Hãy thử thay đổi bộ lọc hoặc tạo mới.
          </p>
          {isFilterActive && (
            <button
              onClick={handleResetFilters}
              className="mt-2 inline-flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-semibold transition-colors"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Xóa các bộ lọc đang chọn</span>
            </button>
          )}
        </div>
      ) : viewMode === 'grid' ? (
        /* GRID CARDS VIEW */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {paginatedPrograms.map((program) => {
            const programModules = modules.filter(m => m.programId === program.id);
            const programEnrollments = enrollments.filter(e => e.programId === program.id);
            const programSessions = sessions.filter(s => s.programId === program.id);
            const progress = getProgramProgress(program.id, modules);
            const totalHours = getProgramTotalHours(program.id, modules);
            const statusStyle = statusColors[program.status] || statusColors['Planned'];

            return (
              <div
                key={program.id}
                className="bg-white rounded-2xl border border-slate-200 shadow-2xs hover:shadow-md transition-all flex flex-col justify-between overflow-hidden group"
              >
                {/* Card Top */}
                <div className="p-5 border-b border-slate-100">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center space-x-2">
                      <span className="text-[11px] font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-md border border-blue-100">
                        {program.code}
                      </span>
                      <span className="text-[11px] font-medium text-slate-500">
                        {program.type}
                      </span>
                    </div>

                    {/* Status Pill with Dropdown Change option for authorized users */}
                    {roleConfig.permissions.canEditProgram ? (
                      <select
                        value={program.status}
                        onChange={(e) => handleQuickStatusChange(program.id, e.target.value as ProgramStatus)}
                        className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${statusStyle.bg} ${statusStyle.text} ${statusStyle.border} focus:outline-hidden cursor-pointer`}
                      >
                        <option value="Planned">Planned</option>
                        <option value="In Progress">In Progress</option>
                        <option value="Completed">Completed</option>
                        <option value="On Hold">On Hold</option>
                        <option value="Cancelled">Cancelled</option>
                      </select>
                    ) : (
                      <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border flex items-center space-x-1.5 ${statusStyle.bg} ${statusStyle.text} ${statusStyle.border}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${statusStyle.dot}`}></span>
                        <span>{program.status}</span>
                      </span>
                    )}
                  </div>

                  <h3
                    onClick={() => setSelectedProgramId(program.id)}
                    className="font-bold text-slate-900 text-base mt-2.5 group-hover:text-blue-600 transition-colors cursor-pointer line-clamp-1"
                    title={program.title}
                  >
                    {program.title}
                  </h3>

                  <p className="text-xs text-slate-500 line-clamp-2 mt-1 leading-relaxed min-h-[32px]">
                    {program.description || 'Chưa có thông tin mô tả chi tiết cho chương trình đào tạo này.'}
                  </p>

                  <div className="flex items-center space-x-3 text-[11px] text-slate-500 mt-3 pt-2 border-t border-slate-50">
                    <span className="flex items-center space-x-1 truncate" title={`Phòng ban: ${program.department}`}>
                      <Building2 className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">{program.department || 'Tất cả'}</span>
                    </span>
                    <span className="flex items-center space-x-1 truncate" title={`Người phụ trách: ${program.responsiblePerson}`}>
                      <Users className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">{program.responsiblePerson.split('(')[0]}</span>
                    </span>
                  </div>
                </div>

                {/* Card Body Metrics */}
                <div className="p-4 space-y-3 bg-slate-50/50 text-xs">
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="p-2 rounded-xl bg-white border border-slate-100 shadow-2xs">
                      <span className="text-[10px] text-slate-400 block font-medium">Modules</span>
                      <span className="font-bold text-slate-800 text-sm">{programModules.length}</span>
                    </div>
                    <div className="p-2 rounded-xl bg-white border border-slate-100 shadow-2xs">
                      <span className="text-[10px] text-slate-400 block font-medium">Học viên</span>
                      <span className="font-bold text-slate-800 text-sm">{programEnrollments.length}</span>
                    </div>
                    <div className="p-2 rounded-xl bg-white border border-slate-100 shadow-2xs">
                      <span className="text-[10px] text-slate-400 block font-medium">Thời lượng</span>
                      <span className="font-bold text-indigo-700 text-sm">{totalHours}h</span>
                    </div>
                  </div>

                  {/* Progress Bar */}
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-slate-500">Tiến độ hoàn thành</span>
                      <span className="font-bold text-slate-800">{progress}%</span>
                    </div>
                    <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
                      <div
                        className={`h-2 rounded-full transition-all duration-500 ${
                          progress === 100 ? 'bg-emerald-500' : progress >= 50 ? 'bg-blue-600' : 'bg-amber-500'
                        }`}
                        style={{ width: `${progress}%` }}
                      ></div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
                    <span className="flex items-center space-x-1">
                      <Calendar className="h-3 w-3 text-slate-400" />
                      <span>{program.startDate} → {program.endDate}</span>
                    </span>
                    <span className="font-semibold text-slate-700">
                      {formatVND(program.budget)}
                    </span>
                  </div>
                </div>

                {/* Card Footer Actions */}
                <div className="p-3 px-4 border-t border-slate-100 flex items-center justify-between bg-white">
                  <div className="flex items-center space-x-1">
                    {roleConfig.permissions.canCreateProgram && (
                      <button
                        onClick={() => handleClone(program)}
                        title="Sao chép chương trình"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                      >
                        <Copy className="h-4 w-4" />
                      </button>
                    )}
                    {roleConfig.permissions.canEditProgram && (
                      <button
                        onClick={() => handleOpenEdit(program)}
                        title="Chỉnh sửa thông tin"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition-colors cursor-pointer"
                      >
                        <Edit2 className="h-4 w-4" />
                      </button>
                    )}
                    {roleConfig.permissions.canDeleteProgram && (
                      <button
                        onClick={() => setDeleteConfirmId(program.id)}
                        title="Xóa chương trình"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>

                  <button
                    onClick={() => setSelectedProgramId(program.id)}
                    className="flex items-center space-x-1 text-xs font-bold text-blue-600 hover:text-blue-800 group/btn cursor-pointer"
                  >
                    <span>Chi tiết ({programModules.length}M)</span>
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover/btn:translate-x-1" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* ENTERPRISE TABLE VIEW */
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-600 font-semibold">
                  <th className="py-3 px-4">Mã & Tên Chương Trình</th>
                  <th className="py-3 px-3">Phân Loại</th>
                  <th className="py-3 px-3">Phòng Ban & PIC</th>
                  <th className="py-3 px-3">Thời Gian</th>
                  <th className="py-3 px-3 text-center">Modules</th>
                  <th className="py-3 px-3 text-center">Thời Lượng</th>
                  <th className="py-3 px-3 text-center">Học Viên</th>
                  <th className="py-3 px-4">Tiến Độ</th>
                  <th className="py-3 px-3">Trạng Thái</th>
                  <th className="py-3 px-4 text-right">Thao Tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paginatedPrograms.map((program) => {
                  const programModules = modules.filter(m => m.programId === program.id);
                  const programEnrollments = enrollments.filter(e => e.programId === program.id);
                  const progress = getProgramProgress(program.id, modules);
                  const totalHours = getProgramTotalHours(program.id, modules);
                  const statusStyle = statusColors[program.status] || statusColors['Planned'];

                  return (
                    <tr key={program.id} className="hover:bg-slate-50/70 transition-colors">
                      {/* Code & Title */}
                      <td className="py-3.5 px-4">
                        <div>
                          <span className="font-mono text-[10px] font-bold text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded border border-blue-100 mr-1.5">
                            {program.code}
                          </span>
                          <button
                            onClick={() => setSelectedProgramId(program.id)}
                            className="font-bold text-slate-800 hover:text-blue-600 text-left transition-colors cursor-pointer"
                          >
                            {program.title}
                          </button>
                        </div>
                        <div className="text-[11px] text-slate-400 truncate max-w-xs mt-0.5">
                          {program.location || 'N/A'} • Điểm đạt: {program.passingScore}
                        </div>
                      </td>

                      {/* Type */}
                      <td className="py-3.5 px-3">
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px] font-medium whitespace-nowrap">
                          {program.type}
                        </span>
                      </td>

                      {/* Dept & PIC */}
                      <td className="py-3.5 px-3">
                        <div className="font-medium text-slate-800">{program.department || 'Tất cả'}</div>
                        <div className="text-[11px] text-slate-500">{program.responsiblePerson.split('(')[0]}</div>
                      </td>

                      {/* Dates */}
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <div className="text-slate-700">{program.startDate}</div>
                        <div className="text-[11px] text-slate-400">đến {program.endDate}</div>
                      </td>

                      {/* Modules count */}
                      <td className="py-3.5 px-3 text-center">
                        <span className="font-bold text-slate-800 bg-slate-100 px-2 py-0.5 rounded-full">
                          {programModules.length}
                        </span>
                      </td>

                      {/* Total Hours */}
                      <td className="py-3.5 px-3 text-center font-bold text-indigo-700">
                        {totalHours}h
                      </td>

                      {/* Trainees count */}
                      <td className="py-3.5 px-3 text-center font-semibold text-slate-800">
                        {programEnrollments.length}
                      </td>

                      {/* Progress Bar */}
                      <td className="py-3.5 px-4 min-w-[120px]">
                        <div className="flex items-center justify-between text-[11px] font-semibold mb-1">
                          <span className="text-slate-600">{progress}%</span>
                        </div>
                        <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                          <div
                            className={`h-1.5 rounded-full ${
                              progress === 100 ? 'bg-emerald-500' : progress >= 50 ? 'bg-blue-600' : 'bg-amber-500'
                            }`}
                            style={{ width: `${progress}%` }}
                          ></div>
                        </div>
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        {roleConfig.permissions.canEditProgram ? (
                          <select
                            value={program.status}
                            onChange={(e) => handleQuickStatusChange(program.id, e.target.value as ProgramStatus)}
                            className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${statusStyle.bg} ${statusStyle.text} ${statusStyle.border} focus:outline-hidden cursor-pointer`}
                          >
                            <option value="Planned">Planned</option>
                            <option value="In Progress">In Progress</option>
                            <option value="Completed">Completed</option>
                            <option value="On Hold">On Hold</option>
                            <option value="Cancelled">Cancelled</option>
                          </select>
                        ) : (
                          <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border flex items-center space-x-1 w-fit ${statusStyle.bg} ${statusStyle.text} ${statusStyle.border}`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${statusStyle.dot}`}></span>
                            <span>{program.status}</span>
                          </span>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end space-x-1">
                          <button
                            onClick={() => setSelectedProgramId(program.id)}
                            title="Xem chi tiết"
                            className="p-1.5 rounded-lg text-blue-600 hover:bg-blue-50 transition-colors cursor-pointer"
                          >
                            <BookOpen className="h-4 w-4" />
                          </button>
                          {roleConfig.permissions.canCreateProgram && (
                            <button
                              onClick={() => handleClone(program)}
                              title="Sao chép"
                              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                            >
                              <Copy className="h-4 w-4" />
                            </button>
                          )}
                          {roleConfig.permissions.canEditProgram && (
                            <button
                              onClick={() => handleOpenEdit(program)}
                              title="Chỉnh sửa"
                              className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition-colors cursor-pointer"
                            >
                              <Edit2 className="h-4 w-4" />
                            </button>
                          )}
                          {roleConfig.permissions.canDeleteProgram && (
                            <button
                              onClick={() => setDeleteConfirmId(program.id)}
                              title="Xóa"
                              className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                            >
                              <Trash2 className="h-4 w-4" />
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
      )}

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className="bg-white px-4 py-3 rounded-2xl border border-slate-200 shadow-2xs flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <div className="text-slate-500">
            Trang <strong className="text-slate-900">{validCurrentPage}</strong> trên tổng số <strong className="text-slate-900">{totalPages}</strong> trang ({totalItems} chương trình)
          </div>

          <div className="flex items-center space-x-1">
            {/* First Page */}
            <button
              onClick={() => setCurrentPage(1)}
              disabled={validCurrentPage === 1}
              className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 disabled:opacity-40 disabled:hover:bg-transparent transition-colors"
              title="Trang đầu"
            >
              <ChevronsLeft className="h-4 w-4" />
            </button>

            {/* Previous Page */}
            <button
              onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
              disabled={validCurrentPage === 1}
              className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 disabled:opacity-40 disabled:hover:bg-transparent transition-colors"
              title="Trang trước"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            {/* Page Pills */}
            {Array.from({ length: totalPages }, (_, i) => i + 1)
              .filter(p => p === 1 || p === totalPages || Math.abs(p - validCurrentPage) <= 1)
              .map((pageNum, idx, arr) => {
                const prevNum = arr[idx - 1];
                const showEllipsis = prevNum && pageNum - prevNum > 1;

                return (
                  <React.Fragment key={pageNum}>
                    {showEllipsis && <span className="px-1 text-slate-400">...</span>}
                    <button
                      onClick={() => setCurrentPage(pageNum)}
                      className={`min-w-[32px] h-8 px-2.5 rounded-xl font-bold transition-all ${
                        validCurrentPage === pageNum
                          ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/30'
                          : 'text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {pageNum}
                    </button>
                  </React.Fragment>
                );
              })}

            {/* Next Page */}
            <button
              onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
              disabled={validCurrentPage === totalPages}
              className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 disabled:opacity-40 disabled:hover:bg-transparent transition-colors"
              title="Trang sau"
            >
              <ChevronRight className="h-4 w-4" />
            </button>

            {/* Last Page */}
            <button
              onClick={() => setCurrentPage(totalPages)}
              disabled={validCurrentPage === totalPages}
              className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 disabled:opacity-40 disabled:hover:bg-transparent transition-colors"
              title="Trang cuối"
            >
              <ChevronsRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Program Detail Drawer */}
      {selectedProgramId && (
        <ProgramDetailDrawer
          programId={selectedProgramId}
          onClose={() => setSelectedProgramId(null)}
        />
      )}

      {/* Create / Edit Program Modal */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in overflow-y-auto">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-2xl overflow-hidden max-h-[92vh] flex flex-col my-auto">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
              <div className="flex items-center space-x-2.5">
                <div className="w-9 h-9 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center font-bold">
                  <GraduationCap className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-base">
                    {editingProgram ? 'Chỉnh Sửa Chương Trình Đào Tạo' : 'Tạo Chương Trình Đào Tạo Mới'}
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    {editingProgram ? `Mã: ${editingProgram.code}` : 'Nhập thông tin khóa đào tạo chuẩn hóa doanh nghiệp'}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsCreateModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 text-lg font-bold p-1 rounded-lg hover:bg-slate-200 transition-colors"
              >
                ✕
              </button>
            </div>

            {/* Modal Body / Form */}
            <form onSubmit={handleSaveProgram} className="p-6 overflow-y-auto space-y-4 text-xs">
              {/* Row 1: Code & Type */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    Mã chương trình <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.code}
                    onChange={(e) => {
                      setFormData({ ...formData, code: e.target.value });
                      if (formErrors.code) setFormErrors({ ...formErrors, code: '' });
                    }}
                    className={`w-full px-3 py-2 bg-slate-50 border rounded-xl text-xs font-mono uppercase ${
                      formErrors.code ? 'border-red-400 focus:ring-red-200' : 'border-slate-200'
                    }`}
                    placeholder="VD: LDP-2026 hoặc DEV-ADV-01"
                  />
                  {formErrors.code && (
                    <p className="text-[11px] text-red-500 mt-1 flex items-center space-x-1">
                      <AlertCircle className="h-3 w-3 inline" />
                      <span>{formErrors.code}</span>
                    </p>
                  )}
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    Phân loại đào tạo <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={formData.type}
                    onChange={(e) => setFormData({ ...formData, type: e.target.value as ProgramType })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800"
                  >
                    {PROGRAM_TYPES.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Row 2: Title */}
              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  Tên chương trình đào tạo <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => {
                    setFormData({ ...formData, title: e.target.value });
                    if (formErrors.title) setFormErrors({ ...formErrors, title: '' });
                  }}
                  className={`w-full px-3 py-2 bg-slate-50 border rounded-xl text-xs ${
                    formErrors.title ? 'border-red-400 focus:ring-red-200' : 'border-slate-200'
                  }`}
                  placeholder="VD: Leadership Development Program 2026 - Lãnh Đạo Đột Phá"
                />
                {formErrors.title && (
                  <p className="text-[11px] text-red-500 mt-1 flex items-center space-x-1">
                    <AlertCircle className="h-3 w-3 inline" />
                    <span>{formErrors.title}</span>
                  </p>
                )}
              </div>

              {/* Row 3: Description */}
              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  Mục tiêu & Mô tả chương trình
                </label>
                <textarea
                  rows={3}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs leading-relaxed"
                  placeholder="Mô tả mục đích, kỹ năng đạt được và phạm vi ứng dụng sau khi hoàn thành khóa đào tạo..."
                />
              </div>

              {/* Row 4: Target Audience & Department */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Đối tượng học viên</label>
                  <input
                    type="text"
                    value={formData.targetAudience}
                    onChange={(e) => setFormData({ ...formData, targetAudience: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                    placeholder="VD: Quản lý cấp trung, Team Leader, Kỹ sư phần mềm"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Phòng ban áp dụng</label>
                  <input
                    type="text"
                    value={formData.department}
                    onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                    placeholder="VD: Software Engineering hoặc All"
                  />
                </div>
              </div>

              {/* Row 5: Responsible Person & Status */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    Người phụ trách (PIC) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.responsiblePerson}
                    onChange={(e) => {
                      setFormData({ ...formData, responsiblePerson: e.target.value });
                      if (formErrors.responsiblePerson) setFormErrors({ ...formErrors, responsiblePerson: '' });
                    }}
                    className={`w-full px-3 py-2 bg-slate-50 border rounded-xl text-xs ${
                      formErrors.responsiblePerson ? 'border-red-400 focus:ring-red-200' : 'border-slate-200'
                    }`}
                    placeholder="VD: Trần Thị Mai (HR Director)"
                  />
                  {formErrors.responsiblePerson && (
                    <p className="text-[11px] text-red-500 mt-1 flex items-center space-x-1">
                      <AlertCircle className="h-3 w-3 inline" />
                      <span>{formErrors.responsiblePerson}</span>
                    </p>
                  )}
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Trạng thái triển khai</label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value as ProgramStatus })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800"
                  >
                    <option value="Planned">Planned (Lên kế hoạch)</option>
                    <option value="In Progress">In Progress (Đang đào tạo)</option>
                    <option value="Completed">Completed (Hoàn thành)</option>
                    <option value="On Hold">On Hold (Tạm dừng)</option>
                    <option value="Cancelled">Cancelled (Đã hủy)</option>
                  </select>
                </div>
              </div>

              {/* Row 6: Dates */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    Ngày bắt đầu <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="date"
                    value={formData.startDate}
                    onChange={(e) => {
                      setFormData({ ...formData, startDate: e.target.value });
                      if (formErrors.startDate) setFormErrors({ ...formErrors, startDate: '' });
                    }}
                    className={`w-full px-3 py-2 bg-slate-50 border rounded-xl text-xs ${
                      formErrors.startDate ? 'border-red-400' : 'border-slate-200'
                    }`}
                  />
                  {formErrors.startDate && (
                    <p className="text-[11px] text-red-500 mt-1">{formErrors.startDate}</p>
                  )}
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    Ngày kết thúc <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="date"
                    value={formData.endDate}
                    onChange={(e) => {
                      setFormData({ ...formData, endDate: e.target.value });
                      if (formErrors.endDate) setFormErrors({ ...formErrors, endDate: '' });
                    }}
                    className={`w-full px-3 py-2 bg-slate-50 border rounded-xl text-xs ${
                      formErrors.endDate ? 'border-red-400' : 'border-slate-200'
                    }`}
                  />
                  {formErrors.endDate && (
                    <p className="text-[11px] text-red-500 mt-1 flex items-center space-x-1">
                      <AlertCircle className="h-3 w-3 inline" />
                      <span>{formErrors.endDate}</span>
                    </p>
                  )}
                </div>
              </div>

              {/* Row 7: Passing Score & Budget & Location */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    Điểm đạt yêu cầu (0-100)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={formData.passingScore}
                    onChange={(e) => {
                      setFormData({ ...formData, passingScore: Number(e.target.value) });
                      if (formErrors.passingScore) setFormErrors({ ...formErrors, passingScore: '' });
                    }}
                    className={`w-full px-3 py-2 bg-slate-50 border rounded-xl text-xs font-bold ${
                      formErrors.passingScore ? 'border-red-400' : 'border-slate-200'
                    }`}
                  />
                  {formErrors.passingScore && (
                    <p className="text-[11px] text-red-500 mt-1">{formErrors.passingScore}</p>
                  )}
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    Ngân sách dự kiến (VNĐ)
                  </label>
                  <input
                    type="number"
                    step={1000000}
                    value={formData.budget}
                    onChange={(e) => {
                      setFormData({ ...formData, budget: Number(e.target.value) });
                      if (formErrors.budget) setFormErrors({ ...formErrors, budget: '' });
                    }}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Địa điểm tổ chức</label>
                  <input
                    type="text"
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                    placeholder="VD: Innovation Hall / Zoom"
                  />
                </div>
              </div>

              {/* Modal Footer Buttons */}
              <div className="pt-4 border-t border-slate-100 flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs transition-colors cursor-pointer"
                >
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs shadow-sm shadow-blue-600/20 transition-all cursor-pointer"
                >
                  {editingProgram ? 'Lưu Thay Đổi' : 'Tạo Chương Trình'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal with Child Resource Warnings */}
      {targetDeleteProgram && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-md p-6 text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto">
              <Trash2 className="h-6 w-6" />
            </div>

            <div>
              <h3 className="font-bold text-slate-900 text-base">Xác Nhận Xóa Chương Trình?</h3>
              <p className="text-xs font-semibold text-slate-700 mt-1">
                {targetDeleteProgram.program.code} - {targetDeleteProgram.program.title}
              </p>
            </div>

            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3 text-left text-xs text-amber-800 space-y-1.5">
              <div className="flex items-center space-x-1.5 font-bold text-amber-900">
                <ShieldAlert className="h-4 w-4 text-amber-600" />
                <span>Cảnh báo liên kết dữ liệu:</span>
              </div>
              <p className="text-[11px] leading-relaxed text-amber-800">
                Thao tác này sẽ tự động xóa sạch các dữ liệu phụ thuộc sau:
              </p>
              <ul className="list-disc list-inside text-[11px] font-medium space-y-0.5 text-amber-900">
                <li><strong>{targetDeleteProgram.moduleCount}</strong> Module bài giảng</li>
                <li><strong>{targetDeleteProgram.sessionCount}</strong> Buổi học trên lịch trình</li>
                <li><strong>{targetDeleteProgram.enrollmentCount}</strong> Lượt ghi danh học viên</li>
                <li>Toàn bộ dữ liệu điểm danh và điểm số liên quan</li>
              </ul>
            </div>

            <div className="flex justify-center space-x-3 pt-2">
              <button
                onClick={() => setDeleteConfirmId(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs transition-colors cursor-pointer"
              >
                Hủy
              </button>
              <button
                onClick={handleConfirmDelete}
                className="px-5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white font-semibold text-xs shadow-sm shadow-red-600/20 transition-all cursor-pointer"
              >
                Xác Nhận Xóa Vĩnh Viễn
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Standard Welstory Curriculum Templates Modal */}
      <CurriculumTemplatesModal
        isOpen={isTemplatesModalOpen}
        onClose={() => setIsTemplatesModalOpen(false)}
        onSuccessToast={(msg) => showToast(msg)}
      />
    </div>
  );
};

import React, { useState, useMemo } from 'react';
import {
  Award,
  Search,
  Filter,
  Sliders,
  CheckCircle2,
  XCircle,
  FileSpreadsheet,
  Upload,
  Download,
  Sparkles,
  Save,
  HelpCircle,
  TrendingUp,
  TrendingDown,
  RotateCcw,
  AlertCircle,
  Check,
  X,
  ChevronRight,
  Info,
  Layers,
  GraduationCap,
  Users,
  Clock,
  ArrowUpDown,
  FileDown,
  FileUp,
  ShieldCheck,
  Zap,
  Percent,
  SlidersHorizontal,
  BookOpen,
  ArrowRight
} from 'lucide-react';
import { useTraining } from '../context/TrainingContext';
import { TrainingResult, ScoringWeights, Employee } from '../types';
import {
  computeFinalScore,
  exportToExcel,
  parseExcelFile,
  SCORING_PRESETS,
  validateScoringWeights,
  normalizeScoringWeights,
  getGradeClassification,
  calculatePrePostGrowth
} from '../utils/calculations';
import { ROLE_CONFIGS, findEmployeeForCurrentUser, hasPermission } from '../utils/rbac';

type StatusFilterType = 'ALL' | 'Pass' | 'Fail' | 'Ungraded';
type GradeFilterType = 'ALL' | 'Xuất sắc' | 'Giỏi' | 'Khá' | 'Trung bình' | 'Không đạt';
type SortField =
  | 'finalScore_desc'
  | 'finalScore_asc'
  | 'name_asc'
  | 'name_desc'
  | 'growth_desc'
  | 'postTest_desc'
  | 'preTest_desc';

export const ResultsView: React.FC = () => {
  const {
    programs,
    modules,
    employees,
    enrollments,
    results,
    updateTrainingResult,
    batchGradeResults,
    updateProgramScoringWeights,
    recalculateProgramResults,
    settings,
    currentUser,
    roleConfigs
  } = useTraining();

  const roleConfig = roleConfigs?.[currentUser.role] || ROLE_CONFIGS[currentUser.role] || ROLE_CONFIGS.admin;

  // Trainee Self-Scoping Check
  const isTraineeSelfScoped = useMemo(() => {
    return hasPermission(currentUser.role, 'isTraineeSelfScoped', roleConfigs, currentUser.customPermissions) || currentUser.role === 'trainee';
  }, [currentUser, roleConfigs]);

  const currentTraineeEmp = useMemo(() => {
    return findEmployeeForCurrentUser(currentUser, employees);
  }, [currentUser, employees]);

  // Selected Program & Module
  const [selectedProgramId, setSelectedProgramId] = useState<string>(programs[0]?.id || '');
  const [selectedModuleId, setSelectedModuleId] = useState<string>('');

  // Filters, Search & Sort
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilterType>('ALL');
  const [gradeFilter, setGradeFilter] = useState<GradeFilterType>('ALL');
  const [departmentFilter, setDepartmentFilter] = useState<string>('ALL');
  const [sortBy, setSortBy] = useState<SortField>('finalScore_desc');

  // Modals & UI Controls
  const [isFormulaModalOpen, setIsFormulaModalOpen] = useState(false);
  const [isQuickFillModalOpen, setIsQuickFillModalOpen] = useState(false);
  const [selectedTraineeDetail, setSelectedTraineeDetail] = useState<{
    trainee: Employee;
    result?: TrainingResult;
    draft?: { pre: number; post: number; asg: number; prac: number; eval: string };
  } | null>(null);

  // Toast Notification State
  const [toastMessage, setToastMessage] = useState<{ text: string; type: 'success' | 'info' | 'warning' } | null>(null);

  const showToast = (text: string, type: 'success' | 'info' | 'warning' = 'success') => {
    setToastMessage({ text, type });
    setTimeout(() => {
      setToastMessage(null);
    }, 4000);
  };

  // Program & Module Resolution
  const currentProgram = programs.find(p => p.id === selectedProgramId) || programs[0];
  const programWeights: ScoringWeights = currentProgram?.scoringWeights || settings.defaultScoringWeights;
  const availableModules = modules.filter(m => m.programId === selectedProgramId);
  const activeModuleId = selectedModuleId && availableModules.some(m => m.id === selectedModuleId)
    ? selectedModuleId
    : (availableModules[0]?.id || '');
  const activeModule = modules.find(m => m.id === activeModuleId);

  // Local Scoring Weights State for Modal
  const [localWeights, setLocalWeights] = useState<ScoringWeights>(programWeights);
  const [selectedPresetId, setSelectedPresetId] = useState<string>('custom');

  // Simulator State in Formula Modal
  const [simScores, setSimScores] = useState({ pre: 75, post: 85, asg: 80, prac: 90 });

  // Trainees enrolled in this program - STRICTLY SCOPED if trainee
  const enrolledEmployees = useMemo(() => {
    const allEnrolled = enrollments
      .filter(e => e.programId === selectedProgramId)
      .map(e => employees.find(emp => emp.id === e.traineeId))
      .filter((emp): emp is Employee => Boolean(emp));

    if (isTraineeSelfScoped) {
      if (currentTraineeEmp) {
        const selfMatch = allEnrolled.filter(
          emp => emp.id === currentTraineeEmp.id || 
                 (emp.code && currentTraineeEmp.code && emp.code.toLowerCase() === currentTraineeEmp.code.toLowerCase())
        );
        return selfMatch.length > 0 ? selfMatch : [currentTraineeEmp];
      }
      const code = currentUser.employeeCode || currentUser.username;
      const matched = allEnrolled.filter(emp => 
        (emp.code && code && emp.code.toLowerCase() === code.toLowerCase()) ||
        (emp.email && currentUser.email && emp.email.toLowerCase() === currentUser.email.toLowerCase()) ||
        emp.id === currentUser.id
      );
      return matched.length > 0 ? matched : [];
    }

    return allEnrolled;
  }, [enrollments, selectedProgramId, employees, isTraineeSelfScoped, currentTraineeEmp, currentUser]);

  // Distinct Departments in current enrolled trainees
  const distinctDepartments = useMemo(() => {
    const set = new Set<string>();
    enrolledEmployees.forEach(e => {
      if (e.department) set.add(e.department);
    });
    return Array.from(set).sort();
  }, [enrolledEmployees]);

  // Local draft scores for inline editing: Record<traineeId, { pre, post, asg, prac, eval, isModified }>
  const [draftScores, setDraftScores] = useState<
    Record<string, { pre: number; post: number; asg: number; prac: number; eval: string }>
  >({});

  // Quick fill default values
  const [quickFillValues, setQuickFillValues] = useState({
    pre: 70,
    post: 85,
    asg: 80,
    prac: 85,
    eval: 'Hoàn thành tốt các yêu cầu của module',
    onlyUngraded: true
  });

  // Handle Score Input Change
  const handleScoreChange = (
    traineeId: string,
    field: 'pre' | 'post' | 'asg' | 'prac' | 'eval',
    value: any
  ) => {
    setDraftScores(prev => {
      const existingResult = results.find(
        r => r.programId === selectedProgramId && r.moduleId === activeModuleId && r.traineeId === traineeId
      );

      const current = prev[traineeId] || {
        pre: existingResult?.preTestScore ?? 75,
        post: existingResult?.postTestScore ?? 80,
        asg: existingResult?.assignmentScore ?? 80,
        prac: existingResult?.practicalScore ?? 85,
        eval: existingResult?.trainerEvaluation ?? 'Tích cực tham gia thảo luận'
      };

      let parsedVal = value;
      if (field !== 'eval') {
        if (value === '') {
          parsedVal = 0;
        } else {
          const num = Number(value);
          parsedVal = isNaN(num) ? 0 : Math.min(100, Math.max(0, num));
        }
      }

      return {
        ...prev,
        [traineeId]: {
          ...current,
          [field]: parsedVal
        }
      };
    });
  };

  // Discard all unsaved draft changes
  const handleDiscardDrafts = () => {
    setDraftScores({});
    showToast('Đã hủy toàn bộ thay đổi điểm chưa lưu', 'info');
  };

  // Save all modified grades
  const handleSaveAllGrades = () => {
    const draftTraineeIds = Object.keys(draftScores);
    if (draftTraineeIds.length === 0) return;

    const gradeItems = draftTraineeIds.map(traineeId => ({
      traineeId,
      pre: draftScores[traineeId].pre,
      post: draftScores[traineeId].post,
      asg: draftScores[traineeId].asg,
      prac: draftScores[traineeId].prac,
      eval: draftScores[traineeId].eval
    }));

    batchGradeResults(selectedProgramId, activeModuleId, gradeItems);
    showToast(`Đã lưu bảng điểm thành công cho ${gradeItems.length} học viên!`, 'success');
    setDraftScores({});
  };

  // Apply Formula Preset
  const handleSelectPreset = (presetId: string) => {
    setSelectedPresetId(presetId);
    const preset = SCORING_PRESETS.find(p => p.id === presetId);
    if (preset) {
      setLocalWeights(preset.weights);
    }
  };

  // Auto Normalize Weights in Modal
  const handleAutoNormalizeWeights = () => {
    const normalized = normalizeScoringWeights(localWeights);
    setLocalWeights(normalized);
    showToast('Đã tự động cân bằng 4 trọng số về đúng 100%', 'info');
  };

  // Save Formula Weights
  const handleSaveWeights = (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateScoringWeights(localWeights);
    if (!validation.isValid) {
      alert(`Lỗi cấu hình trọng số:\n- ${validation.errors.join('\n- ')}`);
      return;
    }

    updateProgramScoringWeights(selectedProgramId, localWeights);
    setIsFormulaModalOpen(false);
    showToast(`Đã cập nhật công thức chấm điểm & tự động tính lại toàn bộ điểm số!`, 'success');
  };

  // Trigger Manual Full Recalculation
  const handleManualRecalculate = () => {
    recalculateProgramResults(selectedProgramId);
    setDraftScores({});
    showToast(`Đã tính lại tự động toàn bộ điểm số cho chương trình: ${currentProgram.title}`, 'success');
  };

  // Quick Fill Handler
  const handleApplyQuickFill = () => {
    const updates: Record<string, { pre: number; post: number; asg: number; prac: number; eval: string }> = {};

    enrolledEmployees.forEach(emp => {
      const existing = results.find(
        r => r.programId === selectedProgramId && r.moduleId === activeModuleId && r.traineeId === emp.id
      );

      if (quickFillValues.onlyUngraded && existing) {
        return; // Skip already graded
      }

      updates[emp.id] = {
        pre: quickFillValues.pre,
        post: quickFillValues.post,
        asg: quickFillValues.asg,
        prac: quickFillValues.prac,
        eval: quickFillValues.eval
      };
    });

    const count = Object.keys(updates).length;
    if (count === 0) {
      showToast('Không có học viên nào phù hợp tiêu chí điền nhanh.', 'warning');
      setIsQuickFillModalOpen(false);
      return;
    }

    setDraftScores(prev => ({ ...prev, ...updates }));
    setIsQuickFillModalOpen(false);
    showToast(`Đã điền nhanh điểm dự thảo cho ${count} học viên. Nhấn 'Lưu Điểm' để xác nhận.`, 'info');
  };

  // Excel Export
  const handleExportExcel = () => {
    const data = enrolledEmployees.map(emp => {
      const res = results.find(
        r => r.programId === selectedProgramId && r.moduleId === activeModuleId && r.traineeId === emp.id
      );

      const draft = draftScores[emp.id];
      const pre = draft?.pre !== undefined ? draft.pre : (res?.preTestScore ?? 0);
      const post = draft?.post !== undefined ? draft.post : (res?.postTestScore ?? 0);
      const asg = draft?.asg !== undefined ? draft.asg : (res?.assignmentScore ?? 0);
      const prac = draft?.prac !== undefined ? draft.prac : (res?.practicalScore ?? 0);
      const evalNote = draft?.eval !== undefined ? draft.eval : (res?.trainerEvaluation ?? '');

      const isGraded = Boolean(res || draft);
      const { score, status, classification, growth } = computeFinalScore(pre, post, asg, prac, programWeights);

      return {
        'Mã Học Viên': emp.code,
        'Họ Và Tên': emp.name,
        'Email': emp.email,
        'Phòng Ban': emp.department,
        'Chức Danh': emp.position,
        'Chương Trình': currentProgram.title,
        'Mã Chương Trình': currentProgram.code,
        'Module': activeModule?.title || activeModuleId,
        'Mã Module': activeModule?.code || '',
        'Điểm Pre-test': isGraded ? pre : '',
        'Điểm Post-test': isGraded ? post : '',
        'Điểm Bài Tập (Asg)': isGraded ? asg : '',
        'Điểm Thực Hành (Prac)': isGraded ? prac : '',
        'Điểm Tổng Kết (Final)': isGraded ? score : '',
        'Điểm Chuẩn Đạt (Passing)': programWeights.passingScore,
        'Kết Quả': isGraded ? (status === 'Pass' ? 'ĐẠT (Pass)' : 'KHÔNG ĐẠT (Fail)') : 'Chưa chấm',
        'Xếp Loại': isGraded ? classification.grade : 'Chưa xếp loại',
        'Mức Tiến Bộ (Post-Pre)': isGraded ? `${growth.delta > 0 ? '+' : ''}${growth.delta}đ (${growth.percent}%)` : '',
        'Đánh Giá Của Giảng Viên': evalNote,
        'Trọng Số Pre': `${Math.round(programWeights.preTestWeight * 100)}%`,
        'Trọng Số Post': `${Math.round(programWeights.postTestWeight * 100)}%`,
        'Trọng Số Bài Tập': `${Math.round(programWeights.assignmentWeight * 100)}%`,
        'Trọng Số Thực Hành': `${Math.round(programWeights.practicalWeight * 100)}%`
      };
    });

    exportToExcel(
      data,
      `Bang_Diem_${currentProgram.code}_${activeModule?.code || 'Module'}`,
      'TrainingResults'
    );
    showToast('Đã xuất bảng điểm chi tiết ra tệp Excel!', 'success');
  };

  // Excel Import Handler
  const handleImportExcel = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const rows = await parseExcelFile(file);
      if (!Array.isArray(rows) || rows.length === 0) {
        showToast('Tệp Excel không có dữ liệu hợp lệ', 'warning');
        return;
      }

      let matchedCount = 0;
      const updates: Record<string, { pre: number; post: number; asg: number; prac: number; eval: string }> = {};

      rows.forEach((row: any) => {
        const empCode = row['Mã Học Viên'] || row['Code'] || row['Employee Code'] || row['MaHocVien'];
        const empName = row['Họ Và Tên'] || row['Name'] || row['HoTen'];

        const targetEmp = enrolledEmployees.find(
          emp => (empCode && emp.code.toLowerCase() === String(empCode).trim().toLowerCase()) ||
                 (empName && emp.name.toLowerCase() === String(empName).trim().toLowerCase())
        );

        if (targetEmp) {
          const pre = Number(row['Điểm Pre-test'] || row['Pre-test'] || row['Pre'] || 0);
          const post = Number(row['Điểm Post-test'] || row['Post-test'] || row['Post'] || 0);
          const asg = Number(row['Điểm Bài Tập (Asg)'] || row['Bài Tập'] || row['Assignment'] || 0);
          const prac = Number(row['Điểm Thực Hành (Prac)'] || row['Thực Hành'] || row['Practical'] || 0);
          const evalNote = String(row['Đánh Giá Của Giảng Viên'] || row['Nhận Xét'] || row['Evaluation'] || '');

          updates[targetEmp.id] = {
            pre: Math.min(100, Math.max(0, isNaN(pre) ? 0 : pre)),
            post: Math.min(100, Math.max(0, isNaN(post) ? 0 : post)),
            asg: Math.min(100, Math.max(0, isNaN(asg) ? 0 : asg)),
            prac: Math.min(100, Math.max(0, isNaN(prac) ? 0 : prac)),
            eval: evalNote || 'Đã nhập điểm từ tệp Excel'
          };
          matchedCount++;
        }
      });

      if (matchedCount > 0) {
        setDraftScores(prev => ({ ...prev, ...updates }));
        showToast(`Đã nhận diện và nhập điểm cho ${matchedCount} học viên. Nhấn 'Lưu Điểm' để ghi nhận.`, 'success');
      } else {
        showToast('Không tìm thấy học viên tương ứng trong file Excel. Vui lòng kiểm tra cột Mã Học Viên.', 'warning');
      }
    } catch (err) {
      showToast('Có lỗi khi đọc file Excel. Vui lòng kiểm tra định dạng tệp.', 'warning');
    } finally {
      e.target.value = '';
    }
  };

  // Trainee List with Calculated Metrics & Draft Status
  const processedTrainees = useMemo(() => {
    return enrolledEmployees.map(emp => {
      const existingResult = results.find(
        r => r.programId === selectedProgramId && r.moduleId === activeModuleId && r.traineeId === emp.id
      );

      const draft = draftScores[emp.id];
      const isModified = Boolean(draft);

      const pre = draft?.pre !== undefined ? draft.pre : (existingResult?.preTestScore ?? 75);
      const post = draft?.post !== undefined ? draft.post : (existingResult?.postTestScore ?? 80);
      const asg = draft?.asg !== undefined ? draft.asg : (existingResult?.assignmentScore ?? 80);
      const prac = draft?.prac !== undefined ? draft.prac : (existingResult?.practicalScore ?? 85);
      const evalNote = draft?.eval !== undefined ? draft.eval : (existingResult?.trainerEvaluation ?? 'Tham gia tích cực');

      const isGraded = Boolean(existingResult || isModified);
      const { score, status, classification, growth } = computeFinalScore(pre, post, asg, prac, programWeights);

      return {
        trainee: emp,
        existingResult,
        isModified,
        isGraded,
        pre,
        post,
        asg,
        prac,
        evalNote,
        finalScore: score,
        status,
        classification,
        growth
      };
    });
  }, [enrolledEmployees, results, draftScores, selectedProgramId, activeModuleId, programWeights]);

  // Overall Statistics for Active Module
  const stats = useMemo(() => {
    const total = processedTrainees.length;
    const graded = processedTrainees.filter(t => t.isGraded).length;
    const passed = processedTrainees.filter(t => t.isGraded && t.status === 'Pass').length;
    const failed = processedTrainees.filter(t => t.isGraded && t.status === 'Fail').length;
    const passRate = graded > 0 ? Math.round((passed / graded) * 100) : 0;

    const scores = processedTrainees.filter(t => t.isGraded).map(t => t.finalScore);
    const avgScore = scores.length > 0
      ? Math.round((scores.reduce((sum, s) => sum + s, 0) / scores.length) * 10) / 10
      : 0;
    const maxScore = scores.length > 0 ? Math.max(...scores) : 0;
    const minScore = scores.length > 0 ? Math.min(...scores) : 0;

    // Average growth
    const growths = processedTrainees.filter(t => t.isGraded).map(t => t.growth.delta);
    const avgGrowth = growths.length > 0
      ? Math.round((growths.reduce((sum, g) => sum + g, 0) / growths.length) * 10) / 10
      : 0;

    // Grade classification distribution
    const excellent = processedTrainees.filter(t => t.isGraded && t.classification.grade === 'Xuất sắc').length;
    const good = processedTrainees.filter(t => t.isGraded && t.classification.grade === 'Giỏi').length;
    const fair = processedTrainees.filter(t => t.isGraded && t.classification.grade === 'Khá').length;
    const average = processedTrainees.filter(t => t.isGraded && t.classification.grade === 'Trung bình').length;

    return {
      total,
      graded,
      passed,
      failed,
      passRate,
      avgScore,
      maxScore,
      minScore,
      avgGrowth,
      distribution: {
        excellent,
        good,
        fair,
        average,
        failed
      }
    };
  }, [processedTrainees]);

  // Filtered and Sorted Trainees
  const filteredTrainees = useMemo(() => {
    const term = searchTerm.toLowerCase().trim();

    const filtered = processedTrainees.filter(item => {
      const emp = item.trainee;
      const matchesSearch =
        !term ||
        emp.name.toLowerCase().includes(term) ||
        emp.code.toLowerCase().includes(term) ||
        emp.department.toLowerCase().includes(term) ||
        emp.position.toLowerCase().includes(term);

      let matchesStatus = true;
      if (statusFilter === 'Pass') matchesStatus = item.isGraded && item.status === 'Pass';
      else if (statusFilter === 'Fail') matchesStatus = item.isGraded && item.status === 'Fail';
      else if (statusFilter === 'Ungraded') matchesStatus = !item.isGraded;

      const matchesGrade = gradeFilter === 'ALL' || (item.isGraded && item.classification.grade === gradeFilter);
      const matchesDept = departmentFilter === 'ALL' || emp.department === departmentFilter;

      return matchesSearch && matchesStatus && matchesGrade && matchesDept;
    });

    return filtered.sort((a, b) => {
      switch (sortBy) {
        case 'finalScore_desc':
          return b.finalScore - a.finalScore;
        case 'finalScore_asc':
          return a.finalScore - b.finalScore;
        case 'name_asc':
          return a.trainee.name.localeCompare(b.trainee.name, 'vi');
        case 'name_desc':
          return b.trainee.name.localeCompare(a.trainee.name, 'vi');
        case 'growth_desc':
          return b.growth.delta - a.growth.delta;
        case 'postTest_desc':
          return b.post - a.post;
        case 'preTest_desc':
          return b.pre - a.pre;
        default:
          return 0;
      }
    });
  }, [processedTrainees, searchTerm, statusFilter, gradeFilter, departmentFilter, sortBy]);

  // Validation of local weights in modal
  const formulaValidation = useMemo(() => {
    return validateScoringWeights(localWeights);
  }, [localWeights]);

  // Simulator computed score
  const simResult = useMemo(() => {
    return computeFinalScore(
      simScores.pre,
      simScores.post,
      simScores.asg,
      simScores.prac,
      localWeights
    );
  }, [simScores, localWeights]);

  const modifiedCount = Object.keys(draftScores).length;

  return (
    <div id="results-view-container" className="space-y-6">
      {/* Toast Notification */}
      {toastMessage && (
        <div
          className={`fixed bottom-6 right-6 z-50 flex items-center space-x-2.5 px-4 py-3 rounded-2xl shadow-xl border text-xs font-medium animate-in fade-in slide-in-from-bottom-2 ${
            toastMessage.type === 'success'
              ? 'bg-slate-900 text-white border-slate-700'
              : toastMessage.type === 'warning'
              ? 'bg-amber-900 text-amber-50 border-amber-700'
              : 'bg-blue-900 text-blue-50 border-blue-700'
          }`}
        >
          {toastMessage.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 text-amber-400 shrink-0" />
          )}
          <span>{toastMessage.text}</span>
        </div>
      )}

      {/* Floating Save Action Bar when modifications exist */}
      {modifiedCount > 0 && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 bg-slate-900 text-white px-5 py-3 rounded-2xl shadow-2xl border border-slate-700 flex items-center space-x-4 animate-in fade-in slide-in-from-bottom-4">
          <div className="flex items-center space-x-2">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-ping"></span>
            <span className="text-xs font-semibold">
              Có <strong className="text-amber-300">{modifiedCount}</strong> học viên đã được chỉnh sửa điểm
            </span>
          </div>
          <div className="flex items-center space-x-2">
            <button
              onClick={handleDiscardDrafts}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium transition-colors cursor-pointer"
            >
              Hủy thay đổi
            </button>
            <button
              onClick={handleSaveAllGrades}
              className="flex items-center space-x-1.5 px-4 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-sm shadow-blue-600/30 transition-all cursor-pointer"
            >
              <Save className="h-3.5 w-3.5" />
              <span>Lưu bảng điểm ({modifiedCount})</span>
            </button>
          </div>
        </div>
      )}

      {/* Top Header & Actions */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
        <div>
          <div className="flex items-center space-x-2">
            <h2 className="text-xl font-bold text-slate-900">Bảng Điểm & Tính Điểm Tự Động</h2>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200">
              Công thức động
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Tự động tính Điểm Tổng Kết, Chuẩn Đạt Pass/Fail và Xếp loại theo 4 thành phần trọng số. Điểm số cập nhật tức thì khi nhập liệu.
          </p>
        </div>

        <div className="flex items-center flex-wrap gap-2.5">
          {/* Formula Config Button */}
          {roleConfig.permissions.canManageScoringWeights && (
            <button
              id="configure-formula-btn"
              onClick={() => {
                setLocalWeights(programWeights);
                setSelectedPresetId('custom');
                setIsFormulaModalOpen(true);
              }}
              className="flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold border border-indigo-200 transition-colors cursor-pointer"
            >
              <Sliders className="h-4 w-4 text-indigo-600" />
              <span>Cấu hình Công thức Điểm</span>
            </button>
          )}

          {/* Quick Fill Button */}
          {roleConfig.permissions.canGradeResults && (
            <button
              onClick={() => setIsQuickFillModalOpen(true)}
              className="flex items-center space-x-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
              title="Điền nhanh điểm cho toàn bộ học viên"
            >
              <Zap className="h-4 w-4 text-amber-600" />
              <span>Chấm nhanh</span>
            </button>
          )}

          {/* Excel Export Button */}
          <button
            id="export-results-excel-btn"
            onClick={handleExportExcel}
            className="flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
          >
            <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
            <span>Xuất Excel</span>
          </button>

          {/* Excel Import Button */}
          {roleConfig.permissions.canGradeResults && (
            <label className="flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors cursor-pointer">
              <FileUp className="h-4 w-4 text-blue-600" />
              <span>Nhập Excel</span>
              <input
                type="file"
                accept=".xlsx, .xls, .csv"
                onChange={handleImportExcel}
                className="hidden"
              />
            </label>
          )}

          {/* Recalculate Button */}
          {roleConfig.permissions.canManageScoringWeights && (
            <button
              onClick={handleManualRecalculate}
              title="Tính lại toàn bộ điểm theo công thức hiện tại"
              className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs transition-colors cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Trainee Scoped Privacy Banner */}
      {isTraineeSelfScoped && (
        <div className="bg-amber-50/90 border border-amber-200/90 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-amber-950 shadow-2xs">
          <div className="flex items-center space-x-3.5">
            <div className="w-10 h-10 rounded-xl bg-amber-100/90 border border-amber-300 text-amber-800 flex items-center justify-center shrink-0">
              <ShieldCheck className="h-5 w-5 text-amber-700" />
            </div>
            <div>
              <div className="font-bold text-amber-950 text-sm flex items-center space-x-2">
                <span>Chế độ Học viên: Bảng Điểm & Kết Quả Cá Nhân</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-200/80 text-amber-900">
                  Riêng tư & Bảo mật
                </span>
              </div>
              <p className="text-amber-800 text-xs mt-0.5 leading-relaxed">
                Hệ thống chỉ hiển thị kết quả và điểm số đào tạo của chính bạn: <strong>{currentTraineeEmp?.name || currentUser.name}</strong> (Mã NV: <span className="font-mono font-bold text-amber-900">{currentTraineeEmp?.code || currentUser.employeeCode || currentUser.username}</span>). Toàn bộ dữ liệu điểm của học viên khác đã được ẩn theo chính sách phân quyền RBAC.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Program & Module Selector Card */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
        <div>
          <label className="font-bold text-slate-700 text-xs block mb-1.5 flex items-center justify-between">
            <span>1. Chương Trình Đào Tạo:</span>
            <span className="text-[11px] text-blue-600 font-medium">
              {enrolledEmployees.length} học viên ghi danh
            </span>
          </label>
          <select
            value={selectedProgramId}
            onChange={(e) => {
              setSelectedProgramId(e.target.value);
              const mods = modules.filter(m => m.programId === e.target.value);
              setSelectedModuleId(mods[0]?.id || '');
              setDraftScores({});
            }}
            className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-hidden focus:border-blue-500"
          >
            {programs.map(p => (
              <option key={p.id} value={p.id}>
                {p.code} - {p.title} ({p.status})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="font-bold text-slate-700 text-xs block mb-1.5 flex items-center justify-between">
            <span>2. Module Cần Quản Lý Bảng Điểm:</span>
            <span className="text-[11px] text-slate-500 font-medium">
              {availableModules.length} module trong khóa
            </span>
          </label>
          <select
            value={activeModuleId}
            onChange={(e) => {
              setSelectedModuleId(e.target.value);
              setDraftScores({});
            }}
            className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-hidden focus:border-blue-500"
          >
            {availableModules.map(m => (
              <option key={m.id} value={m.id}>
                {m.code} - {m.title} ({m.durationHours}h)
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Top Statistics KPI Metrics Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-slate-500">Đã chấm điểm</span>
            <Users className="h-4 w-4 text-blue-600" />
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-xl font-bold text-slate-900">
              {stats.graded} / {stats.total}
            </span>
            <span className="text-[10px] text-blue-600 font-semibold">
              {stats.total > 0 ? Math.round((stats.graded / stats.total) * 100) : 0}%
            </span>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-emerald-700">Tỷ lệ Đạt (Pass)</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-xl font-bold text-emerald-700">{stats.passRate}%</span>
            <span className="text-[10px] text-emerald-600 font-semibold">
              {stats.passed} học viên
            </span>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-indigo-700">Điểm trung bình</span>
            <Award className="h-4 w-4 text-indigo-600" />
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-xl font-bold text-indigo-900">{stats.avgScore}</span>
            <span className="text-[10px] text-indigo-600 font-medium">Thang 100</span>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-slate-600">Cao nhất / Thấp nhất</span>
            <ArrowUpDown className="h-4 w-4 text-slate-400" />
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-xl font-bold text-slate-800">
              {stats.maxScore} <span className="text-xs font-normal text-slate-400">/ {stats.minScore}</span>
            </span>
            <span className="text-[10px] text-slate-400 font-medium">Min-Max</span>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-teal-700">Tiến bộ (Post-Pre)</span>
            <TrendingUp className="h-4 w-4 text-teal-600" />
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-xl font-bold text-teal-700">
              {stats.avgGrowth > 0 ? `+${stats.avgGrowth}` : stats.avgGrowth}đ
            </span>
            <span className="text-[10px] text-teal-600 font-medium">Tăng trưởng</span>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-rose-700">Chưa đạt (Fail)</span>
            <XCircle className="h-4 w-4 text-rose-600" />
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-xl font-bold text-rose-700">{stats.failed}</span>
            <span className="text-[10px] text-rose-600 font-semibold">
              {stats.graded > 0 ? Math.round((stats.failed / stats.graded) * 100) : 0}%
            </span>
          </div>
        </div>
      </div>

      {/* Active Formula Info Banner */}
      <div className="p-4 bg-gradient-to-r from-blue-50/80 via-indigo-50/60 to-purple-50/80 border border-blue-200/80 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs shadow-2xs">
        <div className="space-y-1">
          <div className="flex items-center space-x-2">
            <Sparkles className="h-4 w-4 text-blue-600 shrink-0" />
            <span className="font-bold text-slate-800">
              Công thức chấm điểm:
            </span>
            <span className="font-mono font-bold text-blue-900 bg-blue-100/70 px-2 py-0.5 rounded-md border border-blue-200">
              Final = (Pre × {Math.round(programWeights.preTestWeight * 100)}%) + (Post × {Math.round(programWeights.postTestWeight * 100)}%) + (Bài tập × {Math.round(programWeights.assignmentWeight * 100)}%) + (Thực hành × {Math.round(programWeights.practicalWeight * 100)}%)
            </span>
          </div>
          <p className="text-[11px] text-slate-500 pl-6">
            Điểm số các thành phần được tự động nhân trọng số và quy tròn 1 chữ số thập phân.
          </p>
        </div>

        <div className="flex items-center space-x-2 shrink-0 self-end md:self-auto">
          <span className="font-bold text-emerald-800 bg-emerald-50 px-3 py-1.5 rounded-xl border border-emerald-200 flex items-center space-x-1.5 shadow-2xs">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            <span>Chuẩn Đạt: ≥ {programWeights.passingScore} điểm</span>
          </span>
          {roleConfig.permissions.canManageScoringWeights && (
            <button
              onClick={() => {
                setLocalWeights(programWeights);
                setSelectedPresetId('custom');
                setIsFormulaModalOpen(true);
              }}
              className="px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 text-blue-700 font-semibold border border-blue-200 shadow-2xs transition-colors cursor-pointer"
            >
              Chỉnh sửa
            </button>
          )}
        </div>
      </div>

      {/* Search, Filter & Sort Controls */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs space-y-3">
        <div className="flex flex-col lg:flex-row gap-3">
          {/* Search Input */}
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Tìm theo tên học viên, mã nhân viên, phòng ban, chức danh..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-9 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-hidden focus:border-blue-500"
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Filter Selects */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Status Filter */}
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as StatusFilterType)}
              className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 focus:outline-hidden focus:border-blue-500"
            >
              <option value="ALL">Tất cả kết quả ({processedTrainees.length})</option>
              <option value="Pass">Đạt (Pass: {stats.passed})</option>
              <option value="Fail">Không đạt (Fail: {stats.failed})</option>
              <option value="Ungraded">Chưa có điểm ({stats.total - stats.graded})</option>
            </select>

            {/* Grade Classification Filter */}
            <select
              value={gradeFilter}
              onChange={(e) => setGradeFilter(e.target.value as GradeFilterType)}
              className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 focus:outline-hidden focus:border-blue-500"
            >
              <option value="ALL">Tất cả xếp loại</option>
              <option value="Xuất sắc">Xuất sắc (≥ 90)</option>
              <option value="Giỏi">Giỏi (80 - 89)</option>
              <option value="Khá">Khá (70 - 79)</option>
              <option value="Trung bình">Trung bình (Chuẩn - 69)</option>
              <option value="Không đạt">Không đạt (&lt; Chuẩn)</option>
            </select>

            {/* Department Filter */}
            <select
              value={departmentFilter}
              onChange={(e) => setDepartmentFilter(e.target.value)}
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
              <option value="finalScore_desc">Điểm tổng kết (Cao → Thấp)</option>
              <option value="finalScore_asc">Điểm tổng kết (Thấp → Cao)</option>
              <option value="name_asc">Tên học viên (A → Z)</option>
              <option value="name_desc">Tên học viên (Z → A)</option>
              <option value="growth_desc">Tiến bộ nhiều nhất (+Delta)</option>
              <option value="postTest_desc">Điểm Post-test cao nhất</option>
              <option value="preTest_desc">Điểm Pre-test cao nhất</option>
            </select>

            {(searchTerm || statusFilter !== 'ALL' || gradeFilter !== 'ALL' || departmentFilter !== 'ALL') && (
              <button
                onClick={() => {
                  setSearchTerm('');
                  setStatusFilter('ALL');
                  setGradeFilter('ALL');
                  setDepartmentFilter('ALL');
                }}
                className="flex items-center space-x-1 px-3 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-700 text-xs font-semibold transition-colors cursor-pointer"
                title="Xóa bộ lọc"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Đặt lại</span>
              </button>
            )}
          </div>
        </div>

        {/* Grade Distribution Bar */}
        <div className="pt-2 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-slate-500">
          <div className="flex items-center space-x-3 flex-wrap">
            <span className="font-semibold text-slate-700">Phân bố xếp loại:</span>
            <span className="inline-flex items-center space-x-1 text-emerald-700 font-medium">
              <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
              <span>Xuất sắc: {stats.distribution.excellent}</span>
            </span>
            <span className="inline-flex items-center space-x-1 text-blue-700 font-medium">
              <span className="w-2 h-2 rounded-full bg-blue-500"></span>
              <span>Giỏi: {stats.distribution.good}</span>
            </span>
            <span className="inline-flex items-center space-x-1 text-cyan-700 font-medium">
              <span className="w-2 h-2 rounded-full bg-cyan-500"></span>
              <span>Khá: {stats.distribution.fair}</span>
            </span>
            <span className="inline-flex items-center space-x-1 text-amber-700 font-medium">
              <span className="w-2 h-2 rounded-full bg-amber-500"></span>
              <span>Trung bình: {stats.distribution.average}</span>
            </span>
            <span className="inline-flex items-center space-x-1 text-rose-700 font-medium">
              <span className="w-2 h-2 rounded-full bg-rose-500"></span>
              <span>Không đạt: {stats.distribution.failed}</span>
            </span>
          </div>

          <div>
            Hiển thị <strong className="text-slate-800">{filteredTrainees.length}</strong> / <strong className="text-slate-800">{processedTrainees.length}</strong> học viên
          </div>
        </div>
      </div>

      {/* Main Interactive Grading Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-slate-50/90 text-slate-600 uppercase font-semibold border-b border-slate-200">
              <tr>
                <th className="py-3.5 px-4">Học Viên</th>
                <th className="py-3.5 px-3 text-center min-w-[90px]">
                  <div>Pre-test</div>
                  <div className="text-[10px] font-normal text-blue-600 lowercase font-mono">
                    w: {Math.round(programWeights.preTestWeight * 100)}%
                  </div>
                </th>
                <th className="py-3.5 px-3 text-center min-w-[90px]">
                  <div>Post-test</div>
                  <div className="text-[10px] font-normal text-blue-600 lowercase font-mono">
                    w: {Math.round(programWeights.postTestWeight * 100)}%
                  </div>
                </th>
                <th className="py-3.5 px-3 text-center min-w-[90px]">
                  <div>Bài Tập</div>
                  <div className="text-[10px] font-normal text-blue-600 lowercase font-mono">
                    w: {Math.round(programWeights.assignmentWeight * 100)}%
                  </div>
                </th>
                <th className="py-3.5 px-3 text-center min-w-[90px]">
                  <div>Thực Hành</div>
                  <div className="text-[10px] font-normal text-blue-600 lowercase font-mono">
                    w: {Math.round(programWeights.practicalWeight * 100)}%
                  </div>
                </th>
                <th className="py-3.5 px-4 text-center min-w-[110px] bg-blue-50/50">
                  <div className="font-bold text-blue-900">Điểm Tổng Kết</div>
                  <div className="text-[10px] font-normal text-blue-600">tự động tính</div>
                </th>
                <th className="py-3.5 px-3 text-center min-w-[90px]">
                  <div>Kết Quả</div>
                  <div className="text-[10px] font-normal text-slate-400">≥ {programWeights.passingScore}đ</div>
                </th>
                <th className="py-3.5 px-3 text-center min-w-[90px]">Xếp Loại</th>
                <th className="py-3.5 px-4 min-w-[200px]">Đánh Giá & Nhận Xét</th>
                <th className="py-3.5 px-3 text-center">Chi tiết</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredTrainees.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-12 text-center text-slate-400">
                    <Award className="h-8 w-8 mx-auto mb-2 opacity-40" />
                    <p className="font-semibold text-slate-600">Không tìm thấy học viên nào</p>
                    <p className="text-xs text-slate-400 mt-0.5">Hãy thử điều chỉnh lại bộ lọc hoặc từ khóa tìm kiếm</p>
                  </td>
                </tr>
              ) : (
                filteredTrainees.map((item) => {
                  const emp = item.trainee;
                  const isModified = item.isModified;
                  const status = item.status;
                  const classification = item.classification;
                  const growth = item.growth;

                  return (
                    <tr
                      key={emp.id}
                      className={`hover:bg-slate-50/80 transition-colors ${
                        isModified ? 'bg-amber-50/30' : ''
                      }`}
                    >
                      {/* Trainee Profile */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center space-x-3">
                          <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-800 font-bold flex items-center justify-center text-xs shrink-0 shadow-2xs">
                            {emp.name.slice(0, 2).toUpperCase()}
                          </div>
                          <div>
                            <div className="flex items-center space-x-1.5">
                              <span className="font-bold text-slate-900 hover:text-blue-600 transition-colors cursor-pointer" onClick={() => setSelectedTraineeDetail({ trainee: emp, result: item.existingResult, draft: draftScores[emp.id] })}>
                                {emp.name}
                              </span>
                              {isModified && (
                                <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
                                  Đã sửa
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-slate-400 mt-0.5">
                              <span className="font-mono text-slate-600">{emp.code}</span> • {emp.department}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Pre-test Input */}
                      <td className="py-3 px-3 text-center">
                        <input
                          type="number"
                          min="0"
                          max="100"
                          step="1"
                          disabled={!roleConfig.permissions.canGradeResults}
                          value={item.pre}
                          onChange={(e) => handleScoreChange(emp.id, 'pre', e.target.value)}
                          className={`w-16 px-2 py-1.5 text-center rounded-xl text-xs font-bold transition-all ${
                            item.pre < 50
                              ? 'bg-rose-50 border-rose-300 text-rose-700 focus:ring-rose-500'
                              : 'bg-slate-50 border border-slate-200 text-slate-800 focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500'
                          }`}
                        />
                      </td>

                      {/* Post-test Input + Growth badge */}
                      <td className="py-3 px-3 text-center">
                        <div>
                          <input
                            type="number"
                            min="0"
                            max="100"
                            step="1"
                            disabled={!roleConfig.permissions.canGradeResults}
                            value={item.post}
                            onChange={(e) => handleScoreChange(emp.id, 'post', e.target.value)}
                            className={`w-16 px-2 py-1.5 text-center rounded-xl text-xs font-bold transition-all ${
                              item.post < 50
                                ? 'bg-rose-50 border-rose-300 text-rose-700 focus:ring-rose-500'
                                : 'bg-slate-50 border border-slate-200 text-slate-800 focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500'
                            }`}
                          />
                          <div className="text-[10px] mt-0.5 flex items-center justify-center font-semibold">
                            {growth.delta > 0 ? (
                              <span className="text-emerald-600">+{growth.delta} ↗</span>
                            ) : growth.delta < 0 ? (
                              <span className="text-rose-600">{growth.delta} ↘</span>
                            ) : (
                              <span className="text-slate-400">0</span>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Assignment Input */}
                      <td className="py-3 px-3 text-center">
                        <input
                          type="number"
                          min="0"
                          max="100"
                          step="1"
                          disabled={!roleConfig.permissions.canGradeResults}
                          value={item.asg}
                          onChange={(e) => handleScoreChange(emp.id, 'asg', e.target.value)}
                          className="w-16 px-2 py-1.5 text-center bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                        />
                      </td>

                      {/* Practical Input */}
                      <td className="py-3 px-3 text-center">
                        <input
                          type="number"
                          min="0"
                          max="100"
                          step="1"
                          disabled={!roleConfig.permissions.canGradeResults}
                          value={item.prac}
                          onChange={(e) => handleScoreChange(emp.id, 'prac', e.target.value)}
                          className="w-16 px-2 py-1.5 text-center bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                        />
                      </td>

                      {/* Auto Calculated Final Score */}
                      <td className="py-3 px-4 text-center bg-blue-50/30">
                        <div className="inline-flex flex-col items-center">
                          <span
                            className={`text-base font-extrabold font-mono ${
                              status === 'Pass' ? 'text-blue-800' : 'text-rose-600'
                            }`}
                          >
                            {item.finalScore}
                          </span>
                          <span className="text-[9px] text-slate-400 font-mono">/ 100đ</span>
                        </div>
                      </td>

                      {/* Pass / Fail Status Badge */}
                      <td className="py-3 px-3 text-center">
                        <span
                          className={`inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                            status === 'Pass'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-rose-50 text-rose-700 border-rose-200'
                          }`}
                        >
                          {status === 'Pass' ? (
                            <Check className="h-3 w-3 text-emerald-600 shrink-0" />
                          ) : (
                            <X className="h-3 w-3 text-rose-600 shrink-0" />
                          )}
                          <span>{status === 'Pass' ? 'ĐẠT' : 'TRƯỢT'}</span>
                        </span>
                      </td>

                      {/* Grade Classification Badge */}
                      <td className="py-3 px-3 text-center">
                        <span
                          className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border ${classification.bgClass} ${classification.textClass} ${classification.borderClass}`}
                        >
                          {classification.grade}
                        </span>
                      </td>

                      {/* Trainer Evaluation Note */}
                      <td className="py-3 px-4">
                        <input
                          type="text"
                          disabled={!roleConfig.permissions.canGradeResults}
                          value={item.evalNote}
                          onChange={(e) => handleScoreChange(emp.id, 'eval', e.target.value)}
                          placeholder="Nhập nhận xét của giảng viên..."
                          className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 focus:bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                        />
                      </td>

                      {/* Actions / View Details */}
                      <td className="py-3 px-3 text-center">
                        <button
                          onClick={() => setSelectedTraineeDetail({
                            trainee: emp,
                            result: item.existingResult,
                            draft: draftScores[emp.id]
                          })}
                          title="Xem phân tích chi tiết"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition-colors cursor-pointer"
                        >
                          <Info className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* SCORING FORMULA CONFIGURATION MODAL */}
      {isFormulaModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 space-y-5 text-xs">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="font-bold text-slate-900 text-base flex items-center space-x-2">
                  <Sliders className="h-5 w-5 text-indigo-600" />
                  <span>Cấu Hình Công Thức Chấm Điểm Đào Tạo</span>
                </h3>
                <p className="text-slate-500 text-xs mt-0.5">
                  Chương trình: <strong className="text-slate-800">{currentProgram.title}</strong> ({currentProgram.code})
                </p>
              </div>
              <button
                onClick={() => setIsFormulaModalOpen(false)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Presets Selector */}
            <div className="space-y-2">
              <label className="font-bold text-slate-800 block text-xs">
                Chọn mẫu công thức tiêu chuẩn (Presets):
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {SCORING_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleSelectPreset(preset.id)}
                    className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                      selectedPresetId === preset.id
                        ? 'border-indigo-600 bg-indigo-50/70 ring-2 ring-indigo-500/20'
                        : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-900 text-xs">{preset.name}</span>
                      {selectedPresetId === preset.id && (
                        <CheckCircle2 className="h-4 w-4 text-indigo-600 shrink-0" />
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1 leading-snug">
                      {preset.description}
                    </p>
                  </button>
                ))}
              </div>
            </div>

            {/* Interactive Sliders & Weight Inputs */}
            <form onSubmit={handleSaveWeights} className="space-y-4 pt-2">
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-800 text-xs uppercase tracking-wide">
                    Tỷ trọng 4 thành phần điểm:
                  </span>
                  <div className="flex items-center space-x-2">
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-bold border ${
                        formulaValidation.isValid
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-rose-50 text-rose-700 border-rose-200'
                      }`}
                    >
                      Tổng: {formulaValidation.sumPercentage}%
                      {formulaValidation.isValid ? ' ✓ Hợp lệ' : ` (Lệch ${formulaValidation.deltaPercentage > 0 ? `+${formulaValidation.deltaPercentage}%` : `${formulaValidation.deltaPercentage}%`})`}
                    </span>

                    {!formulaValidation.isValid && (
                      <button
                        type="button"
                        onClick={handleAutoNormalizeWeights}
                        className="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[10px] transition-colors cursor-pointer"
                      >
                        Tự cân bằng 100%
                      </button>
                    )}
                  </div>
                </div>

                {/* Pre-test Weight */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <label className="font-semibold text-slate-700">1. Trọng số Pre-test (Kiểm tra đầu vào):</label>
                    <span className="font-mono font-bold text-blue-700">
                      {Math.round(localWeights.preTestWeight * 100)}%
                    </span>
                  </div>
                  <div className="flex items-center space-x-3">
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.05"
                      value={localWeights.preTestWeight}
                      onChange={(e) => {
                        setSelectedPresetId('custom');
                        setLocalWeights({ ...localWeights, preTestWeight: parseFloat(e.target.value) });
                      }}
                      className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                    />
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="5"
                      value={Math.round(localWeights.preTestWeight * 100)}
                      onChange={(e) => {
                        setSelectedPresetId('custom');
                        const val = Math.min(100, Math.max(0, Number(e.target.value) || 0));
                        setLocalWeights({ ...localWeights, preTestWeight: val / 100 });
                      }}
                      className="w-16 px-2 py-1 text-center bg-white border border-slate-200 rounded-lg text-xs font-bold"
                    />
                  </div>
                </div>

                {/* Post-test Weight */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <label className="font-semibold text-slate-700">2. Trọng số Post-test (Kiểm tra đầu ra):</label>
                    <span className="font-mono font-bold text-blue-700">
                      {Math.round(localWeights.postTestWeight * 100)}%
                    </span>
                  </div>
                  <div className="flex items-center space-x-3">
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.05"
                      value={localWeights.postTestWeight}
                      onChange={(e) => {
                        setSelectedPresetId('custom');
                        setLocalWeights({ ...localWeights, postTestWeight: parseFloat(e.target.value) });
                      }}
                      className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                    />
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="5"
                      value={Math.round(localWeights.postTestWeight * 100)}
                      onChange={(e) => {
                        setSelectedPresetId('custom');
                        const val = Math.min(100, Math.max(0, Number(e.target.value) || 0));
                        setLocalWeights({ ...localWeights, postTestWeight: val / 100 });
                      }}
                      className="w-16 px-2 py-1 text-center bg-white border border-slate-200 rounded-lg text-xs font-bold"
                    />
                  </div>
                </div>

                {/* Assignment Weight */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <label className="font-semibold text-slate-700">3. Trọng số Bài tập / Assignment:</label>
                    <span className="font-mono font-bold text-blue-700">
                      {Math.round(localWeights.assignmentWeight * 100)}%
                    </span>
                  </div>
                  <div className="flex items-center space-x-3">
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.05"
                      value={localWeights.assignmentWeight}
                      onChange={(e) => {
                        setSelectedPresetId('custom');
                        setLocalWeights({ ...localWeights, assignmentWeight: parseFloat(e.target.value) });
                      }}
                      className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                    />
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="5"
                      value={Math.round(localWeights.assignmentWeight * 100)}
                      onChange={(e) => {
                        setSelectedPresetId('custom');
                        const val = Math.min(100, Math.max(0, Number(e.target.value) || 0));
                        setLocalWeights({ ...localWeights, assignmentWeight: val / 100 });
                      }}
                      className="w-16 px-2 py-1 text-center bg-white border border-slate-200 rounded-lg text-xs font-bold"
                    />
                  </div>
                </div>

                {/* Practical Weight */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <label className="font-semibold text-slate-700">4. Trọng số Thực hành / Practical:</label>
                    <span className="font-mono font-bold text-blue-700">
                      {Math.round(localWeights.practicalWeight * 100)}%
                    </span>
                  </div>
                  <div className="flex items-center space-x-3">
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.05"
                      value={localWeights.practicalWeight}
                      onChange={(e) => {
                        setSelectedPresetId('custom');
                        setLocalWeights({ ...localWeights, practicalWeight: parseFloat(e.target.value) });
                      }}
                      className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                    />
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="5"
                      value={Math.round(localWeights.practicalWeight * 100)}
                      onChange={(e) => {
                        setSelectedPresetId('custom');
                        const val = Math.min(100, Math.max(0, Number(e.target.value) || 0));
                        setLocalWeights({ ...localWeights, practicalWeight: val / 100 });
                      }}
                      className="w-16 px-2 py-1 text-center bg-white border border-slate-200 rounded-lg text-xs font-bold"
                    />
                  </div>
                </div>
              </div>

              {/* Passing Score Threshold */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <label className="font-bold text-slate-800 block text-xs">
                    Điểm đạt chuẩn yêu cầu (Passing Score):
                  </label>
                  <p className="text-[11px] text-slate-500">
                    Học viên có Điểm Tổng Kết ≥ mức này sẽ được cấp trạng thái <strong>ĐẠT (Pass)</strong>.
                  </p>
                </div>

                <div className="flex items-center space-x-2">
                  {[60, 70, 75, 80].map((scoreVal) => (
                    <button
                      key={scoreVal}
                      type="button"
                      onClick={() => setLocalWeights({ ...localWeights, passingScore: scoreVal })}
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                        localWeights.passingScore === scoreVal
                          ? 'bg-blue-600 text-white'
                          : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {scoreVal}đ
                    </button>
                  ))}
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={localWeights.passingScore}
                    onChange={(e) => setLocalWeights({ ...localWeights, passingScore: Math.min(100, Math.max(0, Number(e.target.value) || 0)) })}
                    className="w-16 px-2 py-1 text-center bg-white border border-slate-200 rounded-lg font-bold text-xs"
                  />
                </div>
              </div>

              {/* Live Formula Simulator Preview */}
              <div className="p-4 rounded-2xl bg-indigo-50/70 border border-indigo-200 space-y-2">
                <span className="font-bold text-indigo-900 block text-xs flex items-center space-x-1.5">
                  <Sparkles className="h-4 w-4 text-indigo-600" />
                  <span>Mô phỏng thử nghiệm công thức (Simulator):</span>
                </span>
                <div className="grid grid-cols-4 gap-2 text-center text-[11px]">
                  <div>
                    <span className="text-slate-500 block">Pre: {simScores.pre}</span>
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={simScores.pre}
                      onChange={(e) => setSimScores({ ...simScores, pre: Number(e.target.value) })}
                      className="w-full h-1.5 accent-indigo-600"
                    />
                  </div>
                  <div>
                    <span className="text-slate-500 block">Post: {simScores.post}</span>
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={simScores.post}
                      onChange={(e) => setSimScores({ ...simScores, post: Number(e.target.value) })}
                      className="w-full h-1.5 accent-indigo-600"
                    />
                  </div>
                  <div>
                    <span className="text-slate-500 block">Asg: {simScores.asg}</span>
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={simScores.asg}
                      onChange={(e) => setSimScores({ ...simScores, asg: Number(e.target.value) })}
                      className="w-full h-1.5 accent-indigo-600"
                    />
                  </div>
                  <div>
                    <span className="text-slate-500 block">Prac: {simScores.prac}</span>
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={simScores.prac}
                      onChange={(e) => setSimScores({ ...simScores, prac: Number(e.target.value) })}
                      className="w-full h-1.5 accent-indigo-600"
                    />
                  </div>
                </div>

                <div className="pt-2 border-t border-indigo-200/60 flex items-center justify-between text-xs">
                  <span className="text-indigo-900">
                    Kết quả mô phỏng: <strong className="text-base text-indigo-950 font-mono font-bold">{simResult.score} điểm</strong>
                  </span>
                  <div className="flex items-center space-x-2">
                    <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${
                      simResult.status === 'Pass' ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                    }`}>
                      {simResult.status === 'Pass' ? 'ĐẠT (Pass)' : 'KHÔNG ĐẠT (Fail)'}
                    </span>
                    <span className="px-2 py-0.5 rounded-md font-bold text-[10px] bg-white border border-indigo-200 text-indigo-800">
                      {simResult.classification.grade}
                    </span>
                  </div>
                </div>
              </div>

              {/* Modal Buttons */}
              <div className="flex justify-end space-x-2.5 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsFormulaModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 font-semibold text-slate-700 transition-colors cursor-pointer"
                >
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  disabled={!formulaValidation.isValid}
                  className="flex items-center space-x-1.5 px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-bold shadow-sm shadow-indigo-600/30 transition-all cursor-pointer"
                >
                  <Save className="h-4 w-4" />
                  <span>Lưu & Tự Động Tính Lại Toàn Bộ Điểm</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* QUICK FILL MODAL */}
      {isQuickFillModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-md p-6 space-y-4 text-xs">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-base flex items-center space-x-2">
                <Zap className="h-5 w-5 text-amber-600" />
                <span>Chấm Điểm Nhanh Hàng Loạt</span>
              </h3>
              <button
                onClick={() => setIsQuickFillModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="text-slate-500">
              Điền nhanh giá trị mẫu cho học viên trong module <strong>{activeModule?.title}</strong>:
            </p>

            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Pre-test (0-100):</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={quickFillValues.pre}
                    onChange={(e) => setQuickFillValues({ ...quickFillValues, pre: Number(e.target.value) })}
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Post-test (0-100):</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={quickFillValues.post}
                    onChange={(e) => setQuickFillValues({ ...quickFillValues, post: Number(e.target.value) })}
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Bài tập / Asg (0-100):</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={quickFillValues.asg}
                    onChange={(e) => setQuickFillValues({ ...quickFillValues, asg: Number(e.target.value) })}
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Thực hành / Prac (0-100):</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={quickFillValues.prac}
                    onChange={(e) => setQuickFillValues({ ...quickFillValues, prac: Number(e.target.value) })}
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Nhận xét mặc định:</label>
                <input
                  type="text"
                  value={quickFillValues.eval}
                  onChange={(e) => setQuickFillValues({ ...quickFillValues, eval: e.target.value })}
                  className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="pt-1">
                <label className="flex items-center space-x-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={quickFillValues.onlyUngraded}
                    onChange={(e) => setQuickFillValues({ ...quickFillValues, onlyUngraded: e.target.checked })}
                    className="rounded text-blue-600"
                  />
                  <span className="font-medium text-slate-700">
                    Chỉ áp dụng cho học viên chưa có điểm
                  </span>
                </label>
              </div>
            </div>

            <div className="flex justify-end space-x-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsQuickFillModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 font-semibold"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={handleApplyQuickFill}
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold"
              >
                Áp Dụng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* INDIVIDUAL TRAINEE SCORE DETAIL DRAWER / MODAL */}
      {selectedTraineeDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-lg p-6 space-y-4 text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-800 font-bold flex items-center justify-center text-sm">
                  {selectedTraineeDetail.trainee.name.slice(0, 2).toUpperCase()}
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-base">{selectedTraineeDetail.trainee.name}</h3>
                  <p className="text-[11px] text-slate-400">
                    {selectedTraineeDetail.trainee.code} • {selectedTraineeDetail.trainee.position} ({selectedTraineeDetail.trainee.department})
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedTraineeDetail(null)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Score Breakdown Bars */}
            <div className="space-y-3 p-4 rounded-2xl bg-slate-50 border border-slate-200">
              <div className="flex items-center justify-between font-bold text-slate-800">
                <span>Phân tích điểm chi tiết:</span>
                <span className="text-blue-700">{activeModule?.title}</span>
              </div>

              {(() => {
                const draft = selectedTraineeDetail.draft;
                const res = selectedTraineeDetail.result;
                const pre = draft?.pre !== undefined ? draft.pre : (res?.preTestScore ?? 75);
                const post = draft?.post !== undefined ? draft.post : (res?.postTestScore ?? 80);
                const asg = draft?.asg !== undefined ? draft.asg : (res?.assignmentScore ?? 80);
                const prac = draft?.prac !== undefined ? draft.prac : (res?.practicalScore ?? 85);
                const { score, status, classification, growth } = computeFinalScore(pre, post, asg, prac, programWeights);

                return (
                  <div className="space-y-2.5">
                    <div>
                      <div className="flex justify-between text-[11px] mb-1">
                        <span className="text-slate-600">Pre-test (Đầu vào - w: {Math.round(programWeights.preTestWeight * 100)}%)</span>
                        <span className="font-bold text-slate-800">{pre}đ</span>
                      </div>
                      <div className="w-full bg-slate-200 rounded-full h-2">
                        <div className="bg-blue-500 h-2 rounded-full" style={{ width: `${pre}%` }}></div>
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between text-[11px] mb-1">
                        <span className="text-slate-600">Post-test (Đầu ra - w: {Math.round(programWeights.postTestWeight * 100)}%)</span>
                        <span className="font-bold text-slate-800">{post}đ</span>
                      </div>
                      <div className="w-full bg-slate-200 rounded-full h-2">
                        <div className="bg-indigo-600 h-2 rounded-full" style={{ width: `${post}%` }}></div>
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between text-[11px] mb-1">
                        <span className="text-slate-600">Bài tập / Assignment (w: {Math.round(programWeights.assignmentWeight * 100)}%)</span>
                        <span className="font-bold text-slate-800">{asg}đ</span>
                      </div>
                      <div className="w-full bg-slate-200 rounded-full h-2">
                        <div className="bg-purple-600 h-2 rounded-full" style={{ width: `${asg}%` }}></div>
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between text-[11px] mb-1">
                        <span className="text-slate-600">Thực hành / Practical (w: {Math.round(programWeights.practicalWeight * 100)}%)</span>
                        <span className="font-bold text-slate-800">{prac}đ</span>
                      </div>
                      <div className="w-full bg-slate-200 rounded-full h-2">
                        <div className="bg-emerald-600 h-2 rounded-full" style={{ width: `${prac}%` }}></div>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-200 flex items-center justify-between">
                      <div>
                        <span className="text-slate-500 block text-[11px]">Điểm Tổng Kết:</span>
                        <span className="text-xl font-extrabold text-blue-900">{score} / 100</span>
                      </div>

                      <div className="text-right">
                        <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold ${
                          status === 'Pass' ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                        }`}>
                          {status === 'Pass' ? '✓ ĐẠT CHUẨN' : '✗ KHÔNG ĐẠT'}
                        </span>
                        <span className="block text-[11px] text-slate-400 mt-0.5">
                          Xếp loại: <strong>{classification.grade}</strong> • Tăng: <strong>{growth.delta > 0 ? `+${growth.delta}` : growth.delta}đ</strong>
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setSelectedTraineeDetail(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 font-semibold text-slate-700"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

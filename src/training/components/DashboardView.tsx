import React, { useState, useMemo } from 'react';
import {
  GraduationCap,
  PlayCircle,
  Users,
  Layers,
  Clock,
  CheckCircle2,
  Award,
  CalendarCheck,
  AlertTriangle,
  ArrowUpRight,
  Sparkles,
  Calendar,
  ChevronRight,
  TrendingUp,
  Filter,
  RotateCcw,
  Search,
  BookOpen,
  Building2,
  User,
  CheckCircle,
  XCircle,
  BarChart3,
  PieChart as PieChartIcon,
  HelpCircle,
  Percent,
  SlidersHorizontal,
  Flame,
  ArrowDownRight,
  Info,
  FileSpreadsheet,
  Download
} from 'lucide-react';
import { ExportExcelModal } from './ExportExcelModal';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  CartesianGrid,
  Legend
} from 'recharts';
import { useTraining } from '../context/TrainingContext';
import { NavTab } from '../types';
import { ROLE_CONFIGS } from '../utils/rbac';
import { getProgramProgress, getGradeClassification } from '../utils/calculations';
import { Employee, TrainingProgram } from '../types';

interface DashboardViewProps {
  setActiveTab: (tab: NavTab) => void;
  onSelectProgram?: (programId: string) => void;
  onSelectTrainee?: (traineeId: string) => void;
}

type DateRangePreset = 'ALL' | 'THIS_MONTH' | 'THIS_QUARTER' | 'THIS_YEAR' | 'CUSTOM';
type DeptChartMetric = 'trainees' | 'avgScore' | 'passRate' | 'hours';

const CHART_COLORS = ['#2563eb', '#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#06b6d4', '#14b8a6'];
const GRADE_COLORS: Record<string, string> = {
  'Xuất sắc': '#10b981', // emerald-500
  'Giỏi': '#3b82f6',     // blue-500
  'Khá': '#06b6d4',      // cyan-500
  'Trung bình': '#f59e0b', // amber-500
  'Không đạt': '#ef4444'  // rose-500
};

export const DashboardView: React.FC<DashboardViewProps> = ({
  setActiveTab,
  onSelectProgram,
  onSelectTrainee
}) => {
  const {
    programs,
    modules,
    sessions,
    employees,
    trainers,
    enrollments,
    attendance,
    results,
    notifications,
    currentUser
  } = useTraining();

  const roleConfig = ROLE_CONFIGS[currentUser.role] || ROLE_CONFIGS.admin;

  // ==========================================
  // FILTERS STATE: Date, Department, Program, Trainee
  // ==========================================
  const [datePreset, setDatePreset] = useState<DateRangePreset>('ALL');
  const [customStartDate, setCustomStartDate] = useState<string>('');
  const [customEndDate, setCustomEndDate] = useState<string>('');
  const [selectedDepartment, setSelectedDepartment] = useState<string>('ALL');
  const [selectedProgramId, setSelectedProgramId] = useState<string>('ALL');
  const [selectedTraineeId, setSelectedTraineeId] = useState<string>('ALL');
  const [deptChartMetric, setDeptChartMetric] = useState<DeptChartMetric>('trainees');
  const [isExportModalOpen, setIsExportModalOpen] = useState<boolean>(false);

  // List of distinct departments from employees
  const distinctDepartments = useMemo(() => {
    const set = new Set<string>();
    employees.forEach(e => {
      if (e.department && e.department.trim()) set.add(e.department.trim());
    });
    return Array.from(set).sort();
  }, [employees]);

  // Trainees filtered for trainee dropdown (optionally filtered by department)
  const availableTraineesForSelect = useMemo(() => {
    return employees.filter(emp => {
      if (selectedDepartment !== 'ALL' && emp.department !== selectedDepartment) return false;
      return true;
    });
  }, [employees, selectedDepartment]);

  // Compute effective start and end dates from preset
  const { filterStartDate, filterEndDate } = useMemo(() => {
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth(); // 0-indexed

    if (datePreset === 'THIS_MONTH') {
      const start = new Date(currentYear, currentMonth, 1);
      const end = new Date(currentYear, currentMonth + 1, 0);
      return {
        filterStartDate: start.toISOString().split('T')[0],
        filterEndDate: end.toISOString().split('T')[0]
      };
    }

    if (datePreset === 'THIS_QUARTER') {
      const quarterIndex = Math.floor(currentMonth / 3);
      const start = new Date(currentYear, quarterIndex * 3, 1);
      const end = new Date(currentYear, (quarterIndex + 1) * 3, 0);
      return {
        filterStartDate: start.toISOString().split('T')[0],
        filterEndDate: end.toISOString().split('T')[0]
      };
    }

    if (datePreset === 'THIS_YEAR') {
      const start = new Date(currentYear, 0, 1);
      const end = new Date(currentYear, 11, 31);
      return {
        filterStartDate: start.toISOString().split('T')[0],
        filterEndDate: end.toISOString().split('T')[0]
      };
    }

    if (datePreset === 'CUSTOM') {
      return {
        filterStartDate: customStartDate,
        filterEndDate: customEndDate
      };
    }

    return { filterStartDate: '', filterEndDate: '' };
  }, [datePreset, customStartDate, customEndDate]);

  // Reset all filters to default
  const handleResetFilters = () => {
    setDatePreset('ALL');
    setCustomStartDate('');
    setCustomEndDate('');
    setSelectedDepartment('ALL');
    setSelectedProgramId('ALL');
    setSelectedTraineeId('ALL');
  };

  const isAnyFilterActive =
    datePreset !== 'ALL' ||
    Boolean(customStartDate) ||
    Boolean(customEndDate) ||
    selectedDepartment !== 'ALL' ||
    selectedProgramId !== 'ALL' ||
    selectedTraineeId !== 'ALL';

  // ==========================================
  // REAL DATABASE FILTERING ENGINE
  // ==========================================

  // 1. Filter Employees / Trainees
  const filteredEmployees = useMemo(() => {
    return employees.filter(emp => {
      if (selectedDepartment !== 'ALL' && emp.department !== selectedDepartment) return false;
      if (selectedTraineeId !== 'ALL' && emp.id !== selectedTraineeId) return false;
      if (selectedProgramId !== 'ALL') {
        const isEnrolled = enrollments.some(e => e.programId === selectedProgramId && e.traineeId === emp.id);
        if (!isEnrolled) return false;
      }
      return true;
    });
  }, [employees, selectedDepartment, selectedTraineeId, selectedProgramId, enrollments]);

  const filteredEmployeeIds = useMemo(() => new Set(filteredEmployees.map(e => e.id)), [filteredEmployees]);

  // 2. Filter Programs
  const filteredPrograms = useMemo(() => {
    return programs.filter(prog => {
      // Program ID filter
      if (selectedProgramId !== 'ALL' && prog.id !== selectedProgramId) return false;

      // Trainee filter: Program must have this trainee enrolled
      if (selectedTraineeId !== 'ALL') {
        const hasTrainee = enrollments.some(e => e.programId === prog.id && e.traineeId === selectedTraineeId);
        if (!hasTrainee) return false;
      }

      // Department filter
      if (selectedDepartment !== 'ALL') {
        const isDirectDept = prog.department === selectedDepartment || prog.department === 'All';
        const hasDeptTrainees = enrollments.some(e => {
          if (e.programId !== prog.id) return false;
          const emp = employees.find(empItem => empItem.id === e.traineeId);
          return emp?.department === selectedDepartment;
        });
        if (!isDirectDept && !hasDeptTrainees) return false;
      }

      // Date range filter
      if (filterStartDate && prog.endDate && prog.endDate < filterStartDate) return false;
      if (filterEndDate && prog.startDate && prog.startDate > filterEndDate) return false;

      return true;
    });
  }, [programs, selectedProgramId, selectedTraineeId, selectedDepartment, enrollments, employees, filterStartDate, filterEndDate]);

  const filteredProgramIds = useMemo(() => new Set(filteredPrograms.map(p => p.id)), [filteredPrograms]);

  // 3. Filter Modules
  const filteredModules = useMemo(() => {
    return modules.filter(mod => {
      if (!filteredProgramIds.has(mod.programId)) return false;

      // Optional date check if module has specific dates
      const modDate = mod.actualDate || mod.expectedDate;
      if (modDate) {
        if (filterStartDate && modDate < filterStartDate) return false;
        if (filterEndDate && modDate > filterEndDate) return false;
      }
      return true;
    });
  }, [modules, filteredProgramIds, filterStartDate, filterEndDate]);

  const filteredModuleIds = useMemo(() => new Set(filteredModules.map(m => m.id)), [filteredModules]);

  // 4. Filter Sessions
  const filteredSessions = useMemo(() => {
    return sessions.filter(sess => {
      if (!filteredProgramIds.has(sess.programId)) return false;
      if (sess.moduleId && !filteredModuleIds.has(sess.moduleId)) return false;

      // Date range filter on session date
      if (filterStartDate && sess.date < filterStartDate) return false;
      if (filterEndDate && sess.date > filterEndDate) return false;

      return true;
    });
  }, [sessions, filteredProgramIds, filteredModuleIds, filterStartDate, filterEndDate]);

  const filteredSessionIds = useMemo(() => new Set(filteredSessions.map(s => s.id)), [filteredSessions]);

  // 5. Filter Enrollments
  const filteredEnrollments = useMemo(() => {
    return enrollments.filter(e => {
      return filteredProgramIds.has(e.programId) && filteredEmployeeIds.has(e.traineeId);
    });
  }, [enrollments, filteredProgramIds, filteredEmployeeIds]);

  // 6. Filter Attendance Records
  const filteredAttendance = useMemo(() => {
    return attendance.filter(a => {
      return filteredSessionIds.has(a.sessionId) && filteredEmployeeIds.has(a.traineeId);
    });
  }, [attendance, filteredSessionIds, filteredEmployeeIds]);

  // 7. Filter Results
  const filteredResults = useMemo(() => {
    return results.filter(r => {
      return (
        filteredProgramIds.has(r.programId) &&
        filteredEmployeeIds.has(r.traineeId) &&
        filteredModuleIds.has(r.moduleId)
      );
    });
  }, [results, filteredProgramIds, filteredEmployeeIds, filteredModuleIds]);

  // ==========================================
  // CALCULATED KPIS & METRICS (NO HARDCODING)
  // ==========================================

  // Total Programs & Status Breakdown
  const totalProgramsCount = filteredPrograms.length;
  const activeProgramsCount = filteredPrograms.filter(p => p.status === 'In Progress').length;
  const completedProgramsCount = filteredPrograms.filter(p => p.status === 'Completed').length;
  const plannedProgramsCount = filteredPrograms.filter(p => p.status === 'Planned').length;

  // Active Trainees Count
  const activeTraineesCount = filteredEmployees.length;
  const totalEnrollmentsCount = filteredEnrollments.length;

  // Attendance Rate %
  const attendanceRate = useMemo(() => {
    if (filteredAttendance.length === 0) return 0;
    const presentCount = filteredAttendance.filter(
      a => a.status === 'Present' || a.status === 'Late' || a.status === 'Excused'
    ).length;
    return Math.round((presentCount / filteredAttendance.length) * 100);
  }, [filteredAttendance]);

  const presentAttendanceCount = useMemo(() => {
    return filteredAttendance.filter(
      a => a.status === 'Present' || a.status === 'Late' || a.status === 'Excused'
    ).length;
  }, [filteredAttendance]);

  // Module Completion Rate %
  const completionRate = useMemo(() => {
    if (filteredModules.length === 0) return 0;
    const completedCount = filteredModules.filter(m => m.status === 'Completed').length;
    return Math.round((completedCount / filteredModules.length) * 100);
  }, [filteredModules]);

  const completedModulesCount = useMemo(() => {
    return filteredModules.filter(m => m.status === 'Completed').length;
  }, [filteredModules]);

  // Pass Rate % and Average Score
  const { avgScore, passRate, passedResultsCount, totalResultsCount } = useMemo(() => {
    if (filteredResults.length === 0) {
      return { avgScore: 0, passRate: 0, passedResultsCount: 0, totalResultsCount: 0 };
    }
    const sum = filteredResults.reduce((acc, r) => acc + (r.finalScore || 0), 0);
    const avg = Math.round((sum / filteredResults.length) * 10) / 10;
    const passed = filteredResults.filter(
      r => r.status === 'Pass' || (r.finalScore !== undefined && r.finalScore >= (r.passingScore || 70))
    ).length;
    const rate = Math.round((passed / filteredResults.length) * 100);

    return {
      avgScore: avg,
      passRate: rate,
      passedResultsCount: passed,
      totalResultsCount: filteredResults.length
    };
  }, [filteredResults]);

  // Total Training Hours from modules and completed sessions
  const totalModuleHours = useMemo(() => {
    return filteredModules.reduce((acc, m) => acc + (m.durationHours || 0), 0);
  }, [filteredModules]);

  const totalConductedSessionHours = useMemo(() => {
    return filteredSessions
      .filter(s => s.status === 'Completed')
      .reduce((acc, s) => acc + (s.durationHours || 0), 0);
  }, [filteredSessions]);

  // Competency Pre-to-Post Growth Delta
  const competencyGrowth = useMemo(() => {
    if (filteredResults.length === 0) return { avgPre: 0, avgPost: 0, delta: 0, percent: 0 };
    const preSum = filteredResults.reduce((acc, r) => acc + (r.preTestScore || 0), 0);
    const postSum = filteredResults.reduce((acc, r) => acc + (r.postTestScore || 0), 0);
    const avgPre = Math.round((preSum / filteredResults.length) * 10) / 10;
    const avgPost = Math.round((postSum / filteredResults.length) * 10) / 10;
    const delta = Math.round((avgPost - avgPre) * 10) / 10;
    const percent = avgPre > 0 ? Math.round((delta / avgPre) * 100) : 0;
    return { avgPre, avgPost, delta, percent };
  }, [filteredResults]);

  // ==========================================
  // REAL TIME-SERIES CHART DATA (HOURS & ACTIVITY)
  // ==========================================
  const monthlyActivityData = useMemo(() => {
    const monthMap: Record<string, { hours: number; sessions: number; attended: number; scoreSum: number; scoreCount: number }> = {};

    // Group sessions by month YYYY-MM
    filteredSessions.forEach(s => {
      if (!s.date) return;
      const monthKey = s.date.slice(0, 7); // "2026-08"
      if (!monthMap[monthKey]) {
        monthMap[monthKey] = { hours: 0, sessions: 0, attended: 0, scoreSum: 0, scoreCount: 0 };
      }
      monthMap[monthKey].hours += s.durationHours || 0;
      monthMap[monthKey].sessions += 1;
    });

    // Also include results in that month if available
    filteredResults.forEach(r => {
      const sess = sessions.find(s => s.programId === r.programId && s.moduleId === r.moduleId);
      const dateStr = sess?.date || '2026-08';
      const monthKey = dateStr.slice(0, 7);
      if (monthMap[monthKey]) {
        monthMap[monthKey].scoreSum += r.finalScore || 0;
        monthMap[monthKey].scoreCount += 1;
      }
    });

    // Sort month keys
    const sortedKeys = Object.keys(monthMap).sort();

    // If empty, generate friendly fallback from filtered programs
    if (sortedKeys.length === 0) {
      return [
        { monthKey: 'current', month: 'Hiện tại', hours: totalModuleHours, sessions: filteredSessions.length, avgScore: avgScore }
      ];
    }

    return sortedKeys.map(key => {
      const parts = key.split('-');
      const formattedLabel = parts.length === 2 ? `T${parts[1]}/${parts[0].slice(2)}` : key;
      const item = monthMap[key];
      const monthAvgScore = item.scoreCount > 0 ? Math.round((item.scoreSum / item.scoreCount) * 10) / 10 : avgScore;

      return {
        monthKey: key,
        month: formattedLabel,
        hours: Math.round(item.hours * 10) / 10,
        sessions: item.sessions,
        avgScore: monthAvgScore
      };
    });
  }, [filteredSessions, filteredResults, sessions, totalModuleHours, avgScore]);

  // ==========================================
  // DEPARTMENT PERFORMANCE & DISTRIBUTION DATA
  // ==========================================
  const departmentStatsData = useMemo(() => {
    const deptMap: Record<
      string,
      {
        deptName: string;
        shortName: string;
        traineesCount: number;
        enrollmentsCount: number;
        resultsScoreSum: number;
        resultsCount: number;
        resultsPassed: number;
        attendanceSum: number;
        attendanceCount: number;
        totalHours: number;
      }
    > = {};

    distinctDepartments.forEach(dept => {
      const shortName = dept.split('&')[0].replace('Phòng', '').trim();
      deptMap[dept] = {
        deptName: dept,
        shortName,
        traineesCount: 0,
        enrollmentsCount: 0,
        resultsScoreSum: 0,
        resultsCount: 0,
        resultsPassed: 0,
        attendanceSum: 0,
        attendanceCount: 0,
        totalHours: 0
      };
    });

    // Tally filtered employees
    filteredEmployees.forEach(emp => {
      const dept = emp.department;
      if (deptMap[dept]) {
        deptMap[dept].traineesCount += 1;
      }
    });

    // Tally enrollments
    filteredEnrollments.forEach(enr => {
      const emp = employees.find(e => e.id === enr.traineeId);
      if (emp && deptMap[emp.department]) {
        deptMap[emp.department].enrollmentsCount += 1;
      }
    });

    // Tally results
    filteredResults.forEach(res => {
      const emp = employees.find(e => e.id === res.traineeId);
      if (emp && deptMap[emp.department]) {
        deptMap[emp.department].resultsScoreSum += res.finalScore || 0;
        deptMap[emp.department].resultsCount += 1;
        if (res.status === 'Pass' || (res.finalScore !== undefined && res.finalScore >= (res.passingScore || 70))) {
          deptMap[emp.department].resultsPassed += 1;
        }
      }
    });

    // Tally attendance
    filteredAttendance.forEach(att => {
      const emp = employees.find(e => e.id === att.traineeId);
      if (emp && deptMap[emp.department]) {
        deptMap[emp.department].attendanceCount += 1;
        if (att.status === 'Present' || att.status === 'Late' || att.status === 'Excused') {
          deptMap[emp.department].attendanceSum += 1;
        }
      }
    });

    return Object.values(deptMap)
      .map(item => {
        const avgDeptScore =
          item.resultsCount > 0 ? Math.round((item.resultsScoreSum / item.resultsCount) * 10) / 10 : 0;
        const deptPassRate =
          item.resultsCount > 0 ? Math.round((item.resultsPassed / item.resultsCount) * 100) : 0;
        const deptAttRate =
          item.attendanceCount > 0 ? Math.round((item.attendanceSum / item.attendanceCount) * 100) : 0;

        return {
          name: item.shortName,
          fullName: item.deptName,
          trainees: item.traineesCount,
          enrollments: item.enrollmentsCount,
          avgScore: avgDeptScore,
          passRate: deptPassRate,
          attendanceRate: deptAttRate,
          value: item.traineesCount
        };
      })
      .filter(item => (selectedDepartment === 'ALL' ? item.trainees > 0 || item.enrollments > 0 : true));
  }, [distinctDepartments, filteredEmployees, filteredEnrollments, filteredResults, filteredAttendance, employees, selectedDepartment]);

  // ==========================================
  // GRADE CLASSIFICATION DISTRIBUTION (PIE CHART)
  // ==========================================
  const gradeDistributionData = useMemo(() => {
    const dist: Record<string, number> = {
      'Xuất sắc': 0,
      'Giỏi': 0,
      'Khá': 0,
      'Trung bình': 0,
      'Không đạt': 0
    };

    filteredResults.forEach(r => {
      const classification = getGradeClassification(r.finalScore || 0, r.passingScore || 70);
      if (dist[classification.grade] !== undefined) {
        dist[classification.grade] += 1;
      }
    });

    return Object.keys(dist).map(grade => ({
      name: grade,
      count: dist[grade],
      percentage: filteredResults.length > 0 ? Math.round((dist[grade] / filteredResults.length) * 100) : 0,
      color: GRADE_COLORS[grade] || '#64748b'
    }));
  }, [filteredResults]);

  // ==========================================
  // DYNAMIC TOP DEPARTMENT INSIGHTS
  // ==========================================
  const dynamicInsight = useMemo(() => {
    if (departmentStatsData.length === 0) {
      return {
        topDept: null,
        topPassDept: null,
        summary: 'Chưa có đủ dữ liệu đánh giá cho bộ lọc hiện tại.'
      };
    }

    const validScoreDepts = departmentStatsData.filter(d => d.avgScore > 0);
    const topDept = [...validScoreDepts].sort((a, b) => b.avgScore - a.avgScore)[0];
    const topPassDept = [...departmentStatsData].sort((a, b) => b.passRate - a.passRate)[0];
    const topAttDept = [...departmentStatsData].sort((a, b) => b.attendanceRate - a.attendanceRate)[0];

    let summaryText = '';
    if (topDept) {
      summaryText = `Khối ${topDept.fullName} dẫn đầu với điểm trung bình ${topDept.avgScore}đ và tỷ lệ đạt ${topDept.passRate}%.`;
    } else {
      summaryText = `Đang theo dõi ${filteredPrograms.length} chương trình đào tạo với ${activeTraineesCount} nhân sự tham gia.`;
    }

    return {
      topDept,
      topPassDept,
      topAttDept,
      summary: summaryText
    };
  }, [departmentStatsData, filteredPrograms, activeTraineesCount]);

  // ==========================================
  // UPCOMING SESSIONS LIST (FILTERED & SORTED)
  // ==========================================
  const upcomingSessionsList = useMemo(() => {
    const today = new Date().toISOString().split('T')[0];

    // Sort sessions by date (future sessions first, or recent)
    const sorted = [...filteredSessions].sort((a, b) => {
      return a.date.localeCompare(b.date);
    });

    return sorted.slice(0, 4).map(s => {
      const prog = programs.find(p => p.id === s.programId);
      const mod = modules.find(m => m.id === s.moduleId);
      const trn = trainers.find(t => t.id === s.trainerId);

      // Attendees for this session
      const sessionAtt = attendance.filter(a => a.sessionId === s.id);
      const presentCount = sessionAtt.filter(
        a => a.status === 'Present' || a.status === 'Late' || a.status === 'Excused'
      ).length;

      return {
        id: s.id,
        title: s.title || mod?.title || 'Buổi đào tạo',
        programName: prog?.title || 'Chương trình',
        programCode: prog?.code || '',
        trainerName: trn?.name || 'Giảng viên',
        date: s.date,
        time: `${s.startTime} - ${s.endTime}`,
        location: s.location || 'Online Zoom',
        status: s.status,
        attendees: {
          present: presentCount,
          total: sessionAtt.length
        }
      };
    });
  }, [filteredSessions, programs, modules, trainers, attendance]);

  // ==========================================
  // PROGRAM PROGRESS SUMMARY LIST (FILTERED)
  // ==========================================
  const programProgressList = useMemo(() => {
    return filteredPrograms.map(p => {
      const pModules = modules.filter(m => m.programId === p.id);
      const pCompletedModules = pModules.filter(m => m.status === 'Completed').length;
      const progress = getProgramProgress(p.id, modules);

      const pEnrollments = enrollments.filter(e => e.programId === p.id);
      const pResults = results.filter(r => r.programId === p.id);
      const pAvgScore =
        pResults.length > 0
          ? Math.round((pResults.reduce((sum, r) => sum + (r.finalScore || 0), 0) / pResults.length) * 10) / 10
          : 0;

      const pPassedCount = pResults.filter(r => r.status === 'Pass' || (r.finalScore || 0) >= (p.passingScore || 70)).length;
      const pPassRate = pResults.length > 0 ? Math.round((pPassedCount / pResults.length) * 100) : 0;

      return {
        id: p.id,
        code: p.code,
        title: p.title,
        type: p.type,
        category: p.type,
        status: p.status,
        progress,
        totalModules: pModules.length,
        completedModules: pCompletedModules,
        enrolledCount: pEnrollments.length,
        avgScore: pAvgScore,
        passRate: pPassRate,
        startDate: p.startDate,
        endDate: p.endDate
      };
    });
  }, [filteredPrograms, modules, enrollments, results]);

  return (
    <div id="dashboard-container" className="space-y-6">
      {/* ========================================================================= */}
      {/* MULTI-FACTOR FILTER BAR (DATE, DEPARTMENT, PROGRAM, TRAINEE) */}
      {/* ========================================================================= */}
      <div
        id="dashboard-filters-toolbar"
        className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div className="flex items-center space-x-2">
            <div className="p-1.5 rounded-lg bg-blue-50 text-blue-600 border border-blue-100">
              <Filter className="w-4 h-4" />
            </div>
            <span className="font-bold text-slate-900 text-sm">Bộ Lọc Phân Tích Tổng Quan</span>
            {isAnyFilterActive && (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-blue-100 text-blue-800 border border-blue-200">
                Đang kích hoạt
              </span>
            )}
          </div>

          <div className="flex items-center space-x-2">
            {isAnyFilterActive && (
              <button
                id="reset-dashboard-filters-btn"
                onClick={handleResetFilters}
                className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold border border-rose-200 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Đặt lại bộ lọc</span>
              </button>
            )}
          </div>
        </div>

        {/* 4 Interactive Dropdown Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {/* 1. Date Range Filter */}
          <div className="space-y-1.5">
            <label className="text-[11px] font-bold text-slate-600 flex items-center space-x-1">
              <Calendar className="w-3.5 h-3.5 text-blue-600" />
              <span>1. Thời gian:</span>
            </label>
            <select
              id="filter-date-preset"
              value={datePreset}
              onChange={(e) => setDatePreset(e.target.value as DateRangePreset)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-hidden focus:border-blue-500 focus:bg-white transition-colors"
            >
              <option value="ALL">Tất cả thời gian</option>
              <option value="THIS_MONTH">Tháng này</option>
              <option value="THIS_QUARTER">Quý này</option>
              <option value="THIS_YEAR">Cả năm 2026</option>
              <option value="CUSTOM">Tùy chọn khoảng ngày...</option>
            </select>
          </div>

          {/* 2. Department Filter */}
          <div className="space-y-1.5">
            <label className="text-[11px] font-bold text-slate-600 flex items-center space-x-1">
              <Building2 className="w-3.5 h-3.5 text-indigo-600" />
              <span>2. Phòng ban:</span>
            </label>
            <select
              id="filter-department"
              value={selectedDepartment}
              onChange={(e) => {
                setSelectedDepartment(e.target.value);
                // If trainee selected doesn't belong to new dept, reset trainee filter
                setSelectedTraineeId('ALL');
              }}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-hidden focus:border-blue-500 focus:bg-white transition-colors"
            >
              <option value="ALL">Tất cả phòng ban ({distinctDepartments.length})</option>
              {distinctDepartments.map(dept => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>
          </div>

          {/* 3. Program Filter */}
          <div className="space-y-1.5">
            <label className="text-[11px] font-bold text-slate-600 flex items-center space-x-1">
              <BookOpen className="w-3.5 h-3.5 text-emerald-600" />
              <span>3. Chương trình đào tạo:</span>
            </label>
            <select
              id="filter-program"
              value={selectedProgramId}
              onChange={(e) => setSelectedProgramId(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-hidden focus:border-blue-500 focus:bg-white transition-colors"
            >
              <option value="ALL">Tất cả chương trình ({programs.length})</option>
              {programs.map(prog => (
                <option key={prog.id} value={prog.id}>
                  {prog.code} - {prog.title}
                </option>
              ))}
            </select>
          </div>

          {/* 4. Trainee Filter */}
          <div className="space-y-1.5">
            <label className="text-[11px] font-bold text-slate-600 flex items-center space-x-1">
              <User className="w-3.5 h-3.5 text-amber-600" />
              <span>4. Học viên:</span>
            </label>
            <select
              id="filter-trainee"
              value={selectedTraineeId}
              onChange={(e) => setSelectedTraineeId(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-hidden focus:border-blue-500 focus:bg-white transition-colors"
            >
              <option value="ALL">Tất cả học viên ({availableTraineesForSelect.length})</option>
              {availableTraineesForSelect.map(trainee => (
                <option key={trainee.id} value={trainee.id}>
                  {trainee.code} - {trainee.name} ({trainee.department.split('&')[0].trim()})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Custom Date Pickers Sub-row when CUSTOM is selected */}
        {datePreset === 'CUSTOM' && (
          <div className="p-3.5 bg-blue-50/50 rounded-xl border border-blue-200/70 flex flex-wrap items-center gap-3 animate-in fade-in">
            <span className="text-xs font-bold text-blue-900 flex items-center space-x-1">
              <Calendar className="w-3.5 h-3.5 text-blue-600" />
              <span>Khoảng ngày tùy chọn:</span>
            </span>
            <div className="flex items-center space-x-2">
              <span className="text-xs text-slate-500">Từ:</span>
              <input
                type="date"
                value={customStartDate}
                onChange={(e) => setCustomStartDate(e.target.value)}
                className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-800 focus:outline-hidden focus:border-blue-500"
              />
            </div>
            <div className="flex items-center space-x-2">
              <span className="text-xs text-slate-500">Đến:</span>
              <input
                type="date"
                value={customEndDate}
                onChange={(e) => setCustomEndDate(e.target.value)}
                className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-800 focus:outline-hidden focus:border-blue-500"
              />
            </div>
          </div>
        )}

        {/* Active Sliced Data Indicator Summary */}
        <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <div className="flex items-center space-x-3 flex-wrap">
            <span className="font-semibold text-slate-700">Dữ liệu phân tích thực tế:</span>
            <span className="inline-flex items-center space-x-1 text-blue-700 font-bold bg-blue-50 px-2 py-0.5 rounded-md border border-blue-100">
              <span>{filteredPrograms.length} Chương trình</span>
            </span>
            <span className="inline-flex items-center space-x-1 text-indigo-700 font-bold bg-indigo-50 px-2 py-0.5 rounded-md border border-indigo-100">
              <span>{filteredEmployees.length} Học viên</span>
            </span>
            <span className="inline-flex items-center space-x-1 text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-100">
              <span>{filteredModules.length} Modules</span>
            </span>
            <span className="inline-flex items-center space-x-1 text-amber-700 font-bold bg-amber-50 px-2 py-0.5 rounded-md border border-amber-100">
              <span>{filteredSessions.length} Buổi học</span>
            </span>
            <span className="inline-flex items-center space-x-1 text-teal-700 font-bold bg-teal-50 px-2 py-0.5 rounded-md border border-teal-100">
              <span>{filteredResults.length} Kết quả điểm</span>
            </span>
          </div>

          {isAnyFilterActive && (
            <span className="text-[11px] text-amber-700 font-medium bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200">
              Đang xem lát cắt dữ liệu thu hẹp
            </span>
          )}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 4 MAIN DYNAMIC KPI METRIC CARDS (CALCULATED FROM REAL DATABASE) */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        {/* Card 1: Total Programs */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs hover:border-slate-300 transition-all">
          <div className="flex items-center justify-between">
            <p className="text-slate-500 text-xs font-semibold uppercase tracking-wider">Tổng chương trình</p>
            <BookOpen className="w-4 h-4 text-blue-600" />
          </div>
          <div className="flex items-end justify-between mt-2">
            <span className="text-3xl font-extrabold text-slate-900">{totalProgramsCount}</span>
            <span className="text-emerald-700 text-xs font-bold bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
              {activeProgramsCount} Đang diễn ra
            </span>
          </div>
          <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
            <span>Hoàn thành: <strong className="text-slate-700">{completedProgramsCount}</strong></span>
            <span>Dự kiến: <strong className="text-slate-700">{plannedProgramsCount}</strong></span>
          </div>
        </div>

        {/* Card 2: Active Trainees & Real Attendance Rate */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs hover:border-slate-300 transition-all">
          <div className="flex items-center justify-between">
            <p className="text-slate-500 text-xs font-semibold uppercase tracking-wider">Học viên hoạt động</p>
            <Users className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="flex items-end justify-between mt-2">
            <span className="text-3xl font-extrabold text-slate-900">{activeTraineesCount}</span>
            <span className="text-indigo-700 text-xs font-bold bg-indigo-50 px-2.5 py-1 rounded-full border border-indigo-200">
              {attendanceRate}% Chuyên cần
            </span>
          </div>
          <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
            <span>Điểm danh: <strong className="text-slate-700">{presentAttendanceCount}/{filteredAttendance.length}</strong></span>
            <span>Ghi danh: <strong className="text-slate-700">{totalEnrollmentsCount}</strong></span>
          </div>
        </div>

        {/* Card 3: Real Completion Rate */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs hover:border-slate-300 transition-all">
          <div className="flex items-center justify-between">
            <p className="text-slate-500 text-xs font-semibold uppercase tracking-wider">Tỷ lệ hoàn thành</p>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="flex items-end justify-between mt-2">
            <span className="text-3xl font-extrabold text-slate-900">{completionRate}%</span>
            <div className="w-20 h-2 bg-slate-100 rounded-full overflow-hidden shrink-0">
              <div
                className={`h-full rounded-full transition-all ${
                  completionRate === 100 ? 'bg-emerald-500' : completionRate >= 50 ? 'bg-blue-600' : 'bg-amber-500'
                }`}
                style={{ width: `${completionRate}%` }}
              ></div>
            </div>
          </div>
          <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
            <span>Nội dung: <strong className="text-slate-700">{completedModulesCount}/{filteredModules.length}</strong></span>
            <span>Tổng giờ: <strong className="text-slate-700">{totalModuleHours}h</strong></span>
          </div>
        </div>

        {/* Card 4: Real Average Score & Pass Rate */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs hover:border-slate-300 transition-all">
          <div className="flex items-center justify-between">
            <p className="text-slate-500 text-xs font-semibold uppercase tracking-wider">Điểm trung bình</p>
            <Award className="w-4 h-4 text-amber-600" />
          </div>
          <div className="flex items-end justify-between mt-2">
            <span className="text-3xl font-extrabold text-slate-900">
              {avgScore}
              <span className="text-sm font-normal text-slate-400">/100</span>
            </span>
            <span className="text-blue-700 text-xs font-bold bg-blue-50 px-2.5 py-1 rounded-full border border-blue-200">
              {passRate}% Đạt chuẩn
            </span>
          </div>
          <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
            <span>Đã đánh giá: <strong className="text-slate-700">{passedResultsCount}/{totalResultsCount}</strong></span>
            <span>Tiến bộ: <strong className="text-teal-700">+{competencyGrowth.delta}đ</strong></span>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* MAIN GRID: ACTIVE PROGRAM PROGRESS TABLE + RIGHT WIDGETS */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Active Program Progress (Span 2) */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/90 shadow-2xs flex flex-col overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
            <div>
              <h2 className="font-bold text-slate-900 text-sm sm:text-base">
                Tiến Độ Chương Trình Đào Tạo ({programProgressList.length})
              </h2>
              <p className="text-xs text-slate-500">
                Tính toán tự động theo tỷ lệ hoàn tất module và kết quả đánh giá thực tế
              </p>
            </div>
            <button
              onClick={() => setActiveTab('programs')}
              className="text-blue-600 text-xs font-bold hover:underline cursor-pointer flex items-center space-x-0.5"
            >
              <span>Xem Tất Cả</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex-1 overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="text-[10px] font-bold uppercase text-slate-400 border-b border-slate-100 bg-slate-50/30">
                  <th className="px-5 py-3">Chương Trình</th>
                  <th className="px-4 py-3">Phân Loại</th>
                  <th className="px-4 py-3 text-center">Modules</th>
                  <th className="px-4 py-3">Tiến Độ</th>
                  <th className="px-4 py-3 text-center">Điểm TB</th>
                  <th className="px-5 py-3">Trạng Thái</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {programProgressList.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-8 text-center text-slate-400">
                      <BookOpen className="w-8 h-8 mx-auto mb-2 opacity-40 text-slate-400" />
                      <p className="font-semibold text-slate-600">Không tìm thấy chương trình nào phù hợp bộ lọc</p>
                      <p className="text-xs text-slate-400 mt-0.5">Vui lòng chọn lại khoảng ngày hoặc phòng ban</p>
                    </td>
                  </tr>
                ) : (
                  programProgressList.map((p) => (
                    <tr
                      key={p.id}
                      onClick={() => onSelectProgram && onSelectProgram(p.id)}
                      className="hover:bg-slate-50/80 transition-colors cursor-pointer"
                    >
                      <td className="px-5 py-3.5">
                        <p className="font-bold text-slate-900 hover:text-blue-600 transition-colors">
                          {p.title}
                        </p>
                        <span className="text-[11px] text-slate-400 font-mono">
                          {p.code} • {p.enrolledCount} học viên
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-slate-600 font-medium">
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px] font-semibold">
                          {p.category}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-center font-semibold text-slate-700">
                        {p.completedModules} / {p.totalModules}
                      </td>
                      <td className="px-4 py-3.5 min-w-[130px]">
                        <div className="flex items-center space-x-2.5">
                          <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all ${
                                p.progress === 100
                                  ? 'bg-emerald-500'
                                  : p.progress > 50
                                  ? 'bg-blue-600'
                                  : 'bg-amber-500'
                              }`}
                              style={{ width: `${p.progress}%` }}
                            ></div>
                          </div>
                          <span className="text-xs font-bold text-slate-700 w-8 text-right">
                            {p.progress}%
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-center">
                        {p.avgScore > 0 ? (
                          <span className="font-bold text-slate-800">
                            {p.avgScore}
                            <span className="text-[10px] text-emerald-600 ml-1 font-semibold">
                              ({p.passRate}%)
                            </span>
                          </span>
                        ) : (
                          <span className="text-slate-400 italic text-[11px]">Chưa chấm</span>
                        )}
                      </td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                            p.status === 'In Progress'
                              ? 'bg-blue-100 text-blue-700 border border-blue-200'
                              : p.status === 'Completed'
                              ? 'bg-emerald-100 text-emerald-700 border border-emerald-200'
                              : 'bg-slate-100 text-slate-700 border border-slate-200'
                          }`}
                        >
                          {p.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Column: Upcoming Sessions + Dynamic Effectiveness Widget */}
        <div className="flex flex-col space-y-6">
          {/* Dynamic Training Effectiveness Widget (Calculated from Real Results) */}
          <div className="bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-800 rounded-2xl p-6 text-white shadow-lg shadow-blue-500/20 flex flex-col justify-between space-y-4">
            <div>
              <div className="flex items-center justify-between mb-1">
                <div className="flex items-center space-x-2">
                  <Sparkles className="w-4 h-4 text-amber-300" />
                  <h3 className="font-bold text-base text-white">Hiệu Quả Đào Tạo Thực Tế</h3>
                </div>
                <span className="text-[10px] font-bold uppercase bg-white/20 px-2 py-0.5 rounded-full text-white">
                  Real Data
                </span>
              </div>
              <p className="text-xs text-blue-100">
                Tỷ lệ chuẩn đầu ra và mức tăng trưởng năng lực
              </p>
            </div>

            {/* Circular Pass Rate Gauge */}
            <div className="flex items-center justify-center py-2">
              <div className="relative w-28 h-28">
                <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36">
                  <path
                    className="stroke-current text-white/20"
                    strokeWidth="3.5"
                    fill="none"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  />
                  <path
                    className="stroke-current text-white"
                    strokeWidth="3.5"
                    strokeDasharray={`${passRate}, 100`}
                    strokeLinecap="round"
                    fill="none"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="font-extrabold text-2xl text-white leading-none">{passRate}%</span>
                  <span className="text-[10px] text-blue-200 mt-0.5">Tỷ lệ Đạt</span>
                </div>
              </div>
            </div>

            {/* Real Dynamic Statistical Breakdown */}
            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between py-1 border-t border-blue-500/40 text-blue-100">
                <span>Tăng trưởng Post-Pre:</span>
                <span className="font-bold text-emerald-300">
                  {competencyGrowth.delta > 0 ? `+${competencyGrowth.delta}đ` : `${competencyGrowth.delta}đ`} ({competencyGrowth.percent}%)
                </span>
              </div>

              <div className="p-2.5 rounded-xl bg-blue-900/40 border border-blue-400/30 text-[11px] text-blue-100">
                <p className="italic">
                  "{dynamicInsight.summary}"
                </p>
              </div>
            </div>
          </div>

          {/* Upcoming Sessions Card */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5">
            <h3 className="font-bold text-slate-900 mb-3 flex items-center justify-between text-sm sm:text-base">
              <span>Lịch Đào Tạo ({filteredSessions.length})</span>
              <button
                onClick={() => setActiveTab('schedule')}
                className="text-xs text-blue-600 hover:text-blue-700 font-semibold cursor-pointer"
              >
                Xem Lịch →
              </button>
            </h3>

            <div className="space-y-3">
              {upcomingSessionsList.length === 0 ? (
                <p className="text-xs text-slate-400 py-6 text-center">Chưa có lịch đào tạo phù hợp</p>
              ) : (
                upcomingSessionsList.map((session, idx) => (
                  <div
                    key={session.id}
                    onClick={() => setActiveTab('schedule')}
                    className={`flex items-start space-x-3 p-2.5 rounded-xl hover:bg-slate-50 transition-all cursor-pointer ${
                      idx > 0 ? 'opacity-90' : ''
                    }`}
                  >
                    <div className="bg-blue-50 text-blue-600 font-bold p-2 rounded-xl text-center min-w-[50px] shrink-0 border border-blue-100">
                      <div className="text-[10px] uppercase font-bold tracking-wider text-blue-500">
                        {session.date ? `T${session.date.split('-')[1] || '08'}` : 'T08'}
                      </div>
                      <div className="text-sm font-extrabold leading-tight">
                        {session.date ? session.date.split('-')[2] || '15' : '15'}
                      </div>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-slate-900 truncate">
                        {session.title}
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                        {session.time} • {session.location}
                      </p>
                      <p className="text-[10px] text-blue-600 font-semibold mt-0.5 truncate">
                        {session.trainerName} • {session.programCode}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* ROW 2: TIME-SERIES TRAINING ACTIVITY CHART & DEPARTMENT PERFORMANCE CHART */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Hours by Month Chart (Span 2) */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-6 flex flex-col justify-between">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="font-bold text-slate-900 text-sm sm:text-base">
                Phân Bổ Giờ & Buổi Đào Tạo Theo Thời Gian
              </h3>
              <p className="text-xs text-slate-500">
                Tổng hợp thời lượng đào tạo thực tế từ toàn bộ buổi học trong cơ sở dữ liệu
              </p>
            </div>
            <div className="flex items-center space-x-2">
              <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
                {totalModuleHours}h Tổng Thời Lượng
              </span>
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyActivityData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                <defs>
                  <linearGradient id="realHoursGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563eb" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#2563eb" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} unit="h" />
                <Tooltip
                  formatter={(value: any, name: string) => [
                    `${value} Giờ`,
                    name === 'hours' ? 'Thời lượng đào tạo' : name
                  ]}
                  labelFormatter={(label: any) => `Tháng: ${label}`}
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderRadius: '12px',
                    color: '#fff',
                    border: 'none',
                    fontSize: '12px',
                    boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)'
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="hours"
                  name="hours"
                  stroke="#2563eb"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#realHoursGradient)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>Tổng số buổi học ghi nhận: <strong className="text-slate-800">{filteredSessions.length} buổi</strong></span>
            <span>Giờ đã hoàn tất: <strong className="text-blue-600">{totalConductedSessionHours}h</strong></span>
          </div>
        </div>

        {/* Grade Classification Distribution Donut Chart */}
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-1">
              <h3 className="font-bold text-slate-900 text-sm sm:text-base">Phân Bố Xếp Loại Điểm</h3>
              <PieChartIcon className="w-4 h-4 text-blue-600" />
            </div>
            <p className="text-xs text-slate-500">Thống kê từ {filteredResults.length} bài đánh giá</p>
          </div>

          <div className="h-44 my-2">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={gradeDistributionData}
                  cx="50%"
                  cy="50%"
                  innerRadius={42}
                  outerRadius={68}
                  paddingAngle={3}
                  dataKey="count"
                >
                  {gradeDistributionData.map((item, index) => (
                    <Cell key={`grade-cell-${index}`} fill={item.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value: any, name: string) => [`${value} bài thi`, name]}
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderRadius: '12px',
                    color: '#fff',
                    border: 'none',
                    fontSize: '12px'
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="space-y-1.5 text-[11px] text-slate-600">
            {gradeDistributionData.map((item) => (
              <div key={item.name} className="flex items-center justify-between">
                <div className="flex items-center space-x-1.5">
                  <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: item.color }}></span>
                  <span>{item.name}</span>
                </div>
                <span className="font-bold text-slate-800">
                  {item.count} <span className="font-normal text-slate-400">({item.percentage}%)</span>
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* ROW 3: DEPARTMENT BENCHMARK COMPARISON BAR CHART */}
      {/* ========================================================================= */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
          <div>
            <h3 className="font-bold text-slate-900 text-sm sm:text-base">
              Thống Kê Năng Lực & Nhân Sự Theo Phòng Ban
            </h3>
            <p className="text-xs text-slate-500">
              Đối chiếu quy mô học viên, điểm trung bình và tỷ lệ đạt chuẩn của từng khối
            </p>
          </div>

          {/* Metric Selector Toggle */}
          <div className="flex items-center space-x-1.5 bg-slate-100 p-1 rounded-xl">
            <button
              onClick={() => setDeptChartMetric('trainees')}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                deptChartMetric === 'trainees'
                  ? 'bg-white text-blue-700 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Học viên
            </button>
            <button
              onClick={() => setDeptChartMetric('avgScore')}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                deptChartMetric === 'avgScore'
                  ? 'bg-white text-blue-700 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Điểm TB
            </button>
            <button
              onClick={() => setDeptChartMetric('passRate')}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                deptChartMetric === 'passRate'
                  ? 'bg-white text-blue-700 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Tỷ lệ Đạt (%)
            </button>
            <button
              onClick={() => setDeptChartMetric('hours')}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                deptChartMetric === 'hours'
                  ? 'bg-white text-blue-700 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Chuyên cần (%)
            </button>
          </div>
        </div>

        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={departmentStatsData} margin={{ top: 10, right: 10, left: -10, bottom: 25 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis
                dataKey="name"
                tick={{ fontSize: 11, fill: '#64748b' }}
                interval={0}
                angle={-15}
                textAnchor="end"
              />
              <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
              <Tooltip
                formatter={(value: any) => {
                  if (deptChartMetric === 'trainees') return [`${value} Học viên`, 'Nhân sự'];
                  if (deptChartMetric === 'avgScore') return [`${value} Điểm`, 'Điểm trung bình'];
                  if (deptChartMetric === 'passRate') return [`${value}%`, 'Tỷ lệ đạt chuẩn'];
                  return [`${value}%`, 'Tỷ lệ chuyên cần'];
                }}
                labelFormatter={(label: any) => `Khối: ${label}`}
                contentStyle={{
                  backgroundColor: '#0f172a',
                  borderRadius: '12px',
                  color: '#fff',
                  border: 'none',
                  fontSize: '12px'
                }}
              />
              <Bar
                dataKey={
                  deptChartMetric === 'trainees'
                    ? 'trainees'
                    : deptChartMetric === 'avgScore'
                    ? 'avgScore'
                    : deptChartMetric === 'passRate'
                    ? 'passRate'
                    : 'attendanceRate'
                }
                radius={[6, 6, 0, 0]}
              >
                {departmentStatsData.map((_, index) => (
                  <Cell key={`dept-bar-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Export Excel Visual Management Modal */}
      <ExportExcelModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        initialFilters={{
          department: selectedDepartment,
          programId: selectedProgramId,
          startDate: filterStartDate,
          endDate: filterEndDate
        }}
      />
    </div>
  );
};

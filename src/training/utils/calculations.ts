import ExcelJS from 'exceljs';
import { 
  TrainingProgram, 
  TrainingModule, 
  TrainingSession, 
  Employee, 
  Trainer,
  AttendanceRecord, 
  TrainingResult, 
  ScoringWeights,
  Enrollment,
  ProgramStats,
  TraineeProgramSummary
} from '../types';

/**
 * Calculates duration in hours between two HH:mm strings (e.g. "08:30" and "12:00" -> 3.5)
 */
export function calculateDurationHours(startTime: string, endTime: string): number {
  if (!startTime || !endTime) return 0;
  const [startH, startM] = startTime.split(':').map(Number);
  const [endH, endM] = endTime.split(':').map(Number);
  
  if (isNaN(startH) || isNaN(startM) || isNaN(endH) || isNaN(endM)) return 0;
  
  let startMinutes = startH * 60 + startM;
  let endMinutes = endH * 60 + endM;
  
  if (endMinutes < startMinutes) {
    // cross midnight
    endMinutes += 24 * 60;
  }
  
  const diffMinutes = endMinutes - startMinutes;
  return Math.round((diffMinutes / 60) * 10) / 10;
}

/**
 * Scoring Presets definition for Training Programs
 */
export interface ScoringPreset {
  id: string;
  name: string;
  description: string;
  weights: ScoringWeights;
}

export const SCORING_PRESETS: ScoringPreset[] = [
  {
    id: 'standard',
    name: 'Tiêu chuẩn (Lý thuyết & Thực hành)',
    description: 'Cân bằng: Pre 20%, Post 30%, Bài tập 20%, Thực hành 30% (Chuẩn đạt: 70đ)',
    weights: {
      preTestWeight: 0.20,
      postTestWeight: 0.30,
      assignmentWeight: 0.20,
      practicalWeight: 0.30,
      passingScore: 70
    }
  },
  {
    id: 'practical_heavy',
    name: 'Thực hành & Dự án Chuyên sâu (Project-based)',
    description: 'Tập trung thực hành: Pre 10%, Post 20%, Bài tập 20%, Thực hành 50% (Chuẩn đạt: 75đ)',
    weights: {
      preTestWeight: 0.10,
      postTestWeight: 0.20,
      assignmentWeight: 0.20,
      practicalWeight: 0.50,
      passingScore: 75
    }
  },
  {
    id: 'theory_exam',
    name: 'Lý thuyết & Đánh giá Kiến thức (Knowledge-based)',
    description: 'Tập trung kiểm tra lý thuyết: Pre 20%, Post 50%, Bài tập 30%, Thực hành 0% (Chuẩn đạt: 70đ)',
    weights: {
      preTestWeight: 0.20,
      postTestWeight: 0.50,
      assignmentWeight: 0.30,
      practicalWeight: 0.00,
      passingScore: 70
    }
  },
  {
    id: 'balanced_quad',
    name: 'Cân bằng 4 thành phần (Equal 25%)',
    description: 'Đều nhau: Pre 25%, Post 25%, Bài tập 25%, Thực hành 25% (Chuẩn đạt: 70đ)',
    weights: {
      preTestWeight: 0.25,
      postTestWeight: 0.25,
      assignmentWeight: 0.25,
      practicalWeight: 0.25,
      passingScore: 70
    }
  },
  {
    id: 'final_mastery',
    name: 'Khảo sát Cuối khóa & OJT (Mastery)',
    description: 'Đánh giá đầu ra chuyên sâu: Pre 0%, Post 60%, Bài tập 20%, Thực hành 20% (Chuẩn đạt: 80đ)',
    weights: {
      preTestWeight: 0.00,
      postTestWeight: 0.60,
      assignmentWeight: 0.20,
      practicalWeight: 0.20,
      passingScore: 80
    }
  },
  {
    id: 'onboarding_fast',
    name: 'Đào tạo Hội nhập & Quy định (Onboarding/Compliance)',
    description: 'Tập trung tương tác & bài tập: Pre 20%, Post 40%, Bài tập 40%, Thực hành 0% (Chuẩn đạt: 65đ)',
    weights: {
      preTestWeight: 0.20,
      postTestWeight: 0.40,
      assignmentWeight: 0.40,
      practicalWeight: 0.00,
      passingScore: 65
    }
  }
];

export interface GradeClassification {
  grade: 'Xuất sắc' | 'Giỏi' | 'Khá' | 'Trung bình' | 'Không đạt';
  gradeEn: 'Excellent' | 'Good' | 'Fair' | 'Average' | 'Fail';
  color: 'emerald' | 'blue' | 'cyan' | 'amber' | 'rose';
  bgClass: string;
  textClass: string;
  borderClass: string;
}

/**
 * Gets grade classification based on final score and passing score
 */
export function getGradeClassification(score: number, passingScore: number = 70): GradeClassification {
  if (score >= 90) {
    return {
      grade: 'Xuất sắc',
      gradeEn: 'Excellent',
      color: 'emerald',
      bgClass: 'bg-emerald-50',
      textClass: 'text-emerald-700',
      borderClass: 'border-emerald-200'
    };
  }
  if (score >= 80) {
    return {
      grade: 'Giỏi',
      gradeEn: 'Good',
      color: 'blue',
      bgClass: 'bg-blue-50',
      textClass: 'text-blue-700',
      borderClass: 'border-blue-200'
    };
  }
  if (score >= 70) {
    return {
      grade: 'Khá',
      gradeEn: 'Fair',
      color: 'cyan',
      bgClass: 'bg-cyan-50',
      textClass: 'text-cyan-700',
      borderClass: 'border-cyan-200'
    };
  }
  if (score >= passingScore) {
    return {
      grade: 'Trung bình',
      gradeEn: 'Average',
      color: 'amber',
      bgClass: 'bg-amber-50',
      textClass: 'text-amber-700',
      borderClass: 'border-amber-200'
    };
  }
  return {
    grade: 'Không đạt',
    gradeEn: 'Fail',
    color: 'rose',
    bgClass: 'bg-rose-50',
    textClass: 'text-rose-700',
    borderClass: 'border-rose-200'
  };
}

/**
 * Validates scoring weights configuration
 */
export function validateScoringWeights(weights: ScoringWeights): {
  isValid: boolean;
  sumPercentage: number;
  deltaPercentage: number;
  errors: string[];
} {
  const errors: string[] = [];
  const pre = Math.round(weights.preTestWeight * 100);
  const post = Math.round(weights.postTestWeight * 100);
  const asg = Math.round(weights.assignmentWeight * 100);
  const prac = Math.round(weights.practicalWeight * 100);
  const sumPercentage = pre + post + asg + prac;
  const deltaPercentage = 100 - sumPercentage;

  if (weights.preTestWeight < 0 || weights.preTestWeight > 1) {
    errors.push('Trọng số Pre-test phải nằm trong khoảng 0% - 100%');
  }
  if (weights.postTestWeight < 0 || weights.postTestWeight > 1) {
    errors.push('Trọng số Post-test phải nằm trong khoảng 0% - 100%');
  }
  if (weights.assignmentWeight < 0 || weights.assignmentWeight > 1) {
    errors.push('Trọng số Bài tập phải nằm trong khoảng 0% - 100%');
  }
  if (weights.practicalWeight < 0 || weights.practicalWeight > 1) {
    errors.push('Trọng số Thực hành phải nằm trong khoảng 0% - 100%');
  }
  if (sumPercentage !== 100) {
    errors.push(`Tổng 4 trọng số phải đúng bằng 100% (Hiện tại: ${sumPercentage}%, ${deltaPercentage > 0 ? `thiếu ${deltaPercentage}%` : `thừa ${Math.abs(deltaPercentage)}%`})`);
  }
  if (weights.passingScore < 0 || weights.passingScore > 100) {
    errors.push('Điểm đạt yêu cầu (Passing Score) phải nằm trong khoảng từ 0 đến 100');
  }

  return {
    isValid: errors.length === 0,
    sumPercentage,
    deltaPercentage,
    errors
  };
}

/**
 * Normalizes scoring weights so they sum to exactly 100% (1.0)
 */
export function normalizeScoringWeights(weights: ScoringWeights): ScoringWeights {
  const sum = weights.preTestWeight + weights.postTestWeight + weights.assignmentWeight + weights.practicalWeight;
  if (sum <= 0) {
    return {
      preTestWeight: 0.25,
      postTestWeight: 0.25,
      assignmentWeight: 0.25,
      practicalWeight: 0.25,
      passingScore: weights.passingScore || 70
    };
  }

  // Calculate rounded percentages
  const pre = Math.round((weights.preTestWeight / sum) * 100);
  const post = Math.round((weights.postTestWeight / sum) * 100);
  const asg = Math.round((weights.assignmentWeight / sum) * 100);
  const prac = 100 - (pre + post + asg); // Ensure exact 100 sum

  return {
    preTestWeight: pre / 100,
    postTestWeight: post / 100,
    assignmentWeight: asg / 100,
    practicalWeight: Math.max(0, prac) / 100,
    passingScore: weights.passingScore || 70
  };
}

/**
 * Calculates score improvement from Pre-test to Post-test
 */
export function calculatePrePostGrowth(pre: number, post: number): {
  delta: number;
  percent: number;
  isImproved: boolean;
} {
  const delta = Math.round((post - pre) * 10) / 10;
  const percent = pre > 0 ? Math.round(((post - pre) / pre) * 100) : post > 0 ? 100 : 0;
  return {
    delta,
    percent,
    isImproved: delta > 0
  };
}

/**
 * Calculates final score using weights
 */
export function computeFinalScore(
  pre: number,
  post: number,
  asg: number,
  prac: number,
  weights: ScoringWeights
): { 
  score: number; 
  status: 'Pass' | 'Fail';
  classification: GradeClassification;
  growth: { delta: number; percent: number; isImproved: boolean };
} {
  // Clamp input values between 0 and 100
  const safePre = Math.min(100, Math.max(0, Number(pre) || 0));
  const safePost = Math.min(100, Math.max(0, Number(post) || 0));
  const safeAsg = Math.min(100, Math.max(0, Number(asg) || 0));
  const safePrac = Math.min(100, Math.max(0, Number(prac) || 0));

  const final = (safePre * (weights.preTestWeight || 0)) +
                (safePost * (weights.postTestWeight || 0)) +
                (safeAsg * (weights.assignmentWeight || 0)) +
                (safePrac * (weights.practicalWeight || 0));
  
  const rounded = Math.round(final * 10) / 10;
  const passing = weights.passingScore !== undefined ? weights.passingScore : 70;
  const status = rounded >= passing ? 'Pass' : 'Fail';
  const classification = getGradeClassification(rounded, passing);
  const growth = calculatePrePostGrowth(safePre, safePost);

  return {
    score: rounded,
    status,
    classification,
    growth
  };
}

/**
 * Calculates program progress (completed modules / total modules * 100)
 */
export function getProgramProgress(programId: string, modules: TrainingModule[]): number {
  const programModules = modules.filter(m => m.programId === programId);
  if (programModules.length === 0) return 0;
  const completed = programModules.filter(m => m.status === 'Completed').length;
  return Math.round((completed / programModules.length) * 100);
}

/**
 * Calculates total training hours for a program
 */
export function getProgramTotalHours(programId: string, modules: TrainingModule[]): number {
  return modules
    .filter(m => m.programId === programId)
    .reduce((sum, m) => sum + (m.durationHours || 0), 0);
}

/**
 * Calculates Trainee Attendance Rate %
 */
export function getTraineeAttendanceRate(
  traineeId: string, 
  attendance: AttendanceRecord[],
  programId?: string,
  sessions?: TrainingSession[]
): number {
  let relevantRecords = attendance.filter(a => a.traineeId === traineeId);
  
  if (programId && sessions) {
    const programSessionIds = new Set(sessions.filter(s => s.programId === programId).map(s => s.id));
    relevantRecords = relevantRecords.filter(a => programSessionIds.has(a.sessionId));
  }

  if (relevantRecords.length === 0) return 100;
  const attendedCount = relevantRecords.filter(a => a.status === 'Present' || a.status === 'Late' || a.status === 'Excused').length;
  return Math.round((attendedCount / relevantRecords.length) * 100);
}

/**
 * Calculates Trainee Average Score across all modules or for a specific program
 */
export function getTraineeAverageScore(
  traineeId: string, 
  results: TrainingResult[],
  programId?: string
): number {
  const traineeResults = results.filter(r => r.traineeId === traineeId && (!programId || r.programId === programId));
  if (traineeResults.length === 0) return 0;
  const sum = traineeResults.reduce((acc, r) => acc + (r.finalScore || 0), 0);
  return Math.round((sum / traineeResults.length) * 10) / 10;
}

/**
 * Calculates Overall Stats for a Program (Normalized View Model)
 */
export function calculateProgramStats(
  programId: string,
  data: {
    programs: TrainingProgram[];
    modules: TrainingModule[];
    sessions: TrainingSession[];
    enrollments: Enrollment[];
    attendance: AttendanceRecord[];
    results: TrainingResult[];
  }
): ProgramStats {
  const program = data.programs.find(p => p.id === programId);
  const progModules = data.modules.filter(m => m.programId === programId);
  const progSessions = data.sessions.filter(s => s.programId === programId);
  const progEnrollments = data.enrollments.filter(e => e.programId === programId);
  const progResults = data.results.filter(r => r.programId === programId);

  const completedModules = progModules.filter(m => m.status === 'Completed').length;
  const completedSessions = progSessions.filter(s => s.status === 'Completed').length;
  const totalTrainees = progEnrollments.length;

  // Trainees who passed all evaluated modules
  const passingScore = program?.passingScore || 70;
  const passedTrainees = progEnrollments.filter(enr => {
    const traineeResults = progResults.filter(r => r.traineeId === enr.traineeId);
    if (traineeResults.length === 0) return false;
    return traineeResults.every(r => r.status === 'Pass' || r.finalScore >= passingScore);
  }).length;

  const averageScore = progResults.length > 0
    ? Math.round((progResults.reduce((sum, r) => sum + r.finalScore, 0) / progResults.length) * 10) / 10
    : 0;

  const sessionIds = new Set(progSessions.map(s => s.id));
  const progAttendance = data.attendance.filter(a => sessionIds.has(a.sessionId));
  const attendedCount = progAttendance.filter(a => a.status === 'Present' || a.status === 'Late' || a.status === 'Excused').length;
  const attendanceRate = progAttendance.length > 0 ? Math.round((attendedCount / progAttendance.length) * 100) : 100;

  const progressPercent = progModules.length > 0 ? Math.round((completedModules / progModules.length) * 100) : 0;
  const totalDurationHours = progModules.reduce((sum, m) => sum + (m.durationHours || 0), 0);

  return {
    totalModules: progModules.length,
    completedModules,
    totalSessions: progSessions.length,
    completedSessions,
    totalTrainees,
    passedTrainees,
    averageScore,
    attendanceRate,
    progressPercent,
    totalDurationHours
  };
}

/**
 * Normalizes and repairs referential integrity for state
 */
export function normalizeAndValidateState(state: {
  programs: TrainingProgram[];
  modules: TrainingModule[];
  sessions: TrainingSession[];
  employees: Employee[];
  trainers: Trainer[];
  enrollments: Enrollment[];
  attendance: AttendanceRecord[];
  results: TrainingResult[];
}) {
  const programMap = new Map(state.programs.map(p => [p.id, p]));
  const moduleMap = new Map(state.modules.map(m => [m.id, m]));
  const employeeMap = new Map(state.employees.map(e => [e.id, e]));
  const sessionMap = new Map(state.sessions.map(s => [s.id, s]));

  // 1. Clean orphan modules
  const validModules = state.modules
    .filter(m => programMap.has(m.programId))
    .map(m => ({
      ...m,
      passingScore: m.passingScore || programMap.get(m.programId)?.passingScore || 70
    }));

  const validModuleMap = new Map(validModules.map(m => [m.id, m]));

  // 2. Clean orphan sessions and normalize duration & programId from moduleId
  const validSessions = state.sessions
    .filter(s => programMap.has(s.programId) && validModuleMap.has(s.moduleId))
    .map(s => {
      const parentModule = validModuleMap.get(s.moduleId);
      const computedDuration = calculateDurationHours(s.startTime, s.endTime);
      return {
        ...s,
        programId: parentModule?.programId || s.programId,
        durationHours: computedDuration || s.durationHours || 4
      };
    });

  const validSessionMap = new Map(validSessions.map(s => [s.id, s]));

  // 3. Clean orphan and duplicate enrollments
  const enrollmentSeen = new Set<string>();
  const validEnrollments: Enrollment[] = [];
  state.enrollments.forEach(enr => {
    const key = `${enr.programId}_${enr.traineeId}`;
    if (programMap.has(enr.programId) && employeeMap.has(enr.traineeId) && !enrollmentSeen.has(key)) {
      enrollmentSeen.add(key);
      validEnrollments.push(enr);
    }
  });

  // 4. Clean and normalize attendance (deduplicate, link programId/moduleId)
  const attendanceSeen = new Set<string>();
  const validAttendance: AttendanceRecord[] = [];
  state.attendance.forEach(att => {
    const session = validSessionMap.get(att.sessionId);
    const key = `${att.sessionId}_${att.traineeId}`;
    if (session && employeeMap.has(att.traineeId) && !attendanceSeen.has(key)) {
      attendanceSeen.add(key);
      validAttendance.push({
        ...att,
        programId: session.programId,
        moduleId: session.moduleId
      });
    }
  });

  // 5. Ensure missing attendance records for enrolled trainees in scheduled sessions
  validEnrollments.forEach(enr => {
    const progSessions = validSessions.filter(s => s.programId === enr.programId);
    progSessions.forEach(s => {
      const key = `${s.id}_${enr.traineeId}`;
      if (!attendanceSeen.has(key)) {
        attendanceSeen.add(key);
        validAttendance.push({
          id: `att-sync-${s.id}-${enr.traineeId}`,
          sessionId: s.id,
          traineeId: enr.traineeId,
          programId: s.programId,
          moduleId: s.moduleId,
          status: 'Present',
          updatedAt: new Date().toISOString().slice(0, 10)
        });
      }
    });
  });

  // 6. Clean and re-calculate results for consistency with program scoring weights
  const resultSeen = new Set<string>();
  const validResults: TrainingResult[] = [];
  state.results.forEach(res => {
    const program = programMap.get(res.programId);
    const mod = validModuleMap.get(res.moduleId);
    const key = `${res.programId}_${res.moduleId}_${res.traineeId}`;

    if (program && mod && employeeMap.has(res.traineeId) && !resultSeen.has(key)) {
      resultSeen.add(key);
      const weights = program.scoringWeights;
      const { score, status } = computeFinalScore(
        res.preTestScore || 0,
        res.postTestScore || 0,
        res.assignmentScore || 0,
        res.practicalScore || 0,
        weights
      );

      validResults.push({
        ...res,
        programId: mod.programId, // normalized
        finalScore: score,
        passingScore: weights.passingScore,
        status
      });
    }
  });

  return {
    programs: state.programs,
    modules: validModules,
    sessions: validSessions,
    employees: state.employees,
    trainers: state.trainers,
    enrollments: validEnrollments,
    attendance: validAttendance,
    results: validResults
  };
}

/**
 * Formats VND currency
 */
export function formatVND(amount?: number): string {
  if (amount === undefined || amount === null) return '0 ₫';
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
}

/**
 * Export data array to Excel file using ExcelJS
 */
export async function exportToExcel(data: any[], fileName: string, sheetName: string = 'Data') {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet(sheetName);
  if (data.length > 0) {
    const keys = Object.keys(data[0]);
    ws.columns = keys.map((k) => ({ header: k, key: k, width: 20 }));
    data.forEach((row) => ws.addRow(row));
  }
  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${fileName}_${new Date().toISOString().slice(0, 10)}.xlsx`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Parse Excel / CSV file using ExcelJS
 */
export async function parseExcelFile(file: File): Promise<any[]> {
  if (file.name.toLowerCase().endsWith('.csv')) {
    const text = await file.text();
    const lines = text.split(/\r?\n/).filter((l) => l.trim());
    if (lines.length < 2) return [];
    const headers = lines[0].split(',').map((h) => h.trim().replace(/^"|"$/g, ''));
    return lines.slice(1).map((line) => {
      const cols = line.split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
      const obj: Record<string, string> = {};
      headers.forEach((h, i) => {
        obj[h] = cols[i] ?? '';
      });
      return obj;
    });
  }
  const arrayBuffer = await file.arrayBuffer();
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(arrayBuffer);
  const ws = wb.worksheets[0];
  if (!ws) return [];
  const headers: string[] = [];
  const rows: any[] = [];
  ws.eachRow((row, rowNumber) => {
    const values = row.values as any[];
    if (rowNumber === 1) {
      for (let i = 1; i < values.length; i++) {
        headers.push(String(values[i] ?? '').trim());
      }
    } else {
      const obj: Record<string, any> = {};
      headers.forEach((h, idx) => {
        const cellVal = values[idx + 1];
        obj[h] =
          cellVal && typeof cellVal === 'object' && 'text' in cellVal
            ? cellVal.text
            : cellVal ?? '';
      });
      if (Object.values(obj).some((v) => String(v).trim() !== '')) {
        rows.push(obj);
      }
    }
  });
  return rows;
}


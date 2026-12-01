import {
  TrainingProgram,
  TrainingModule,
  TrainingSession,
  Employee,
  Trainer,
  AttendanceRecord,
  TrainingResult,
  Enrollment
} from '../types';
import { getProgramProgress, getGradeClassification } from './calculations';

export interface TraineeAnalyticsSummary {
  id: string;
  code: string;
  name: string;
  department: string;
  position: string;
  enrolledProgramsCount: number;
  programsList: string[];
  totalSessionsScheduled: number;
  attendedSessionsCount: number;
  absentSessionsCount: number;
  attendanceRate: number;
  evaluatedResultsCount: number;
  averageScore: number;
  passedCount: number;
  failedCount: number;
  preTestAvg: number;
  postTestAvg: number;
  growthDelta: number;
  grade: string;
  isAtRisk: boolean;
  riskReasons: string[];
}

export interface ProgramAnalyticsSummary {
  id: string;
  code: string;
  title: string;
  type: string;
  department: string;
  status: string;
  passingScore: number;
  startDate: string;
  endDate: string;
  totalModules: number;
  completedModules: number;
  progressPercent: number;
  totalSessions: number;
  totalScheduledHours: number;
  enrolledCount: number;
  resultsCount: number;
  averageScore: number;
  passRate: number;
  modules: {
    id: string;
    title: string;
    order: number;
    hours: number;
    status: string;
    trainerName?: string;
  }[];
}

export interface DepartmentAnalyticsSummary {
  name: string;
  headcount: number;
  enrolledTrainees: number;
  totalEnrollments: number;
  totalSessionsAttended: number;
  totalSessionsScheduled: number;
  attendanceRate: number;
  resultsCount: number;
  passedCount: number;
  passRate: number;
  averageScore: number;
  totalTrainingHours: number;
}

export interface FullTrainingAnalyticsContext {
  generatedAt: string;
  organization: {
    totalEmployees: number;
    totalTrainers: number;
    totalPrograms: number;
    activePrograms: number;
    completedPrograms: number;
    plannedPrograms: number;
    totalModules: number;
    completedModules: number;
    overallModuleCompletionRate: number;
    totalSessions: number;
    completedSessions: number;
    totalScheduledHours: number;
    totalCompletedSessionHours: number;
    totalEnrollments: number;
    totalAttendanceRecords: number;
    presentAttendanceCount: number;
    overallAttendanceRate: number;
    totalGradedResults: number;
    overallAverageScore: number;
    overallPassRate: number;
    overallPreTestAvg: number;
    overallPostTestAvg: number;
    overallGrowthDelta: number;
    gradeDistribution: Record<string, number>;
  };
  programs: ProgramAnalyticsSummary[];
  trainees: TraineeAnalyticsSummary[];
  atRiskTrainees: TraineeAnalyticsSummary[];
  departments: DepartmentAnalyticsSummary[];
  trainers: {
    id: string;
    name: string;
    specialization: string;
    sessionsCount: number;
    totalHours: number;
    rating: number;
  }[];
  recentSessions: {
    id: string;
    title: string;
    programTitle: string;
    date: string;
    time: string;
    location: string;
    status: string;
    hours: number;
    attendees: { present: number; total: number };
  }[];
}

/**
 * Builds a rigorous, factual snapshot of the entire training database
 */
export function buildComprehensiveAnalyticsContext(
  programs: TrainingProgram[],
  modules: TrainingModule[],
  sessions: TrainingSession[],
  employees: Employee[],
  trainers: Trainer[],
  enrollments: Enrollment[],
  attendance: AttendanceRecord[],
  results: TrainingResult[]
): FullTrainingAnalyticsContext {
  // 1. Program summaries
  const programSummaries: ProgramAnalyticsSummary[] = programs.map(prog => {
    const pModules = modules.filter(m => m.programId === prog.id);
    const pCompletedModules = pModules.filter(m => m.status === 'Completed').length;
    const progressPercent = getProgramProgress(prog.id, modules);
    const pSessions = sessions.filter(s => s.programId === prog.id);
    const totalScheduledHours = pModules.reduce((acc, m) => acc + (m.durationHours || 0), 0);
    const pEnrollments = enrollments.filter(e => e.programId === prog.id);
    const pResults = results.filter(r => r.programId === prog.id);
    
    const avgScore = pResults.length > 0
      ? Math.round((pResults.reduce((sum, r) => sum + (r.finalScore || 0), 0) / pResults.length) * 10) / 10
      : 0;

    const passedCount = pResults.filter(
      r => r.status === 'Pass' || (r.finalScore !== undefined && r.finalScore >= (prog.passingScore || 70))
    ).length;
    const passRate = pResults.length > 0 ? Math.round((passedCount / pResults.length) * 100) : 0;

    return {
      id: prog.id,
      code: prog.code,
      title: prog.title,
      type: prog.type,
      department: prog.department,
      status: prog.status,
      passingScore: prog.passingScore || 70,
      startDate: prog.startDate,
      endDate: prog.endDate,
      totalModules: pModules.length,
      completedModules: pCompletedModules,
      progressPercent,
      totalSessions: pSessions.length,
      totalScheduledHours,
      enrolledCount: pEnrollments.length,
      resultsCount: pResults.length,
      averageScore: avgScore,
      passRate,
      modules: pModules.map(m => {
        const trn = trainers.find(t => t.id === m.trainerId);
        return {
          id: m.id,
          title: m.title,
          order: m.orderIndex || 1,
          hours: m.durationHours,
          status: m.status,
          trainerName: trn?.name
        };
      })
    };
  });

  // 2. Trainee summaries
  const traineeSummaries: TraineeAnalyticsSummary[] = employees.map(emp => {
    const empEnrollments = enrollments.filter(e => e.traineeId === emp.id);
    const enrolledProgIds = new Set(empEnrollments.map(e => e.programId));
    const programsList = programs.filter(p => enrolledProgIds.has(p.id)).map(p => `${p.code}: ${p.title}`);

    // Sessions for programs enrolled
    const empSessions = sessions.filter(s => enrolledProgIds.has(s.programId));
    const empAttendance = attendance.filter(a => a.traineeId === emp.id);

    const attendedCount = empAttendance.filter(
      a => a.status === 'Present' || a.status === 'Late' || a.status === 'Excused'
    ).length;
    const absentCount = empAttendance.filter(a => a.status === 'Absent').length;
    const totalScheduled = empAttendance.length > 0 ? empAttendance.length : empSessions.length;

    const attendanceRate = totalScheduled > 0 ? Math.round((attendedCount / totalScheduled) * 100) : 100;

    const empResults = results.filter(r => r.traineeId === emp.id);
    const avgScore = empResults.length > 0
      ? Math.round((empResults.reduce((sum, r) => sum + (r.finalScore || 0), 0) / empResults.length) * 10) / 10
      : 0;

    const passedCount = empResults.filter(
      r => r.status === 'Pass' || (r.finalScore !== undefined && r.finalScore >= (r.passingScore || 70))
    ).length;
    const failedCount = empResults.length - passedCount;

    const preSum = empResults.reduce((sum, r) => sum + (r.preTestScore || 0), 0);
    const postSum = empResults.reduce((sum, r) => sum + (r.postTestScore || 0), 0);
    const preTestAvg = empResults.length > 0 ? Math.round((preSum / empResults.length) * 10) / 10 : 0;
    const postTestAvg = empResults.length > 0 ? Math.round((postSum / empResults.length) * 10) : 0;
    const growthDelta = Math.round((postTestAvg - preTestAvg) * 10) / 10;

    const gradeInfo = getGradeClassification(avgScore, 70);

    // Check risk reasons
    const riskReasons: string[] = [];
    if (empResults.length > 0 && avgScore < 70) {
      riskReasons.push(`Điểm trung bình (${avgScore}/100) dưới chuẩn đạt 70đ`);
    }
    if (failedCount > 0) {
      riskReasons.push(`Có ${failedCount} module kết quả thi Không đạt (Fail)`);
    }
    if (empAttendance.length > 0 && attendanceRate < 80) {
      riskReasons.push(`Tỷ lệ chuyên cần thấp (${attendanceRate}% < 80%)`);
    }
    if (absentCount > 0) {
      riskReasons.push(`Vắng ${absentCount} buổi học chưa học bù`);
    }

    const isAtRisk = riskReasons.length > 0;

    return {
      id: emp.id,
      code: emp.code,
      name: emp.name,
      department: emp.department,
      position: emp.position,
      enrolledProgramsCount: empEnrollments.length,
      programsList,
      totalSessionsScheduled: totalScheduled,
      attendedSessionsCount: attendedCount,
      absentSessionsCount: absentCount,
      attendanceRate,
      evaluatedResultsCount: empResults.length,
      averageScore: avgScore,
      passedCount,
      failedCount,
      preTestAvg,
      postTestAvg,
      growthDelta,
      grade: gradeInfo.grade,
      isAtRisk,
      riskReasons
    };
  });

  const atRiskTrainees = traineeSummaries.filter(t => t.isAtRisk);

  // 3. Department analytics
  const distinctDepts = Array.from(new Set(employees.map(e => e.department))).filter(Boolean);
  const departmentSummaries: DepartmentAnalyticsSummary[] = distinctDepts.map(deptName => {
    const deptEmployees = employees.filter(e => e.department === deptName);
    const deptEmpIds = new Set(deptEmployees.map(e => e.id));

    const deptEnrollments = enrollments.filter(enr => deptEmpIds.has(enr.traineeId));
    const deptAttendance = attendance.filter(att => deptEmpIds.has(att.traineeId));
    const deptResults = results.filter(res => deptEmpIds.has(res.traineeId));

    const attendedCount = deptAttendance.filter(
      a => a.status === 'Present' || a.status === 'Late' || a.status === 'Excused'
    ).length;
    const attRate = deptAttendance.length > 0 ? Math.round((attendedCount / deptAttendance.length) * 100) : 0;

    const avgScore = deptResults.length > 0
      ? Math.round((deptResults.reduce((sum, r) => sum + (r.finalScore || 0), 0) / deptResults.length) * 10) / 10
      : 0;

    const passedCount = deptResults.filter(
      r => r.status === 'Pass' || (r.finalScore !== undefined && r.finalScore >= (r.passingScore || 70))
    ).length;
    const passRate = deptResults.length > 0 ? Math.round((passedCount / deptResults.length) * 100) : 0;

    // Calculate department training hours
    let totalTrainingHours = 0;
    deptEnrollments.forEach(enr => {
      const prog = programs.find(p => p.id === enr.programId);
      if (prog) {
        const pModules = modules.filter(m => m.programId === prog.id && m.status === 'Completed');
        totalTrainingHours += pModules.reduce((sum, m) => sum + (m.durationHours || 0), 0);
      }
    });

    return {
      name: deptName,
      headcount: deptEmployees.length,
      enrolledTrainees: new Set(deptEnrollments.map(e => e.traineeId)).size,
      totalEnrollments: deptEnrollments.length,
      totalSessionsAttended: attendedCount,
      totalSessionsScheduled: deptAttendance.length,
      attendanceRate: attRate,
      resultsCount: deptResults.length,
      passedCount,
      passRate,
      averageScore: avgScore,
      totalTrainingHours
    };
  });

  // 4. Trainer stats
  const trainerStats = trainers.map(trn => {
    const trnSessions = sessions.filter(s => s.trainerId === trn.id);
    const totalHours = trnSessions.reduce((acc, s) => acc + (s.durationHours || 0), 0);
    return {
      id: trn.id,
      name: trn.name,
      specialization: trn.specialty || '',
      sessionsCount: trnSessions.length,
      totalHours,
      rating: trn.rating || 4.8
    };
  });

  // 5. Global Organization metrics
  const activePrograms = programs.filter(p => p.status === 'In Progress').length;
  const completedPrograms = programs.filter(p => p.status === 'Completed').length;
  const plannedPrograms = programs.filter(p => p.status === 'Planned').length;

  const completedModules = modules.filter(m => m.status === 'Completed').length;
  const overallModuleCompletionRate = modules.length > 0 ? Math.round((completedModules / modules.length) * 100) : 0;

  const completedSessions = sessions.filter(s => s.status === 'Completed').length;
  const totalScheduledHours = modules.reduce((sum, m) => sum + (m.durationHours || 0), 0);
  const totalCompletedSessionHours = sessions
    .filter(s => s.status === 'Completed')
    .reduce((sum, s) => sum + (s.durationHours || 0), 0);

  const presentAttendance = attendance.filter(
    a => a.status === 'Present' || a.status === 'Late' || a.status === 'Excused'
  ).length;
  const overallAttendanceRate = attendance.length > 0 ? Math.round((presentAttendance / attendance.length) * 100) : 0;

  const overallAvgScore = results.length > 0
    ? Math.round((results.reduce((sum, r) => sum + (r.finalScore || 0), 0) / results.length) * 10) / 10
    : 0;

  const overallPassedCount = results.filter(
    r => r.status === 'Pass' || (r.finalScore !== undefined && r.finalScore >= (r.passingScore || 70))
  ).length;
  const overallPassRate = results.length > 0 ? Math.round((overallPassedCount / results.length) * 100) : 0;

  const preSum = results.reduce((sum, r) => sum + (r.preTestScore || 0), 0);
  const postSum = results.reduce((sum, r) => sum + (r.postTestScore || 0), 0);
  const overallPreTestAvg = results.length > 0 ? Math.round((preSum / results.length) * 10) / 10 : 0;
  const overallPostTestAvg = results.length > 0 ? Math.round((postSum / results.length) * 10) / 10 : 0;
  const overallGrowthDelta = Math.round((overallPostTestAvg - overallPreTestAvg) * 10) / 10;

  const gradeDistribution: Record<string, number> = {
    'Xuất sắc': 0,
    'Giỏi': 0,
    'Khá': 0,
    'Trung bình': 0,
    'Không đạt': 0
  };

  results.forEach(r => {
    const classification = getGradeClassification(r.finalScore || 0, r.passingScore || 70);
    gradeDistribution[classification.grade] = (gradeDistribution[classification.grade] || 0) + 1;
  });

  // Recent & Upcoming sessions
  const recentSessions = [...sessions]
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 10)
    .map(s => {
      const prog = programs.find(p => p.id === s.programId);
      const mod = modules.find(m => m.id === s.moduleId);
      const sAtt = attendance.filter(a => a.sessionId === s.id);
      const presCount = sAtt.filter(a => a.status === 'Present' || a.status === 'Late' || a.status === 'Excused').length;

      return {
        id: s.id,
        title: s.title || mod?.title || 'Buổi đào tạo',
        programTitle: prog?.title || 'Chương trình',
        date: s.date,
        time: `${s.startTime} - ${s.endTime}`,
        location: s.location || 'Online',
        status: s.status,
        hours: s.durationHours,
        attendees: {
          present: presCount,
          total: sAtt.length
        }
      };
    });

  return {
    generatedAt: new Date().toISOString(),
    organization: {
      totalEmployees: employees.length,
      totalTrainers: trainers.length,
      totalPrograms: programs.length,
      activePrograms,
      completedPrograms,
      plannedPrograms,
      totalModules: modules.length,
      completedModules,
      overallModuleCompletionRate,
      totalSessions: sessions.length,
      completedSessions,
      totalScheduledHours,
      totalCompletedSessionHours,
      totalEnrollments: enrollments.length,
      totalAttendanceRecords: attendance.length,
      presentAttendanceCount: presentAttendance,
      overallAttendanceRate,
      totalGradedResults: results.length,
      overallAverageScore: overallAvgScore,
      overallPassRate: overallPassRate,
      overallPreTestAvg,
      overallPostTestAvg,
      overallGrowthDelta,
      gradeDistribution
    },
    programs: programSummaries,
    trainees: traineeSummaries,
    atRiskTrainees,
    departments: departmentSummaries,
    trainers: trainerStats,
    recentSessions
  };
}

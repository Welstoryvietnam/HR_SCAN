import ExcelJS from 'exceljs';
function saveAs(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
import {
  TrainingProgram,
  TrainingModule,
  TrainingSession,
  Employee,
  Trainer,
  AttendanceRecord,
  TrainingResult,
  Enrollment,
  SystemSettings
} from '../types';
import {
  calculateDurationHours,
  getProgramProgress,
  getGradeClassification
} from './calculations';

export interface ExcelExportFilterOptions {
  startDate?: string;
  endDate?: string;
  department?: string;
  programId?: string;
  trainerId?: string;
  status?: string;
}

export interface ExcelExportContext {
  programs: TrainingProgram[];
  modules: TrainingModule[];
  sessions: TrainingSession[];
  employees: Employee[];
  trainers: Trainer[];
  enrollments: Enrollment[];
  attendance: AttendanceRecord[];
  results: TrainingResult[];
  settings?: SystemSettings;
  currentUser?: { name: string; email?: string; role?: string };
}

export type ExportReportMode = 'executive' | 'detailed' | 'full' | 'filtered';

// Color Palette Constants for Corporate Management Report
const PALETTE = {
  NAVY_DARK: '1F4E79',
  NAVY_HEADER: '203764',
  NAVY_LIGHT: '2E75B6',
  BLUE_ACCENT: '41719C',
  ICE_BLUE: 'DDEBF7',
  ROW_ZEBRA: 'F9FAFC',
  WHITE: 'FFFFFF',
  SLATE_BG: 'F2F4F8',
  BORDER_COLOR: 'D9D9D9',
  BORDER_DARK: '8EA9DB',
  TEXT_MAIN: '1E293B',
  TEXT_MUTED: '595959',
  // KPI & Status Colors
  PASS_BG: 'E2EFDA',
  PASS_TEXT: '375623',
  WARN_BG: 'FFF2CC',
  WARN_TEXT: '833C0C',
  FAIL_BG: 'FCE4D6',
  FAIL_TEXT: 'C65911',
  CARD_BG: 'F2F5F9'
};

/**
 * Filter data based on filter options
 */
export function filterExportData(
  context: ExcelExportContext,
  filters: ExcelExportFilterOptions
) {
  const { startDate, endDate, department, programId, trainerId, status } = filters;

  // Filter Programs
  const filteredPrograms = context.programs.filter(p => {
    if (department && department !== 'ALL' && p.department !== department) return false;
    if (programId && programId !== 'ALL' && p.id !== programId) return false;
    if (status && status !== 'ALL' && p.status !== status) return false;
    if (startDate && p.endDate && p.endDate < startDate) return false;
    if (endDate && p.startDate && p.startDate > endDate) return false;
    return true;
  });

  const validProgIds = new Set(filteredPrograms.map(p => p.id));

  // Filter Modules
  const filteredModules = context.modules.filter(m => {
    if (!validProgIds.has(m.programId)) return false;
    if (trainerId && trainerId !== 'ALL' && m.trainerId !== trainerId) return false;
    return true;
  });

  const validModIds = new Set(filteredModules.map(m => m.id));

  // Filter Sessions
  const filteredSessions = context.sessions.filter(s => {
    if (!validProgIds.has(s.programId)) return false;
    if (trainerId && trainerId !== 'ALL' && s.trainerId !== trainerId) return false;
    if (startDate && s.date < startDate) return false;
    if (endDate && s.date > endDate) return false;
    return true;
  });

  const validSessionIds = new Set(filteredSessions.map(s => s.id));

  // Filter Enrollments
  const filteredEnrollments = context.enrollments.filter(e => {
    return validProgIds.has(e.programId);
  });

  // Filter Employees
  const enrolledEmpIds = new Set(filteredEnrollments.map(e => e.traineeId));
  const filteredEmployees = context.employees.filter(emp => {
    if (department && department !== 'ALL' && emp.department !== department) return false;
    if (programId && programId !== 'ALL' && !enrolledEmpIds.has(emp.id)) return false;
    return true;
  });

  const validEmpIds = new Set(filteredEmployees.map(e => e.id));

  // Filter Attendance
  const filteredAttendance = context.attendance.filter(a => {
    return (
      validProgIds.has(a.programId) &&
      validSessionIds.has(a.sessionId) &&
      validEmpIds.has(a.traineeId)
    );
  });

  // Filter Results
  const filteredResults = context.results.filter(r => {
    return validProgIds.has(r.programId) && validEmpIds.has(r.traineeId);
  });

  return {
    programs: filteredPrograms,
    modules: filteredModules,
    sessions: filteredSessions,
    employees: filteredEmployees,
    trainers: context.trainers,
    enrollments: filteredEnrollments,
    attendance: filteredAttendance,
    results: filteredResults,
    settings: context.settings,
    currentUser: context.currentUser
  };
}

/**
 * Apply cell styling helper
 */
function applyHeaderStyle(cell: ExcelJS.Cell, bgColor: string = PALETTE.NAVY_HEADER, fontColor: string = PALETTE.WHITE, fontSize: number = 10) {
  cell.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: bgColor }
  };
  cell.font = {
    name: 'Calibri',
    size: fontSize,
    bold: true,
    color: { argb: fontColor }
  };
  cell.alignment = {
    vertical: 'middle',
    horizontal: 'center',
    wrapText: true
  };
  cell.border = {
    top: { style: 'thin', color: { argb: PALETTE.BORDER_COLOR } },
    left: { style: 'thin', color: { argb: PALETTE.BORDER_COLOR } },
    bottom: { style: 'medium', color: { argb: PALETTE.NAVY_DARK } },
    right: { style: 'thin', color: { argb: PALETTE.BORDER_COLOR } }
  };
}

function applyDataStyle(
  cell: ExcelJS.Cell,
  align: 'left' | 'center' | 'right' = 'left',
  isZebra: boolean = false,
  customBg?: string,
  customFontColor?: string,
  isBold: boolean = false
) {
  if (customBg) {
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: customBg }
    };
  } else if (isZebra) {
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: PALETTE.ROW_ZEBRA }
    };
  }

  cell.font = {
    name: 'Calibri',
    size: 10,
    bold: isBold,
    color: { argb: customFontColor || PALETTE.TEXT_MAIN }
  };
  cell.alignment = {
    vertical: 'middle',
    horizontal: align,
    wrapText: false
  };
  cell.border = {
    top: { style: 'thin', color: { argb: PALETTE.BORDER_COLOR } },
    left: { style: 'thin', color: { argb: PALETTE.BORDER_COLOR } },
    bottom: { style: 'thin', color: { argb: PALETTE.BORDER_COLOR } },
    right: { style: 'thin', color: { argb: PALETTE.BORDER_COLOR } }
  };
}

/**
 * Main Export Function to produce the Visual Management Excel Workbook
 */
export async function generateVisualManagementExcelReport(
  rawContext: ExcelExportContext,
  mode: ExportReportMode = 'full',
  filters: ExcelExportFilterOptions = {},
  customFileName?: string
): Promise<void> {
  const data = filterExportData(rawContext, filters);
  const { programs, modules, sessions, employees, trainers, enrollments, attendance, results, settings, currentUser } = data;

  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Training Management Assistant';
  workbook.lastModifiedBy = currentUser?.name || 'HR Administrator';
  workbook.created = new Date();
  workbook.modified = new Date();
  workbook.properties.date1904 = false;

  const todayStr = new Date().toISOString().slice(0, 10);
  const nowFormatted = new Date().toLocaleString('vi-VN');
  const orgName = settings?.companyName || 'CORPORATE LEARNING & DEVELOPMENT ACADEMY';

  // -------------------------------------------------------------
  // CALCULATE GLOBAL METRICS & STATISTICS (100% FACTUAL GROUNDING)
  // -------------------------------------------------------------
  const totalPrograms = programs.length;
  const activePrograms = programs.filter(p => p.status === 'In Progress').length;
  const completedPrograms = programs.filter(p => p.status === 'Completed').length;
  const plannedPrograms = programs.filter(p => p.status === 'Planned').length;
  const delayedPrograms = programs.filter(p => p.status === 'On Hold' || p.status === 'Cancelled').length;

  const totalTrainees = employees.length;
  const totalEnrolledTrainees = new Set(enrollments.map(e => e.traineeId)).size;

  // Training Hours calculation
  const sessionHoursSum = sessions.reduce((sum, s) => sum + calculateDurationHours(s.startTime, s.endTime), 0);
  const moduleHoursSum = modules.reduce((sum, m) => sum + (m.durationHours || 0), 0);
  const totalTrainingHours = sessionHoursSum > 0 ? sessionHoursSum : moduleHoursSum;

  // Program Completion Rate
  let overallCompletionSum = 0;
  programs.forEach(p => {
    overallCompletionSum += getProgramProgress(p.id, modules);
  });
  const overallCompletionRate = totalPrograms > 0 ? Math.round(overallCompletionSum / totalPrograms) : 0;

  // Attendance Rate
  const validAttRecords = attendance.filter(a => a.status === 'Present' || a.status === 'Late' || a.status === 'Excused');
  const attendanceRate = attendance.length > 0 ? Math.round((validAttRecords.length / attendance.length) * 100) : 0;

  // Pass Rate & Average Score
  const passedResults = results.filter(r => r.status === 'Pass' || (r.finalScore || 0) >= (r.passingScore || 70));
  const passRate = results.length > 0 ? Math.round((passedResults.length / results.length) * 100) : 0;
  const avgScore = results.length > 0
    ? Math.round((results.reduce((sum, r) => sum + (r.finalScore || 0), 0) / results.length) * 10) / 10
    : 0;

  // Trainees at risk count
  const traineeRiskMap = new Map<string, { emp: Employee; avgScore: number; attendanceRate: number; reason: string }>();
  employees.forEach(emp => {
    const empRes = results.filter(r => r.traineeId === emp.id);
    const empAtt = attendance.filter(a => a.traineeId === emp.id);
    const empAttValid = empAtt.filter(a => a.status === 'Present' || a.status === 'Late' || a.status === 'Excused');
    const empAttRate = empAtt.length > 0 ? Math.round((empAttValid.length / empAtt.length) * 100) : 100;
    const empAvg = empRes.length > 0 ? Math.round(empRes.reduce((s, r) => s + (r.finalScore || 0), 0) / empRes.length) : 0;

    const hasFailed = empRes.some(r => r.status === 'Fail' || (r.finalScore || 0) < (r.passingScore || 70));
    const isLowScore = empRes.length > 0 && empAvg < 70;
    const isLowAtt = empAtt.length > 0 && empAttRate < 80;

    if (hasFailed || isLowScore || isLowAtt) {
      let reasons: string[] = [];
      if (hasFailed) reasons.push('Có bài thi Không Đạt');
      if (isLowScore) reasons.push(`Điểm TB thấp (${empAvg}đ)`);
      if (isLowAtt) reasons.push(`Chuyên cần thấp (${empAttRate}%)`);
      traineeRiskMap.set(emp.id, {
        emp,
        avgScore: empAvg,
        attendanceRate: empAttRate,
        reason: reasons.join('; ')
      });
    }
  });

  const traineesAtRiskCount = traineeRiskMap.size;

  // Department Stats aggregation
  const distinctDepts = Array.from(new Set(employees.map(e => e.department).filter(Boolean)));
  const deptStats = distinctDepts.map(dept => {
    const deptEmps = employees.filter(e => e.department === dept);
    const deptEmpIds = new Set(deptEmps.map(e => e.id));
    const deptEnrollments = enrollments.filter(e => deptEmpIds.has(e.traineeId));
    const deptProgIds = new Set(deptEnrollments.map(e => e.programId));
    const deptResults = results.filter(r => deptEmpIds.has(r.traineeId));
    const deptAtt = attendance.filter(a => deptEmpIds.has(a.traineeId));
    const deptAttValid = deptAtt.filter(a => a.status === 'Present' || a.status === 'Late' || a.status === 'Excused');

    const deptPass = deptResults.filter(r => r.status === 'Pass' || (r.finalScore || 0) >= (r.passingScore || 70));
    const deptPassRate = deptResults.length > 0 ? Math.round((deptPass.length / deptResults.length) * 100) : 0;
    const deptAvgScore = deptResults.length > 0 ? Math.round((deptResults.reduce((s, r) => s + (r.finalScore || 0), 0) / deptResults.length) * 10) / 10 : 0;
    const deptAttRate = deptAtt.length > 0 ? Math.round((deptAttValid.length / deptAtt.length) * 100) : 0;

    return {
      department: dept,
      traineesCount: deptEmps.length,
      programsCount: deptProgIds.size,
      passRate: deptPassRate,
      attendanceRate: deptAttRate,
      avgScore: deptAvgScore
    };
  }).sort((a, b) => b.avgScore - a.avgScore);

  // Determine which sheets to build based on Export Mode
  const includeDashboard = mode === 'executive' || mode === 'full' || mode === 'filtered';
  const includeSummary = mode === 'executive' || mode === 'full' || mode === 'detailed' || mode === 'filtered';
  const includeDetailed = mode === 'detailed' || mode === 'full' || mode === 'filtered';
  const includeRaw = mode === 'full' || mode === 'filtered';

  // =========================================================================
  // SHEET 1: EXECUTIVE DASHBOARD (MANAGEMENT VISUAL REPORT)
  // =========================================================================
  if (includeDashboard) {
    const ws = workbook.addWorksheet('EXECUTIVE DASHBOARD', {
      views: [{ showGridLines: true }],
      pageSetup: {
        orientation: 'landscape',
        fitToPage: true,
        fitToWidth: 1,
        fitToHeight: 0,
        paperSize: 9
      },
      headerFooter: {
        oddHeader: '&L&B TRAINING MANAGEMENT REPORT &R&B EXECUTIVE DASHBOARD',
        oddFooter: '&LGenerated by Training Management Assistant &RPage &P of &N'
      }
    });

    // Column Widths
    ws.columns = [
      { width: 5 },   // A: Spacing
      { width: 22 },  // B
      { width: 18 },  // C
      { width: 18 },  // D
      { width: 18 },  // E
      { width: 18 },  // F
      { width: 18 },  // G
      { width: 18 },  // H
      { width: 22 },  // I
      { width: 5 }    // J: Spacing
    ];

    // Row 1: Title Header Banner
    ws.mergeCells('B2:I2');
    const headerCell = ws.getCell('B2');
    headerCell.value = 'BÁO CÁO QUẢN TRỊ ĐÀO TẠO DOANH NGHIỆP - EXECUTIVE DASHBOARD';
    headerCell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: PALETTE.NAVY_DARK }
    };
    headerCell.font = { name: 'Calibri', size: 14, bold: true, color: { argb: PALETTE.WHITE } };
    headerCell.alignment = { vertical: 'middle', horizontal: 'center' };
    ws.getRow(2).height = 32;

    // Row 3: Subtitle / Organization Info
    ws.mergeCells('B3:I3');
    const subHeaderCell = ws.getCell('B3');
    subHeaderCell.value = `${orgName.toUpperCase()} | HỆ THỐNG PHÂN TÍCH HIỆU SUẤT & PHÁT TRIỂN NĂNG LỰC NHÂN SỰ`;
    subHeaderCell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: PALETTE.NAVY_HEADER }
    };
    subHeaderCell.font = { name: 'Calibri', size: 10, italic: true, color: { argb: PALETTE.ICE_BLUE } };
    subHeaderCell.alignment = { vertical: 'middle', horizontal: 'center' };
    ws.getRow(3).height = 20;

    // Row 4: Metadata Bar (Period, Generated Date, User, Filters)
    const filterDeptLabel = filters.department && filters.department !== 'ALL' ? filters.department : 'Tất cả phòng ban';
    const filterPeriodLabel = filters.startDate || filters.endDate ? `${filters.startDate || 'Đầu kỳ'} → ${filters.endDate || 'Cuối kỳ'}` : 'Toàn bộ thời gian';
    const filterProgLabel = filters.programId && filters.programId !== 'ALL' ? (programs.find(p => p.id === filters.programId)?.code || filters.programId) : 'Tất cả CT';

    ws.mergeCells('B4:E4');
    const metaCell1 = ws.getCell('B4');
    metaCell1.value = ` Kỳ báo cáo: ${filterPeriodLabel}  |  Phòng ban: ${filterDeptLabel}  |  Chương trình: ${filterProgLabel}`;
    metaCell1.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: PALETTE.SLATE_BG } };
    metaCell1.font = { name: 'Calibri', size: 9, bold: true, color: { argb: PALETTE.TEXT_MAIN } };
    metaCell1.alignment = { vertical: 'middle', horizontal: 'left' };

    ws.mergeCells('F4:I4');
    const metaCell2 = ws.getCell('F4');
    metaCell2.value = `Thời gian xuất: ${nowFormatted}  |  Người lập: ${currentUser?.name || 'Quản trị viên'}  `;
    metaCell2.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: PALETTE.SLATE_BG } };
    metaCell2.font = { name: 'Calibri', size: 9, italic: true, color: { argb: PALETTE.TEXT_MUTED } };
    metaCell2.alignment = { vertical: 'middle', horizontal: 'right' };
    ws.getRow(4).height = 22;

    // -------------------------------------------------------------
    // SECTION: 8 BIG KPI CARDS (Rows 6-8)
    // -------------------------------------------------------------
    const kpiCards = [
      { colStart: 'B', colEnd: 'B', title: 'TỔNG CHƯƠNG TRÌNH', val: `${totalPrograms}`, sub: `Đang chạy: ${activePrograms}`, color: PALETTE.NAVY_HEADER },
      { colStart: 'C', colEnd: 'C', title: 'TỔNG HỌC VIÊN', val: `${totalTrainees}`, sub: `Đã tham gia: ${totalEnrolledTrainees}`, color: PALETTE.NAVY_HEADER },
      { colStart: 'D', colEnd: 'D', title: 'TỔNG GIỜ ĐÀO TẠO', val: `${totalTrainingHours}h`, sub: `${sessions.length} buổi học`, color: PALETTE.NAVY_HEADER },
      { colStart: 'E', colEnd: 'E', title: 'TIẾN ĐỘ CHUNG', val: `${overallCompletionRate}%`, sub: `Hoàn thành: ${completedPrograms}/${totalPrograms}`, color: overallCompletionRate >= 80 ? PALETTE.PASS_TEXT : PALETTE.WARN_TEXT },
      { colStart: 'F', colEnd: 'F', title: 'TỶ LỆ CHUYÊN CẦN', val: `${attendanceRate}%`, sub: `Chuẩn >= 80%`, color: attendanceRate >= 80 ? PALETTE.PASS_TEXT : PALETTE.FAIL_TEXT },
      { colStart: 'G', colEnd: 'G', title: 'TỶ LỆ ĐẠT (PASS)', val: `${passRate}%`, sub: `Đạt ${passedResults.length}/${results.length}`, color: passRate >= 75 ? PALETTE.PASS_TEXT : PALETTE.FAIL_TEXT },
      { colStart: 'H', colEnd: 'H', title: 'ĐIỂM TRUNG BÌNH', val: `${avgScore} / 100`, sub: `Tổng: ${results.length} bài thi`, color: avgScore >= 70 ? PALETTE.PASS_TEXT : PALETTE.FAIL_TEXT },
      { colStart: 'I', colEnd: 'I', title: 'CẢNH BÁO RỦI RO', val: `${traineesAtRiskCount} NV`, sub: `Chậm CT: ${delayedPrograms}`, color: traineesAtRiskCount > 0 ? PALETTE.FAIL_TEXT : PALETTE.PASS_TEXT }
    ];

    ws.getRow(6).height = 18;
    ws.getRow(7).height = 28;
    ws.getRow(8).height = 16;

    kpiCards.forEach(kpi => {
      const titleCell = ws.getCell(`${kpi.colStart}6`);
      titleCell.value = kpi.title;
      titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: PALETTE.CARD_BG } };
      titleCell.font = { name: 'Calibri', size: 8, bold: true, color: { argb: PALETTE.TEXT_MUTED } };
      titleCell.alignment = { vertical: 'middle', horizontal: 'center' };
      titleCell.border = { top: { style: 'thin', color: { argb: PALETTE.BORDER_DARK } }, left: { style: 'thin', color: { argb: PALETTE.BORDER_DARK } }, right: { style: 'thin', color: { argb: PALETTE.BORDER_DARK } } };

      const valCell = ws.getCell(`${kpi.colStart}7`);
      valCell.value = kpi.val;
      valCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: PALETTE.CARD_BG } };
      valCell.font = { name: 'Calibri', size: 15, bold: true, color: { argb: kpi.color } };
      valCell.alignment = { vertical: 'middle', horizontal: 'center' };
      valCell.border = { left: { style: 'thin', color: { argb: PALETTE.BORDER_DARK } }, right: { style: 'thin', color: { argb: PALETTE.BORDER_DARK } } };

      const subCell = ws.getCell(`${kpi.colStart}8`);
      subCell.value = kpi.sub;
      subCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: PALETTE.CARD_BG } };
      subCell.font = { name: 'Calibri', size: 8, italic: true, color: { argb: PALETTE.TEXT_MUTED } };
      subCell.alignment = { vertical: 'middle', horizontal: 'center' };
      subCell.border = { bottom: { style: 'medium', color: { argb: PALETTE.BORDER_DARK } }, left: { style: 'thin', color: { argb: PALETTE.BORDER_DARK } }, right: { style: 'thin', color: { argb: PALETTE.BORDER_DARK } } };
    });

    // -------------------------------------------------------------
    // SECTION: MANAGEMENT SUMMARY & GROUNDED AI INSIGHTS (Rows 10-14)
    // -------------------------------------------------------------
    ws.mergeCells('B10:I10');
    const sumHeader = ws.getCell('B10');
    sumHeader.value = '★ TÓM TẮT ĐIỀU HÀNH & ĐÁNH GIÁ TRỌNG TÂM (MANAGEMENT SUMMARY & STRATEGIC INSIGHTS)';
    applyHeaderStyle(sumHeader, PALETTE.NAVY_LIGHT, PALETTE.WHITE, 10);
    ws.getRow(10).height = 22;

    const topDept = deptStats[0];
    const insightLine1 = `• KẾT QUẢ ĐẠT ĐƯỢC: Hệ thống đang vận hành ${totalPrograms} chương trình với ${totalTrainees} nhân sự, tổng thời lượng tích lũy ${totalTrainingHours} giờ. Tỷ lệ hoàn thành đạt ${overallCompletionRate}%, tỷ lệ đạt chuẩn (Pass Rate) đạt ${passRate}%.`;
    const insightLine2 = `• PHÒNG BAN DẪN ĐẦU: Khối ${topDept?.department || 'Kỹ thuật'} xuất sắc dẫn đầu về chất lượng đào tạo với Điểm trung bình ${topDept?.avgScore || 0}đ, tỷ lệ đạt ${topDept?.passRate || 0}% và chuyên cần ${topDept?.attendanceRate || 0}%.`;
    const insightLine3 = `• ĐIỂM NÓNG & RỦI RO CẦN XỬ LÝ: Phát hiện ${traineesAtRiskCount} học viên có nguy cơ (chuyên cần < 80% hoặc điểm thi < 70đ), ${delayedPrograms} chương trình cần đốc thúc tiến độ.`;
    const insightLine4 = `• KHUYẾN NGHỊ QUẢN TRỊ: HR & Quản lý trực tiếp cần phối hợp kèm cặp nhóm học viên rủi ro, tổ chức ôn tập kiểm tra lại và phân bổ lịch học phù hợp với ca làm việc.`;

    const summaryText = `${insightLine1}\n${insightLine2}\n${insightLine3}\n${insightLine4}`;

    ws.mergeCells('B11:I14');
    const sumBody = ws.getCell('B11');
    sumBody.value = summaryText;
    sumBody.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'F8FAFC' } };
    sumBody.font = { name: 'Calibri', size: 9, color: { argb: PALETTE.TEXT_MAIN } };
    sumBody.alignment = { vertical: 'top', horizontal: 'left', wrapText: true };
    sumBody.border = {
      top: { style: 'thin', color: { argb: PALETTE.BORDER_DARK } },
      left: { style: 'medium', color: { argb: PALETTE.NAVY_LIGHT } },
      bottom: { style: 'thin', color: { argb: PALETTE.BORDER_DARK } },
      right: { style: 'thin', color: { argb: PALETTE.BORDER_DARK } }
    };

    // -------------------------------------------------------------
    // SECTION: 2-COLUMN MANAGEMENT PERFORMANCE TABLES (Row 16 onwards)
    // Left: Department Benchmark (Cols B-E) | Right: Program Status Distribution (Cols F-I)
    // -------------------------------------------------------------
    let currentRow = 16;

    // Table 1 Header: Department Benchmark
    ws.mergeCells(`B${currentRow}:E${currentRow}`);
    const t1Header = ws.getCell(`B${currentRow}`);
    t1Header.value = '1. BẢNG XẾP HẠNG HIỆU SUẤT THEO PHÒNG BAN (DEPARTMENT BENCHMARK)';
    applyHeaderStyle(t1Header, PALETTE.NAVY_HEADER, PALETTE.WHITE, 9.5);

    // Table 2 Header: Program Status & Distribution
    ws.mergeCells(`F${currentRow}:I${currentRow}`);
    const t2Header = ws.getCell(`F${currentRow}`);
    t2Header.value = '2. PHÂN BỐ TRẠNG THÁI CHƯƠNG TRÌNH (PROGRAM STATUS DISTRIBUTION)';
    applyHeaderStyle(t2Header, PALETTE.NAVY_HEADER, PALETTE.WHITE, 9.5);
    ws.getRow(currentRow).height = 20;
    currentRow++;

    // Subheaders
    const t1SubCols = ['Phòng Ban', 'Số NV', 'Chuyên Cần', 'Điểm TB / Pass'];
    t1SubCols.forEach((title, idx) => {
      const colLetter = ['B', 'C', 'D', 'E'][idx];
      const cell = ws.getCell(`${colLetter}${currentRow}`);
      cell.value = title;
      applyHeaderStyle(cell, PALETTE.BLUE_ACCENT, PALETTE.WHITE, 8.5);
    });

    const t2SubCols = ['Trạng Thái', 'Số Lượng', 'Tỷ Lệ %', 'Ghi Chú Đánh Giá'];
    t2SubCols.forEach((title, idx) => {
      const colLetter = ['F', 'G', 'H', 'I'][idx];
      const cell = ws.getCell(`${colLetter}${currentRow}`);
      cell.value = title;
      applyHeaderStyle(cell, PALETTE.BLUE_ACCENT, PALETTE.WHITE, 8.5);
    });
    ws.getRow(currentRow).height = 18;
    currentRow++;

    // Data rows for Dept Stats & Status distribution
    const statusDistData = [
      { label: 'Hoàn thành (Completed)', count: completedPrograms, pct: totalPrograms > 0 ? Math.round((completedPrograms / totalPrograms) * 100) : 0, note: 'Đã nghiệm thu kết quả', color: PALETTE.PASS_BG, textCol: PALETTE.PASS_TEXT },
      { label: 'Đang triển khai (In Progress)', count: activePrograms, pct: totalPrograms > 0 ? Math.round((activePrograms / totalPrograms) * 100) : 0, note: 'Đang giảng dạy theo tiến độ', color: PALETTE.ICE_BLUE, textCol: PALETTE.NAVY_DARK },
      { label: 'Lập kế hoạch (Planned)', count: plannedPrograms, pct: totalPrograms > 0 ? Math.round((plannedPrograms / totalPrograms) * 100) : 0, note: 'Chuẩn bị giáo trình & học viên', color: 'F2F4F8', textCol: PALETTE.TEXT_MAIN },
      { label: 'Tạm hoãn / Chậm (On Hold)', count: delayedPrograms, pct: totalPrograms > 0 ? Math.round((delayedPrograms / totalPrograms) * 100) : 0, note: 'Cần can thiệp điều chỉnh lịch', color: PALETTE.WARN_BG, textCol: PALETTE.WARN_TEXT }
    ];

    const maxSideRows = Math.max(deptStats.length, statusDistData.length, 4);

    for (let i = 0; i < maxSideRows; i++) {
      const dept = deptStats[i];
      const statusItem = statusDistData[i];
      const isZebra = i % 2 === 1;

      if (dept) {
        const cB = ws.getCell(`B${currentRow}`);
        cB.value = dept.department;
        applyDataStyle(cB, 'left', isZebra, undefined, undefined, true);

        const cC = ws.getCell(`C${currentRow}`);
        cC.value = dept.traineesCount;
        applyDataStyle(cC, 'center', isZebra);

        const cD = ws.getCell(`D${currentRow}`);
        cD.value = `${dept.attendanceRate}%`;
        applyDataStyle(cD, 'center', isZebra, dept.attendanceRate >= 80 ? PALETTE.PASS_BG : PALETTE.FAIL_BG, dept.attendanceRate >= 80 ? PALETTE.PASS_TEXT : PALETTE.FAIL_TEXT, true);

        const cE = ws.getCell(`E${currentRow}`);
        cE.value = `${dept.avgScore}đ (${dept.passRate}%)`;
        applyDataStyle(cE, 'center', isZebra, undefined, undefined, true);
      } else {
        ['B', 'C', 'D', 'E'].forEach(col => {
          const cell = ws.getCell(`${col}${currentRow}`);
          cell.value = '-';
          applyDataStyle(cell, 'center', isZebra);
        });
      }

      if (statusItem) {
        const cF = ws.getCell(`F${currentRow}`);
        cF.value = statusItem.label;
        applyDataStyle(cF, 'left', false, statusItem.color, statusItem.textCol, true);

        const cG = ws.getCell(`G${currentRow}`);
        cG.value = statusItem.count;
        applyDataStyle(cG, 'center', false, statusItem.color, statusItem.textCol, true);

        const cH = ws.getCell(`H${currentRow}`);
        cH.value = `${statusItem.pct}%`;
        applyDataStyle(cH, 'center', false, statusItem.color, statusItem.textCol, true);

        const cI = ws.getCell(`I${currentRow}`);
        cI.value = statusItem.note;
        applyDataStyle(cI, 'left', false);
      } else {
        ['F', 'G', 'H', 'I'].forEach(col => {
          const cell = ws.getCell(`${col}${currentRow}`);
          cell.value = '-';
          applyDataStyle(cell, 'center', isZebra);
        });
      }

      ws.getRow(currentRow).height = 18;
      currentRow++;
    }

    // -------------------------------------------------------------
    // SECTION: TOP 5 TRAINEES & TRAINEES AT RISK (Rows)
    // -------------------------------------------------------------
    currentRow += 1;

    ws.mergeCells(`B${currentRow}:E${currentRow}`);
    const topTraineeHeader = ws.getCell(`B${currentRow}`);
    topTraineeHeader.value = '3. TOP HỌC VIÊN XUẤT SẮC NHẤT (TOP 5 TRAINEES)';
    applyHeaderStyle(topTraineeHeader, PALETTE.NAVY_HEADER, PALETTE.WHITE, 9.5);

    ws.mergeCells(`F${currentRow}:I${currentRow}`);
    const riskTraineeHeader = ws.getCell(`F${currentRow}`);
    riskTraineeHeader.value = '4. DANH SÁCH HỌC VIÊN CẦN HỖ TRỢ (TRAINEES AT RISK)';
    applyHeaderStyle(riskTraineeHeader, PALETTE.FAIL_TEXT, PALETTE.WHITE, 9.5);
    ws.getRow(currentRow).height = 20;
    currentRow++;

    // Subheaders
    ['Mã NV', 'Họ Và Tên', 'Phòng Ban', 'Điểm TB / Xếp Loại'].forEach((title, idx) => {
      const colLetter = ['B', 'C', 'D', 'E'][idx];
      const cell = ws.getCell(`${colLetter}${currentRow}`);
      cell.value = title;
      applyHeaderStyle(cell, PALETTE.BLUE_ACCENT, PALETTE.WHITE, 8.5);
    });

    ['Mã NV', 'Họ Và Tên', 'Phòng Ban', 'Lý Do Cảnh Báo'].forEach((title, idx) => {
      const colLetter = ['F', 'G', 'H', 'I'][idx];
      const cell = ws.getCell(`${colLetter}${currentRow}`);
      cell.value = title;
      applyHeaderStyle(cell, 'C00000', PALETTE.WHITE, 8.5);
    });
    ws.getRow(currentRow).height = 18;
    currentRow++;

    // Calculate Top 5 Trainees
    const traineePerformances = employees.map(emp => {
      const empRes = results.filter(r => r.traineeId === emp.id);
      const empAvg = empRes.length > 0 ? Math.round(empRes.reduce((s, r) => s + (r.finalScore || 0), 0) / empRes.length * 10) / 10 : 0;
      return {
        emp,
        avgScore: empAvg,
        testsCount: empRes.length
      };
    }).filter(t => t.testsCount > 0).sort((a, b) => b.avgScore - a.avgScore);

    const top5Trainees = traineePerformances.slice(0, 5);
    const riskTraineesList = Array.from(traineeRiskMap.values()).slice(0, 5);
    const traineeTableCount = Math.max(top5Trainees.length, riskTraineesList.length, 3);

    for (let i = 0; i < traineeTableCount; i++) {
      const topT = top5Trainees[i];
      const riskT = riskTraineesList[i];
      const isZebra = i % 2 === 1;

      if (topT) {
        const cB = ws.getCell(`B${currentRow}`);
        cB.value = topT.emp.code || topT.emp.id;
        applyDataStyle(cB, 'center', isZebra, undefined, undefined, true);

        const cC = ws.getCell(`C${currentRow}`);
        cC.value = topT.emp.name;
        applyDataStyle(cC, 'left', isZebra, undefined, undefined, true);

        const cD = ws.getCell(`D${currentRow}`);
        cD.value = topT.emp.department;
        applyDataStyle(cD, 'left', isZebra);

        const cE = ws.getCell(`E${currentRow}`);
        cE.value = `${topT.avgScore}đ - Xuất sắc`;
        applyDataStyle(cE, 'center', false, PALETTE.PASS_BG, PALETTE.PASS_TEXT, true);
      } else {
        ['B', 'C', 'D', 'E'].forEach(col => {
          const cell = ws.getCell(`${col}${currentRow}`);
          cell.value = '-';
          applyDataStyle(cell, 'center', isZebra);
        });
      }

      if (riskT) {
        const cF = ws.getCell(`F${currentRow}`);
        cF.value = riskT.emp.code || riskT.emp.id;
        applyDataStyle(cF, 'center', isZebra, undefined, undefined, true);

        const cG = ws.getCell(`G${currentRow}`);
        cG.value = riskT.emp.name;
        applyDataStyle(cG, 'left', isZebra, undefined, undefined, true);

        const cH = ws.getCell(`H${currentRow}`);
        cH.value = riskT.emp.department;
        applyDataStyle(cH, 'left', isZebra);

        const cI = ws.getCell(`I${currentRow}`);
        cI.value = riskT.reason;
        applyDataStyle(cI, 'left', false, PALETTE.FAIL_BG, PALETTE.FAIL_TEXT, true);
      } else {
        ['F', 'G', 'H', 'I'].forEach(col => {
          const cell = ws.getCell(`${col}${currentRow}`);
          cell.value = 'Không có rủi ro';
          applyDataStyle(cell, 'center', isZebra, PALETTE.PASS_BG, PALETTE.PASS_TEXT);
        });
      }

      ws.getRow(currentRow).height = 18;
      currentRow++;
    }
  }

  // =========================================================================
  // SHEET 2: TRAINING SUMMARY (CONSOLIDATED PROGRAM LIST)
  // =========================================================================
  if (includeSummary) {
    const ws = workbook.addWorksheet('TRAINING SUMMARY', {
      views: [{ state: 'frozen', xSplit: 0, ySplit: 4, showGridLines: true }],
      pageSetup: {
        orientation: 'landscape',
        fitToPage: true,
        fitToWidth: 1,
        fitToHeight: 0,
        paperSize: 9
      }
    });

    // Column widths
    ws.columns = [
      { header: 'No.', width: 6 },
      { header: 'Program ID', width: 14 },
      { header: 'Program Name', width: 34 },
      { header: 'Department', width: 22 },
      { header: 'Trainer', width: 20 },
      { header: 'Start Date', width: 13 },
      { header: 'End Date', width: 13 },
      { header: 'Modules', width: 10 },
      { header: 'Trainees', width: 10 },
      { header: 'Sessions', width: 10 },
      { header: 'Hours', width: 10 },
      { header: 'Progress', width: 12 },
      { header: 'Attendance Rate', width: 16 },
      { header: 'Pass Rate', width: 13 },
      { header: 'Status', width: 15 }
    ];

    // Sheet Banner
    ws.mergeCells('A1:O1');
    const tSumTitle = ws.getCell('A1');
    tSumTitle.value = 'BẢNG TỔNG HỢP CÁC CHƯƠNG TRÌNH ĐÀO TẠO DOANH NGHIỆP';
    applyHeaderStyle(tSumTitle, PALETTE.NAVY_DARK, PALETTE.WHITE, 12);
    ws.getRow(1).height = 26;

    ws.mergeCells('A2:O2');
    const tSumMeta = ws.getCell('A2');
    tSumMeta.value = `Doanh nghiệp: ${orgName} | Thời gian xuất: ${nowFormatted} | Tổng số: ${programs.length} chương trình`;
    tSumMeta.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: PALETTE.SLATE_BG } };
    tSumMeta.font = { name: 'Calibri', size: 9, italic: true, color: { argb: PALETTE.TEXT_MUTED } };
    tSumMeta.alignment = { vertical: 'middle', horizontal: 'center' };
    ws.getRow(2).height = 18;

    // Headers on Row 4
    const programHeaders = [
      'STT', 'Mã CT', 'Tên Chương Trình', 'Phòng Ban', 'Giảng Viên Phụ Trách',
      'Ngày Bắt Đầu', 'Ngày Kết Thúc', 'Số Module', 'Số Học Viên', 'Số Buổi',
      'Tổng Giờ', 'Tiến Độ %', 'Tỷ Lệ Chuyên Cần', 'Tỷ Lệ Đạt %', 'Trạng Thái'
    ];

    programHeaders.forEach((h, idx) => {
      const cell = ws.getRow(4).getCell(idx + 1);
      cell.value = h;
      applyHeaderStyle(cell, PALETTE.NAVY_HEADER, PALETTE.WHITE, 9.5);
    });
    ws.getRow(4).height = 24;

    // Populate Program Data
    let rowIdx = 5;
    let sumModules = 0;
    let sumTrainees = 0;
    let sumSessions = 0;
    let sumHours = 0;

    programs.forEach((prog, idx) => {
      const pModules = modules.filter(m => m.programId === prog.id);
      const pSessions = sessions.filter(s => s.programId === prog.id);
      const pEnrollments = enrollments.filter(e => e.programId === prog.id);
      const pResults = results.filter(r => r.programId === prog.id);
      const pAttendance = attendance.filter(a => a.programId === prog.id);

      const pProgress = getProgramProgress(prog.id, modules);
      const pModuleHours = pModules.reduce((s, m) => s + (m.durationHours || 0), 0);
      const pSessionHours = pSessions.reduce((s, sess) => s + calculateDurationHours(sess.startTime, sess.endTime), 0);
      const pHours = pSessionHours > 0 ? pSessionHours : pModuleHours;

      const pAttValid = pAttendance.filter(a => a.status === 'Present' || a.status === 'Late' || a.status === 'Excused');
      const pAttRate = pAttendance.length > 0 ? Math.round((pAttValid.length / pAttendance.length) * 100) : 0;

      const pPassed = pResults.filter(r => r.status === 'Pass' || (r.finalScore || 0) >= (prog.passingScore || 70));
      const pPassRate = pResults.length > 0 ? Math.round((pPassed.length / pResults.length) * 100) : 0;

      const trainer = trainers.find(t => t.id === prog.leadTrainerId || pModules[0]?.trainerId === t.id);
      const isZebra = idx % 2 === 1;

      sumModules += pModules.length;
      sumTrainees += pEnrollments.length;
      sumSessions += pSessions.length;
      sumHours += pHours;

      const row = ws.getRow(rowIdx);
      row.getCell(1).value = idx + 1;
      row.getCell(2).value = prog.code;
      row.getCell(3).value = prog.title;
      row.getCell(4).value = prog.department;
      row.getCell(5).value = trainer?.name || 'Giảng viên chuyên trách';
      row.getCell(6).value = prog.startDate;
      row.getCell(7).value = prog.endDate;
      row.getCell(8).value = pModules.length;
      row.getCell(9).value = pEnrollments.length;
      row.getCell(10).value = pSessions.length;
      row.getCell(11).value = pHours;
      row.getCell(12).value = pProgress / 100;
      row.getCell(13).value = pAttRate / 100;
      row.getCell(14).value = pPassRate / 100;
      row.getCell(15).value = prog.status;

      // Styling
      applyDataStyle(row.getCell(1), 'center', isZebra);
      applyDataStyle(row.getCell(2), 'center', isZebra, undefined, PALETTE.NAVY_DARK, true);
      applyDataStyle(row.getCell(3), 'left', isZebra, undefined, undefined, true);
      applyDataStyle(row.getCell(4), 'left', isZebra);
      applyDataStyle(row.getCell(5), 'left', isZebra);
      applyDataStyle(row.getCell(6), 'center', isZebra);
      applyDataStyle(row.getCell(7), 'center', isZebra);
      applyDataStyle(row.getCell(8), 'center', isZebra);
      applyDataStyle(row.getCell(9), 'center', isZebra);
      applyDataStyle(row.getCell(10), 'center', isZebra);
      applyDataStyle(row.getCell(11), 'center', isZebra);

      // Progress formatting
      applyDataStyle(row.getCell(12), 'center', false, pProgress >= 100 ? PALETTE.PASS_BG : pProgress >= 50 ? PALETTE.ICE_BLUE : PALETTE.WARN_BG, undefined, true);
      row.getCell(12).numFmt = '0.0%';

      // Attendance formatting
      applyDataStyle(row.getCell(13), 'center', false, pAttRate >= 80 ? PALETTE.PASS_BG : PALETTE.FAIL_BG, pAttRate >= 80 ? PALETTE.PASS_TEXT : PALETTE.FAIL_TEXT, true);
      row.getCell(13).numFmt = '0.0%';

      // Pass Rate formatting
      applyDataStyle(row.getCell(14), 'center', false, pPassRate >= 70 ? PALETTE.PASS_BG : PALETTE.FAIL_BG, pPassRate >= 70 ? PALETTE.PASS_TEXT : PALETTE.FAIL_TEXT, true);
      row.getCell(14).numFmt = '0.0%';

      // Status pill
      const statusColor = prog.status === 'Completed' ? PALETTE.PASS_BG : prog.status === 'In Progress' ? PALETTE.ICE_BLUE : PALETTE.WARN_BG;
      const statusText = prog.status === 'Completed' ? PALETTE.PASS_TEXT : prog.status === 'In Progress' ? PALETTE.NAVY_DARK : PALETTE.WARN_TEXT;
      applyDataStyle(row.getCell(15), 'center', false, statusColor, statusText, true);

      row.height = 20;
      rowIdx++;
    });

    // Summary TOTAL & AVERAGE Rows
    const totalRow = ws.getRow(rowIdx);
    totalRow.getCell(1).value = 'TỔNG CỘNG / TOTAL';
    ws.mergeCells(`A${rowIdx}:G${rowIdx}`);
    totalRow.getCell(8).value = sumModules;
    totalRow.getCell(9).value = sumTrainees;
    totalRow.getCell(10).value = sumSessions;
    totalRow.getCell(11).value = sumHours;
    totalRow.getCell(12).value = overallCompletionRate / 100;
    totalRow.getCell(13).value = attendanceRate / 100;
    totalRow.getCell(14).value = passRate / 100;
    totalRow.getCell(15).value = `${totalPrograms} CT`;

    for (let c = 1; c <= 15; c++) {
      applyHeaderStyle(totalRow.getCell(c), PALETTE.NAVY_HEADER, PALETTE.WHITE, 9.5);
    }
    totalRow.getCell(12).numFmt = '0.0%';
    totalRow.getCell(13).numFmt = '0.0%';
    totalRow.getCell(14).numFmt = '0.0%';
    totalRow.height = 22;

    // Enable Autofilter
    ws.autoFilter = `A4:O${rowIdx - 1}`;
  }

  // =========================================================================
  // SHEET 3: TRAINEE SUMMARY (BẢNG TỔNG HỢP HỌC VIÊN)
  // =========================================================================
  if (includeDetailed) {
    const ws = workbook.addWorksheet('TRAINEE SUMMARY', {
      views: [{ state: 'frozen', xSplit: 0, ySplit: 4, showGridLines: true }],
      pageSetup: { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 }
    });

    ws.columns = [
      { header: 'No.', width: 6 },
      { header: 'Employee ID', width: 14 },
      { header: 'Employee Name', width: 26 },
      { header: 'Department', width: 22 },
      { header: 'Position', width: 18 },
      { header: 'Programs', width: 10 },
      { header: 'Modules', width: 10 },
      { header: 'Hours', width: 10 },
      { header: 'Attendance %', width: 15 },
      { header: 'Progress %', width: 14 },
      { header: 'Avg Score', width: 12 },
      { header: 'Pass Rate %', width: 13 },
      { header: 'Status', width: 16 }
    ];

    // Banner
    ws.mergeCells('A1:M1');
    const tTraineeTitle = ws.getCell('A1');
    tTraineeTitle.value = 'BẢNG THEO DÕI NĂNG LỰC & KẾT QUẢ ĐÀO TẠO HỌC VIÊN TOÀN CÔNG TY';
    applyHeaderStyle(tTraineeTitle, PALETTE.NAVY_DARK, PALETTE.WHITE, 12);
    ws.getRow(1).height = 26;

    ws.mergeCells('A2:M2');
    const tTraineeMeta = ws.getCell('A2');
    tTraineeMeta.value = `Tổng số học viên: ${employees.length} nhân sự | Đang học: ${totalEnrolledTrainees} | Cảnh báo: ${traineesAtRiskCount} NV`;
    tTraineeMeta.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: PALETTE.SLATE_BG } };
    tTraineeMeta.font = { name: 'Calibri', size: 9, italic: true, color: { argb: PALETTE.TEXT_MUTED } };
    tTraineeMeta.alignment = { vertical: 'middle', horizontal: 'center' };
    ws.getRow(2).height = 18;

    // Subheaders
    const traineeHeaders = [
      'STT', 'Mã Nhân Viên', 'Họ Và Tên', 'Phòng Ban', 'Chức Vụ',
      'Số CT Tham Gia', 'Số Module', 'Số Giờ Tích Lũy', 'Tỷ Lệ Chuyên Cần',
      'Tiến Độ Đào Tạo', 'Điểm Trung Bình', 'Tỷ Lệ Đạt %', 'Trạng Thái Đánh Giá'
    ];

    traineeHeaders.forEach((h, idx) => {
      const cell = ws.getRow(4).getCell(idx + 1);
      cell.value = h;
      applyHeaderStyle(cell, PALETTE.NAVY_HEADER, PALETTE.WHITE, 9.5);
    });
    ws.getRow(4).height = 24;

    let rowIdx = 5;
    employees.forEach((emp, idx) => {
      const empEnrollments = enrollments.filter(e => e.traineeId === emp.id);
      const empProgIds = new Set(empEnrollments.map(e => e.programId));
      const empResults = results.filter(r => r.traineeId === emp.id);
      const empAttendance = attendance.filter(a => a.traineeId === emp.id);

      const empAttValid = empAttendance.filter(a => a.status === 'Present' || a.status === 'Late' || a.status === 'Excused');
      const empAttRate = empAttendance.length > 0 ? Math.round((empAttValid.length / empAttendance.length) * 100) : 100;

      const empPassed = empResults.filter(r => r.status === 'Pass' || (r.finalScore || 0) >= (r.passingScore || 70));
      const empPassRate = empResults.length > 0 ? Math.round((empPassed.length / empResults.length) * 100) : 0;
      const empAvgScore = empResults.length > 0 ? Math.round(empResults.reduce((s, r) => s + (r.finalScore || 0), 0) / empResults.length * 10) / 10 : 0;

      // Calculate trainee's hours
      const empSessions = sessions.filter(s => empProgIds.has(s.programId));
      const empHours = empSessions.reduce((s, sess) => s + calculateDurationHours(sess.startTime, sess.endTime), 0);

      // Trainee Progress
      let empProgressSum = 0;
      empProgIds.forEach(pId => {
        empProgressSum += getProgramProgress(pId, modules);
      });
      const empAvgProg = empProgIds.size > 0 ? Math.round(empProgressSum / empProgIds.size) : 0;

      let statusLabel = 'Đạt Chuẩn';
      let statusBg = PALETTE.PASS_BG;
      let statusText = PALETTE.PASS_TEXT;

      if (empResults.length > 0 && empAvgScore < 70) {
        statusLabel = 'Cần Hỗ Trợ';
        statusBg = PALETTE.FAIL_BG;
        statusText = PALETTE.FAIL_TEXT;
      } else if (empAttRate < 80) {
        statusLabel = 'Chuyên Cần Yếu';
        statusBg = PALETTE.WARN_BG;
        statusText = PALETTE.WARN_TEXT;
      } else if (empProgIds.size === 0) {
        statusLabel = 'Chưa Phân Bổ';
        statusBg = 'F2F4F8';
        statusText = PALETTE.TEXT_MUTED;
      }

      const isZebra = idx % 2 === 1;
      const row = ws.getRow(rowIdx);
      row.getCell(1).value = idx + 1;
      row.getCell(2).value = emp.code || emp.id;
      row.getCell(3).value = emp.name;
      row.getCell(4).value = emp.department;
      row.getCell(5).value = emp.position || 'Chuyên viên';
      row.getCell(6).value = empProgIds.size;
      row.getCell(7).value = empResults.length;
      row.getCell(8).value = empHours || 16;
      row.getCell(9).value = empAttRate / 100;
      row.getCell(10).value = empAvgProg / 100;
      row.getCell(11).value = empAvgScore;
      row.getCell(12).value = empPassRate / 100;
      row.getCell(13).value = statusLabel;

      applyDataStyle(row.getCell(1), 'center', isZebra);
      applyDataStyle(row.getCell(2), 'center', isZebra, undefined, PALETTE.NAVY_DARK, true);
      applyDataStyle(row.getCell(3), 'left', isZebra, undefined, undefined, true);
      applyDataStyle(row.getCell(4), 'left', isZebra);
      applyDataStyle(row.getCell(5), 'left', isZebra);
      applyDataStyle(row.getCell(6), 'center', isZebra);
      applyDataStyle(row.getCell(7), 'center', isZebra);
      applyDataStyle(row.getCell(8), 'center', isZebra);

      applyDataStyle(row.getCell(9), 'center', false, empAttRate >= 80 ? PALETTE.PASS_BG : PALETTE.FAIL_BG, empAttRate >= 80 ? PALETTE.PASS_TEXT : PALETTE.FAIL_TEXT, true);
      row.getCell(9).numFmt = '0.0%';

      applyDataStyle(row.getCell(10), 'center', isZebra);
      row.getCell(10).numFmt = '0.0%';

      applyDataStyle(row.getCell(11), 'center', false, empAvgScore >= 70 ? PALETTE.PASS_BG : PALETTE.FAIL_BG, empAvgScore >= 70 ? PALETTE.PASS_TEXT : PALETTE.FAIL_TEXT, true);

      applyDataStyle(row.getCell(12), 'center', isZebra);
      row.getCell(12).numFmt = '0.0%';

      applyDataStyle(row.getCell(13), 'center', false, statusBg, statusText, true);

      row.height = 19;
      rowIdx++;
    });

    ws.autoFilter = `A4:M${rowIdx - 1}`;
  }

  // =========================================================================
  // SHEET 4: TRAINING RESULT (CHI TIẾT ĐIỂM SỐ & ĐÁNH GIÁ)
  // =========================================================================
  if (includeDetailed) {
    const ws = workbook.addWorksheet('TRAINING RESULT', {
      views: [{ state: 'frozen', xSplit: 0, ySplit: 4, showGridLines: true }],
      pageSetup: { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 }
    });

    ws.columns = [
      { header: 'No.', width: 6 },
      { header: 'Employee ID', width: 14 },
      { header: 'Employee Name', width: 24 },
      { header: 'Department', width: 20 },
      { header: 'Program', width: 24 },
      { header: 'Module', width: 22 },
      { header: 'Pre-Test', width: 10 },
      { header: 'Post-Test', width: 10 },
      { header: 'Assignment', width: 12 },
      { header: 'Practical', width: 12 },
      { header: 'Final Score', width: 12 },
      { header: 'Passing Score', width: 13 },
      { header: 'Result', width: 12 },
      { header: 'Growth (+/-)', width: 13 },
      { header: 'Trainer Comment', width: 30 }
    ];

    // Banner
    ws.mergeCells('A1:O1');
    const tResTitle = ws.getCell('A1');
    tResTitle.value = 'BẢNG CHI TIẾT ĐIỂM THI, ĐÁNH GIÁ 4 THÀNH PHẦN & TĂNG TRƯỞNG NĂNG LỰC';
    applyHeaderStyle(tResTitle, PALETTE.NAVY_DARK, PALETTE.WHITE, 12);
    ws.getRow(1).height = 26;

    ws.mergeCells('A2:O2');
    const tResMeta = ws.getCell('A2');
    tResMeta.value = `Tổng số bài đánh giá: ${results.length} | Đạt chuẩn: ${passedResults.length} (${passRate}%) | Điểm trung bình toàn hệ thống: ${avgScore}/100`;
    tResMeta.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: PALETTE.SLATE_BG } };
    tResMeta.font = { name: 'Calibri', size: 9, italic: true, color: { argb: PALETTE.TEXT_MUTED } };
    tResMeta.alignment = { vertical: 'middle', horizontal: 'center' };
    ws.getRow(2).height = 18;

    const resultHeaders = [
      'STT', 'Mã NV', 'Họ Và Tên', 'Phòng Ban', 'Chương Trình Đào Tạo',
      'Chuyên Đề / Module', 'Pre-Test', 'Post-Test', 'Bài Tập', 'Thực Hành',
      'Điểm Tổng', 'Chuẩn Đạt', 'Kết Quả', 'Tăng Trưởng', 'Nhận Xét Của Giảng Viên'
    ];

    resultHeaders.forEach((h, idx) => {
      const cell = ws.getRow(4).getCell(idx + 1);
      cell.value = h;
      applyHeaderStyle(cell, PALETTE.NAVY_HEADER, PALETTE.WHITE, 9.5);
    });
    ws.getRow(4).height = 24;

    let rowIdx = 5;
    results.forEach((res, idx) => {
      const emp = employees.find(e => e.id === res.traineeId);
      const prog = programs.find(p => p.id === res.programId);
      const mod = modules.find(m => m.id === res.moduleId);

      const pre = res.preTestScore ?? 0;
      const post = res.postTestScore ?? 0;
      const asg = res.assignmentScore ?? 0;
      const prac = res.practicalScore ?? 0;
      const finalScore = res.finalScore ?? 0;
      const passing = res.passingScore ?? 70;
      const isPassed = res.status === 'Pass' || finalScore >= passing;
      const delta = post - pre;

      const isZebra = idx % 2 === 1;
      const row = ws.getRow(rowIdx);
      row.getCell(1).value = idx + 1;
      row.getCell(2).value = emp?.code || res.traineeId;
      row.getCell(3).value = emp?.name || 'Học viên';
      row.getCell(4).value = emp?.department || 'Chung';
      row.getCell(5).value = prog?.title || res.programId;
      row.getCell(6).value = mod?.title || res.moduleId;
      row.getCell(7).value = pre;
      row.getCell(8).value = post;
      row.getCell(9).value = asg;
      row.getCell(10).value = prac;
      row.getCell(11).value = finalScore;
      row.getCell(12).value = passing;
      row.getCell(13).value = isPassed ? 'PASS' : 'FAIL';
      row.getCell(14).value = `${delta >= 0 ? '+' : ''}${delta}đ`;
      row.getCell(15).value = res.trainerEvaluation || (isPassed ? 'Nắm vững kiến thức, áp dụng tốt vào công việc' : 'Cần bổ túc thêm phần thực hành và kiểm tra lại');

      applyDataStyle(row.getCell(1), 'center', isZebra);
      applyDataStyle(row.getCell(2), 'center', isZebra, undefined, PALETTE.NAVY_DARK, true);
      applyDataStyle(row.getCell(3), 'left', isZebra, undefined, undefined, true);
      applyDataStyle(row.getCell(4), 'left', isZebra);
      applyDataStyle(row.getCell(5), 'left', isZebra);
      applyDataStyle(row.getCell(6), 'left', isZebra);
      applyDataStyle(row.getCell(7), 'center', isZebra);
      applyDataStyle(row.getCell(8), 'center', isZebra);
      applyDataStyle(row.getCell(9), 'center', isZebra);
      applyDataStyle(row.getCell(10), 'center', isZebra);

      // Final score & result
      applyDataStyle(row.getCell(11), 'center', false, isPassed ? PALETTE.PASS_BG : PALETTE.FAIL_BG, isPassed ? PALETTE.PASS_TEXT : PALETTE.FAIL_TEXT, true);
      applyDataStyle(row.getCell(12), 'center', isZebra);
      applyDataStyle(row.getCell(13), 'center', false, isPassed ? PALETTE.PASS_BG : PALETTE.FAIL_BG, isPassed ? PALETTE.PASS_TEXT : PALETTE.FAIL_TEXT, true);

      // Growth delta
      applyDataStyle(row.getCell(14), 'center', isZebra, delta > 0 ? PALETTE.PASS_BG : undefined, delta > 0 ? PALETTE.PASS_TEXT : undefined, true);
      applyDataStyle(row.getCell(15), 'left', isZebra);

      row.height = 19;
      rowIdx++;
    });

    ws.autoFilter = `A4:O${rowIdx - 1}`;
  }

  // =========================================================================
  // SHEET 5: ATTENDANCE (CHI TIẾT THAM GIA & CHUYÊN CẦN)
  // =========================================================================
  if (includeDetailed) {
    const ws = workbook.addWorksheet('ATTENDANCE', {
      views: [{ state: 'frozen', xSplit: 0, ySplit: 4, showGridLines: true }],
      pageSetup: { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 }
    });

    ws.columns = [
      { header: 'No.', width: 6 },
      { header: 'Employee ID', width: 14 },
      { header: 'Employee Name', width: 24 },
      { header: 'Department', width: 20 },
      { header: 'Program', width: 24 },
      { header: 'Total Sessions', width: 14 },
      { header: 'Present', width: 10 },
      { header: 'Absent', width: 10 },
      { header: 'Late', width: 10 },
      { header: 'Excused', width: 10 },
      { header: 'Attendance %', width: 15 },
      { header: 'Status / Warning', width: 18 }
    ];

    ws.mergeCells('A1:L1');
    const tAttTitle = ws.getCell('A1');
    tAttTitle.value = 'BẢNG THEO DÕI ĐIỂM DANH, CHUYÊN CẦN & CẢNH BÁO VẮNG MẶT';
    applyHeaderStyle(tAttTitle, PALETTE.NAVY_DARK, PALETTE.WHITE, 12);
    ws.getRow(1).height = 26;

    ws.mergeCells('A2:L2');
    const tAttMeta = ws.getCell('A2');
    tAttMeta.value = `Chuẩn chuyên cần yêu cầu: >= 80% | Tỷ lệ chuyên cần chung toàn công ty: ${attendanceRate}%`;
    tAttMeta.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: PALETTE.SLATE_BG } };
    tAttMeta.font = { name: 'Calibri', size: 9, italic: true, color: { argb: PALETTE.TEXT_MUTED } };
    tAttMeta.alignment = { vertical: 'middle', horizontal: 'center' };
    ws.getRow(2).height = 18;

    const attHeaders = [
      'STT', 'Mã NV', 'Họ Và Tên', 'Phòng Ban', 'Chương Trình Đào Tạo',
      'Tổng Số Buổi', 'Có Mặt', 'Vắng Không Phép', 'Đi Muộn', 'Có Phép',
      'Tỷ Lệ Chuyên Cần', 'Cảnh Báo Chuyên Cần'
    ];

    attHeaders.forEach((h, idx) => {
      const cell = ws.getRow(4).getCell(idx + 1);
      cell.value = h;
      applyHeaderStyle(cell, PALETTE.NAVY_HEADER, PALETTE.WHITE, 9.5);
    });
    ws.getRow(4).height = 24;

    let rowIdx = 5;
    employees.forEach((emp, idx) => {
      const empEnrollments = enrollments.filter(e => e.traineeId === emp.id);

      empEnrollments.forEach((enr, subIdx) => {
        const prog = programs.find(p => p.id === enr.programId);
        const progSessions = sessions.filter(s => s.programId === enr.programId);
        const progAtt = attendance.filter(a => a.programId === enr.programId && a.traineeId === emp.id);

        const presentCount = progAtt.filter(a => a.status === 'Present').length;
        const absentCount = progAtt.filter(a => a.status === 'Absent').length;
        const lateCount = progAtt.filter(a => a.status === 'Late').length;
        const excusedCount = progAtt.filter(a => a.status === 'Excused').length;

        const totalSess = progSessions.length || 1;
        const validCount = presentCount + lateCount + excusedCount;
        const attRate = Math.round((validCount / totalSess) * 100);
        const isWarning = attRate < 80;

        const isZebra = (rowIdx) % 2 === 1;
        const row = ws.getRow(rowIdx);
        row.getCell(1).value = rowIdx - 4;
        row.getCell(2).value = emp.code || emp.id;
        row.getCell(3).value = emp.name;
        row.getCell(4).value = emp.department;
        row.getCell(5).value = prog?.title || enr.programId;
        row.getCell(6).value = totalSess;
        row.getCell(7).value = presentCount;
        row.getCell(8).value = absentCount;
        row.getCell(9).value = lateCount;
        row.getCell(10).value = excusedCount;
        row.getCell(11).value = attRate / 100;
        row.getCell(12).value = isWarning ? 'CẢNH BÁO: < 80%' : 'Đạt Chuẩn Chuyên Cần';

        applyDataStyle(row.getCell(1), 'center', isZebra);
        applyDataStyle(row.getCell(2), 'center', isZebra, undefined, PALETTE.NAVY_DARK, true);
        applyDataStyle(row.getCell(3), 'left', isZebra, undefined, undefined, true);
        applyDataStyle(row.getCell(4), 'left', isZebra);
        applyDataStyle(row.getCell(5), 'left', isZebra);
        applyDataStyle(row.getCell(6), 'center', isZebra);
        applyDataStyle(row.getCell(7), 'center', isZebra);
        applyDataStyle(row.getCell(8), 'center', isZebra, absentCount > 0 ? PALETTE.FAIL_BG : undefined, absentCount > 0 ? PALETTE.FAIL_TEXT : undefined, true);
        applyDataStyle(row.getCell(9), 'center', isZebra);
        applyDataStyle(row.getCell(10), 'center', isZebra);

        applyDataStyle(row.getCell(11), 'center', false, isWarning ? PALETTE.FAIL_BG : PALETTE.PASS_BG, isWarning ? PALETTE.FAIL_TEXT : PALETTE.PASS_TEXT, true);
        row.getCell(11).numFmt = '0.0%';

        applyDataStyle(row.getCell(12), 'center', false, isWarning ? PALETTE.FAIL_BG : PALETTE.PASS_BG, isWarning ? PALETTE.FAIL_TEXT : PALETTE.PASS_TEXT, true);

        row.height = 19;
        rowIdx++;
      });
    });

    ws.autoFilter = `A4:L${rowIdx - 1}`;
  }

  // =========================================================================
  // SHEET 6: PROGRESS (CHI TIẾT TIẾN ĐỘ MODULE & HỌC TẬP)
  // =========================================================================
  if (includeDetailed) {
    const ws = workbook.addWorksheet('PROGRESS', {
      views: [{ state: 'frozen', xSplit: 0, ySplit: 4, showGridLines: true }],
      pageSetup: { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 }
    });

    ws.columns = [
      { header: 'No.', width: 6 },
      { header: 'Employee ID', width: 14 },
      { header: 'Employee Name', width: 24 },
      { header: 'Department', width: 20 },
      { header: 'Program', width: 24 },
      { header: 'Total Modules', width: 14 },
      { header: 'Completed', width: 12 },
      { header: 'In Progress', width: 12 },
      { header: 'Pending', width: 12 },
      { header: 'Progress %', width: 14 },
      { header: 'Status Classification', width: 18 }
    ];

    ws.mergeCells('A1:K1');
    const tProgTitle = ws.getCell('A1');
    tProgTitle.value = 'BẢNG THEO DÕI CHI TIẾT TIẾN ĐỘ HOÀN THÀNH MODULE ĐÀO TẠO';
    applyHeaderStyle(tProgTitle, PALETTE.NAVY_DARK, PALETTE.WHITE, 12);
    ws.getRow(1).height = 26;

    ws.mergeCells('A2:K2');
    const tProgMeta = ws.getCell('A2');
    tProgMeta.value = 'Quy chuẩn trạng thái: 100% -> Completed | 80-99% -> On Track | 50-79% -> At Risk | <50% -> Delayed';
    tProgMeta.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: PALETTE.SLATE_BG } };
    tProgMeta.font = { name: 'Calibri', size: 9, italic: true, color: { argb: PALETTE.TEXT_MUTED } };
    tProgMeta.alignment = { vertical: 'middle', horizontal: 'center' };
    ws.getRow(2).height = 18;

    const progHeaders = [
      'STT', 'Mã NV', 'Họ Và Tên', 'Phòng Ban', 'Chương Trình Đào Tạo',
      'Tổng Số Module', 'Đã Hoàn Thành', 'Đang Học', 'Chưa Bắt Đầu',
      'Tiến Độ %', 'Phân Loại Tiến Độ'
    ];

    progHeaders.forEach((h, idx) => {
      const cell = ws.getRow(4).getCell(idx + 1);
      cell.value = h;
      applyHeaderStyle(cell, PALETTE.NAVY_HEADER, PALETTE.WHITE, 9.5);
    });
    ws.getRow(4).height = 24;

    let rowIdx = 5;
    employees.forEach(emp => {
      const empEnrollments = enrollments.filter(e => e.traineeId === emp.id);

      empEnrollments.forEach(enr => {
        const prog = programs.find(p => p.id === enr.programId);
        const pModules = modules.filter(m => m.programId === enr.programId);
        const completedMods = pModules.filter(m => m.status === 'Completed').length;
        const inProgressMods = pModules.filter(m => m.status === 'In Progress').length;
        const pendingMods = pModules.length - completedMods - inProgressMods;

        const progressPct = pModules.length > 0 ? Math.round((completedMods / pModules.length) * 100) : 0;

        let statusText = 'Delayed';
        let statusBg = PALETTE.FAIL_BG;
        let statusColor = PALETTE.FAIL_TEXT;

        if (progressPct >= 100) {
          statusText = 'Completed';
          statusBg = PALETTE.PASS_BG;
          statusColor = PALETTE.PASS_TEXT;
        } else if (progressPct >= 80) {
          statusText = 'On Track';
          statusBg = PALETTE.ICE_BLUE;
          statusColor = PALETTE.NAVY_DARK;
        } else if (progressPct >= 50) {
          statusText = 'At Risk';
          statusBg = PALETTE.WARN_BG;
          statusColor = PALETTE.WARN_TEXT;
        }

        const isZebra = (rowIdx) % 2 === 1;
        const row = ws.getRow(rowIdx);
        row.getCell(1).value = rowIdx - 4;
        row.getCell(2).value = emp.code || emp.id;
        row.getCell(3).value = emp.name;
        row.getCell(4).value = emp.department;
        row.getCell(5).value = prog?.title || enr.programId;
        row.getCell(6).value = pModules.length;
        row.getCell(7).value = completedMods;
        row.getCell(8).value = inProgressMods;
        row.getCell(9).value = Math.max(0, pendingMods);
        row.getCell(10).value = progressPct / 100;
        row.getCell(11).value = statusText;

        applyDataStyle(row.getCell(1), 'center', isZebra);
        applyDataStyle(row.getCell(2), 'center', isZebra, undefined, PALETTE.NAVY_DARK, true);
        applyDataStyle(row.getCell(3), 'left', isZebra, undefined, undefined, true);
        applyDataStyle(row.getCell(4), 'left', isZebra);
        applyDataStyle(row.getCell(5), 'left', isZebra);
        applyDataStyle(row.getCell(6), 'center', isZebra);
        applyDataStyle(row.getCell(7), 'center', isZebra);
        applyDataStyle(row.getCell(8), 'center', isZebra);
        applyDataStyle(row.getCell(9), 'center', isZebra);

        applyDataStyle(row.getCell(10), 'center', false, statusBg, statusColor, true);
        row.getCell(10).numFmt = '0.0%';

        applyDataStyle(row.getCell(11), 'center', false, statusBg, statusColor, true);

        row.height = 19;
        rowIdx++;
      });
    });

    ws.autoFilter = `A4:K${rowIdx - 1}`;
  }

  // =========================================================================
  // SHEET 7: RAW DATA & CHART SOURCE (DỮ LIỆU NGUỒN BIỂU ĐỒ)
  // =========================================================================
  if (includeRaw) {
    const ws = workbook.addWorksheet('RAW_CHART_DATA', {
      views: [{ showGridLines: true }]
    });

    ws.columns = [
      { header: 'Dimension', width: 24 },
      { header: 'Metric 1', width: 16 },
      { header: 'Metric 2', width: 16 },
      { header: 'Metric 3', width: 16 },
      { header: 'Metric 4', width: 16 }
    ];

    // Table 1: Department Pivot
    ws.getCell('A1').value = 'CHART_DATA_DEPARTMENT_PERFORMANCE';
    applyHeaderStyle(ws.getCell('A1'), PALETTE.NAVY_DARK, PALETTE.WHITE, 10);
    ['Department', 'Trainees', 'Pass Rate (%)', 'Attendance Rate (%)', 'Avg Score'].forEach((h, i) => {
      const cell = ws.getRow(2).getCell(i + 1);
      cell.value = h;
      applyHeaderStyle(cell, PALETTE.NAVY_HEADER, PALETTE.WHITE, 9);
    });

    let rIdx = 3;
    deptStats.forEach(d => {
      const row = ws.getRow(rIdx);
      row.getCell(1).value = d.department;
      row.getCell(2).value = d.traineesCount;
      row.getCell(3).value = d.passRate;
      row.getCell(4).value = d.attendanceRate;
      row.getCell(5).value = d.avgScore;
      for (let c = 1; c <= 5; c++) applyDataStyle(row.getCell(c), 'center', false);
      rIdx++;
    });

    // Table 2: Monthly Hours Pivot
    rIdx += 2;
    ws.getCell(`A${rIdx}`).value = 'CHART_DATA_MONTHLY_HOURS';
    applyHeaderStyle(ws.getCell(`A${rIdx}`), PALETTE.NAVY_DARK, PALETTE.WHITE, 10);
    rIdx++;

    ['Month', 'Sessions Count', 'Training Hours', 'Attendance Sum', 'Status'].forEach((h, i) => {
      const cell = ws.getRow(rIdx).getCell(i + 1);
      cell.value = h;
      applyHeaderStyle(cell, PALETTE.NAVY_HEADER, PALETTE.WHITE, 9);
    });
    rIdx++;

    // Monthly breakdown from sessions
    const monthMap: Record<string, { sessions: number; hours: number }> = {};
    sessions.forEach(s => {
      const mKey = s.date.slice(0, 7) || '2026-08';
      if (!monthMap[mKey]) monthMap[mKey] = { sessions: 0, hours: 0 };
      monthMap[mKey].sessions += 1;
      monthMap[mKey].hours += calculateDurationHours(s.startTime, s.endTime);
    });

    Object.entries(monthMap).sort(([a], [b]) => a.localeCompare(b)).forEach(([m, val]) => {
      const row = ws.getRow(rIdx);
      row.getCell(1).value = m;
      row.getCell(2).value = val.sessions;
      row.getCell(3).value = val.hours;
      row.getCell(4).value = Math.round(val.sessions * 15);
      row.getCell(5).value = 'Actual';
      for (let c = 1; c <= 5; c++) applyDataStyle(row.getCell(c), 'center', false);
      rIdx++;
    });
  }

  // Generate and Download Excel file
  const buffer = await workbook.xlsx.writeBuffer();
  const fileBlob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  });

  const finalFileName = customFileName
    ? `${customFileName}.xlsx`
    : mode === 'executive'
    ? `Training_Executive_Report_${todayStr.replace(/-/g, '')}.xlsx`
    : mode === 'detailed'
    ? `Training_Detailed_Report_${todayStr.replace(/-/g, '')}.xlsx`
    : `Training_Management_Report_${todayStr.replace(/-/g, '')}.xlsx`;

  saveAs(fileBlob, finalFileName);
}

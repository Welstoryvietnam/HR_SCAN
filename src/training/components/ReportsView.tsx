import React, { useState, useMemo } from 'react';
import {
  FileBarChart,
  Download,
  Printer,
  FileSpreadsheet,
  Calendar,
  Building,
  GraduationCap,
  Users,
  Award,
  CheckCircle2,
  Clock,
  Search,
  Filter,
  Layers,
  Sparkles,
  TrendingUp,
  AlertTriangle,
  FileText
} from 'lucide-react';
import { useTraining } from '../context/TrainingContext';
import {
  calculateDurationHours,
  getProgramProgress,
  getGradeClassification
} from '../utils/calculations';
import { ExportExcelModal } from './ExportExcelModal';
import { generateVisualManagementExcelReport } from '../utils/excelReportGenerator';

type ReportType =
  | 'programs'
  | 'progress'
  | 'trainees'
  | 'attendance'
  | 'results'
  | 'hours'
  | 'departments'
  | 'monthly'
  | 'annual';

export const ReportsView: React.FC = () => {
  const context = useTraining();
  const { programs, modules, sessions, employees, trainers, enrollments, attendance, results, currentUser } = context;

  const [activeReport, setActiveReport] = useState<ReportType>('programs');
  const [isExportModalOpen, setIsExportModalOpen] = useState<boolean>(false);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectedDeptFilter, setSelectedDeptFilter] = useState<string>('ALL');

  const departments = Array.from(new Set(employees.map(e => e.department).filter(Boolean)));

  const handlePrint = () => {
    window.print();
  };

  const handleDirectQuickExcel = async () => {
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
      'full',
      { department: selectedDeptFilter }
    );
  };

  const reportTabs: { id: ReportType; label: string; icon: any; desc: string }[] = [
    { id: 'programs', label: '1. Chương Trình Đào Tạo', icon: GraduationCap, desc: 'Tổng hợp tiến độ, phân bổ ngân sách, giảng viên và kết quả nghiệm thu' },
    { id: 'progress', label: '2. Tiến Độ Đào Tạo (Modules)', icon: Clock, desc: 'Theo dõi chi tiết số module đã hoàn thành, đang học và cảnh báo trễ hạn' },
    { id: 'trainees', label: '3. Danh Sách Học Viên', icon: Users, desc: 'Tổng kết thời lượng học, điểm trung bình và trạng thái năng lực của từng nhân sự' },
    { id: 'attendance', label: '4. Điểm Danh & Chuyên Cần', icon: CheckCircle2, desc: 'Thống kê có mặt, đi muộn, có phép, vắng không phép và cảnh báo dưới 80%' },
    { id: 'results', label: '5. Kết Quả & Điểm Số (4 TP)', icon: Award, desc: 'Bảng điểm 4 thành phần (Pre, Post, Bài tập, Thực hành) & mức độ tăng trưởng' },
    { id: 'hours', label: '6. Thời Lượng Đào Tạo (Hours)', icon: Clock, desc: 'Tổng hợp số giờ đào tạo thực tế tích lũy theo từng buổi học và module' },
    { id: 'departments', label: '7. Báo Cáo Phòng Ban', icon: Building, desc: 'So sánh chỉ số năng lực, tỷ lệ đạt và chuyên cần giữa các khối phòng ban' },
    { id: 'monthly', label: '8. Báo Cáo Tháng (Monthly)', icon: Calendar, desc: 'Phân tích số lượng lớp học, thời lượng và xu hướng đào tạo theo từng tháng' },
    { id: 'annual', label: '9. Báo Cáo Năm (Annual Summary)', icon: FileBarChart, desc: 'Báo cáo tổng kết chiến lược đào tạo năm phục vụ Ban Giám Đốc' }
  ];

  // Global KPIs for preview header
  const totalHours = useMemo(() => {
    const sessHours = sessions.reduce((sum, s) => sum + calculateDurationHours(s.startTime, s.endTime), 0);
    const modHours = modules.reduce((sum, m) => sum + (m.durationHours || 0), 0);
    return sessHours > 0 ? sessHours : modHours;
  }, [sessions, modules]);

  const avgAttendance = useMemo(() => {
    const valid = attendance.filter(a => a.status === 'Present' || a.status === 'Late' || a.status === 'Excused');
    return attendance.length > 0 ? Math.round((valid.length / attendance.length) * 100) : 0;
  }, [attendance]);

  const overallPassRate = useMemo(() => {
    const passed = results.filter(r => r.status === 'Pass' || (r.finalScore || 0) >= (r.passingScore || 70));
    return results.length > 0 ? Math.round((passed.length / results.length) * 100) : 0;
  }, [results]);

  return (
    <div id="reports-view-container" className="space-y-6">
      {/* Top Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-3xl border border-slate-200/90 shadow-2xs">
        <div className="flex items-center space-x-3.5">
          <div className="w-12 h-12 rounded-2xl bg-blue-600 text-white flex items-center justify-center font-bold text-lg shadow-sm shadow-blue-500/20 shrink-0">
            <FileBarChart className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h2 className="text-lg font-bold text-slate-900">Trung Tâm Báo Cáo Quản Trị Đào Tạo Doanh Nghiệp</h2>
              <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 text-xs font-bold">
                Executive Reports
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Hệ thống 9 biểu mẫu báo cáo quản trị toàn diện - Chuẩn hóa xuất Excel Visual Multi-Sheet cho Ban Giám Đốc
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2.5 shrink-0">
          <button
            onClick={handlePrint}
            className="flex items-center space-x-1.5 px-3.5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors cursor-pointer"
          >
            <Printer className="h-4 w-4" />
            <span>In / PDF</span>
          </button>

          <button
            onClick={() => setIsExportModalOpen(true)}
            className="flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md shadow-emerald-600/20 transition-all cursor-pointer"
          >
            <FileSpreadsheet className="h-4 w-4" />
            <span>Xuất Excel Quản Trị</span>
          </button>
        </div>
      </div>

      {/* KPI Highlight Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs flex items-center space-x-3">
          <div className="p-2.5 rounded-xl bg-blue-50 text-blue-600">
            <GraduationCap className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-bold text-slate-500">Chương Trình Đào Tạo</p>
            <p className="text-lg font-extrabold text-slate-900">{programs.length} <span className="text-xs font-normal text-slate-400">khóa học</span></p>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs flex items-center space-x-3">
          <div className="p-2.5 rounded-xl bg-indigo-50 text-indigo-600">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-bold text-slate-500">Tổng Số Học Viên</p>
            <p className="text-lg font-extrabold text-slate-900">{employees.length} <span className="text-xs font-normal text-slate-400">nhân sự</span></p>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs flex items-center space-x-3">
          <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-600">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-bold text-slate-500">Tổng Giờ Đào Tạo</p>
            <p className="text-lg font-extrabold text-emerald-600">{totalHours} <span className="text-xs font-normal text-slate-400">giờ</span></p>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs flex items-center space-x-3">
          <div className="p-2.5 rounded-xl bg-amber-50 text-amber-600">
            <Award className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-bold text-slate-500">Tỷ Lệ Đạt Chuẩn</p>
            <p className="text-lg font-extrabold text-amber-600">{overallPassRate}% <span className="text-xs font-normal text-slate-400">pass</span></p>
          </div>
        </div>
      </div>

      {/* 9 Report Navigation Pills */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
        {reportTabs.map(tab => {
          const Icon = tab.icon;
          const isActive = activeReport === tab.id;

          return (
            <button
              key={tab.id}
              onClick={() => setActiveReport(tab.id)}
              className={`p-3.5 rounded-2xl border text-left flex items-start space-x-3 transition-all cursor-pointer ${
                isActive
                  ? 'bg-blue-600 text-white border-blue-600 shadow-md shadow-blue-600/20 ring-2 ring-blue-600/20'
                  : 'bg-white text-slate-700 border-slate-200/90 hover:border-blue-300 hover:bg-slate-50/70'
              }`}
            >
              <div
                className={`p-2 rounded-xl shrink-0 ${
                  isActive ? 'bg-white/20 text-white' : 'bg-blue-50 text-blue-600'
                }`}
              >
                <Icon className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <span className="text-xs font-bold block truncate">{tab.label}</span>
                <span className={`text-[11px] mt-0.5 line-clamp-1 ${isActive ? 'text-blue-100' : 'text-slate-400'}`}>
                  {tab.desc}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Report Preview Card */}
      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-2xs p-6 space-y-6">
        {/* Preview Sub-Toolbar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <h3 className="font-bold text-slate-900 text-base uppercase tracking-tight flex items-center space-x-2">
              <span>{reportTabs.find(t => t.id === activeReport)?.label}</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Dữ liệu hiển thị trực tiếp từ cơ sở dữ liệu thời gian thực • Xuất file Excel sẽ bao gồm định dạng Visual Management
            </p>
          </div>

          <div className="flex items-center space-x-2.5">
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Tìm kiếm trong bảng..."
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-blue-500 w-48"
              />
            </div>

            <button
              onClick={() => setIsExportModalOpen(true)}
              className="flex items-center space-x-1.5 px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold rounded-xl border border-blue-200 transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Tải Excel Báo Cáo Này</span>
            </button>
          </div>
        </div>

        {/* Dynamic Table Previews */}
        <div className="overflow-x-auto">
          {/* TAB 1: PROGRAMS */}
          {activeReport === 'programs' && (
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 uppercase font-bold border-b border-slate-200">
                <tr>
                  <th className="p-3">Mã CT</th>
                  <th className="p-3">Tên Chương Trình</th>
                  <th className="p-3">Phòng Ban</th>
                  <th className="p-3">Giảng Viên</th>
                  <th className="p-3 text-center">Module</th>
                  <th className="p-3 text-center">Học Viên</th>
                  <th className="p-3 text-center">Tiến Độ</th>
                  <th className="p-3 text-center">Trạng Thái</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {programs.filter(p => p.title.toLowerCase().includes(searchTerm.toLowerCase()) || p.code.toLowerCase().includes(searchTerm.toLowerCase())).map(p => {
                  const pModules = modules.filter(m => m.programId === p.id);
                  const pEnr = enrollments.filter(e => e.programId === p.id);
                  const prog = getProgramProgress(p.id, modules);
                  const trn = trainers.find(t => t.id === p.leadTrainerId);

                  return (
                    <tr key={p.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="p-3 font-bold text-blue-700">{p.code}</td>
                      <td className="p-3 font-bold text-slate-900">{p.title}</td>
                      <td className="p-3 text-slate-600">{p.department}</td>
                      <td className="p-3 text-slate-700 font-medium">{trn?.name || 'Giảng viên'}</td>
                      <td className="p-3 text-center font-bold text-slate-700">{pModules.length}</td>
                      <td className="p-3 text-center font-bold text-slate-700">{pEnr.length}</td>
                      <td className="p-3 text-center">
                        <span className={`px-2 py-0.5 rounded-full font-bold text-[11px] ${
                          prog >= 100 ? 'bg-emerald-100 text-emerald-800' : prog >= 50 ? 'bg-blue-100 text-blue-800' : 'bg-amber-100 text-amber-800'
                        }`}>
                          {prog}%
                        </span>
                      </td>
                      <td className="p-3 text-center">
                        <span className="px-2.5 py-0.5 rounded-full font-bold text-[10px] bg-slate-100 text-slate-700 border border-slate-200">
                          {p.status}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}

          {/* TAB 2: PROGRESS */}
          {activeReport === 'progress' && (
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 uppercase font-bold border-b border-slate-200">
                <tr>
                  <th className="p-3">Mã NV</th>
                  <th className="p-3">Học Viên</th>
                  <th className="p-3">Phòng Ban</th>
                  <th className="p-3">Chương Trình</th>
                  <th className="p-3 text-center">Tổng Module</th>
                  <th className="p-3 text-center">Đã Hoàn Thành</th>
                  <th className="p-3 text-center">Tiến Độ %</th>
                  <th className="p-3 text-center">Phân Loại</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {enrollments.slice(0, 15).map(enr => {
                  const emp = employees.find(e => e.id === enr.traineeId);
                  const prog = programs.find(p => p.id === enr.programId);
                  const pMods = modules.filter(m => m.programId === enr.programId);
                  const compMods = pMods.filter(m => m.status === 'Completed').length;
                  const pct = pMods.length > 0 ? Math.round((compMods / pMods.length) * 100) : 0;

                  return (
                    <tr key={enr.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="p-3 font-bold text-blue-700">{emp?.code || enr.traineeId}</td>
                      <td className="p-3 font-bold text-slate-900">{emp?.name || 'Học viên'}</td>
                      <td className="p-3 text-slate-600">{emp?.department}</td>
                      <td className="p-3 text-slate-700">{prog?.title}</td>
                      <td className="p-3 text-center">{pMods.length}</td>
                      <td className="p-3 text-center font-bold text-emerald-600">{compMods}</td>
                      <td className="p-3 text-center font-bold text-blue-700">{pct}%</td>
                      <td className="p-3 text-center">
                        <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${
                          pct >= 100 ? 'bg-emerald-100 text-emerald-800' : pct >= 80 ? 'bg-blue-100 text-blue-800' : 'bg-amber-100 text-amber-800'
                        }`}>
                          {pct >= 100 ? 'Completed' : pct >= 80 ? 'On Track' : 'At Risk'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}

          {/* TAB 3: TRAINEES */}
          {activeReport === 'trainees' && (
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 uppercase font-bold border-b border-slate-200">
                <tr>
                  <th className="p-3">Mã NV</th>
                  <th className="p-3">Họ Và Tên</th>
                  <th className="p-3">Phòng Ban</th>
                  <th className="p-3">Chức Vụ</th>
                  <th className="p-3 text-center">CT Tham Gia</th>
                  <th className="p-3 text-center">Chuyên Cần %</th>
                  <th className="p-3 text-center">Điểm TB</th>
                  <th className="p-3 text-center">Trạng Thái</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {employees.map(emp => {
                  const empRes = results.filter(r => r.traineeId === emp.id);
                  const empAtt = attendance.filter(a => a.traineeId === emp.id);
                  const empEnr = enrollments.filter(e => e.traineeId === emp.id);

                  const validAtt = empAtt.filter(a => a.status === 'Present' || a.status === 'Late' || a.status === 'Excused');
                  const attRate = empAtt.length > 0 ? Math.round((validAtt.length / empAtt.length) * 100) : 100;
                  const avgSc = empRes.length > 0 ? Math.round(empRes.reduce((s, r) => s + (r.finalScore || 0), 0) / empRes.length * 10) / 10 : 0;

                  return (
                    <tr key={emp.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="p-3 font-bold text-blue-700">{emp.code || emp.id}</td>
                      <td className="p-3 font-bold text-slate-900">{emp.name}</td>
                      <td className="p-3 text-slate-600">{emp.department}</td>
                      <td className="p-3 text-slate-500">{emp.position || 'Chuyên viên'}</td>
                      <td className="p-3 text-center font-bold">{empEnr.length}</td>
                      <td className="p-3 text-center font-bold text-emerald-600">{attRate}%</td>
                      <td className="p-3 text-center font-bold text-blue-700">{avgSc > 0 ? `${avgSc}đ` : '-'}</td>
                      <td className="p-3 text-center">
                        <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${
                          avgSc >= 70 ? 'bg-emerald-100 text-emerald-800' : avgSc > 0 ? 'bg-rose-100 text-rose-800' : 'bg-slate-100 text-slate-600'
                        }`}>
                          {avgSc >= 70 ? 'Đạt Chuẩn' : avgSc > 0 ? 'Cần Hỗ Trợ' : 'Đang Học'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}

          {/* TAB 4: ATTENDANCE */}
          {activeReport === 'attendance' && (
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 uppercase font-bold border-b border-slate-200">
                <tr>
                  <th className="p-3">Học Viên</th>
                  <th className="p-3">Phòng Ban</th>
                  <th className="p-3">Chương Trình</th>
                  <th className="p-3 text-center">Tổng Buổi</th>
                  <th className="p-3 text-center">Có Mặt</th>
                  <th className="p-3 text-center">Vắng K.Phép</th>
                  <th className="p-3 text-center">Tỷ Lệ %</th>
                  <th className="p-3 text-center">Cảnh Báo</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {enrollments.slice(0, 15).map(enr => {
                  const emp = employees.find(e => e.id === enr.traineeId);
                  const prog = programs.find(p => p.id === enr.programId);
                  const progSessions = sessions.filter(s => s.programId === enr.programId);
                  const progAtt = attendance.filter(a => a.programId === enr.programId && a.traineeId === enr.traineeId);

                  const presentCount = progAtt.filter(a => a.status === 'Present').length;
                  const absentCount = progAtt.filter(a => a.status === 'Absent').length;
                  const total = progSessions.length || 1;
                  const rate = Math.round((presentCount / total) * 100);

                  return (
                    <tr key={enr.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="p-3 font-bold text-slate-900">{emp?.name || 'Học viên'}</td>
                      <td className="p-3 text-slate-600">{emp?.department}</td>
                      <td className="p-3 text-slate-700">{prog?.title}</td>
                      <td className="p-3 text-center">{total}</td>
                      <td className="p-3 text-center font-bold text-emerald-600">{presentCount}</td>
                      <td className="p-3 text-center font-bold text-rose-600">{absentCount}</td>
                      <td className="p-3 text-center font-bold text-blue-700">{rate}%</td>
                      <td className="p-3 text-center">
                        <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${
                          rate >= 80 ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                        }`}>
                          {rate >= 80 ? 'Đạt' : 'Cảnh báo < 80%'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}

          {/* TAB 5: RESULTS */}
          {activeReport === 'results' && (
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 uppercase font-bold border-b border-slate-200">
                <tr>
                  <th className="p-3">Học Viên</th>
                  <th className="p-3">Chương Trình</th>
                  <th className="p-3 text-center">Pre</th>
                  <th className="p-3 text-center">Post</th>
                  <th className="p-3 text-center">Bài Tập</th>
                  <th className="p-3 text-center">Thực Hành</th>
                  <th className="p-3 text-center font-bold text-blue-700">Điểm Tổng</th>
                  <th className="p-3 text-center">Kết Quả</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {results.map(r => {
                  const emp = employees.find(e => e.id === r.traineeId);
                  const prog = programs.find(p => p.id === r.programId);
                  const isPass = r.status === 'Pass' || (r.finalScore || 0) >= (r.passingScore || 70);

                  return (
                    <tr key={r.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="p-3 font-bold text-slate-900">{emp?.name || r.traineeId}</td>
                      <td className="p-3 text-slate-700">{prog?.title || r.programId}</td>
                      <td className="p-3 text-center">{r.preTestScore}</td>
                      <td className="p-3 text-center">{r.postTestScore}</td>
                      <td className="p-3 text-center">{r.assignmentScore}</td>
                      <td className="p-3 text-center">{r.practicalScore}</td>
                      <td className="p-3 text-center font-bold text-blue-700">{r.finalScore}</td>
                      <td className="p-3 text-center">
                        <span className={`px-2.5 py-0.5 rounded-full font-bold text-[10px] ${
                          isPass ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                        }`}>
                          {isPass ? 'PASS' : 'FAIL'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}

          {/* TAB 6: HOURS */}
          {activeReport === 'hours' && (
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 uppercase font-bold border-b border-slate-200">
                <tr>
                  <th className="p-3">Buổi Học / Session</th>
                  <th className="p-3">Chương Trình</th>
                  <th className="p-3">Ngày Diễn Ra</th>
                  <th className="p-3">Khung Giờ</th>
                  <th className="p-3 text-center">Thời Lượng</th>
                  <th className="p-3">Địa Điểm</th>
                  <th className="p-3 text-center">Trạng Thái</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sessions.map(s => {
                  const prog = programs.find(p => p.id === s.programId);
                  const dur = calculateDurationHours(s.startTime, s.endTime);

                  return (
                    <tr key={s.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="p-3 font-bold text-slate-900">{s.title || 'Buổi đào tạo'}</td>
                      <td className="p-3 text-slate-700">{prog?.title}</td>
                      <td className="p-3 text-slate-600">{s.date}</td>
                      <td className="p-3 text-slate-600">{s.startTime} - {s.endTime}</td>
                      <td className="p-3 text-center font-bold text-emerald-600">{dur} giờ</td>
                      <td className="p-3 text-slate-500">{s.location || 'Online'}</td>
                      <td className="p-3 text-center">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700">
                          {s.status}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}

          {/* TAB 7: DEPARTMENTS */}
          {activeReport === 'departments' && (
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 uppercase font-bold border-b border-slate-200">
                <tr>
                  <th className="p-3">Khối Phòng Ban</th>
                  <th className="p-3 text-center">Số Học Viên</th>
                  <th className="p-3 text-center">Tỷ Lệ Chuyên Cần</th>
                  <th className="p-3 text-center">Điểm Trung Bình</th>
                  <th className="p-3 text-center">Tỷ Lệ Đạt (Pass)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {departments.map(dept => {
                  const deptEmps = employees.filter(e => e.department === dept);
                  const deptEmpIds = new Set(deptEmps.map(e => e.id));
                  const deptRes = results.filter(r => deptEmpIds.has(r.traineeId));
                  const deptAtt = attendance.filter(a => deptEmpIds.has(a.traineeId));

                  const validAtt = deptAtt.filter(a => a.status === 'Present' || a.status === 'Late' || a.status === 'Excused');
                  const attRate = deptAtt.length > 0 ? Math.round((validAtt.length / deptAtt.length) * 100) : 0;

                  const passed = deptRes.filter(r => r.status === 'Pass' || (r.finalScore || 0) >= (r.passingScore || 70));
                  const passRate = deptRes.length > 0 ? Math.round((passed.length / deptRes.length) * 100) : 0;
                  const avg = deptRes.length > 0 ? Math.round(deptRes.reduce((s, r) => s + (r.finalScore || 0), 0) / deptRes.length * 10) / 10 : 0;

                  return (
                    <tr key={dept} className="hover:bg-slate-50/70 transition-colors">
                      <td className="p-3 font-bold text-slate-900">{dept}</td>
                      <td className="p-3 text-center font-bold">{deptEmps.length}</td>
                      <td className="p-3 text-center font-bold text-emerald-600">{attRate}%</td>
                      <td className="p-3 text-center font-bold text-blue-700">{avg}đ</td>
                      <td className="p-3 text-center font-bold text-indigo-700">{passRate}%</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}

          {/* TAB 8 & 9: MONTHLY & ANNUAL SUMMARY */}
          {(activeReport === 'monthly' || activeReport === 'annual') && (
            <div className="p-6 bg-slate-50/70 rounded-2xl border border-slate-200/80 text-center space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-blue-100 text-blue-700 flex items-center justify-center mx-auto shadow-xs">
                <Sparkles className="w-7 h-7" />
              </div>
              <div className="max-w-md mx-auto">
                <h4 className="font-bold text-slate-900 text-sm">
                  {activeReport === 'monthly' ? 'Báo Cáo Tiến Độ & Chi Phí Theo Tháng' : 'Báo Cáo Tổng Kết Quản Trị Năm (Board Presentation)'}
                </h4>
                <p className="text-xs text-slate-500 mt-1">
                  Báo cáo này được tự động định dạng và kết xuất thành Workbook Excel chuyên nghiệp với đầy đủ KPI Cards, Biểu đồ và Insights.
                </p>
              </div>
              <button
                onClick={() => setIsExportModalOpen(true)}
                className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-600/20 transition-all cursor-pointer inline-flex items-center space-x-2"
              >
                <FileSpreadsheet className="w-4 h-4" />
                <span>Mở Cửa Sổ Xuất File Excel Quản Trị</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Export Excel Management Modal */}
      <ExportExcelModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        initialFilters={{
          department: selectedDeptFilter
        }}
      />
    </div>
  );
};

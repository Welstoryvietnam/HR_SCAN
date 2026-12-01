import React, { useState } from 'react';
import {
  CheckSquare,
  Search,
  Filter,
  Users,
  Calendar,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
  FileSpreadsheet,
  AlertTriangle,
  UserCheck
} from 'lucide-react';
import { useTraining } from '../context/TrainingContext';
import { AttendanceStatus } from '../types';
import { exportToExcel } from '../utils/calculations';
import { ROLE_CONFIGS } from '../utils/rbac';

interface AttendanceViewProps {
  initialSessionId?: string | null;
}

export const AttendanceView: React.FC<AttendanceViewProps> = ({ initialSessionId }) => {
  const { programs, modules, sessions, employees, enrollments, attendance, updateAttendanceRecord, batchUpdateAttendance, currentUser } = useTraining();
  const roleConfig = ROLE_CONFIGS[currentUser.role] || ROLE_CONFIGS.admin;

  const [selectedSessionId, setSelectedSessionId] = useState<string>(initialSessionId || (sessions[0]?.id || ''));
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  const currentSession = sessions.find(s => s.id === selectedSessionId);
  const currentProgram = programs.find(p => p.id === currentSession?.programId);
  const currentModule = modules.find(m => m.id === currentSession?.moduleId);

  // Trainees enrolled in this session's program
  const enrolledTrainees = currentSession
    ? enrollments
        .filter(e => e.programId === currentSession.programId)
        .map(e => employees.find(emp => emp.id === e.traineeId))
        .filter(Boolean)
    : [];

  // Attendance records for current session
  const sessionAttendance = attendance.filter(a => a.sessionId === selectedSessionId);

  // Quick stats
  const totalCount = enrolledTrainees.length;
  const presentCount = sessionAttendance.filter(a => a.status === 'Present').length;
  const lateCount = sessionAttendance.filter(a => a.status === 'Late').length;
  const absentCount = sessionAttendance.filter(a => a.status === 'Absent').length;
  const excusedCount = sessionAttendance.filter(a => a.status === 'Excused').length;

  const attendanceRate = totalCount > 0 ? Math.round(((presentCount + lateCount + excusedCount) / totalCount) * 100) : 100;

  const handleMarkAllPresent = () => {
    if (!selectedSessionId) return;
    const map: Record<string, AttendanceStatus> = {};
    enrolledTrainees.forEach(t => {
      if (t) map[t.id] = 'Present';
    });
    batchUpdateAttendance(selectedSessionId, map);
  };

  const handleExportExcel = () => {
    if (!currentSession) return;
    const data = enrolledTrainees.map(t => {
      if (!t) return {};
      const record = sessionAttendance.find(a => a.traineeId === t.id);
      return {
        'Mã Nhân Viên': t.code,
        'Họ Và Tên': t.name,
        'Phòng Ban': t.department,
        'Chức Vụ': t.position,
        'Buổi Học': currentSession.title,
        'Ngày': currentSession.date,
        'Giờ': `${currentSession.startTime} - ${currentSession.endTime}`,
        'Trạng Thái Điểm Danh': record?.status || 'Present',
        'Ghi Chú': record?.notes || ''
      };
    });
    exportToExcel(data, `Diem_Danh_${currentSession.title.replace(/\s+/g, '_')}`, 'Attendance');
  };

  return (
    <div id="attendance-view-container" className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
        <div>
          <h2 className="text-xl font-bold text-slate-800">Điểm Danh & Theo Dõi Chuyên Cần</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Ghi nhận hiện diện, theo dõi tỷ lệ đi trễ, vắng có phép và cảnh báo học viên có nguy cơ không đạt do chuyên cần thấp
          </p>
        </div>

        <div className="flex items-center space-x-2.5">
          <button
            onClick={handleExportExcel}
            className="flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors"
          >
            <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
            <span>Xuất Bảng Điểm Danh</span>
          </button>

          {roleConfig.permissions.canMarkAttendance && (
            <button
              id="mark-all-present-btn"
              onClick={handleMarkAllPresent}
              className="flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-sm shadow-emerald-600/20 transition-all cursor-pointer"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>Điểm Danh Tất Cả Có Mặt</span>
            </button>
          )}
        </div>
      </div>

      {/* Session Selection & Summary Card */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
        <div>
          <label className="text-xs font-bold text-slate-700 block mb-1">Chọn Buổi Đào Tạo Cần Điểm Danh:</label>
          <select
            value={selectedSessionId}
            onChange={(e) => setSelectedSessionId(e.target.value)}
            className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
          >
            {sessions.map(s => {
              const prog = programs.find(p => p.id === s.programId);
              return (
                <option key={s.id} value={s.id}>
                  [{s.date}] {s.title} ({s.startTime} - {s.endTime}) — {prog?.title || s.programId}
                </option>
              );
            })}
          </select>
        </div>

        {currentSession && (
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-2">
            <div className="p-3 rounded-xl bg-blue-50 border border-blue-100 text-center">
              <span className="text-[10px] font-bold text-blue-700 block uppercase">Tổng học viên</span>
              <span className="text-xl font-bold text-blue-950">{totalCount}</span>
            </div>
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-100 text-center">
              <span className="text-[10px] font-bold text-emerald-700 block uppercase">Có mặt (Present)</span>
              <span className="text-xl font-bold text-emerald-950">{presentCount}</span>
            </div>
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-100 text-center">
              <span className="text-[10px] font-bold text-amber-700 block uppercase">Đi trễ (Late)</span>
              <span className="text-xl font-bold text-amber-950">{lateCount}</span>
            </div>
            <div className="p-3 rounded-xl bg-purple-50 border border-purple-100 text-center">
              <span className="text-[10px] font-bold text-purple-700 block uppercase">Có phép (Excused)</span>
              <span className="text-xl font-bold text-purple-950">{excusedCount}</span>
            </div>
            <div className="p-3 rounded-xl bg-red-50 border border-red-100 text-center">
              <span className="text-[10px] font-bold text-red-700 block uppercase">Vắng (Absent)</span>
              <span className="text-xl font-bold text-red-950">{absentCount}</span>
            </div>
          </div>
        )}
      </div>

      {/* Trainee Attendance Matrix Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="relative flex-1 w-full">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Tìm theo tên học viên, mã nhân viên..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700"
          >
            <option value="ALL">Tất cả trạng thái</option>
            <option value="Present">Có mặt</option>
            <option value="Late">Đi trễ</option>
            <option value="Excused">Có phép</option>
            <option value="Absent">Vắng mặt</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 uppercase font-semibold border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">Học Viên</th>
                <th className="py-3 px-4">Phòng Ban & Chức Vụ</th>
                <th className="py-3 px-4 text-center">Trạng Thái Điểm Danh</th>
                <th className="py-3 px-4">Ghi Chú</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {enrolledTrainees
                .filter(t => {
                  if (!t) return false;
                  const record = sessionAttendance.find(a => a.traineeId === t.id);
                  const currentStat = record?.status || 'Present';
                  const matchesSearch = t.name.toLowerCase().includes(searchTerm.toLowerCase()) || t.code.toLowerCase().includes(searchTerm.toLowerCase());
                  const matchesStatus = statusFilter === 'ALL' || currentStat === statusFilter;
                  return matchesSearch && matchesStatus;
                })
                .map((trainee) => {
                  if (!trainee) return null;
                  const record = sessionAttendance.find(a => a.traineeId === trainee.id);
                  const currentStatus: AttendanceStatus = record?.status || 'Present';

                  return (
                    <tr key={trainee.id} className="hover:bg-slate-50/80 transition-colors">
                      {/* Name */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center space-x-3">
                          <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-800 font-bold flex items-center justify-center text-xs">
                            {trainee.name.slice(0, 2).toUpperCase()}
                          </div>
                          <div>
                            <span className="font-bold text-slate-800 block">{trainee.name}</span>
                            <span className="text-[10px] text-slate-400">{trainee.code} • {trainee.email}</span>
                          </div>
                        </div>
                      </td>

                      {/* Dept */}
                      <td className="py-3.5 px-4 text-slate-600">
                        <span className="font-medium">{trainee.department}</span>
                        <span className="block text-[10px] text-slate-400">{trainee.position}</span>
                      </td>

                      {/* Status Toggle Buttons */}
                      <td className="py-3.5 px-4 text-center">
                        <div className="inline-flex items-center p-1 bg-slate-100 rounded-xl space-x-1">
                          <button
                            onClick={() => record && updateAttendanceRecord(record.id, 'Present')}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all ${
                              currentStatus === 'Present'
                                ? 'bg-emerald-600 text-white shadow-2xs'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            Có mặt
                          </button>
                          <button
                            onClick={() => record && updateAttendanceRecord(record.id, 'Late')}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all ${
                              currentStatus === 'Late'
                                ? 'bg-amber-500 text-white shadow-2xs'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            Trễ
                          </button>
                          <button
                            onClick={() => record && updateAttendanceRecord(record.id, 'Excused')}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all ${
                              currentStatus === 'Excused'
                                ? 'bg-purple-600 text-white shadow-2xs'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            Có phép
                          </button>
                          <button
                            onClick={() => record && updateAttendanceRecord(record.id, 'Absent')}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all ${
                              currentStatus === 'Absent'
                                ? 'bg-red-600 text-white shadow-2xs'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            Vắng
                          </button>
                        </div>
                      </td>

                      {/* Notes Input */}
                      <td className="py-3.5 px-4">
                        <input
                          type="text"
                          placeholder="Thêm lý do vắng / ghi chú..."
                          value={record?.notes || ''}
                          onChange={(e) => record && updateAttendanceRecord(record.id, currentStatus, e.target.value)}
                          className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                        />
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

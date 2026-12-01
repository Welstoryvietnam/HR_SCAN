import React, { useState } from 'react';
import {
  Calendar as CalendarIcon,
  Plus,
  Search,
  Filter,
  Clock,
  MapPin,
  UserCheck,
  CheckSquare,
  Edit2,
  Trash2,
  ChevronLeft,
  ChevronRight,
  ListFilter,
  GraduationCap
} from 'lucide-react';
import { useTraining } from '../context/TrainingContext';
import { TrainingSession, SessionStatus } from '../types';
import { calculateDurationHours } from '../utils/calculations';
import { NavTab } from '../types';

interface ScheduleViewProps {
  setActiveTab: (tab: NavTab) => void;
  onOpenSessionAttendance?: (sessionId: string) => void;
}

export const ScheduleView: React.FC<ScheduleViewProps> = ({
  setActiveTab,
  onOpenSessionAttendance
}) => {
  const { programs, modules, sessions, trainers, enrollments, attendance, addSession, updateSession, deleteSession } = useTraining();

  const [viewMode, setViewMode] = useState<'month' | 'week' | 'list'>('list');
  const [selectedProgramFilter, setSelectedProgramFilter] = useState<string>('ALL');
  const [selectedTrainerFilter, setSelectedTrainerFilter] = useState<string>('ALL');
  const [searchTerm, setSearchTerm] = useState('');

  // Create / Edit Session Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSession, setEditingSession] = useState<TrainingSession | null>(null);

  const [formData, setFormData] = useState<{
    programId: string;
    moduleId: string;
    trainerId: string;
    title: string;
    date: string;
    startTime: string;
    endTime: string;
    location: string;
    status: SessionStatus;
  }>({
    programId: programs[0]?.id || '',
    moduleId: modules[0]?.id || '',
    trainerId: trainers[0]?.id || '',
    title: '',
    date: new Date().toISOString().slice(0, 10),
    startTime: '08:30',
    endTime: '12:00',
    location: 'Innovation Hall A',
    status: 'Scheduled'
  });

  const availableModules = modules.filter(m => m.programId === formData.programId);

  const handleOpenCreate = () => {
    const defaultProg = programs[0]?.id || '';
    const progMods = modules.filter(m => m.programId === defaultProg);
    setFormData({
      programId: defaultProg,
      moduleId: progMods[0]?.id || '',
      trainerId: trainers[0]?.id || '',
      title: '',
      date: new Date().toISOString().slice(0, 10),
      startTime: '08:30',
      endTime: '12:00',
      location: 'Innovation Hall A',
      status: 'Scheduled'
    });
    setEditingSession(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (s: TrainingSession) => {
    setFormData({
      programId: s.programId,
      moduleId: s.moduleId,
      trainerId: s.trainerId,
      title: s.title,
      date: s.date,
      startTime: s.startTime,
      endTime: s.endTime,
      location: s.location,
      status: s.status
    });
    setEditingSession(s);
    setIsModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title || !formData.date) return;

    if (editingSession) {
      updateSession(editingSession.id, formData);
    } else {
      addSession(formData);
    }
    setIsModalOpen(false);
  };

  const filteredSessions = sessions.filter(s => {
    const matchesProgram = selectedProgramFilter === 'ALL' || s.programId === selectedProgramFilter;
    const matchesTrainer = selectedTrainerFilter === 'ALL' || s.trainerId === selectedTrainerFilter;
    const matchesSearch = s.title.toLowerCase().includes(searchTerm.toLowerCase()) || s.location.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesProgram && matchesTrainer && matchesSearch;
  }).sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  return (
    <div id="schedule-view-container" className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
        <div>
          <h2 className="text-xl font-bold text-slate-800">Lịch Đào Tạo & Buổi Học</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Lập kế hoạch lịch học, phân bổ phòng đào tạo, thời gian giảng dạy và theo dõi điểm danh từng buổi
          </p>
        </div>

        <div className="flex items-center space-x-2.5">
          <div className="flex items-center bg-slate-100 p-1 rounded-xl text-xs font-semibold text-slate-600">
            <button
              onClick={() => setViewMode('list')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                viewMode === 'list' ? 'bg-white text-blue-700 shadow-2xs' : 'hover:text-slate-900'
              }`}
            >
              Danh Sách
            </button>
            <button
              onClick={() => setViewMode('month')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                viewMode === 'month' ? 'bg-white text-blue-700 shadow-2xs' : 'hover:text-slate-900'
              }`}
            >
              Xem Lịch Tháng
            </button>
          </div>

          <button
            id="create-session-btn"
            onClick={handleOpenCreate}
            className="flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-sm shadow-blue-600/20 transition-all cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Lên Lịch Buổi Mới</span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col sm:flex-row gap-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Tìm theo tên buổi học, địa điểm..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
          />
        </div>

        <div className="flex items-center space-x-2">
          <select
            value={selectedProgramFilter}
            onChange={(e) => setSelectedProgramFilter(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 focus:outline-hidden max-w-xs"
          >
            <option value="ALL">Tất cả chương trình</option>
            {programs.map(p => (
              <option key={p.id} value={p.id}>{p.code} - {p.title}</option>
            ))}
          </select>

          <select
            value={selectedTrainerFilter}
            onChange={(e) => setSelectedTrainerFilter(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 focus:outline-hidden max-w-xs"
          >
            <option value="ALL">Tất cả giảng viên</option>
            {trainers.map(t => (
              <option key={t.id} value={t.id}>{t.name}</option>
            ))}
          </select>
        </div>
      </div>

      {/* List View */}
      {viewMode === 'list' && (
        <div className="space-y-3">
          {filteredSessions.map((session) => {
            const prog = programs.find(p => p.id === session.programId);
            const mod = modules.find(m => m.id === session.moduleId);
            const trainer = trainers.find(t => t.id === session.trainerId);
            const sessionAtt = attendance.filter(a => a.sessionId === session.id);
            const presentCount = sessionAtt.filter(a => a.status === 'Present' || a.status === 'Late').length;
            const totalEnrolled = enrollments.filter(e => e.programId === session.programId).length;

            return (
              <div
                key={session.id}
                className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs hover:shadow-md transition-all flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                {/* Left Date Badge & Info */}
                <div className="flex items-start space-x-4">
                  <div className="w-16 h-16 rounded-2xl bg-blue-50 border border-blue-200 flex flex-col items-center justify-center shrink-0">
                    <span className="text-[10px] uppercase font-bold text-blue-600">
                      {new Date(session.date).toLocaleDateString('vi-VN', { month: 'short' })}
                    </span>
                    <span className="text-xl font-bold text-blue-900 leading-none mt-0.5">
                      {session.date.split('-')[2]}
                    </span>
                    <span className="text-[9px] text-slate-400 mt-0.5">
                      {session.startTime}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center space-x-2">
                      <span className="font-bold text-xs text-blue-700 bg-blue-50 px-2 py-0.5 rounded">
                        {prog?.code || session.programId}
                      </span>
                      <span className="text-xs font-semibold text-slate-500">
                        {mod?.title || session.moduleId}
                      </span>
                    </div>

                    <h3 className="font-bold text-slate-900 text-sm">{session.title}</h3>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 pt-0.5">
                      <div className="flex items-center space-x-1">
                        <Clock className="h-3.5 w-3.5 text-slate-400" />
                        <span>{session.startTime} - {session.endTime} ({session.durationHours}h)</span>
                      </div>
                      <div className="flex items-center space-x-1">
                        <MapPin className="h-3.5 w-3.5 text-slate-400" />
                        <span>{session.location}</span>
                      </div>
                      <div className="flex items-center space-x-1">
                        <UserCheck className="h-3.5 w-3.5 text-slate-400" />
                        <span>{trainer?.name || 'N/A'}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right Status & Actions */}
                <div className="flex items-center space-x-3 shrink-0 self-end md:self-center">
                  <div className="text-right">
                    <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold block ${
                      session.status === 'Completed'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : session.status === 'In Progress'
                        ? 'bg-blue-50 text-blue-700 border border-blue-200'
                        : 'bg-slate-100 text-slate-700 border border-slate-200'
                    }`}>
                      {session.status}
                    </span>
                    <span className="text-[11px] text-slate-400 mt-1 block">
                      Có mặt: <strong>{presentCount}/{totalEnrolled}</strong> học viên
                    </span>
                  </div>

                  <button
                    onClick={() => {
                      if (onOpenSessionAttendance) onOpenSessionAttendance(session.id);
                      setActiveTab('attendance');
                    }}
                    className="flex items-center space-x-1.5 px-3 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-semibold transition-colors"
                  >
                    <CheckSquare className="h-4 w-4" />
                    <span>Điểm danh</span>
                  </button>

                  <div className="flex items-center space-x-1">
                    <button
                      onClick={() => handleOpenEdit(session)}
                      className="p-1.5 text-slate-400 hover:text-blue-600 rounded-lg hover:bg-slate-100"
                      title="Chỉnh sửa"
                    >
                      <Edit2 className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => deleteSession(session.id)}
                      className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg hover:bg-red-50"
                      title="Xóa buổi học"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Month Calendar Grid View */}
      {viewMode === 'month' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-2xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-slate-800 text-base">Tháng 8 / 2026</h3>
            <span className="text-xs text-slate-400">Hiển thị {filteredSessions.length} buổi học</span>
          </div>

          <div className="grid grid-cols-7 gap-2 text-center text-xs font-bold text-slate-400 border-b border-slate-100 pb-2">
            <div>T2</div><div>T3</div><div>T4</div><div>T5</div><div>T6</div><div>T7</div><div>CN</div>
          </div>

          <div className="grid grid-cols-7 gap-2">
            {Array.from({ length: 31 }).map((_, i) => {
              const day = i + 1;
              const dateStr = `2026-08-${day.toString().padStart(2, '0')}`;
              const daySessions = filteredSessions.filter(s => s.date === dateStr);

              return (
                <div
                  key={day}
                  className={`min-h-24 p-2 rounded-xl border transition-all ${
                    daySessions.length > 0
                      ? 'bg-blue-50/40 border-blue-200'
                      : 'bg-slate-50/30 border-slate-100'
                  }`}
                >
                  <span className={`text-xs font-bold ${daySessions.length > 0 ? 'text-blue-700' : 'text-slate-500'}`}>
                    {day}
                  </span>

                  <div className="mt-1 space-y-1">
                    {daySessions.map(s => (
                      <div
                        key={s.id}
                        onClick={() => handleOpenEdit(s)}
                        className="p-1 rounded bg-blue-600 text-white text-[10px] font-medium truncate cursor-pointer hover:bg-blue-700 shadow-2xs"
                        title={`${s.title} (${s.startTime}-${s.endTime})`}
                      >
                        {s.startTime} {s.title}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Create / Edit Session Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <h3 className="font-bold text-slate-800 text-base">
                {editingSession ? 'Chỉnh Sửa Buổi Đào Tạo' : 'Lên Lịch Buổi Đào Tạo Mới'}
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600 font-bold">
                ✕
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 overflow-y-auto space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Chương trình đào tạo *</label>
                  <select
                    required
                    value={formData.programId}
                    onChange={(e) => setFormData({ ...formData, programId: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  >
                    {programs.map(p => (
                      <option key={p.id} value={p.id}>{p.code} - {p.title}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Module trực thuộc *</label>
                  <select
                    required
                    value={formData.moduleId}
                    onChange={(e) => setFormData({ ...formData, moduleId: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  >
                    {availableModules.map(m => (
                      <option key={m.id} value={m.id}>{m.code} - {m.title}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Tên buổi học (Tiêu đề) *</label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  placeholder="VD: Buổi 1: Thấu cảm nhân viên & Xây dựng niềm tin"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Ngày đào tạo *</label>
                  <input
                    type="date"
                    required
                    value={formData.date}
                    onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Giờ bắt đầu *</label>
                  <input
                    type="time"
                    required
                    value={formData.startTime}
                    onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Giờ kết thúc *</label>
                  <input
                    type="time"
                    required
                    value={formData.endTime}
                    onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div className="p-3 bg-blue-50/50 rounded-xl border border-blue-100 text-slate-600">
                Thời lượng tính toán tự động: <strong>{calculateDurationHours(formData.startTime, formData.endTime)} giờ</strong>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Giảng viên phụ trách</label>
                  <select
                    value={formData.trainerId}
                    onChange={(e) => setFormData({ ...formData, trainerId: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  >
                    {trainers.map(t => (
                      <option key={t.id} value={t.id}>{t.name} ({t.specialty})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Trạng thái buổi học</label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value as SessionStatus })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  >
                    <option value="Scheduled">Scheduled (Đã lên lịch)</option>
                    <option value="In Progress">In Progress (Đang diễn ra)</option>
                    <option value="Completed">Completed (Đã kết thúc)</option>
                    <option value="Cancelled">Cancelled (Đã hủy)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Địa điểm / Phòng đào tạo</label>
                <input
                  type="text"
                  value={formData.location}
                  onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  placeholder="VD: Phòng Innovation Hall A, Tầng 5"
                />
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 font-semibold"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-blue-600 text-white font-semibold shadow-sm"
                >
                  {editingSession ? 'Lưu Thay Đổi' : 'Tạo Lịch Học'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

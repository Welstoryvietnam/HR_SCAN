import React, { useState } from 'react';
import {
  X,
  GraduationCap,
  Calendar,
  Layers,
  Users,
  Award,
  CheckCircle2,
  Clock,
  Sliders,
  FileText,
  Plus,
  Trash2,
  Edit2,
  UserCheck,
  MapPin,
  Sparkles,
  Download,
  Upload,
  ExternalLink,
  ChevronRight
} from 'lucide-react';
import { useTraining } from '../context/TrainingContext';
import { ScoringWeights, TrainingModule, TrainingSession } from '../types';
import { getProgramProgress, getProgramTotalHours, formatVND } from '../utils/calculations';

interface ProgramDetailDrawerProps {
  programId: string;
  onClose: () => void;
}

export const ProgramDetailDrawer: React.FC<ProgramDetailDrawerProps> = ({
  programId,
  onClose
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
    updateProgramScoringWeights,
    enrollTrainee,
    removeEnrollment,
    addModule,
    deleteModule
  } = useTraining();

  const program = programs.find(p => p.id === programId);
  const [activeSubTab, setActiveSubTab] = useState<'overview' | 'timeline' | 'modules' | 'sessions' | 'trainees' | 'results' | 'formula' | 'documents'>('overview');

  // New Module Quick Form State
  const [isAddModuleOpen, setIsAddModuleOpen] = useState(false);
  const [newModTitle, setNewModTitle] = useState('');
  const [newModCode, setNewModCode] = useState('');
  const [newModHours, setNewModHours] = useState(8);
  const [newModTrainer, setNewModTrainer] = useState('');
  const [newModObjective, setNewModObjective] = useState('');

  // Trainee Enroll Quick State
  const [enrollEmployeeId, setEnrollEmployeeId] = useState('');

  // Scoring Weights Local Editor
  const [weights, setWeights] = useState<ScoringWeights>(() => {
    return program?.scoringWeights || {
      preTestWeight: 0.1,
      postTestWeight: 0.4,
      assignmentWeight: 0.2,
      practicalWeight: 0.3,
      passingScore: 70
    };
  });

  if (!program) return null;

  const programModules = modules.filter(m => m.programId === programId);
  const programSessions = sessions.filter(s => s.programId === programId);
  const programEnrollments = enrollments.filter(e => e.programId === programId);
  const programResults = results.filter(r => r.programId === programId);
  const progress = getProgramProgress(programId, modules);
  const totalHours = getProgramTotalHours(programId, modules);

  // Available employees to enroll
  const unenrolledEmployees = employees.filter(
    emp => !programEnrollments.some(enr => enr.traineeId === emp.id)
  );

  const handleSaveWeights = (e: React.FormEvent) => {
    e.preventDefault();
    const sum = weights.preTestWeight + weights.postTestWeight + weights.assignmentWeight + weights.practicalWeight;
    if (Math.abs(sum - 1.0) > 0.001) {
      alert(`Tổng 4 trọng số phải bằng 100% (Hiện tại: ${Math.round(sum * 100)}%)`);
      return;
    }
    updateProgramScoringWeights(programId, weights);
    alert('Đã cập nhật công thức chấm điểm và tự động tính lại toàn bộ điểm số của học viên!');
  };

  const handleCreateModule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newModTitle) return;
    addModule({
      programId,
      code: newModCode || `${program.code}-M${programModules.length + 1}`,
      title: newModTitle,
      orderIndex: programModules.length + 1,
      durationHours: Number(newModHours) || 8,
      trainerId: newModTrainer || (trainers[0]?.id || 'trn-001'),
      objective: newModObjective || 'Mục tiêu nâng cao năng lực chuyên môn',
      status: 'Scheduled',
      sessionIds: []
    });
    setIsAddModuleOpen(false);
    setNewModTitle('');
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
      <div
        id="program-detail-drawer"
        className="w-full max-w-4xl bg-white h-full shadow-2xl flex flex-col border-l border-slate-200 overflow-hidden animate-in slide-in-from-right duration-200"
      >
        {/* Header */}
        <div className="p-6 border-b border-slate-100 bg-slate-50/70 flex items-start justify-between">
          <div className="space-y-1">
            <div className="flex items-center space-x-2">
              <span className="text-xs font-bold text-blue-700 bg-blue-100 px-2 py-0.5 rounded">
                {program.code}
              </span>
              <span className="text-xs font-semibold text-slate-500">{program.type}</span>
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700">
                {program.status}
              </span>
            </div>
            <h2 className="text-xl font-bold text-slate-900">{program.title}</h2>
            <p className="text-xs text-slate-500">
              Phụ trách: <strong>{program.responsiblePerson}</strong> • Thời gian: {program.startDate} → {program.endDate}
            </p>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* 8 Sub-navigation Tabs */}
        <div className="flex items-center space-x-1 px-6 border-b border-slate-200 overflow-x-auto bg-white text-xs font-medium shrink-0">
          {[
            { id: 'overview', label: 'Tổng Quan' },
            { id: 'timeline', label: 'Dòng Thời Gian' },
            { id: 'modules', label: `Modules (${programModules.length})` },
            { id: 'sessions', label: `Lịch Học (${programSessions.length})` },
            { id: 'trainees', label: `Học Viên (${programEnrollments.length})` },
            { id: 'results', label: 'Bảng Điểm' },
            { id: 'formula', label: 'Trọng Số Điểm' },
            { id: 'documents', label: 'Tài Liệu' }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveSubTab(tab.id as any)}
              className={`py-3 px-3.5 border-b-2 whitespace-nowrap transition-colors ${
                activeSubTab === tab.id
                  ? 'border-blue-600 text-blue-600 font-bold'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* TAB 1: OVERVIEW */}
          {activeSubTab === 'overview' && (
            <div className="space-y-6">
              {/* Metric Row */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-4 rounded-2xl bg-blue-50/50 border border-blue-100">
                  <span className="text-[11px] text-blue-700 font-semibold block">Tiến độ chung</span>
                  <span className="text-2xl font-bold text-blue-900 mt-1 block">{progress}%</span>
                  <span className="text-[10px] text-blue-600">
                    {programModules.filter(m => m.status === 'Completed').length}/{programModules.length} module xong
                  </span>
                </div>
                <div className="p-4 rounded-2xl bg-emerald-50/50 border border-emerald-100">
                  <span className="text-[11px] text-emerald-700 font-semibold block">Tổng thời lượng</span>
                  <span className="text-2xl font-bold text-emerald-900 mt-1 block">{totalHours} Giờ</span>
                  <span className="text-[10px] text-emerald-600">{programSessions.length} buổi học</span>
                </div>
                <div className="p-4 rounded-2xl bg-purple-50/50 border border-purple-100">
                  <span className="text-[11px] text-purple-700 font-semibold block">Học viên tham gia</span>
                  <span className="text-2xl font-bold text-purple-900 mt-1 block">{programEnrollments.length}</span>
                  <span className="text-[10px] text-purple-600">Đã ghi danh</span>
                </div>
                <div className="p-4 rounded-2xl bg-amber-50/50 border border-amber-100">
                  <span className="text-[11px] text-amber-700 font-semibold block">Ngân sách dự kiến</span>
                  <span className="text-lg font-bold text-amber-900 mt-1 block">{formatVND(program.budget)}</span>
                  <span className="text-[10px] text-amber-600">Phê duyệt 2026</span>
                </div>
              </div>

              {/* Description & Targets */}
              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3">
                <h4 className="font-bold text-slate-800 text-sm">Mục Tiêu & Nội Dung Đào Tạo</h4>
                <p className="text-xs text-slate-600 leading-relaxed">{program.description}</p>
                <div className="grid grid-cols-2 gap-4 text-xs pt-2">
                  <div>
                    <span className="text-slate-400 block font-medium">Đối tượng mục tiêu:</span>
                    <span className="font-semibold text-slate-800">{program.targetAudience}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block font-medium">Phòng ban áp dụng:</span>
                    <span className="font-semibold text-slate-800">{program.department}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block font-medium">Địa điểm tổ chức:</span>
                    <span className="font-semibold text-slate-800">{program.location || 'Innovation Hall'}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block font-medium">Tiêu chuẩn đạt (Passing Score):</span>
                    <span className="font-semibold text-emerald-600">≥ {program.passingScore} điểm</span>
                  </div>
                </div>
              </div>

              {/* Quick Status Module Flow */}
              <div className="space-y-3">
                <h4 className="font-bold text-slate-800 text-sm">Trình Tự Triển Khai Module</h4>
                <div className="space-y-2">
                  {programModules.map((mod, idx) => {
                    const trainer = trainers.find(t => t.id === mod.trainerId);
                    return (
                      <div
                        key={mod.id}
                        className="p-3.5 rounded-xl border border-slate-200 bg-white flex items-center justify-between hover:border-blue-300 transition-colors"
                      >
                        <div className="flex items-center space-x-3">
                          <div className={`w-7 h-7 rounded-lg flex items-center justify-center font-bold text-xs ${
                            mod.status === 'Completed' ? 'bg-emerald-100 text-emerald-700' : 'bg-blue-100 text-blue-700'
                          }`}>
                            {idx + 1}
                          </div>
                          <div>
                            <span className="text-xs font-bold text-slate-800">{mod.title}</span>
                            <p className="text-[11px] text-slate-400">{mod.objective}</p>
                          </div>
                        </div>

                        <div className="flex items-center space-x-4 text-xs text-right">
                          <div>
                            <span className="text-slate-600 font-semibold">{mod.durationHours}h</span>
                            <span className="block text-[10px] text-slate-400">{trainer?.name || 'Chưa gán'}</span>
                          </div>
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            mod.status === 'Completed' ? 'bg-emerald-50 text-emerald-700' : 'bg-blue-50 text-blue-700'
                          }`}>
                            {mod.status}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: TIMELINE (Visual Gantt) */}
          {activeSubTab === 'timeline' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-slate-800 text-sm">Tiến Trình Đào Tạo Theo Thời Gian (Timeline & Roadmap)</h4>
                <span className="text-xs text-slate-500">Từ {program.startDate} đến {program.endDate}</span>
              </div>

              <div className="relative pl-6 border-l-2 border-blue-200 space-y-6">
                {programModules.map((mod, idx) => (
                  <div key={mod.id} className="relative">
                    <div className={`absolute -left-[31px] top-1 w-4 h-4 rounded-full border-2 border-white ${
                      mod.status === 'Completed' ? 'bg-emerald-500' : 'bg-blue-500'
                    }`}></div>

                    <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded">
                          Module {idx + 1}: {mod.code}
                        </span>
                        <span className="text-xs font-semibold text-slate-500">{mod.durationHours} giờ đào tạo</span>
                      </div>
                      <h5 className="font-bold text-slate-800 text-sm">{mod.title}</h5>
                      <p className="text-xs text-slate-600">{mod.objective}</p>

                      {/* Sessions under this module */}
                      <div className="pt-2 border-t border-slate-200/60 grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {sessions.filter(s => s.moduleId === mod.id).map(s => (
                          <div key={s.id} className="p-2 bg-white rounded-lg border border-slate-200 text-xs flex items-center justify-between">
                            <span className="font-medium text-slate-700">{s.title}</span>
                            <span className="text-slate-400 font-semibold">{s.date}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 3: MODULES */}
          {activeSubTab === 'modules' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-slate-800 text-sm">Danh Sách Các Module Đào Tạo</h4>
                <button
                  onClick={() => setIsAddModuleOpen(true)}
                  className="flex items-center space-x-1 px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Thêm Module Mới</span>
                </button>
              </div>

              {isAddModuleOpen && (
                <form onSubmit={handleCreateModule} className="p-4 rounded-2xl bg-blue-50/60 border border-blue-200 space-y-3 text-xs">
                  <h5 className="font-bold text-blue-900">Thêm Module Mới Cho Chương Trình</h5>
                  <div className="grid grid-cols-2 gap-3">
                    <input
                      type="text"
                      placeholder="Mã module (VD: LDP-M6)"
                      value={newModCode}
                      onChange={(e) => setNewModCode(e.target.value)}
                      className="px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs"
                    />
                    <input
                      type="text"
                      required
                      placeholder="Tên module *"
                      value={newModTitle}
                      onChange={(e) => setNewModTitle(e.target.value)}
                      className="px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <input
                      type="number"
                      placeholder="Số giờ (VD: 8)"
                      value={newModHours}
                      onChange={(e) => setNewModHours(Number(e.target.value))}
                      className="px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs"
                    />
                    <select
                      value={newModTrainer}
                      onChange={(e) => setNewModTrainer(e.target.value)}
                      className="px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs"
                    >
                      <option value="">-- Chọn Giảng Viên Phụ Trách --</option>
                      {trainers.map(t => (
                        <option key={t.id} value={t.id}>{t.name} ({t.specialty})</option>
                      ))}
                    </select>
                  </div>
                  <input
                    type="text"
                    placeholder="Mục tiêu đào tạo của module..."
                    value={newModObjective}
                    onChange={(e) => setNewModObjective(e.target.value)}
                    className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs"
                  />
                  <div className="flex justify-end space-x-2">
                    <button
                      type="button"
                      onClick={() => setIsAddModuleOpen(false)}
                      className="px-3 py-1 rounded-lg bg-slate-200 text-slate-700 font-semibold"
                    >
                      Hủy
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-1 rounded-lg bg-blue-600 text-white font-semibold"
                    >
                      Lưu Module
                    </button>
                  </div>
                </form>
              )}

              <div className="space-y-3">
                {programModules.map((mod, idx) => {
                  const trainer = trainers.find(t => t.id === mod.trainerId);
                  return (
                    <div key={mod.id} className="p-4 rounded-2xl border border-slate-200 bg-white hover:border-slate-300 transition-all flex items-start justify-between">
                      <div className="space-y-1">
                        <div className="flex items-center space-x-2">
                          <span className="text-[11px] font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded">
                            {mod.code}
                          </span>
                          <h5 className="font-bold text-slate-800 text-sm">{mod.title}</h5>
                        </div>
                        <p className="text-xs text-slate-500">{mod.objective}</p>
                        <div className="flex items-center space-x-4 text-xs text-slate-500 pt-1">
                          <span>Giảng viên: <strong>{trainer?.name || 'Chưa gán'}</strong></span>
                          <span>Thời lượng: <strong>{mod.durationHours} giờ</strong></span>
                        </div>
                      </div>

                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => deleteModule(mod.id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 4: SESSIONS */}
          {activeSubTab === 'sessions' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-slate-800 text-sm">Lịch Học & Buổi Đào Tạo Chi Tiết</h4>
              </div>

              <div className="space-y-3">
                {programSessions.map(session => {
                  const trainer = trainers.find(t => t.id === session.trainerId);
                  const sessionAtt = attendance.filter(a => a.sessionId === session.id);
                  const presentCount = sessionAtt.filter(a => a.status === 'Present' || a.status === 'Late').length;

                  return (
                    <div key={session.id} className="p-4 rounded-2xl border border-slate-200 bg-white space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-2">
                          <Calendar className="h-4 w-4 text-blue-600" />
                          <span className="font-bold text-slate-800 text-sm">{session.title}</span>
                        </div>
                        <span className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                          session.status === 'Completed' ? 'bg-emerald-50 text-emerald-700' : 'bg-blue-50 text-blue-700'
                        }`}>
                          {session.status}
                        </span>
                      </div>

                      <div className="grid grid-cols-3 gap-2 text-xs text-slate-600">
                        <div>
                          <span className="text-slate-400 block">Thời gian:</span>
                          <span className="font-semibold">{session.date} ({session.startTime} - {session.endTime})</span>
                        </div>
                        <div>
                          <span className="text-slate-400 block">Địa điểm:</span>
                          <span className="font-semibold">{session.location}</span>
                        </div>
                        <div>
                          <span className="text-slate-400 block">Giảng viên & Điểm danh:</span>
                          <span className="font-semibold">{trainer?.name} • {presentCount}/{programEnrollments.length} có mặt</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 5: TRAINEES */}
          {activeSubTab === 'trainees' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-slate-800 text-sm">Danh Sách Học Viên Đã Ghi Danh ({programEnrollments.length})</h4>
              </div>

              {/* Quick Enroll Bar */}
              <div className="flex items-center space-x-2 p-3 bg-slate-50 rounded-2xl border border-slate-200 text-xs">
                <select
                  value={enrollEmployeeId}
                  onChange={(e) => setEnrollEmployeeId(e.target.value)}
                  className="flex-1 px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs"
                >
                  <option value="">-- Chọn nhân viên để ghi danh vào chương trình --</option>
                  {unenrolledEmployees.map(emp => (
                    <option key={emp.id} value={emp.id}>
                      {emp.name} ({emp.code}) - {emp.department}
                    </option>
                  ))}
                </select>
                <button
                  onClick={() => {
                    if (enrollEmployeeId) {
                      enrollTrainee(programId, enrollEmployeeId);
                      setEnrollEmployeeId('');
                    }
                  }}
                  disabled={!enrollEmployeeId}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-xl font-semibold shrink-0"
                >
                  Ghi Danh
                </button>
              </div>

              <div className="space-y-2">
                {programEnrollments.map(enr => {
                  const emp = employees.find(e => e.id === enr.traineeId);
                  if (!emp) return null;

                  return (
                    <div key={enr.id} className="p-3 bg-white rounded-xl border border-slate-200 flex items-center justify-between text-xs">
                      <div className="flex items-center space-x-3">
                        <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-800 font-bold flex items-center justify-center">
                          {emp.name.slice(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <span className="font-bold text-slate-800">{emp.name}</span>
                          <span className="text-slate-400 ml-2">({emp.code})</span>
                          <p className="text-[11px] text-slate-500">{emp.position} • {emp.department}</p>
                        </div>
                      </div>

                      <div className="flex items-center space-x-3">
                        <span className="text-slate-400 text-[11px]">Ngày ghi danh: {enr.enrolledAt}</span>
                        <button
                          onClick={() => removeEnrollment(enr.id)}
                          className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg hover:bg-red-50"
                          title="Hủy ghi danh"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 6: RESULTS */}
          {activeSubTab === 'results' && (
            <div className="space-y-4">
              <h4 className="font-bold text-slate-800 text-sm">Bảng Điểm Chi Tiết Theo Module</h4>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600 uppercase font-semibold border-b border-slate-200">
                    <tr>
                      <th className="py-2.5 px-3">Học Viên</th>
                      <th className="py-2.5 px-3">Module</th>
                      <th className="py-2.5 px-3">Pre ({weights.preTestWeight * 100}%)</th>
                      <th className="py-2.5 px-3">Post ({weights.postTestWeight * 100}%)</th>
                      <th className="py-2.5 px-3">Asg ({weights.assignmentWeight * 100}%)</th>
                      <th className="py-2.5 px-3">Prac ({weights.practicalWeight * 100}%)</th>
                      <th className="py-2.5 px-3 font-bold text-blue-700">Điểm Tổng</th>
                      <th className="py-2.5 px-3">Kết Quả</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {programResults.map(r => {
                      const emp = employees.find(e => e.id === r.traineeId);
                      const mod = modules.find(m => m.id === r.moduleId);
                      return (
                        <tr key={r.id} className="hover:bg-slate-50">
                          <td className="py-2.5 px-3 font-semibold text-slate-800">{emp?.name || r.traineeId}</td>
                          <td className="py-2.5 px-3 text-slate-600">{mod?.code || r.moduleId}</td>
                          <td className="py-2.5 px-3">{r.preTestScore}</td>
                          <td className="py-2.5 px-3">{r.postTestScore}</td>
                          <td className="py-2.5 px-3">{r.assignmentScore}</td>
                          <td className="py-2.5 px-3">{r.practicalScore}</td>
                          <td className="py-2.5 px-3 font-bold text-blue-700">{r.finalScore}</td>
                          <td className="py-2.5 px-3">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              r.status === 'Pass' ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
                            }`}>
                              {r.status}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 7: SCORING FORMULA */}
          {activeSubTab === 'formula' && (
            <form onSubmit={handleSaveWeights} className="space-y-5">
              <div className="p-4 rounded-2xl bg-indigo-50/70 border border-indigo-200">
                <h4 className="font-bold text-indigo-900 text-sm">Cấu Hình Trọng Số & Điểm Đạt Tự Động</h4>
                <p className="text-xs text-indigo-700 mt-1 leading-relaxed">
                  Công thức tính điểm: <br />
                  <strong>Final Score = (Pre × {Math.round(weights.preTestWeight * 100)}%) + (Post × {Math.round(weights.postTestWeight * 100)}%) + (Assignment × {Math.round(weights.assignmentWeight * 100)}%) + (Practical × {Math.round(weights.practicalWeight * 100)}%)</strong>
                  <br />
                  Thay đổi tại đây sẽ tự động cập nhật và tính lại toàn bộ điểm số của toàn bộ học viên!
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    Trọng số Pre-test ({Math.round(weights.preTestWeight * 100)}%)
                  </label>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={weights.preTestWeight}
                    onChange={(e) => setWeights({ ...weights, preTestWeight: parseFloat(e.target.value) })}
                    className="w-full"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    Trọng số Post-test ({Math.round(weights.postTestWeight * 100)}%)
                  </label>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={weights.postTestWeight}
                    onChange={(e) => setWeights({ ...weights, postTestWeight: parseFloat(e.target.value) })}
                    className="w-full"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    Trọng số Bài tập / Assignment ({Math.round(weights.assignmentWeight * 100)}%)
                  </label>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={weights.assignmentWeight}
                    onChange={(e) => setWeights({ ...weights, assignmentWeight: parseFloat(e.target.value) })}
                    className="w-full"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    Trọng số Thực hành / Practical ({Math.round(weights.practicalWeight * 100)}%)
                  </label>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={weights.practicalWeight}
                    onChange={(e) => setWeights({ ...weights, practicalWeight: parseFloat(e.target.value) })}
                    className="w-full"
                  />
                </div>
              </div>

              <div className="pt-2">
                <label className="font-semibold text-slate-700 block mb-1 text-xs">
                  Điểm đạt tối thiểu (Passing Score)
                </label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={weights.passingScore}
                  onChange={(e) => setWeights({ ...weights, passingScore: Number(e.target.value) })}
                  className="w-48 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800"
                />
              </div>

              <div className="pt-4 flex justify-end">
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs shadow-md shadow-blue-500/20"
                >
                  Lưu & Tự Động Tính Lại Bảng Điểm
                </button>
              </div>
            </form>
          )}

          {/* TAB 8: DOCUMENTS */}
          {activeSubTab === 'documents' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-slate-800 text-sm">Tài Liệu, Slide & Đề Cương Đào Tạo</h4>
                <button className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-semibold">
                  <Upload className="h-3.5 w-3.5" />
                  <span>Tải Lên File Mới</span>
                </button>
              </div>

              <div className="space-y-2">
                {(program.documents || [
                  { title: 'De_Cuong_Chi_Tiet_LDP2026.pdf', url: '#', type: 'PDF' },
                  { title: 'Slide_Module1_Hanh_Vi_To_Chuc.pptx', url: '#', type: 'PPTX' },
                  { title: 'Bang_Danh_Gia_Nang_Luc_Truoc_Khoa.xlsx', url: '#', type: 'XLSX' }
                ]).map((doc, idx) => (
                  <div key={idx} className="p-3 bg-white rounded-xl border border-slate-200 flex items-center justify-between text-xs">
                    <div className="flex items-center space-x-2.5">
                      <FileText className="h-4 w-4 text-blue-600" />
                      <span className="font-semibold text-slate-800">{doc.title}</span>
                    </div>
                    <button className="text-blue-600 hover:text-blue-800 font-semibold flex items-center space-x-1">
                      <Download className="h-3.5 w-3.5" />
                      <span>Tải Về</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

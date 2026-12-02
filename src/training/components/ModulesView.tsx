import React, { useState } from 'react';
import {
  Layers,
  Plus,
  Search,
  Filter,
  MoreVertical,
  Clock,
  UserCheck,
  Calendar,
  ArrowUp,
  ArrowDown,
  Edit2,
  Trash2,
  FileSpreadsheet,
  CheckCircle2,
  GraduationCap
} from 'lucide-react';
import { useTraining } from '../context/TrainingContext';
import { TrainingModule, ModuleStatus } from '../types';
import { exportToExcel } from '../utils/calculations';

export const ModulesView: React.FC = () => {
  const { programs, modules, sessions, trainers, addModule, updateModule, deleteModule, reorderModules } = useTraining();
  
  const [selectedProgramFilter, setSelectedProgramFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [searchTerm, setSearchTerm] = useState('');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingModule, setEditingModule] = useState<TrainingModule | null>(null);

  const [formData, setFormData] = useState<{
    programId: string;
    code: string;
    title: string;
    orderIndex: number;
    durationHours: number;
    trainerId: string;
    objective: string;
    status: ModuleStatus;
  }>({
    programId: programs[0]?.id || '',
    code: '',
    title: '',
    orderIndex: 1,
    durationHours: 8,
    trainerId: trainers[0]?.id || '',
    objective: '',
    status: 'Scheduled'
  });

  const handleOpenCreate = () => {
    const defaultProgramId = selectedProgramFilter !== 'ALL' ? selectedProgramFilter : (programs[0]?.id || '');
    const count = modules.filter(m => m.programId === defaultProgramId).length;
    setFormData({
      programId: defaultProgramId,
      code: `MOD-${Date.now().toString().slice(-4)}`,
      title: '',
      orderIndex: count + 1,
      durationHours: 8,
      trainerId: trainers[0]?.id || '',
      objective: '',
      status: 'Scheduled'
    });
    setEditingModule(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (mod: TrainingModule) => {
    setFormData({
      programId: mod.programId,
      code: mod.code,
      title: mod.title,
      orderIndex: mod.orderIndex,
      durationHours: mod.durationHours,
      trainerId: mod.trainerId || '',
      objective: mod.objective || '',
      status: mod.status
    });
    setEditingModule(mod);
    setIsModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title || !formData.code) return;

    if (editingModule) {
      updateModule(editingModule.id, {
        ...formData
      });
    } else {
      addModule({
        ...formData,
        sessionIds: []
      });
    }
    setIsModalOpen(false);
  };

  const handleMove = (mod: TrainingModule, direction: 'up' | 'down') => {
    const programMods = modules
      .filter(m => m.programId === mod.programId)
      .sort((a, b) => a.orderIndex - b.orderIndex);
    
    const currentIndex = programMods.findIndex(m => m.id === mod.id);
    if (direction === 'up' && currentIndex === 0) return;
    if (direction === 'down' && currentIndex === programMods.length - 1) return;

    const targetIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1;
    const reorderedIds = [...programMods.map(m => m.id)];
    const temp = reorderedIds[currentIndex];
    reorderedIds[currentIndex] = reorderedIds[targetIndex];
    reorderedIds[targetIndex] = temp;

    reorderModules(mod.programId, reorderedIds);
  };

  const handleExportExcel = () => {
    const data = modules.map(m => {
      const prog = programs.find(p => p.id === m.programId);
      const trn = trainers.find(t => t.id === m.trainerId);
      const modSessions = sessions.filter(s => s.moduleId === m.id);
      return {
        'Mã Module': m.code,
        'Tên Module': m.title,
        'Chương Trình': prog?.title || m.programId,
        'Thứ Tự': m.orderIndex,
        'Thời Lượng (Giờ)': m.durationHours,
        'Giảng Viên': trn?.name || 'N/A',
        'Mục Tiêu': m.objective,
        'Trạng Thái': m.status,
        'Số Buổi Học': modSessions.length
      };
    });
    exportToExcel(data, 'Danh_Sach_Module_Dao_Tao', 'Modules');
  };

  const filteredModules = modules.filter(m => {
    const matchesProgram = selectedProgramFilter === 'ALL' || m.programId === selectedProgramFilter;
    const matchesStatus = statusFilter === 'ALL' || m.status === statusFilter;
    const matchesSearch =
      m.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      m.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (m.objective || '').toLowerCase().includes(searchTerm.toLowerCase());
    return matchesProgram && matchesStatus && matchesSearch;
  });

  return (
    <div id="modules-view-container" className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
        <div>
          <h2 className="text-xl font-bold text-slate-800">Quản Lý Các Module Đào Tạo</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Tổ chức, phân bổ thời lượng, sắp xếp thứ tự giảng dạy và chỉ định giảng viên cho từng chuyên đề
          </p>
        </div>

        <div className="flex items-center space-x-2.5">
          <button
            onClick={handleExportExcel}
            className="flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors"
          >
            <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
            <span>Xuất Excel</span>
          </button>

          <button
            id="create-module-btn"
            onClick={handleOpenCreate}
            className="flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-sm shadow-indigo-600/20 transition-all cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Thêm Module Mới</span>
          </button>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="flex flex-col sm:flex-row gap-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Tìm theo tên module, mã code, mục tiêu..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
          />
        </div>

        <div className="flex items-center space-x-2">
          <select
            value={selectedProgramFilter}
            onChange={(e) => setSelectedProgramFilter(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 focus:outline-hidden max-w-xs truncate"
          >
            <option value="ALL">Tất cả chương trình</option>
            {programs.map(p => (
              <option key={p.id} value={p.id}>{p.code} - {p.title}</option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 focus:outline-hidden"
          >
            <option value="ALL">Tất cả trạng thái</option>
            <option value="Draft">Draft (Bản nháp)</option>
            <option value="Planned">Planned (Kế hoạch)</option>
            <option value="In Progress">In Progress (Đang dạy)</option>
            <option value="Completed">Completed (Hoàn tất)</option>
          </select>
        </div>
      </div>

      {/* Modules Table List */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 uppercase font-semibold border-b border-slate-200">
              <tr>
                <th className="py-3 px-4 w-16 text-center">Thứ tự</th>
                <th className="py-3 px-4">Mã & Tên Module</th>
                <th className="py-3 px-4">Chương Trình Trực Thuộc</th>
                <th className="py-3 px-4">Giảng Viên Phụ Trách</th>
                <th className="py-3 px-4">Thời Lượng</th>
                <th className="py-3 px-4">Buổi Học</th>
                <th className="py-3 px-4">Trạng Thái</th>
                <th className="py-3 px-4 text-right">Thao Tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredModules.map((mod) => {
                const prog = programs.find(p => p.id === mod.programId);
                const trainer = trainers.find(t => t.id === mod.trainerId);
                const modSessions = sessions.filter(s => s.moduleId === mod.id);

                return (
                  <tr key={mod.id} className="hover:bg-slate-50/80 transition-colors">
                    {/* Reorder Buttons & Index */}
                    <td className="py-3 px-4 text-center">
                      <div className="flex items-center justify-center space-x-1">
                        <span className="font-bold text-slate-700 text-xs w-4">{mod.orderIndex}</span>
                        <div className="flex flex-col">
                          <button
                            onClick={() => handleMove(mod, 'up')}
                            className="p-0.5 text-slate-400 hover:text-indigo-600 rounded"
                            title="Di chuyển lên trước"
                          >
                            <ArrowUp className="h-3 w-3" />
                          </button>
                          <button
                            onClick={() => handleMove(mod, 'down')}
                            className="p-0.5 text-slate-400 hover:text-indigo-600 rounded"
                            title="Di chuyển xuống sau"
                          >
                            <ArrowDown className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    </td>

                    {/* Module Title & Objective */}
                    <td className="py-3 px-4">
                      <div className="space-y-0.5">
                        <div className="flex items-center space-x-2">
                          <span className="font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded text-[11px]">
                            {mod.code}
                          </span>
                          <span className="font-bold text-slate-800 text-xs">{mod.title}</span>
                        </div>
                        <p className="text-[11px] text-slate-500 line-clamp-1">{mod.objective}</p>
                      </div>
                    </td>

                    {/* Program */}
                    <td className="py-3 px-4 text-slate-700 font-medium">
                      <span className="line-clamp-1">{prog?.title || mod.programId}</span>
                    </td>

                    {/* Trainer */}
                    <td className="py-3 px-4">
                      {trainer ? (
                        <div className="flex items-center space-x-2">
                          <div className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-800 font-bold flex items-center justify-center text-[10px]">
                            {trainer.name.slice(0, 2).toUpperCase()}
                          </div>
                          <div>
                            <span className="font-semibold text-slate-800 block">{trainer.name}</span>
                            <span className="text-[10px] text-slate-400">{trainer.specialty}</span>
                          </div>
                        </div>
                      ) : (
                        <span className="text-slate-400 italic">Chưa gán</span>
                      )}
                    </td>

                    {/* Duration */}
                    <td className="py-3 px-4 whitespace-nowrap">
                      {mod.durationHours > 0 ? (
                        <>
                          <span className="font-bold text-slate-800">{mod.durationHours}</span>
                          <span className="text-slate-500 ml-1">giờ</span>
                        </>
                      ) : (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-amber-50 text-amber-700 border border-amber-200 text-[11px] font-semibold">
                          {mod.trainingType === 'OJT' ? 'OJT tại địa điểm' : 'Linh hoạt'}
                        </span>
                      )}
                    </td>

                    {/* Sessions */}
                    <td className="py-3 px-4">
                      <span className="font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded text-[11px]">
                        {modSessions.length} buổi
                      </span>
                    </td>

                    {/* Status */}
                    <td className="py-3 px-4">
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                        mod.status === 'Completed'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : mod.status === 'In Progress'
                          ? 'bg-blue-50 text-blue-700 border border-blue-200'
                          : 'bg-slate-100 text-slate-700 border border-slate-200'
                      }`}>
                        {mod.status}
                      </span>
                    </td>

                    {/* Actions */}
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end space-x-1">
                        <button
                          onClick={() => handleOpenEdit(mod)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50"
                          title="Chỉnh sửa"
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => deleteModule(mod.id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50"
                          title="Xóa module"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create / Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <h3 className="font-bold text-slate-800 text-base">
                {editingModule ? 'Chỉnh Sửa Module Đào Tạo' : 'Thêm Module Đào Tạo Mới'}
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600 font-bold">
                ✕
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 overflow-y-auto space-y-4 text-xs">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Chương trình đào tạo *</label>
                <select
                  required
                  value={formData.programId}
                  onChange={(e) => setFormData({ ...formData, programId: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                >
                  {programs.map(p => (
                    <option key={p.id} value={p.id}>{p.code} - {p.title}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Mã module *</label>
                  <input
                    type="text"
                    required
                    value={formData.code}
                    onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                    placeholder="VD: LDP-M1"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Thời lượng (Giờ) *</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={formData.durationHours}
                    onChange={(e) => setFormData({ ...formData, durationHours: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Tên module *</label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                  placeholder="VD: Nghệ thuật đàm phán & thuyết phục B2B"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Mục tiêu đào tạo</label>
                <textarea
                  rows={3}
                  value={formData.objective}
                  onChange={(e) => setFormData({ ...formData, objective: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                  placeholder="Nắm vững phương pháp và công cụ..."
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Giảng viên phụ trách</label>
                  <select
                    value={formData.trainerId}
                    onChange={(e) => setFormData({ ...formData, trainerId: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                  >
                    <option value="">-- Chưa chỉ định --</option>
                    {trainers.map(t => (
                      <option key={t.id} value={t.id}>{t.name} ({t.specialty})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Trạng thái</label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value as ModuleStatus })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                  >
                    <option value="Draft">Draft</option>
                    <option value="Planned">Planned</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Completed">Completed</option>
                  </select>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs shadow-sm"
                >
                  {editingModule ? 'Lưu thay đổi' : 'Thêm module'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

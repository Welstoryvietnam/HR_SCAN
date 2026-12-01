import React, { useState } from 'react';
import {
  UserCheck,
  Plus,
  Search,
  Mail,
  Phone,
  Building,
  Star,
  Clock,
  Layers,
  Edit2,
  Trash2,
  FileSpreadsheet
} from 'lucide-react';
import { useTraining } from '../context/TrainingContext';
import { Trainer } from '../types';
import { exportToExcel } from '../utils/calculations';

export const TrainersView: React.FC = () => {
  const { trainers, modules, sessions, addTrainer, updateTrainer, deleteTrainer } = useTraining();
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTrainer, setEditingTrainer] = useState<Trainer | null>(null);

  const [formData, setFormData] = useState<Omit<Trainer, 'id'>>({
    code: 'TRN-001',
    name: '',
    email: '',
    phone: '',
    organization: 'Học Viện Quản Trị & Lãnh Đạo',
    specialty: 'Leadership & Strategy',
    isInternal: true,
    bio: '',
    rating: 4.8
  });

  const handleOpenCreate = () => {
    setFormData({
      code: `TRN-${(trainers.length + 1).toString().padStart(3, '0')}`,
      name: '',
      email: '',
      phone: '0908889999',
      organization: 'Học Viện Doanh Nghiệp',
      specialty: 'Chuyên Môn & Kỹ Năng',
      isInternal: true,
      bio: 'Chuyên gia đào tạo với hơn 10 năm kinh nghiệm...',
      rating: 4.9
    });
    setEditingTrainer(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (t: Trainer) => {
    setFormData({
      code: t.code || `TRN-${t.id}`,
      name: t.name,
      email: t.email,
      phone: t.phone,
      organization: t.organization,
      specialty: t.specialty,
      isInternal: t.isInternal ?? true,
      bio: t.bio,
      rating: t.rating
    });
    setEditingTrainer(t);
    setIsModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name) return;

    if (editingTrainer) {
      updateTrainer(editingTrainer.id, formData);
    } else {
      addTrainer(formData);
    }
    setIsModalOpen(false);
  };

  const handleExportExcel = () => {
    const data = trainers.map(t => {
      const assignedMods = modules.filter(m => m.trainerId === t.id);
      const assignedSessions = sessions.filter(s => s.trainerId === t.id);
      const totalTeachingHours = assignedMods.reduce((acc, m) => acc + (m.durationHours || 0), 0);

      return {
        'Họ Và Tên Giảng Viên': t.name,
        'Chuyên Môn': t.specialty,
        'Tổ Chức / Đơn Vị': t.organization,
        'Email': t.email,
        'Số Điện Thoại': t.phone,
        'Đánh Giá (Rating)': t.rating,
        'Số Module Phụ Trách': assignedMods.length,
        'Số Buổi Giảng Dạy': assignedSessions.length,
        'Tổng Giờ Đào Tạo': totalTeachingHours
      };
    });
    exportToExcel(data, 'Danh_Sach_Giang_Vien', 'Trainers');
  };

  const filteredTrainers = trainers.filter(t =>
    t.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    t.specialty.toLowerCase().includes(searchTerm.toLowerCase()) ||
    t.organization.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div id="trainers-view-container" className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
        <div>
          <h2 className="text-xl font-bold text-slate-800">Đội Ngũ Giảng Viên & Chuyên Gia</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Quản lý thông tin giảng viên nội bộ và chuyên gia đào tạo đối tác, theo dõi đánh giá và thời lượng giảng dạy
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
            id="create-trainer-btn"
            onClick={handleOpenCreate}
            className="flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-sm shadow-emerald-600/20 transition-all cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Thêm Giảng Viên</span>
          </button>
        </div>
      </div>

      {/* Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Tìm kiếm theo tên giảng viên, chuyên môn, tổ chức..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
          />
        </div>
      </div>

      {/* Trainers Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredTrainers.map((trainer) => {
          const assignedMods = modules.filter(m => m.trainerId === trainer.id);
          const assignedSessions = sessions.filter(s => s.trainerId === trainer.id);
          const totalTeachingHours = assignedMods.reduce((acc, m) => acc + (m.durationHours || 0), 0);

          return (
            <div
              key={trainer.id}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs hover:shadow-md transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-500 text-white font-bold flex items-center justify-center text-base shadow-sm">
                      {trainer.name.slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-800 text-sm leading-tight">{trainer.name}</h3>
                      <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded inline-block mt-0.5">
                        {trainer.specialty}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center space-x-1 text-amber-500 bg-amber-50 px-2 py-0.5 rounded-full text-xs font-bold">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                    <span>{trainer.rating}</span>
                  </div>
                </div>

                <p className="text-xs text-slate-500 line-clamp-2 mt-3 leading-relaxed">
                  {trainer.bio}
                </p>

                <div className="mt-3 text-xs text-slate-500 space-y-1">
                  <div className="flex items-center space-x-2 truncate">
                    <Building className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                    <span className="truncate">{trainer.organization}</span>
                  </div>
                  <div className="flex items-center space-x-2 truncate">
                    <Mail className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                    <span className="truncate">{trainer.email}</span>
                  </div>
                  <div className="flex items-center space-x-2 truncate">
                    <Phone className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                    <span className="truncate">{trainer.phone}</span>
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                <div className="flex items-center space-x-3 text-xs">
                  <span className="text-slate-600"><strong>{assignedMods.length}</strong> modules</span>
                  <span className="text-slate-600"><strong>{totalTeachingHours}h</strong> giảng dạy</span>
                </div>

                <div className="flex items-center space-x-1">
                  <button
                    onClick={() => handleOpenEdit(trainer)}
                    className="p-1.5 text-slate-400 hover:text-emerald-600 rounded-lg hover:bg-emerald-50"
                  >
                    <Edit2 className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => deleteTrainer(trainer.id)}
                    className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg hover:bg-red-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Create / Edit Trainer Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-md overflow-hidden flex flex-col">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <h3 className="font-bold text-slate-800 text-base">
                {editingTrainer ? 'Chỉnh Sửa Giảng Viên' : 'Thêm Giảng Viên Mới'}
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600 font-bold">
                ✕
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-3 text-xs">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Họ và tên giảng viên *</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  placeholder="VD: PGS.TS. Nguyễn Hữu Dũng"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Lĩnh vực chuyên môn *</label>
                  <input
                    type="text"
                    required
                    value={formData.specialty}
                    onChange={(e) => setFormData({ ...formData, specialty: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                    placeholder="VD: Leadership & Strategy"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Tổ chức / Học viện</label>
                  <input
                    type="text"
                    value={formData.organization}
                    onChange={(e) => setFormData({ ...formData, organization: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Email</label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Số điện thoại</label>
                  <input
                    type="text"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Tiểu sử & Kinh nghiệm</label>
                <textarea
                  rows={2}
                  value={formData.bio}
                  onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="pt-4 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 font-semibold"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-600 text-white font-semibold shadow-sm"
                >
                  {editingTrainer ? 'Lưu Thay Đổi' : 'Thêm Giảng Viên'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

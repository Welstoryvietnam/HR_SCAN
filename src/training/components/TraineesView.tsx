import React, { useState, useMemo } from 'react';
import {
  Users,
  Plus,
  Search,
  Filter,
  FileSpreadsheet,
  Upload,
  Download,
  Mail,
  Phone,
  Building,
  Award,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Edit2,
  Trash2,
  X,
  GraduationCap
} from 'lucide-react';
import { useTraining } from '../context/TrainingContext';
import { Employee } from '../types';
import { exportToExcel, parseExcelFile, getTraineeAttendanceRate, getTraineeAverageScore } from '../utils/calculations';
import { ROLE_CONFIGS } from '../utils/rbac';

interface TraineesViewProps {
  initialSelectedTraineeId?: string | null;
}

export const TraineesView: React.FC<TraineesViewProps> = ({ initialSelectedTraineeId }) => {
  const { employees, enrollments, attendance, results, programs, modules, addEmployee, updateEmployee, deleteEmployee, batchImportEmployees, currentUser } = useTraining();
  const roleConfig = ROLE_CONFIGS[currentUser.role] || ROLE_CONFIGS.admin;

  const [searchTerm, setSearchTerm] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState<string>(
    roleConfig.permissions.isDepartmentScoped ? currentUser.department : 'ALL'
  );
  const [selectedTraineeId, setSelectedTraineeId] = useState<string | null>(initialSelectedTraineeId || null);

  // Add / Edit Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);

  const [formData, setFormData] = useState<Omit<Employee, 'id'>>({
    code: '',
    name: '',
    email: '',
    phone: '',
    department: 'Software Engineering & IT',
    division: 'Technical Division',
    position: 'Software Engineer',
    joinDate: new Date().toISOString().slice(0, 10),
    managerName: 'Trưởng bộ phận',
    status: 'Active'
  });

  // Excel Import State
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [importPreview, setImportPreview] = useState<any[]>([]);

  const departments = useMemo(() => {
    const set = new Set(employees.map(e => e.department));
    return Array.from(set);
  }, [employees]);

  const handleOpenCreate = () => {
    setFormData({
      code: `EMP${(employees.length + 1).toString().padStart(3, '0')}`,
      name: '',
      email: '',
      phone: '0901234567',
      department: departments[0] || 'Software Engineering & IT',
      division: 'Khối Kỹ Thuật',
      position: 'Chuyên viên',
      joinDate: new Date().toISOString().slice(0, 10),
      managerName: 'Trưởng bộ phận',
      status: 'Active'
    });
    setEditingEmployee(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (emp: Employee) => {
    setFormData({
      code: emp.code,
      name: emp.name,
      email: emp.email,
      phone: emp.phone,
      department: emp.department,
      division: emp.division || '',
      position: emp.position,
      joinDate: emp.joinDate,
      managerName: emp.managerName || '',
      status: emp.status
    });
    setEditingEmployee(emp);
    setIsModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.code) return;

    if (editingEmployee) {
      updateEmployee(editingEmployee.id, formData);
    } else {
      addEmployee(formData);
    }
    setIsModalOpen(false);
  };

  const handleExportExcel = () => {
    const data = employees.map(emp => {
      const attRate = getTraineeAttendanceRate(emp.id, attendance);
      const avgScore = getTraineeAverageScore(emp.id, results);
      const empEnrs = enrollments.filter(e => e.traineeId === emp.id);

      return {
        'Mã Nhân Viên': emp.code,
        'Họ Và Tên': emp.name,
        'Email': emp.email,
        'Số Điện Thoại': emp.phone,
        'Phòng Ban': emp.department,
        'Chức Vụ': emp.position,
        'Ngày Vào Làm': emp.joinDate,
        'Trạng Thái': emp.status,
        'Số Khóa Đang Học': empEnrs.length,
        'Tỷ Lệ Tham Gia (%)': `${attRate}%`,
        'Điểm Trung Bình': avgScore
      };
    });
    exportToExcel(data, 'Danh_Sach_Hoc_Vien_Nhan_Su', 'Trainees');
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const data = await parseExcelFile(file);
      setImportPreview(data);
    } catch (err) {
      alert('Không thể đọc file Excel. Vui lòng kiểm tra định dạng.');
    }
  };

  const handleConfirmImport = () => {
    if (importPreview.length === 0) return;
    const formatted: Omit<Employee, 'id'>[] = importPreview.map((item, idx) => ({
      code: item['Mã Nhân Viên'] || item['Code'] || `EMP${(employees.length + idx + 1).toString().padStart(3, '0')}`,
      name: item['Họ Và Tên'] || item['Name'] || `Học viên ${idx + 1}`,
      email: item['Email'] || `trainee${idx + 1}@company.com`,
      phone: item['Số Điện Thoại'] || item['Phone'] || '0901234567',
      department: item['Phòng Ban'] || item['Department'] || 'Chung',
      division: item['Khối'] || item['Division'] || '',
      position: item['Chức Vụ'] || item['Position'] || 'Nhân viên',
      joinDate: item['Ngày Vào Làm'] || new Date().toISOString().slice(0, 10),
      managerName: item['Quản Lý'] || item['Manager'] || '',
      status: 'Active'
    }));

    batchImportEmployees(formatted);
    setIsImportModalOpen(false);
    setImportPreview([]);
  };

  const filteredEmployees = employees.filter(emp => {
    const matchesSearch =
      emp.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      emp.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      emp.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      emp.position.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesDept = departmentFilter === 'ALL' || emp.department === departmentFilter;
    return matchesSearch && matchesDept;
  });

  const selectedTrainee = employees.find(e => e.id === selectedTraineeId);
  const selectedTraineeResults = selectedTrainee ? results.filter(r => r.traineeId === selectedTrainee.id) : [];
  const selectedTraineeEnrollments = selectedTrainee ? enrollments.filter(e => e.traineeId === selectedTrainee.id) : [];
  const selectedTraineeAttendance = selectedTrainee ? attendance.filter(a => a.traineeId === selectedTrainee.id) : [];

  return (
    <div id="trainees-view-container" className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
        <div>
          <h2 className="text-xl font-bold text-slate-800">Quản Lý Học Viên & Nhân Sự</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Quản lý hồ sơ học tập, theo dõi điểm danh, lịch sử đào tạo và kết quả đánh giá năng lực của từng nhân viên
          </p>
        </div>

        <div className="flex items-center space-x-2.5">
          {roleConfig.permissions.canManageEmployees && (
            <button
              onClick={() => setIsImportModalOpen(true)}
              className="flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors"
            >
              <Upload className="h-4 w-4 text-blue-600" />
              <span>Nhập File Excel</span>
            </button>
          )}

          <button
            onClick={handleExportExcel}
            className="flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors"
          >
            <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
            <span>Xuất Excel</span>
          </button>

          {roleConfig.permissions.canManageEmployees && (
            <button
              id="create-trainee-btn"
              onClick={handleOpenCreate}
              className="flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold shadow-sm shadow-amber-600/20 transition-all cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Thêm Học Viên</span>
            </button>
          )}
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col sm:flex-row gap-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Tìm theo tên học viên, mã nhân viên, email, vị trí..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
          />
        </div>

        <select
          value={departmentFilter}
          onChange={(e) => setDepartmentFilter(e.target.value)}
          className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 focus:outline-hidden max-w-xs"
        >
          <option value="ALL">Tất cả phòng ban</option>
          {departments.map(d => (
            <option key={d} value={d}>{d}</option>
          ))}
        </select>
      </div>

      {/* Trainees Grid List */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredEmployees.map((emp) => {
          const attRate = getTraineeAttendanceRate(emp.id, attendance);
          const avgScore = getTraineeAverageScore(emp.id, results);
          const empEnrollments = enrollments.filter(e => e.traineeId === emp.id);
          const isAtRisk = avgScore > 0 && avgScore < 70;

          return (
            <div
              key={emp.id}
              onClick={() => setSelectedTraineeId(emp.id)}
              className={`bg-white rounded-2xl border p-4 shadow-2xs hover:shadow-md transition-all cursor-pointer flex flex-col justify-between group ${
                isAtRisk ? 'border-amber-200 hover:border-amber-400' : 'border-slate-200 hover:border-blue-300'
              }`}
            >
              <div>
                <div className="flex items-start justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-amber-500 to-orange-400 text-white font-bold flex items-center justify-center text-sm shadow-sm">
                      {emp.name.slice(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <div className="flex items-center space-x-1.5">
                        <span className="font-bold text-slate-800 text-sm group-hover:text-blue-600 transition-colors">
                          {emp.name}
                        </span>
                        <span className="text-[10px] font-semibold text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded">
                          {emp.code}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500">{emp.position}</p>
                    </div>
                  </div>

                  {isAtRisk ? (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200 flex items-center space-x-1">
                      <AlertTriangle className="h-3 w-3 mr-0.5" />
                      Cần kèm cặp
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                      Tốt
                    </span>
                  )}
                </div>

                <div className="mt-3 text-xs text-slate-500 space-y-1">
                  <div className="flex items-center space-x-2 truncate">
                    <Building className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                    <span className="truncate">{emp.department}</span>
                  </div>
                  <div className="flex items-center space-x-2 truncate">
                    <Mail className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                    <span className="truncate">{emp.email}</span>
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 grid grid-cols-3 gap-2 text-center text-xs">
                <div>
                  <span className="text-[10px] text-slate-400 block">Khóa học</span>
                  <span className="font-bold text-slate-800">{empEnrollments.length}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block">Tham gia</span>
                  <span className={`font-bold ${attRate < 80 ? 'text-red-600' : 'text-emerald-600'}`}>
                    {attRate}%
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block">Điểm TB</span>
                  <span className={`font-bold ${avgScore < 70 && avgScore > 0 ? 'text-amber-600' : 'text-blue-600'}`}>
                    {avgScore > 0 ? avgScore : 'N/A'}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Trainee Detail Drawer */}
      {selectedTrainee && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="w-full max-w-2xl bg-white h-full shadow-2xl flex flex-col border-l border-slate-200 overflow-hidden animate-in slide-in-from-right duration-200">
            {/* Header */}
            <div className="p-6 border-b border-slate-100 bg-slate-50/70 flex items-start justify-between">
              <div className="flex items-center space-x-4">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-amber-500 to-orange-400 text-white font-bold flex items-center justify-center text-xl shadow-md">
                  {selectedTrainee.name.slice(0, 2).toUpperCase()}
                </div>
                <div>
                  <div className="flex items-center space-x-2">
                    <h3 className="text-lg font-bold text-slate-900">{selectedTrainee.name}</h3>
                    <span className="text-xs font-semibold text-slate-500 bg-slate-200/80 px-2 py-0.5 rounded">
                      {selectedTrainee.code}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">{selectedTrainee.position} • {selectedTrainee.department}</p>
                  <p className="text-xs text-slate-400 mt-0.5">{selectedTrainee.email} • {selectedTrainee.phone}</p>
                </div>
              </div>

              <div className="flex items-center space-x-1">
                <button
                  onClick={() => handleOpenEdit(selectedTrainee)}
                  className="p-2 rounded-xl text-slate-400 hover:text-blue-600 hover:bg-blue-50"
                  title="Chỉnh sửa thông tin"
                >
                  <Edit2 className="h-4 w-4" />
                </button>
                <button
                  onClick={() => setSelectedTraineeId(null)}
                  className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-200/60"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Trainee Analytics & Records */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6 text-xs">
              {/* Score & Attendance Overview */}
              <div className="grid grid-cols-2 gap-3">
                <div className="p-4 rounded-2xl bg-blue-50/60 border border-blue-100">
                  <span className="text-slate-500 block text-[11px]">Điểm trung bình tích lũy</span>
                  <span className="text-2xl font-bold text-blue-700 block mt-1">
                    {getTraineeAverageScore(selectedTrainee.id, results)} / 100
                  </span>
                  <span className="text-[10px] text-blue-600">
                    {selectedTraineeResults.filter(r => r.status === 'Pass').length}/{selectedTraineeResults.length} module đã đạt
                  </span>
                </div>

                <div className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-100">
                  <span className="text-slate-500 block text-[11px]">Tỷ lệ tham gia (Attendance)</span>
                  <span className="text-2xl font-bold text-emerald-700 block mt-1">
                    {getTraineeAttendanceRate(selectedTrainee.id, attendance)}%
                  </span>
                  <span className="text-[10px] text-emerald-600">
                    {selectedTraineeAttendance.filter(a => a.status === 'Present').length}/{selectedTraineeAttendance.length} buổi có mặt
                  </span>
                </div>
              </div>

              {/* Enrolled Programs */}
              <div className="space-y-3">
                <h4 className="font-bold text-slate-800 text-sm">Các Chương Trình Đã Ghi Danh</h4>
                <div className="space-y-2">
                  {selectedTraineeEnrollments.map(enr => {
                    const prog = programs.find(p => p.id === enr.programId);
                    return (
                      <div key={enr.id} className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between">
                        <div>
                          <span className="font-bold text-slate-800 block">{prog?.title || enr.programId}</span>
                          <span className="text-[11px] text-slate-400">Ghi danh ngày: {enr.enrolledAt}</span>
                        </div>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800">
                          {enr.status}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Module Results & Scores */}
              <div className="space-y-3">
                <h4 className="font-bold text-slate-800 text-sm">Bảng Điểm Từng Module</h4>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-100 text-slate-600 uppercase font-semibold">
                      <tr>
                        <th className="p-2.5">Module</th>
                        <th className="p-2.5 text-center">Pre</th>
                        <th className="p-2.5 text-center">Post</th>
                        <th className="p-2.5 text-center">Asg</th>
                        <th className="p-2.5 text-center">Prac</th>
                        <th className="p-2.5 text-center font-bold text-blue-700">Tổng</th>
                        <th className="p-2.5 text-right">Trạng Thái</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {selectedTraineeResults.map(r => {
                        const mod = modules.find(m => m.id === r.moduleId);
                        return (
                          <tr key={r.id} className="hover:bg-slate-50">
                            <td className="p-2.5 font-semibold text-slate-800">{mod?.title || r.moduleId}</td>
                            <td className="p-2.5 text-center">{r.preTestScore}</td>
                            <td className="p-2.5 text-center">{r.postTestScore}</td>
                            <td className="p-2.5 text-center">{r.assignmentScore}</td>
                            <td className="p-2.5 text-center">{r.practicalScore}</td>
                            <td className="p-2.5 text-center font-bold text-blue-700">{r.finalScore}</td>
                            <td className="p-2.5 text-right">
                              <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                r.status === 'Pass' ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'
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
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Trainee Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden flex flex-col">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <h3 className="font-bold text-slate-800 text-base">
                {editingEmployee ? 'Chỉnh Sửa Thông Tin Học Viên' : 'Thêm Học Viên Mới'}
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600 font-bold">
                ✕
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Mã nhân viên *</label>
                  <input
                    type="text"
                    required
                    value={formData.code}
                    onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Họ và tên *</label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Email *</label>
                  <input
                    type="email"
                    required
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

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Phòng ban</label>
                  <input
                    type="text"
                    value={formData.department}
                    onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Chức vụ / Vị trí</label>
                  <input
                    type="text"
                    value={formData.position}
                    onChange={(e) => setFormData({ ...formData, position: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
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
                  className="px-5 py-2 rounded-xl bg-amber-600 text-white font-semibold shadow-sm"
                >
                  {editingEmployee ? 'Lưu Thay Đổi' : 'Thêm Học Viên'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Excel Import Modal */}
      {isImportModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-xl p-6 space-y-4 text-xs">
            <h3 className="font-bold text-slate-800 text-base">Nhập Danh Sách Học Viên Từ File Excel</h3>
            <p className="text-slate-500">
              Chọn file Excel (.xlsx hoặc .csv) chứa danh sách học viên bao gồm các cột: Họ Và Tên, Mã Nhân Viên, Email, Phòng Ban, Chức Vụ.
            </p>

            <input
              type="file"
              accept=".xlsx, .xls, .csv"
              onChange={handleFileUpload}
              className="w-full p-2 border border-dashed border-slate-300 rounded-xl bg-slate-50"
            />

            {importPreview.length > 0 && (
              <div className="p-3 bg-emerald-50 text-emerald-800 rounded-xl border border-emerald-200">
                Đã đọc thành công <strong>{importPreview.length}</strong> dòng dữ liệu từ file!
              </div>
            )}

            <div className="flex justify-end space-x-2 pt-2">
              <button
                onClick={() => { setIsImportModalOpen(false); setImportPreview([]); }}
                className="px-4 py-2 rounded-xl bg-slate-100 font-semibold"
              >
                Hủy
              </button>
              <button
                onClick={handleConfirmImport}
                disabled={importPreview.length === 0}
                className="px-5 py-2 rounded-xl bg-blue-600 disabled:opacity-50 text-white font-semibold shadow-sm"
              >
                Xác Nhận Import ({importPreview.length} Học Viên)
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

import React, { useState } from 'react';
import {
  TrendingUp,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  AlertTriangle,
  FileSpreadsheet,
  Layers,
  Users,
  GraduationCap
} from 'lucide-react';
import { useTraining } from '../context/TrainingContext';
import { getProgramProgress, exportToExcel } from '../utils/calculations';

export const ProgressView: React.FC = () => {
  const { programs, modules, employees, enrollments, results } = useTraining();
  const [selectedProgramFilter, setSelectedProgramFilter] = useState<string>('ALL');
  const [searchTerm, setSearchTerm] = useState('');

  const handleExportExcel = () => {
    const data = programs.map(p => {
      const pModules = modules.filter(m => m.programId === p.id);
      const completed = pModules.filter(m => m.status === 'Completed').length;
      const progress = pModules.length > 0 ? Math.round((completed / pModules.length) * 100) : 0;
      const statusRisk = progress === 100 ? 'Đã hoàn thành' : progress > 50 ? 'Đúng tiến độ (On Track)' : 'Cần theo dõi (At Risk)';

      return {
        'Mã Chương Trình': p.code,
        'Tên Chương Trình': p.title,
        'Tổng Số Module': pModules.length,
        'Module Đã Xong': completed,
        'Tiến Độ (%)': `${progress}%`,
        'Đánh Giá Tiến Độ': statusRisk,
        'Người Phụ Trách': p.responsiblePerson
      };
    });
    exportToExcel(data, 'Tien_Do_Dao_Tao_Doanh_Nghiep', 'Progress');
  };

  const filteredPrograms = programs.filter(p => {
    const matchesProgram = selectedProgramFilter === 'ALL' || p.id === selectedProgramFilter;
    const matchesSearch = p.title.toLowerCase().includes(searchTerm.toLowerCase()) || p.code.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesProgram && matchesSearch;
  });

  return (
    <div id="progress-view-container" className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
        <div>
          <h2 className="text-xl font-bold text-slate-800">Theo Dõi & Quản Trị Tiến Độ Đào Tạo</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Giám sát mức độ hoàn thành từng module, phát hiện điểm nghẽn và đánh giá rủi ro chậm kế hoạch đào tạo
          </p>
        </div>

        <button
          onClick={handleExportExcel}
          className="flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors"
        >
          <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
          <span>Xuất Báo Cáo Tiến Độ</span>
        </button>
      </div>

      {/* Program Progress Cards */}
      <div className="space-y-4">
        {filteredPrograms.map((program) => {
          const pModules = modules.filter(m => m.programId === program.id);
          const pEnrollments = enrollments.filter(e => e.programId === program.id);
          const completedCount = pModules.filter(m => m.status === 'Completed').length;
          const progress = pModules.length > 0 ? Math.round((completedCount / pModules.length) * 100) : 0;
          const isAtRisk = progress < 50 && program.status === 'In Progress';

          return (
            <div
              key={program.id}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-4"
            >
              {/* Header Row */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="space-y-1">
                  <div className="flex items-center space-x-2">
                    <span className="text-xs font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded">
                      {program.code}
                    </span>
                    <h3 className="font-bold text-slate-800 text-base">{program.title}</h3>
                  </div>
                  <p className="text-xs text-slate-500">
                    Phụ trách: <strong>{program.responsiblePerson}</strong> • Thời hạn: {program.startDate} → {program.endDate}
                  </p>
                </div>

                <div className="flex items-center space-x-3">
                  <span className="text-sm font-bold text-slate-800">{progress}%</span>
                  <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                    progress === 100
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : isAtRisk
                      ? 'bg-amber-50 text-amber-700 border border-amber-200 flex items-center'
                      : 'bg-blue-50 text-blue-700 border border-blue-200'
                  }`}>
                    {progress === 100 ? 'Hoàn thành' : isAtRisk ? 'Cần thúc đẩy (At Risk)' : 'Đúng tiến độ (On Track)'}
                  </span>
                </div>
              </div>

              {/* Progress Bar */}
              <div className="w-full bg-slate-100 rounded-full h-3 overflow-hidden">
                <div
                  className={`h-3 rounded-full transition-all duration-500 ${
                    progress === 100 ? 'bg-emerald-500' : progress >= 50 ? 'bg-blue-600' : 'bg-amber-500'
                  }`}
                  style={{ width: `${progress}%` }}
                ></div>
              </div>

              {/* Modules Step Blocks */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
                {pModules.map((mod, idx) => {
                  return (
                    <div
                      key={mod.id}
                      className={`p-3 rounded-xl border text-xs space-y-1 transition-all ${
                        mod.status === 'Completed'
                          ? 'bg-emerald-50/50 border-emerald-200'
                          : mod.status === 'In Progress'
                          ? 'bg-blue-50/50 border-blue-300 ring-2 ring-blue-400/20'
                          : 'bg-slate-50/60 border-slate-200'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-[11px] text-slate-500">Module {idx + 1}</span>
                        <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                          mod.status === 'Completed' ? 'bg-emerald-100 text-emerald-800' : mod.status === 'In Progress' ? 'bg-blue-100 text-blue-800' : 'bg-slate-200 text-slate-700'
                        }`}>
                          {mod.status}
                        </span>
                      </div>
                      <h5 className="font-bold text-slate-800 truncate" title={mod.title}>{mod.title}</h5>
                      <span className="text-[10px] text-slate-400 block">{mod.durationHours} giờ đào tạo</span>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

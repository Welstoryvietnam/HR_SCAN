import React, { useState } from 'react';
import {
  FileText,
  Search,
  Filter,
  FileSpreadsheet,
  Clock,
  User,
  Activity,
  ShieldCheck,
  RotateCcw
} from 'lucide-react';
import { useTraining } from '../context/TrainingContext';
import { exportToExcel } from '../utils/calculations';

export const AuditLogsView: React.FC = () => {
  const { auditLogs } = useTraining();
  const [searchTerm, setSearchTerm] = useState('');
  const [actionFilter, setActionFilter] = useState<string>('ALL');

  const handleExportExcel = () => {
    const data = auditLogs.map(log => ({
      'Mã Nhật Ký': log.id,
      'Thời Gian': log.timestamp,
      'Người Thực Hiện': log.performedBy || 'System',
      'Hành Động': log.action,
      'Đối Tượng': log.entityType,
      'Chi Tiết': log.details
    }));
    exportToExcel(data, 'Nhat_Ky_He_Thong_Audit_Logs', 'AuditLogs');
  };

  const filteredLogs = auditLogs.filter(log => {
    const userNameStr = log.performedBy || '';
    const targetStr = log.entityType || '';
    const matchesSearch =
      userNameStr.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.action.toLowerCase().includes(searchTerm.toLowerCase()) ||
      targetStr.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.details.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesAction = actionFilter === 'ALL' || log.action.includes(actionFilter);
    return matchesSearch && matchesAction;
  });

  return (
    <div id="audit-logs-view-container" className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
        <div>
          <h2 className="text-xl font-bold text-slate-800">Nhật Ký Hoạt Động Hệ Thống (Audit Logs)</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Theo dõi và ghi nhận mọi thay đổi dữ liệu, thao tác chấm điểm, điểm danh và chỉnh sửa phân quyền
          </p>
        </div>

        <button
          onClick={handleExportExcel}
          className="flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors"
        >
          <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
          <span>Xuất Nhật Ký Excel</span>
        </button>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col sm:flex-row gap-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Tìm theo người thực hiện, hành động, đối tượng tác động..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800"
          />
        </div>

        <select
          value={actionFilter}
          onChange={(e) => setActionFilter(e.target.value)}
          className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700"
        >
          <option value="ALL">Tất cả hành động</option>
          <option value="Tạo">Tạo mới (Create)</option>
          <option value="Cập nhật">Cập nhật (Update)</option>
          <option value="Xóa">Xóa (Delete)</option>
          <option value="Điểm danh">Điểm danh (Attendance)</option>
          <option value="Nhập">Nhập dữ liệu (Import)</option>
        </select>
      </div>

      {/* Logs Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 uppercase font-semibold border-b border-slate-200">
              <tr>
                <th className="py-3 px-4 w-40">Thời Gian</th>
                <th className="py-3 px-4">Người Thực Hiện</th>
                <th className="py-3 px-4">Hành Động</th>
                <th className="py-3 px-4">Đối Tượng</th>
                <th className="py-3 px-4">Chi Tiết Tác Động</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredLogs.map((log) => (
                <tr key={log.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3.5 px-4 text-slate-400 font-mono text-[11px]">
                    {log.timestamp}
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="flex items-center space-x-2">
                      <div className="w-6 h-6 rounded-full bg-blue-100 text-blue-700 font-bold flex items-center justify-center text-[10px]">
                        {(log.performedBy || 'AD').slice(0, 2).toUpperCase()}
                      </div>
                      <span className="font-semibold text-slate-800">{log.performedBy || 'System'}</span>
                    </div>
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded text-[11px]">
                      {log.action}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 font-semibold text-slate-700">
                    {log.entityType}
                  </td>
                  <td className="py-3.5 px-4 text-slate-600 text-[11px]">
                    {log.details}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

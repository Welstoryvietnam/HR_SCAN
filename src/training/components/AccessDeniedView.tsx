import React from 'react';
import { ShieldAlert, ArrowLeft, Lock, CheckCircle2 } from 'lucide-react';
import { useTraining } from '../context/TrainingContext';
import { NavTab } from '../types';
import { ROLE_CONFIGS, getTabNameVi } from '../utils/rbac';

interface AccessDeniedViewProps {
  activeTab: NavTab;
  setActiveTab: (tab: NavTab) => void;
}

export const AccessDeniedView: React.FC<AccessDeniedViewProps> = ({
  activeTab,
  setActiveTab,
}) => {
  const { currentUser } = useTraining();
  const currentConfig = ROLE_CONFIGS[currentUser.role] || ROLE_CONFIGS.trainee;
  const tabName = getTabNameVi(activeTab);

  return (
    <div id="access-denied-container" className="max-w-3xl mx-auto py-12 px-4 space-y-8 animate-in fade-in zoom-in-95 duration-200">
      <div className="bg-white rounded-3xl border border-red-100 p-8 shadow-xl shadow-red-500/5 text-center space-y-6 relative overflow-hidden">
        <div className="mx-auto w-20 h-20 bg-red-50 border-4 border-red-100 rounded-3xl flex items-center justify-center text-red-600 shadow-inner">
          <ShieldAlert className="w-10 h-10" />
        </div>

        <div className="space-y-2 relative z-10">
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-red-100/80 text-red-800 text-xs font-bold uppercase tracking-wider">
            <Lock className="w-3.5 h-3.5" />
            <span>Quyền Truy Cập Bị Giới Hạn</span>
          </div>

          <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Bạn không có quyền truy cập mục &quot;{tabName}&quot;
          </h2>

          <p className="text-sm text-slate-500 max-w-lg mx-auto leading-relaxed">
            Tài khoản HR_SCAN <strong className="text-slate-800">{currentUser.name}</strong> ({currentUser.username}) hiện được phân quyền <strong className="text-slate-800">{currentConfig.shortTitle}</strong> trong phân hệ Đào tạo. Vui lòng liên hệ Quản trị viên HR_SCAN nếu cần cấp thêm quyền.
          </p>
        </div>

        <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-5 text-left text-xs space-y-3 relative z-10">
          <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
            <span className="font-bold text-slate-700">Vai trò đào tạo hiện tại:</span>
            <span className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${currentConfig.badgeColor.bg} ${currentConfig.badgeColor.text} ${currentConfig.badgeColor.border}`}>
              {currentConfig.title}
            </span>
          </div>

          <div className="space-y-1.5 text-slate-600">
            <p className="font-semibold text-slate-700">Các phân hệ được phép truy cập:</p>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {currentConfig.allowedTabs.map((t) => (
                <span key={t} className="inline-flex items-center space-x-1 px-2.5 py-1 bg-white border border-slate-200 rounded-lg text-[11px] font-medium text-slate-700">
                  <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                  <span>{getTabNameVi(t)}</span>
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-center pt-2 relative z-10">
          <button
            id="back-to-allowed-dashboard-btn"
            onClick={() => setActiveTab('dashboard')}
            className="inline-flex items-center justify-center space-x-2 px-6 py-3 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-lg shadow-blue-600/25 transition-all cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Quay Lại Trang Tổng Quan</span>
          </button>
        </div>
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import {
  Settings as SettingsIcon,
  Sliders,
  Building,
  Bell,
  Database,
  Save,
  RotateCcw,
  CheckCircle2,
  ShieldCheck,
  AlertCircle,
} from 'lucide-react';
import { useTraining } from '../context/TrainingContext';

export const SettingsView: React.FC = () => {
  const { settings, updateSettings, resetAllData, runDatabaseIntegrityCheck, currentUser } = useTraining();

  const [orgName, setOrgName] = useState(settings.companyName || 'Samsung Welstory Vietnam');
  const [passingScore, setPassingScore] = useState(settings.defaultScoringWeights?.passingScore || 70);
  const [preWeight, setPreWeight] = useState((settings.defaultScoringWeights?.preTestWeight ?? 0.2) * 100);
  const [postWeight, setPostWeight] = useState((settings.defaultScoringWeights?.postTestWeight ?? 0.3) * 100);
  const [asgWeight, setAsgWeight] = useState((settings.defaultScoringWeights?.assignmentWeight ?? 0.2) * 100);
  const [pracWeight, setPracWeight] = useState((settings.defaultScoringWeights?.practicalWeight ?? 0.3) * 100);
  const [lowAttendanceThreshold, setLowAttendanceThreshold] = useState(settings.lowAttendanceThreshold ?? 80);
  const [atRiskProgressThreshold, setAtRiskProgressThreshold] = useState(settings.atRiskProgressThreshold ?? 60);
  const [emailNotif, setEmailNotif] = useState(settings.emailNotifications ?? true);
  const [savedSuccess, setSavedSuccess] = useState(false);

  const totalWeight = Math.round(preWeight + postWeight + asgWeight + pracWeight);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (totalWeight !== 100) {
      alert(`Tổng tỷ trọng điểm phải bằng 100% (hiện tại là ${totalWeight}%).`);
      return;
    }
    updateSettings({
      companyName: orgName.trim(),
      defaultPassingScore: Number(passingScore),
      defaultScoringWeights: {
        preTestWeight: Number(preWeight) / 100,
        postTestWeight: Number(postWeight) / 100,
        assignmentWeight: Number(asgWeight) / 100,
        practicalWeight: Number(pracWeight) / 100,
        passingScore: Number(passingScore),
      },
      lowAttendanceThreshold: Number(lowAttendanceThreshold),
      atRiskProgressThreshold: Number(atRiskProgressThreshold),
      emailNotifications: emailNotif,
    });
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3000);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <SettingsIcon className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">Cài Đặt Phân Hệ Đào Tạo</h2>
            <p className="text-xs text-slate-500">
              Cấu hình chuẩn điểm, trọng số đánh giá và ngưỡng cảnh báo đào tạo. Tài khoản &amp; phân quyền được quản lý tập trung tại mục <strong>Quản Lý Tài Khoản</strong> của HR_SCAN.
            </p>
          </div>
        </div>
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          <span>SSO HR_SCAN: {currentUser.name} ({currentUser.username})</span>
        </div>
      </div>

      <form onSubmit={handleSave} className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <Building className="w-4 h-4 text-blue-600" />
            <h3 className="text-sm font-bold text-slate-800">Thông Tin Tổ Chức &amp; Ngưỡng Cảnh Báo</h3>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Tên đơn vị / Học viện nội bộ</label>
            <input
              type="text"
              value={orgName}
              onChange={(e) => setOrgName(e.target.value)}
              className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Ngưỡng cảnh báo chuyên cần (%)</label>
              <input
                type="number"
                min={0}
                max={100}
                value={lowAttendanceThreshold}
                onChange={(e) => setLowAttendanceThreshold(Number(e.target.value))}
                className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Ngưỡng cảnh báo tiến độ (%)</label>
              <input
                type="number"
                min={0}
                max={100}
                value={atRiskProgressThreshold}
                onChange={(e) => setAtRiskProgressThreshold(Number(e.target.value))}
                className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm"
              />
            </div>
          </div>

          <label className="flex items-center gap-2.5 pt-2 cursor-pointer">
            <input
              type="checkbox"
              checked={emailNotif}
              onChange={(e) => setEmailNotif(e.target.checked)}
              className="rounded border-slate-300 text-blue-600"
            />
            <Bell className="w-4 h-4 text-slate-500" />
            <span className="text-xs font-medium text-slate-700">Bật cảnh báo tự động cho học viên có nguy cơ chậm tiến độ</span>
          </label>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <Sliders className="w-4 h-4 text-indigo-600" />
              <h3 className="text-sm font-bold text-slate-800">Công Thức Điểm Mặc Định</h3>
            </div>
            <span
              className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                totalWeight === 100 ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
              }`}
            >
              Tổng: {totalWeight}%
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Pre-test (%)</label>
              <input type="number" min={0} max={100} value={preWeight} onChange={(e) => setPreWeight(Number(e.target.value))} className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Post-test (%)</label>
              <input type="number" min={0} max={100} value={postWeight} onChange={(e) => setPostWeight(Number(e.target.value))} className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Bài tập / Assignment (%)</label>
              <input type="number" min={0} max={100} value={asgWeight} onChange={(e) => setAsgWeight(Number(e.target.value))} className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Thực hành / Practical (%)</label>
              <input type="number" min={0} max={100} value={pracWeight} onChange={(e) => setPracWeight(Number(e.target.value))} className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Điểm chuẩn Đạt (Passing Score / 100)</label>
            <input type="number" min={0} max={100} value={passingScore} onChange={(e) => setPassingScore(Number(e.target.value))} className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm" />
          </div>

          {totalWeight !== 100 && (
            <div className="flex items-center gap-2 text-xs text-red-600 bg-red-50 px-3 py-2 rounded-xl border border-red-200">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>Tổng 4 tỷ trọng phải đúng bằng 100%.</span>
            </div>
          )}
        </div>

        <div className="lg:col-span-2 flex flex-wrap items-center justify-between gap-3 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                runDatabaseIntegrityCheck();
                alert('Đã kiểm tra và chuẩn hóa toàn vẹn dữ liệu đào tạo.');
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <Database className="w-4 h-4 text-blue-600" />
              <span>Kiểm tra toàn vẹn dữ liệu</span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (confirm('Xóa toàn bộ dữ liệu đào tạo và đưa hệ thống về trạng thái trống ban đầu?')) {
                  resetAllData();
                }
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-rose-200 text-xs font-semibold text-rose-700 hover:bg-rose-50 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Xóa toàn bộ dữ liệu</span>
            </button>
          </div>

          <div className="flex items-center gap-3">
            {savedSuccess && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                <CheckCircle2 className="w-4 h-4" />
                Đã lưu cấu hình!
              </span>
            )}
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-sm cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>Lưu Cài Đặt</span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
